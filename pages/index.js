import { useEffect, useState } from "react";
import Head from "next/head";
import AccessGate from "../components/AccessGate";
import UploadStep from "../components/UploadStep";
import PasswordModal from "../components/PasswordModal";
import EmployeeSelect from "../components/EmployeeSelect";
import ShiftSync from "../components/ShiftSync";

const SESSION_KEY = "jadwal_access_granted";

export default function Home() {
  const [unlocked, setUnlocked] = useState(false);
  const [checkedSession, setCheckedSession] = useState(false);

  const [schedule, setSchedule] = useState(null); // {dates, employees, sheetName}
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [loading, setLoading] = useState(false);

  const [pendingFile, setPendingFile] = useState(null); // {dataBase64, fileName, wrongPassword}

  useEffect(() => {
    if (typeof window !== "undefined") {
      const granted = sessionStorage.getItem(SESSION_KEY) === "1";
      setUnlocked(granted);
      setCheckedSession(true);
    }
  }, []);

  function handleUnlock() {
    sessionStorage.setItem(SESSION_KEY, "1");
    setUnlocked(true);
  }

  async function handlePasswordSubmit(password) {
    if (!pendingFile) return;
    setLoading(true);
    try {
      const res = await fetch("/api/parse-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataBase64: pendingFile.dataBase64, password }),
      });
      const json = await res.json();
      if (json.status === "wrong_password") {
        setPendingFile({ ...pendingFile, wrongPassword: true });
        setLoading(false);
        return;
      }
      if (json.status === "error") {
        setPendingFile(null);
        setLoading(false);
        alert(json.error || "Gagal memproses file.");
        return;
      }
      setSchedule(json);
      setPendingFile(null);
    } catch (e) {
      alert("Terjadi kesalahan: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  let step = "gate";
  if (unlocked) {
    if (!schedule) step = "upload";
    else if (!selectedEmployee) step = "select";
    else step = "sync";
  }

  if (!checkedSession) return null;

  return (
    <div className="app-shell">
      <Head>
        <title>Jadwal Shift → Google Calendar</title>
      </Head>

      <div className="brand">
        <span className="brand-dot" />
        Jadwal Shift → Google Calendar
      </div>

      {step === "gate" && <AccessGate onUnlock={handleUnlock} />}

      {step === "upload" && (
        <UploadStep
          loading={loading}
          setLoading={setLoading}
          onParsed={(data) => setSchedule(data)}
          onNeedPassword={(info) => setPendingFile(info)}
        />
      )}

      {step === "select" && schedule && (
        <EmployeeSelect
          employees={schedule.employees}
          onSelect={(emp) => setSelectedEmployee(emp)}
          onBack={() => {
            setSchedule(null);
            setSelectedEmployee(null);
          }}
        />
      )}

      {step === "sync" && schedule && selectedEmployee && (
        <ShiftSync
          employee={selectedEmployee}
          dates={schedule.dates}
          onBack={() => setSelectedEmployee(null)}
        />
      )}

      {pendingFile && (
        <PasswordModal
          fileName={pendingFile.fileName}
          wrongPassword={pendingFile.wrongPassword}
          loading={loading}
          onSubmit={handlePasswordSubmit}
          onCancel={() => setPendingFile(null)}
        />
      )}

      <div className="footer-note">
        Berjalan sepenuhnya lokal di komputer Anda — file jadwal & token
        Google Calendar tidak dikirim ke server manapun selain Google API.
      </div>
    </div>
  );
}
