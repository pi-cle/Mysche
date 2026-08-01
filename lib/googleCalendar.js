const GIS_SRC = "https://accounts.google.com/gsi/client";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";

let gisLoadPromise = null;

export function loadGis() {
  if (typeof window === "undefined") return Promise.reject("no window");
  if (window.google && window.google.accounts && window.google.accounts.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;
  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Google Identity Services"));
    document.head.appendChild(script);
  });
  return gisLoadPromise;
}

// Membuka popup Google untuk minta izin akses Calendar, resolve dengan access_token
export function requestGoogleAccessToken(clientId) {
  return new Promise(async (resolve, reject) => {
    try {
      await loadGis();
    } catch (e) {
      reject(e);
      return;
    }
    if (!clientId) {
      reject(new Error("NEXT_PUBLIC_GOOGLE_CLIENT_ID belum diisi di .env.local"));
      return;
    }
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: SCOPE,
        callback: (resp) => {
          if (resp.error) {
            reject(new Error(resp.error));
            return;
          }
          resolve(resp.access_token);
        },
        error_callback: (err) => {
          reject(new Error(err?.message || "Otorisasi Google dibatalkan."));
        },
      });
      tokenClient.requestAccessToken({ prompt: "" });
    } catch (e) {
      reject(e);
    }
  });
}

// Menambahkan satu event all-day dengan reminder popup jam tertentu di hari sebelumnya
// reminderHourBeforeDay: jam (0-23) pada hari sebelumnya untuk reminder popup
export async function insertAllDayEvent({
  accessToken,
  dateIso, // "YYYY-MM-DD"
  title,
  description,
  reminderMinutesBefore = 360, // default: 18:00 hari sebelumnya (6 jam sebelum tengah malam)
}) {
  const [y, m, d] = dateIso.split("-").map(Number);
  const start = dateIso;
  const endDate = new Date(Date.UTC(y, m - 1, d + 1));
  const end = `${endDate.getUTCFullYear()}-${String(endDate.getUTCMonth() + 1).padStart(2, "0")}-${String(
    endDate.getUTCDate()
  ).padStart(2, "0")}`;

  const body = {
    summary: title,
    description: description || "",
    start: { date: start },
    end: { date: end },
    reminders: {
      useDefault: false,
      overrides: [{ method: "popup", minutes: reminderMinutesBefore }],
    },
  };

  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody?.error?.message || `Gagal membuat event (status ${res.status})`
    );
  }
  return res.json();
}
