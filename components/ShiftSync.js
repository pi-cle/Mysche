import { useMemo, useState } from "react";
import { classifyShift, formatIsoDate } from "../lib/shift";
import { requestGoogleAccessToken, insertAllDayEvent } from "../lib/googleCalendar";

const REMINDER_MINUTES_BEFORE = 360; // 18:00 hari sebelumnya (360 menit sebelum tengah malam)

export default function ShiftSync({ employee, dates, onBack }) {
  const rows = useMemo(() => {
    return dates
      .map((iso) => {
        const raw = employee.shifts[iso];
        const classified = classifyShift(raw);
        if (!classified) return null;
        return { iso, ...classified, ...formatIsoDate(iso) };
      })
      .filter(Boolean);
  }, [dates, employee]);

  const [selected, setSelected] = useState(() => {
    const init = {};
    rows.forEach((r) => {
      init[r.iso] = r.type === "work"; // default: shift kerja tercentang, non-kerja tidak
    });
    return init;
  });

  const [accessToken, setAccessToken] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState("");
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [log, setLog] = useState([]);

  const selectedCount = Object.values(selected).filter(Boolean).length;
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  function toggle(iso) {
    setSelected((s) => ({ ...s, [iso]: !s[iso] }));
  }

  function setAllWork(value) {
    setSelected((s) => {
      const next = { ...s };
      rows.forEach((r) => {
        if (r.type === "work") next[r.iso] = value;
      });
      return next;
    });
  }

  async function handleConnect() {
    setConnecting(true);
    setConnectError("");
    try {
      const token = await requestGoogleAccessToken(clientId);
      setAccessToken(token);
    } catch (e) {
      setConnectError(e.message || "Gagal menghubungkan Google Calendar.");
    } finally {
      setConnecting(false);
    }
  }

  async function handleSend() {
    if (!accessToken) return;
    const toSend = rows.filter((r) => selected[r.iso]);
    if (toSend.length === 0) return;

    setSending(true);
    setProgress(0);
    setLog([]);

    let done = 0;
    for (const row of toSend) {
      try {
        await insertAllDayEvent({
          accessToken,
          dateIso: row.iso,
          title: row.label,
          description: `${employee.nama} · ${employee.site || ""}`,
          reminderMinutesBefore: REMINDER_MINUTES_BEFORE,
        });
        setLog((l) => [
          ...l,
          { iso: row.iso, label: row.label, ok: true, msg: "Berhasil ditambahkan" },
        ]);
      } catch (e) {
        setLog((l) => [
          ...l,
          { iso: row.iso, label: row.label, ok: false, msg: e.message },
        ]);
      }
      done += 1;
      setProgress(Math.round((done / toSend.length) * 100));
    }
    setSending(false);
  }

  return (
    <div className="glass-card wide">
      <div className="employee-header">
        <div>
          <div className="employee-name">{employee.nama}</div>
          <div className="employee-meta">
            {employee.as ? `${employee.as} · ` : ""}
            {employee.kp || ""} {employee.site ? `· ${employee.site}` : ""}
          </div>
        </div>
        <button className="btn btn-ghost" onClick={onBack}>
          ← Ganti nama
        </button>
      </div>

      <div className="gcal-box">
        <div className="gcal-status">
          <span className={`status-dot${accessToken ? " on" : ""}`} />
          {accessToken
            ? "Terhubung ke Google Calendar"
            : "Belum terhubung ke Google Calendar"}
        </div>
        {!accessToken && (
          <button
            className="btn btn-secondary"
            onClick={handleConnect}
            disabled={connecting}
          >
            {connecting ? "Menghubungkan..." : "Hubungkan Google Calendar"}
          </button>
        )}
      </div>
      {connectError && <div className="error-text">{connectError}</div>}
      {!clientId && (
        <div className="error-text">
          NEXT_PUBLIC_GOOGLE_CLIENT_ID belum diisi di file .env.local. Lihat
          README.md untuk cara membuat Google OAuth Client ID.
        </div>
      )}

      <div className="toolbar">
        <button className="chip" onClick={() => setAllWork(true)}>
          Pilih semua shift kerja
        </button>
        <button className="chip" onClick={() => setAllWork(false)}>
          Kosongkan pilihan
        </button>
        <span style={{ fontSize: 12.5, color: "var(--muted)", marginLeft: "auto" }}>
          {selectedCount} tanggal dipilih dari {rows.length}
        </span>
      </div>

      <div className="shift-table">
        {rows.map((r) => (
          <div key={r.iso} className={`shift-row ${r.type}`}>
            <div
              className="checkbox-wrap"
              onClick={() => toggle(r.iso)}
              style={{ cursor: "pointer" }}
            >
              <div className={`checkbox${selected[r.iso] ? " checked" : ""}`}>
                {selected[r.iso] && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="white"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            </div>
            <div className="date-col">
              <span className="day-name">{r.dayName}</span>
              {r.display}
            </div>
            <div className="shift-label">{r.label}</div>
            {r.type === "nonwork" && <span className="tag-off">Non-shift</span>}
          </div>
        ))}
        {rows.length === 0 && (
          <div className="empty-state">Tidak ada data jadwal untuk nama ini.</div>
        )}
      </div>

      <div className="divider" />

      <button
        className="btn btn-primary"
        disabled={!accessToken || selectedCount === 0 || sending}
        onClick={handleSend}
      >
        {sending
          ? `Mengirim... (${progress}%)`
          : `Kirim ${selectedCount} jadwal ke Google Calendar`}
      </button>

      {(sending || log.length > 0) && (
        <div className="progress-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="log-list">
            {log.map((l, i) => (
              <div key={i} className={`log-item ${l.ok ? "ok" : "fail"}`}>
                {l.ok ? "✓" : "✕"} {formatIsoDate(l.iso).display} — {l.label}
                {!l.ok ? ` (${l.msg})` : ""}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
