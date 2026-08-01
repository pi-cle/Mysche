import { useRef, useState } from "react";

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function UploadStep({ onParsed, onNeedPassword, loading, setLoading }) {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  async function processFile(file, password) {
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await fetch("/api/parse-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataBase64, password }),
      });
      const json = await res.json();

      if (json.status === "need_password") {
        onNeedPassword({ dataBase64, fileName: file.name });
        setLoading(false);
        return;
      }
      if (json.status === "wrong_password") {
        setError("Password salah, coba lagi.");
        onNeedPassword({ dataBase64, fileName: file.name, wrongPassword: true });
        setLoading(false);
        return;
      }
      if (json.status === "error") {
        setError(json.error || "Gagal memproses file.");
        setLoading(false);
        return;
      }
      onParsed(json);
    } catch (e) {
      setError("Terjadi kesalahan saat memproses file: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleFiles(files) {
    const file = files?.[0];
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) {
      setError("Mohon upload file Excel (.xlsx)");
      return;
    }
    setFileName(file.name);
    processFile(file, undefined);
  }

  return (
    <div className="glass-card">
      <h1 className="title">Upload Jadwal Excel</h1>
      <p className="subtitle">
        Upload file jadwal (.xlsx) sesuai format sheet "SCHEDULE". Jika file
        terkunci password, akan muncul pop-up untuk memasukkan password.
      </p>

      <div
        className={`dropzone${dragOver ? " drag-over" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <div className="dropzone-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 16V4M12 4L7 9M12 4L17 9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <div className="spinner" />
            <span>Memproses file...</span>
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 600 }}>
              {fileName ? fileName : "Klik atau seret file .xlsx ke sini"}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4 }}>
              Format: sheet "SCHEDULE", kolom NAMA + tanggal per hari
            </div>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx"
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {error && <div className="error-text">{error}</div>}
    </div>
  );
}
