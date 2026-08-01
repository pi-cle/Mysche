import { useState } from "react";

export default function AccessGate({ onUnlock }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const expected = process.env.NEXT_PUBLIC_ACCESS_CODE || "612002";

  function handleSubmit(e) {
    e.preventDefault();
    setChecking(true);
    setError("");
    setTimeout(() => {
      if (code.trim() === expected) {
        onUnlock();
      } else {
        setError("Kode akses salah. Coba lagi.");
      }
      setChecking(false);
    }, 250);
  }

  return (
    <div className="glass-card">
      <h1 className="title">Masukkan Kode Akses</h1>
      <p className="subtitle">
        Aplikasi ini dilindungi kode akses pribadi. Masukkan kode untuk
        melanjutkan ke pengelolaan jadwal.
      </p>
      <form onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="pin">
          Kode Akses
        </label>
        <input
          id="pin"
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoFocus
          maxLength={12}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="••••••"
        />
        {error && <div className="error-text">{error}</div>}
        <div style={{ marginTop: 20 }}>
          <button className="btn btn-primary" type="submit" disabled={checking}>
            {checking ? "Memeriksa..." : "Masuk"}
          </button>
        </div>
      </form>
    </div>
  );
}
