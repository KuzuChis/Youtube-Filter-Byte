/**
 * Seed dasar: user admin + baris model.
 *
 * Video dan komentar di-seed terpisah (src/db/seed-content.ts), karena
 * komentar harus dijalankan lewat layanan ML sungguhan agar confidence dan
 * latency yang tersimpan adalah angka asli, bukan karangan.
 *
 * Jalankan:  npm run db:seed
 * Idempoten — aman dijalankan berulang kali.
 */

import bcrypt from "bcryptjs";

import { db } from "./index";
import { models, users } from "./schema";

const ADMIN_USERNAME = "admin";
/**
 * Kredensial demo sengaja lemah dan dipajang di halaman login.
 * Tujuannya menghilangkan friksi bagi pengunjung portfolio: aplikasi ini
 * tidak menyimpan apa pun yang bernilai, dan login yang harus ditebak
 * hanya membuat orang pergi.
 */
const ADMIN_PASSWORD = "demo123";

/**
 * Angka dibaca dari model_visuals/Model_ByT5_v1_confusion_matrix.png dan
 * dicocokkan ulang dengan README skripsi sampai 5 desimal.
 *
 *                     Prediksi Judi   Prediksi Bukan Judi
 *   Aktual Judi              517 TP                 9 FN     (support 526)
 *   Aktual Bukan Judi          0 FP              2486 TN     (support 2486)
 */
const TP = 517;
const FP = 0;
const FN = 9;
const TN = 2486;

const SUPPORT_JUDI = TP + FN; // 526
const SUPPORT_BUKAN = TN + FP; // 2486
const TOTAL = SUPPORT_JUDI + SUPPORT_BUKAN; // 3012

const precisionJudi = TP / (TP + FP); // 1.00000
const recallJudi = TP / (TP + FN); // 0.98289
const f1Judi = (2 * TP) / (2 * TP + FP + FN); // 0.99137

const precisionBukan = TN / (TN + FN); // 0.99639
const recallBukan = TN / (TN + FP); // 1.00000
const f1Bukan = (2 * TN) / (2 * TN + FN + FP); // 0.99819

const weighted = (judi: number, bukan: number) =>
  (judi * SUPPORT_JUDI + bukan * SUPPORT_BUKAN) / TOTAL;

const accuracy = (TP + TN) / TOTAL; // 0.99701

async function main() {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  await db
    .insert(users)
    .values({ username: ADMIN_USERNAME, passwordHash, role: "admin" })
    .onConflictDoUpdate({
      target: users.username,
      set: { passwordHash, role: "admin" },
    });
  console.log(`✓ user admin '${ADMIN_USERNAME}' siap`);

  await db
    .insert(models)
    .values({
      id: "Model_ByT5_v1",
      hfRepo: "Antonius38/model_ByT5_small_YTcomment",
      isActive: true,
      accuracy,
      precisionAvg: weighted(precisionJudi, precisionBukan),
      recallAvg: weighted(recallJudi, recallBukan),
      f1Avg: weighted(f1Judi, f1Bukan),
      precisionJudi,
      recallJudi,
      f1Judi,
      precisionBukanJudi: precisionBukan,
      recallBukanJudi: recallBukan,
      f1BukanJudi: f1Bukan,
      tp: TP,
      fp: FP,
      fn: FN,
      tn: TN,
      notes:
        "ByT5-small fine-tuned. FP=0 — tidak pernah salah menuduh komentar sah. " +
        "Kelemahan: case-sensitive, spam KAPITAL SEMUA bisa lolos.",
    })
    .onConflictDoUpdate({
      target: models.id,
      set: { tp: TP, fp: FP, fn: FN, tn: TN, accuracy, isActive: true },
    });
  console.log("✓ model 'Model_ByT5_v1' siap");

  console.log(
    `\n  accuracy  ${accuracy.toFixed(5)}` +
      `\n  precision ${weighted(precisionJudi, precisionBukan).toFixed(5)}` +
      `\n  recall    ${weighted(recallJudi, recallBukan).toFixed(5)}` +
      `\n  f1        ${weighted(f1Judi, f1Bukan).toFixed(5)}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
