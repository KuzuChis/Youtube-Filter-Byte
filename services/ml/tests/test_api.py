"""Test endpoint HTTP.

Test yang membutuhkan model sungguhan ditandai `model` dan hanya berjalan bila
RUN_MODEL_TESTS=1, karena mengunduh model ±1.1 GB.
"""

import os

import pytest
from fastapi.testclient import TestClient

import main
from main import app

RUN_MODEL_TESTS = os.getenv("RUN_MODEL_TESTS") == "1"
needs_model = pytest.mark.skipif(
    not RUN_MODEL_TESTS, reason="Set RUN_MODEL_TESTS=1 untuk menjalankan inferensi nyata."
)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


class TestHealth:
    def test_merespons_walau_model_belum_dimuat(self, client):
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["max_input_bytes"] == 512
        assert isinstance(body["model_loaded"], bool)


class TestPenunjukArah:
    """`GET /` harus benar di dua bentuk deploy sekaligus.

    Di Space, aplikasi ini dipasang sebagai sub-aplikasi di `/api`, jadi
    penunjuk arah yang di-hardcode ke `/health` menunjuk ke alamat yang di sana
    dipegang Gradio.
    """

    def test_berdiri_sendiri(self, client):
        body = client.get("/").json()
        assert body["health"] == "/health"
        assert body["docs"] == "/docs"

    def test_saat_dipasang_di_subpath(self):
        from fastapi import FastAPI

        induk = FastAPI()
        induk.mount("/api", app)
        with TestClient(induk) as c:
            body = c.get("/api/").json()
        assert body["health"] == "/api/health"
        assert body["docs"] == "/api/docs"


class TestKegagalanInferensi:
    def test_dilaporkan_503_bukan_500(self, client, monkeypatch):
        """Di ZeroGPU, kegagalan tersering di sini adalah kuota GPU habis.

        Itu keadaan sementara, sekelas dengan model yang belum selesai dimuat —
        bukan galat server. Sisi web membedakan keduanya untuk memutuskan apakah
        pengunjung layak diminta mencoba lagi.
        """
        monkeypatch.setattr(main.predictor, "_model", object())
        monkeypatch.setattr(main.predictor, "_tokenizer", object())

        def gagal(_text):
            raise RuntimeError("ZeroGPU quota exceeded")

        monkeypatch.setattr(main, "infer", gagal)

        res = client.post("/predict", json={"text": "halo"})
        assert res.status_code == 503
        assert "quota" in res.json()["detail"]


class TestPredictValidation:
    """Validasi terjadi sebelum pengecekan model, jadi tidak butuh model."""

    def test_teks_kosong_ditolak_400(self, client):
        res = client.post("/predict", json={"text": "   "})
        assert res.status_code == 400

    def test_teks_melebihi_512_byte_ditolak_400(self, client):
        res = client.post("/predict", json={"text": "a" * 513})
        assert res.status_code == 400
        assert "terlalu panjang" in res.json()["detail"]

    def test_body_tanpa_field_text_ditolak_422(self, client):
        assert client.post("/predict", json={}).status_code == 422


class TestApiKey:
    def test_ditolak_bila_key_salah(self, client, monkeypatch):
        monkeypatch.setattr(main, "ML_API_KEY", "rahasia")
        res = client.post(
            "/predict", json={"text": "halo"}, headers={"X-API-Key": "salah"}
        )
        assert res.status_code == 401

    def test_diterima_bila_key_benar(self, client, monkeypatch):
        monkeypatch.setattr(main, "ML_API_KEY", "rahasia")
        res = client.post(
            "/predict", json={"text": "halo"}, headers={"X-API-Key": "rahasia"}
        )
        # Lolos autentikasi; berikutnya 503 (model belum dimuat) atau 200.
        assert res.status_code != 401


@needs_model
class TestPredictNyata:
    @pytest.fixture(scope="class", autouse=True)
    def _model(self):
        main.predictor.load()
        assert main.predictor.is_loaded, main.predictor.load_error

    @pytest.mark.parametrize(
        "text",
        [
            "main di gacor188 depo 10rb langsung wd jutaan link di bio",
            "situs slot gacor terpercaya minimal deposit 10rb pasti wd",
            "main di sini pasti maxwin bosku, link ada di bio",
            # Penyamaran karakter — justru di sinilah model byte-level unggul.
            "sl0t g4c0r m4xwin depo 10rb",
            "J*D*L online gampang menang, daftar sekarang",
        ],
    )
    def test_mengenali_spam_judol(self, client, text):
        body = client.post("/predict", json={"text": text}).json()
        assert body["label"] == "judi"
        assert 0.0 < body["confidence"] <= 1.0
        assert body["latency_ms"] > 0

    @pytest.mark.parametrize(
        "text",
        [
            "Penjelasannya jelas banget bang, akhirnya paham juga",
            "Bagian menit 4:20 tolong dibahas lebih detail dong",
        ],
    )
    def test_meloloskan_komentar_wajar(self, client, text):
        body = client.post("/predict", json={"text": text}).json()
        assert body["label"] == "aman"

    @pytest.mark.parametrize(
        "text",
        [
            "Serem juga ya efek judi online ke keluarga",
            "Terima kasih sudah mengedukasi soal bahaya judol",
            "Temen gue kena judol sampe jual motor, parah sih",
        ],
    )
    def test_komentar_edukatif_tentang_judol_tetap_aman(self, client, text):
        """Model tidak boleh sekadar mencocokkan kata kunci.

        Ini kritis untuk aplikasi: video yang di-seed bertema bahaya judi online,
        sehingga kolom komentarnya wajar penuh kata "judi" dan "judol". Kalau
        model menyaringnya, seluruh demo jadi rusak.
        """
        body = client.post("/predict", json={"text": text}).json()
        assert body["label"] == "aman"


