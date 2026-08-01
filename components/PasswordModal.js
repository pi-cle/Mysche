import { useState } from "react";

export default function PasswordModal({ fileName, wrongPassword, onSubmit, onCancel, loading }) {
  const [password, setPassword] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!password) return;
    onSubmit(password);
  }

  return (
    <div className="modal-backdrop">
      <div className="glass-card" style={{ maxWidth: 400 }}>
        <h1 className="title">File Terkunci Password</h1>
        <p className="subtitle">
          File <strong>{fileName}</strong> dilindungi password. Masukkan
          password Excel untuk membukanya.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="xlsx-pass">
            Password Excel
          </label>
          <input
            id="xlsx-pass"
            type="password"
            className="search-input"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password..."
          />
          {wrongPassword && (
            <div className="error-text">Password salah, coba lagi.</div>
          )}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={onCancel}
              disabled={loading}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={loading || !password}
            >
              {loading ? "Membuka..." : "Buka File"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
