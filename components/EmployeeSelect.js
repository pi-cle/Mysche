import { useMemo, useState } from "react";

export default function EmployeeSelect({ employees, onSelect, onBack }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.nama.toLowerCase().includes(q) ||
        String(e.as || "").toLowerCase().includes(q) ||
        String(e.site || "").toLowerCase().includes(q)
    );
  }, [employees, query]);

  return (
    <div className="glass-card">
      <h1 className="title">Pilih Nama</h1>
      <p className="subtitle">
        {employees.length} nama ditemukan pada jadwal. Cari dan pilih nama
        untuk melihat & mengirim shift ke Google Calendar.
      </p>

      <input
        className="search-input"
        placeholder="Cari nama, inisial, atau site..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />

      <div className="name-list">
        {filtered.length === 0 && (
          <div className="empty-state">Nama tidak ditemukan.</div>
        )}
        {filtered.map((emp, idx) => (
          <div
            key={idx}
            className="name-item"
            onClick={() => onSelect(emp)}
          >
            <div>
              <div style={{ fontWeight: 600 }}>{emp.nama}</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                {emp.as ? `${emp.as} · ` : ""}
                {emp.kp || ""}
              </div>
            </div>
            {emp.site && <span className="site-tag">{emp.site}</span>}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        <button className="btn btn-ghost" onClick={onBack}>
          ← Upload file lain
        </button>
      </div>
    </div>
  );
}