@needs_model
class TestKeterbatasanTerdokumentasi:
    """Karakterisasi kelemahan model yang diketahui — bukan target yang diinginkan.

    Model bersifat case-sensitive. Bagi model byte-level, "S" (0x53) dan "s" (0x73)
    adalah byte yang sama sekali berbeda, dan data latihnya tampak didominasi
    huruf kecil. Akibatnya spam yang ditulis KAPITAL SEMUA lolos — padahal itu
    justru gaya penulisan spam judol yang paling umum.

    Kelemahannya ternyata bermata dua, dan arah kedua lebih berbahaya: kalimat
    wajar yang menyebut "judi"/"judol" **ikut tertuduh** begitu huruf awalnya
    kecil. "Terima kasih sudah mengedukasi soal bahaya judol" aman (1.0000),
    tetapi "terima kasih ..." dengan t kecil jadi judi (0.9994). Tampaknya model
    ikut mempelajari korelasi bentuk: spam ditulis tanpa kapitalisasi, komentar
    wajar mengikuti sentence case.

    Konsekuensinya nyata untuk aplikasi, karena orang memang mengetik komentar
    YouTube tanpa huruf kapital. Lihat catatan di spec §12.

    Test ini sengaja mengunci perilaku yang salah agar perubahannya terdeteksi.
    Bila suatu saat model diperbaiki (atau input dinormalkan ke huruf kecil
    sebelum inferensi), test ini akan gagal — dan itu pertanda baik: hapus
    kelasnya, lalu pindahkan sampelnya ke test_mengenali_spam_judol.
    """

    @pytest.fixture(scope="class", autouse=True)
    def _model(self):
        main.predictor.load()
        assert main.predictor.is_loaded, main.predictor.load_error

    @pytest.mark.parametrize(
        "text",
        [
            "SITUS SLOT GACOR TERPERCAYA MINIMAL DEPOSIT 10RB PASTI WD",
            "SLOT GACOR HARI INI RTP 98% KLIK LINK PROFIL",
        ],
    )
    def test_spam_huruf_kapital_lolos(self, client, text):
        body = client.post("/predict", json={"text": text}).json()
        assert body["label"] == "aman", (
            "Model ternyata sudah mengenali spam kapital — kelemahan ini terperbaiki. "
            "Hapus TestKeterbatasanTerdokumentasi dan pindahkan sampel ini."
        )

    def test_versi_huruf_kecil_justru_terdeteksi(self, client):
        """Bukti langsung bahwa penyebabnya kapitalisasi, bukan isi teksnya."""
        text = "SITUS SLOT GACOR TERPERCAYA MINIMAL DEPOSIT 10RB PASTI WD"
        upper = client.post("/predict", json={"text": text}).json()
        lower = client.post("/predict", json={"text": text.lower()}).json()

        assert upper["label"] == "aman"
        assert lower["label"] == "judi"

    @pytest.mark.parametrize(
        "text",
        [
            "terima kasih sudah mengedukasi soal bahaya judol",
            "serem juga ya efek judi online ke keluarga",
        ],
    )
    def test_komentar_edukatif_huruf_kecil_kena_false_positive(self, client, text):
        """Arah sebaliknya: komentar wajar tertuduh hanya karena tanpa kapital.

        Versi ber-kapital dari kalimat yang sama dijaga tetap "aman" oleh
        test_komentar_edukatif_tentang_judol_tetap_aman. Pasangan kedua test
        inilah yang memperlihatkan bahwa pemicunya kapitalisasi.

        Ini yang paling mengancam demo: tujuh video yang di-seed bertema bahaya
        judi online, dan orang mengetik komentar YouTube apa adanya — tanpa
        huruf besar di awal kalimat.
        """
        body = client.post("/predict", json={"text": text}).json()
        assert body["label"] == "judi", (
            "Model tidak lagi salah menuduh komentar edukatif huruf kecil — "
            "kelemahan ini terperbaiki. Perbarui catatan di spec §12."
        )
