"""Test untuk logika yang tidak membutuhkan model — cepat, jalan di mana saja."""

import pytest

from predictor import MAX_INPUT_BYTES, ValidationError, normalize_label, validate_text


class TestValidateText:
    def test_menerima_komentar_wajar(self):
        assert validate_text("Videonya bermanfaat banget") == "Videonya bermanfaat banget"

    def test_merapikan_spasi_di_ujung(self):
        assert validate_text("  halo  ") == "halo"

    @pytest.mark.parametrize("bad", ["", "   ", "\n\t ", None])
    def test_menolak_teks_kosong(self, bad):
        with pytest.raises(ValidationError):
            validate_text(bad)

    def test_menerima_tepat_di_batas(self):
        text = "a" * MAX_INPUT_BYTES
        assert validate_text(text) == text

    def test_menolak_satu_byte_di_atas_batas(self):
        with pytest.raises(ValidationError, match="terlalu panjang"):
            validate_text("a" * (MAX_INPUT_BYTES + 1))

    def test_batas_dihitung_dalam_byte_bukan_karakter(self):
        # Emoji memakan 4 byte. 129 emoji = 516 byte, masih di bawah 512 karakter
        # tapi sudah melewati batas byte. Ini alasan batasnya dihitung per byte:
        # ByT5 memproses byte, dan spam judol penuh emoji.
        emoji = "🎰" * 129
        assert len(emoji) < MAX_INPUT_BYTES
        assert len(emoji.encode("utf-8")) > MAX_INPUT_BYTES
        with pytest.raises(ValidationError):
            validate_text(emoji)


class TestNormalizeLabel:
    @pytest.mark.parametrize("raw", ["judi", "JUDI", " Judi ", "judi online"])
    def test_mengenali_judi(self, raw):
        assert normalize_label(raw) == "judi"

    @pytest.mark.parametrize("raw", ["aman", "AMAN", " aman "])
    def test_mengenali_aman(self, raw):
        assert normalize_label(raw) == "aman"

    @pytest.mark.parametrize("raw", ["", "entah apa", "amanah"])
    def test_keluaran_tak_terduga_dianggap_aman(self, raw):
        # Sengaja bias ke aman: menahan komentar sah lebih merugikan
        # daripada meloloskan spam. Konsisten dengan FP=0 pada model ini.
        assert normalize_label(raw) == "aman"
