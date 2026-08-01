// Status yang dianggap "non-shift" (bukan penugasan kerja)
const NONWORK_EXACT = new Set([
  "OFF",
  "OFF OUTING",
  "CUTI",
  "CUTI MELAHIRKAN",
  "CUTI MENIKAH",
  "CUTI SAKIT",
  "EVENT",
  "CM",
  "TRAINING",
  "SAKIT",
  "IZIN",
  "ALPHA",
  "LIBUR",
]);

export function classifyShift(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return null;
  const upper = text.toUpperCase();

  if (NONWORK_EXACT.has(upper)) {
    return { type: "nonwork", label: text };
  }
  // Jika tidak mengandung "PEMOL" dan tidak ada angka jam sama sekali,
  // anggap sebagai status non-kerja lain (mis. keterangan khusus)
  if (!upper.includes("PEMOL")) {
    return { type: "nonwork", label: text };
  }
  return { type: "work", label: text };
}

const DAY_NAMES_ID = [
  "MINGGU",
  "SENIN",
  "SELASA",
  "RABU",
  "KAMIS",
  "JUMAT",
  "SABTU",
];

const MONTH_NAMES_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

// iso: "YYYY-MM-DD" -> {dayName, display}
export function formatIsoDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dateUtc = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAY_NAMES_ID[dateUtc.getUTCDay()];
  const display = `${d} ${MONTH_NAMES_ID[m - 1]}`;
  return { dayName, display };
}
