import XLSX from "xlsx";
import officeCrypto from "officecrypto-tool";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "25mb",
    },
  },
};

function pad(n) {
  return String(n).padStart(2, "0");
}

// Format tanggal jadi YYYY-MM-DD berbasis UTC (menghindari pergeseran zona waktu)
function toISODate(d) {
  if (!(d instanceof Date) || isNaN(d)) return null;
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function findScheduleSheet(workbook) {
  const preferred = workbook.SheetNames.find(
    (n) => n.trim().toUpperCase() === "SCHEDULE"
  );
  return preferred || workbook.SheetNames[0];
}

function parseWorkbookToSchedule(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = findScheduleSheet(workbook);
  const ws = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, {
    header: 1,
    raw: true,
    defval: "",
  });

  // Cari baris header yang berisi kolom "NAMA" (biasanya baris ke-3, index 2)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i] || [];
    if (row.some((c) => String(c).trim().toUpperCase() === "NAMA")) {
      headerRowIdx = i;
      break;
    }
  }
  if (headerRowIdx === -1) {
    throw new Error(
      'Format sheet tidak dikenali: kolom "NAMA" tidak ditemukan. Pastikan sheet "SCHEDULE" sesuai format contoh.'
    );
  }

  const headerRow = rows[headerRowIdx];
  const nameColIdx = headerRow.findIndex(
    (c) => String(c).trim().toUpperCase() === "NAMA"
  );
  // Kolom-kolom setelah kolom info personal (NO,GDR,RLG,NAMA,AS,K/P,SITE...) dianggap tanggal
  // Cari kolom pertama yang isinya berupa Date sebagai awal kolom tanggal
  let firstDateCol = -1;
  for (let c = nameColIdx; c < headerRow.length; c++) {
    if (headerRow[c] instanceof Date) {
      firstDateCol = c;
      break;
    }
  }
  if (firstDateCol === -1) {
    throw new Error(
      "Tidak menemukan kolom tanggal pada baris header. Pastikan format Excel sesuai contoh."
    );
  }

  const dateCols = [];
  for (let c = firstDateCol; c < headerRow.length; c++) {
    if (headerRow[c] instanceof Date) {
      const iso = toISODate(headerRow[c]);
      if (iso) dateCols.push({ col: c, iso });
    }
  }

  const colMap = {
    no: headerRow.findIndex((c) => String(c).trim().toUpperCase() === "NO"),
    gdr: headerRow.findIndex((c) => String(c).trim().toUpperCase() === "GDR"),
    rlg: headerRow.findIndex((c) => String(c).trim().toUpperCase() === "RLG"),
    as: headerRow.findIndex((c) => String(c).trim().toUpperCase() === "AS"),
    kp: headerRow.findIndex((c) => String(c).trim().toUpperCase() === "K/P"),
    site: headerRow.findIndex(
      (c) => String(c).trim().toUpperCase() === "SITE"
    ),
  };

  const employees = [];
  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const nama = row[nameColIdx];
    if (!nama || String(nama).trim() === "") continue;

    const shifts = {};
    for (const dc of dateCols) {
      const val = row[dc.col];
      const text = val === undefined || val === null ? "" : String(val).trim();
      if (text !== "") shifts[dc.iso] = text;
    }

    employees.push({
      no: colMap.no >= 0 ? row[colMap.no] : null,
      gdr: colMap.gdr >= 0 ? row[colMap.gdr] : "",
      rlg: colMap.rlg >= 0 ? row[colMap.rlg] : "",
      nama: String(nama).trim(),
      as: colMap.as >= 0 ? row[colMap.as] : "",
      kp: colMap.kp >= 0 ? row[colMap.kp] : "",
      site: colMap.site >= 0 ? row[colMap.site] : "",
      shifts,
    });
  }

  return {
    sheetName,
    dates: dateCols.map((d) => d.iso),
    employees,
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const { dataBase64, password } = req.body || {};
    if (!dataBase64) {
      res.status(400).json({ error: "File tidak ditemukan pada request." });
      return;
    }

    let buffer = Buffer.from(dataBase64, "base64");

    const encrypted = officeCrypto.isEncrypted(buffer);

    if (encrypted) {
      if (!password) {
        res.status(200).json({ status: "need_password" });
        return;
      }
      // Password salah pada officecrypto-tool tidak selalu melempar error saat
      // decrypt(); hasil rusaknya baru ketahuan saat file dibaca ulang oleh XLSX.
      // Karena itu decrypt + parse dicoba bersamaan, dan kegagalan apa pun pada
      // tahap ini (untuk file yang memang terenkripsi) dianggap password salah.
      try {
        buffer = await officeCrypto.decrypt(buffer, { password });
        const parsed = parseWorkbookToSchedule(buffer);
        res.status(200).json({ status: "ok", ...parsed });
        return;
      } catch (err) {
        res.status(200).json({ status: "wrong_password" });
        return;
      }
    }

    const parsed = parseWorkbookToSchedule(buffer);
    res.status(200).json({ status: "ok", ...parsed });
  } catch (err) {
    console.error(err);
    res.status(200).json({
      status: "error",
      error: err.message || "Gagal memproses file Excel.",
    });
  }
}
