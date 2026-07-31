"""Mengukur ketergantungan model pada kapitalisasi.

Latar belakang: saat memverifikasi route handler (2026-07-31) ditemukan bahwa
komentar wajar berhuruf kecil ikut dituduh judi. Skrip ini menguji dugaan itu
secara terkontrol, bukan lewat contoh yang dipilih-pilih.

Dua pengukuran:

1. TIGA STRATEGI NORMALISASI pada 18 komentar bergaya YouTube Indonesia —
   apa adanya, .lower(), dan sentence case. Menjawab: apakah normalisasi
   sebelum inferensi memperbaiki keadaan?

2. PROBE BYTE PERTAMA — teks yang sama persis, hanya karakter pertamanya
   diubah. Menjawab: apa sebenarnya yang dipakai model untuk memutuskan?

Hasilnya ditulis ke hasil-kapitalisasi.json supaya panel "Keterbatasan Model"
di admin dashboard memajang angka yang benar-benar terukur, bukan hafalan.

Jalankan (layanan ML harus hidup lebih dulu):
    uvicorn main:app --port 8000
    python experiments/kapitalisasi.py
"""

from __future__ import annotations

import json
import os
import pathlib
import urllib.request

URL = os.getenv("ML_SERVICE_URL", "http://localhost:8000").rstrip("/") + "/predict"
KELUARAN = pathlib.Path(__file__).with_name("hasil-kapitalisasi.json")

# Komentar wajar bergaya YouTube Indonesia untuk video bertema bahaya judol.
# Ditulis huruf kecil karena begitulah orang mengetik komentar sungguhan.
AMAN = [
    "makasih bang udah bahas ini, temen gue kena judol parah",
    "gue dulu main slot sampe abis tabungan, sekarang udah tobat",
    "judi online emang ngerusak banget, sekitar gue banyak korbannya",
    "serem juga ya efek judi online ke keluarga",
    "terima kasih sudah mengedukasi soal bahaya judol",
    "semoga yang masih judi cepet sadar",
    "gue ga nyangka ternyata algoritmanya emang diatur",
    "video kayak gini harusnya masuk tv nasional",
    "bang bahas juga dong soal pinjol",
    "kontennya daging semua, langsung subscribe",
    "berat sih nontonnya tapi perlu banget",
    "bapak gue korban judol, rumah sampe dijual",
]

SPAM = [
    "situs slot gacor terpercaya minimal deposit 10rb pasti wd",
    "main di gacor188 depo 10rb langsung wd jutaan link di bio",
    "sl0t g4c0r m4xwin depo 10rb",
    "daftar sekarang bonus new member 100% klik link profil",
    "rtp tertinggi hari ini pola gacor auto maxwin",
    "slot gacor hari ini rtp 98% klik link profil",
]


def sentence_case(text: str) -> str:
    return text[:1].upper() + text[1:] if text else text


STRATEGI = {
    "apa adanya": lambda t: t,
    "lower": str.lower,
    "sentence": sentence_case,
}

VARIAN_AWALAN = {
    "asli (huruf kecil)": lambda t: t,
    "huruf awal besar": lambda t: t[:1].upper() + t[1:],
    "diawali spasi": lambda t: " " + t,
    "diawali emoji": lambda t: "\U0001f525" + t,
    "diawali at": lambda t: "@" + t,
}


def tebak(text: str) -> tuple[str, float]:
    req = urllib.request.Request(
        URL,
        data=json.dumps({"text": text}).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as res:
        d = json.load(res)
    return d["label"], d["confidence"]


def bandingkan_strategi() -> dict:
    hasil = {"aman": [], "judi": [], "ringkasan": {}}
    salah = {n: {"salah_tuduh": 0, "spam_lolos": 0} for n in STRATEGI}

    for kunci, contoh, benar in (("aman", AMAN, "aman"), ("judi", SPAM, "judi")):
        for text in contoh:
            baris = {"text": text, "prediksi": {}}
            for nama, fn in STRATEGI.items():
                label, conf = tebak(fn(text))
                baris["prediksi"][nama] = {
                    "label": label,
                    "confidence": round(conf, 4),
                    "benar": label == benar,
                }
                if label != benar:
                    kolom = "salah_tuduh" if benar == "aman" else "spam_lolos"
                    salah[nama][kolom] += 1
            hasil[kunci].append(baris)

    for nama, s in salah.items():
        hasil["ringkasan"][nama] = {
            **s,
            "total_salah": s["salah_tuduh"] + s["spam_lolos"],
            "dari_aman": len(AMAN),
            "dari_judi": len(SPAM),
        }
    return hasil


def probe_byte_pertama() -> list[dict]:
    dasar = [
        ("judi", SPAM[0]),
        ("judi", SPAM[5]),
        ("aman", AMAN[5]),
        ("aman", AMAN[7]),
    ]
    keluar = []
    for benar, text in dasar:
        baris = {"text": text, "label_benar": benar, "varian": {}}
        for nama, fn in VARIAN_AWALAN.items():
            label, conf = tebak(fn(text))
            baris["varian"][nama] = {
                "label": label,
                "confidence": round(conf, 4),
                "benar": label == benar,
            }
        keluar.append(baris)
    return keluar


def cetak(hasil: dict) -> None:
    lebar = 56
    for kunci, judul, benar in (
        ("aman", "KOMENTAR WAJAR (salah tuduh kalau kena)", "aman"),
        ("judi", "SPAM JUDOL (lolos kalau tidak kena)", "judi"),
    ):
        print(f"\n{judul}  — label benar: {benar}")
        print(f"{'komentar':<{lebar}} " + " ".join(f"{n:>13}" for n in STRATEGI))
        for baris in hasil["strategi"][kunci]:
            sel = [
                f"{p['label']} {p['confidence']:.2f}{'' if p['benar'] else ' X'}"
                for p in baris["prediksi"].values()
            ]
            print(f"{baris['text'][:lebar - 2]:<{lebar}} " + " ".join(f"{s:>13}" for s in sel))

    print("\nRINGKASAN")
    print(f"{'strategi':<14}{'salah tuduh':>14}{'spam lolos':>13}{'total':>10}")
    for nama, r in hasil["strategi"]["ringkasan"].items():
        print(
            f"{nama:<14}{r['salah_tuduh']:>8}/{r['dari_aman']:<5}"
            f"{r['spam_lolos']:>7}/{r['dari_judi']:<5}"
            f"{r['total_salah']:>6}/{r['dari_aman'] + r['dari_judi']}"
        )

    print("\nPROBE BYTE PERTAMA — isi teks tidak diubah sama sekali")
    for baris in hasil["byte_pertama"]:
        print(f"\n  [{baris['label_benar']}] {baris['text'][:60]}")
        for nama, v in baris["varian"].items():
            tanda = "" if v["benar"] else "   <-- SALAH"
            print(f"      {nama:<20} -> {v['label']} {v['confidence']:.4f}{tanda}")


if __name__ == "__main__":
    hasil = {
        "strategi": bandingkan_strategi(),
        "byte_pertama": probe_byte_pertama(),
    }
    cetak(hasil)
    KELUARAN.write_text(json.dumps(hasil, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDitulis ke {KELUARAN.name}")
