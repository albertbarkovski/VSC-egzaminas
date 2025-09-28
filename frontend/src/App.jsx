import { useEffect, useMemo, useState } from "react";
import "./styles.css";
import {
  login,
  setToken,
  fetchEquipment,
  createReservation,
  fetchMyReservations,
  fetchAllReservations,
  setReservationStatus,
  cancelReservation,
  deleteReservation,
} from "./api";
import AdminEquipmentManager from "./AdminEquipmentManager";

function Topbar({ user, onLogin, onLogout }) {
  const [email, setEmail] = useState("");
  return (
    <header className="topbar">
      <h1>Įrangos rezervacijos</h1>
      <div className="auth-box">
        {user ? (
          <>
            <span>
              Prisijungta kaip: <b>{user.email}</b> ({user.role})
            </span>
            <button onClick={onLogout}>Atsijungti</button>
          </>
        ) : (
          <>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com / user@example.com"
            />
            <button onClick={() => onLogin(email)}>Prisijungti</button>
          </>
        )}
      </div>
    </header>
  );
}

function EquipmentList({ equipment }) {
  if (!equipment.length) return <div className="card">Įrangos nėra.</div>;
  return (
    <div className="grid">
      {equipment.map((e) => (
        <div key={e.id} className="equip">
          <h4>{e.name}</h4>
          <p>{e.desc || ""}</p>
          <p>
            Statusas: <span className={`badge ${e.status}`}>{e.status}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function ReserveForm({ equipment, onReserve }) {
  const [equipmentId, setEquipmentId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const first = equipment.find((e) => e.status === "published");
    if (first) setEquipmentId(first.id);
  }, [equipment]);

  const submit = async () => {
    setMsg("");
    if (!equipmentId || !start || !end) {
      setMsg("Užpildykite visus laukus.");
      return;
    }
    try {
      await onReserve({ equipmentId, start, end });
      setMsg("Rezervacija sukurta (laukiama patvirtinimo).");
      setStart("");
      setEnd("");
    } catch (e) {
      setMsg(e.message);
    }
  };

  const options = equipment.filter((e) => e.status === "published");
  if (!options.length) return null;

  return (
    <section className="card">
      <h3>Rezervuoti įrangą</h3>
      <label>Įranga</label>
      <select
        value={equipmentId}
        onChange={(e) => setEquipmentId(e.target.value)}
      >
        {options.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </select>

      <label>Pradžia</label>
      <input
        type="datetime-local"
        value={start}
        onChange={(e) => setStart(e.target.value)}
      />

      <label>Pabaiga</label>
      <input
        type="datetime-local"
        value={end}
        onChange={(e) => setEnd(e.target.value)}
      />

      <button className="primary" onClick={submit}>
        Rezervuoti
      </button>
      {msg && <p className="msg">{msg}</p>}
    </section>
  );
}

function MyReservations({ reservations, equipment, onCancel }) {
  if (!reservations.length)
    return <div className="card">Rezervacijų nėra.</div>;
  const eqNameById = useMemo(
    () => Object.fromEntries(equipment.map((e) => [e.id, e.name])),
    [equipment]
  );
  return (
    <section className="card">
      <h3>Mano rezervacijos</h3>
      {reservations.map((r) => (
        <div key={r.id} className="res-row">
          <div>
            <b>{eqNameById[r.equipmentId] || r.equipmentId}</b>
          </div>
          <div>
            🕒 {new Date(r.start).toLocaleString()} →{" "}
            {new Date(r.end).toLocaleString()}
          </div>
          <div>
            Statusas: <span className={`badge ${r.status}`}>{r.status}</span>
          </div>
          <div>
            <button onClick={() => onCancel(r.id)}>Atšaukti</button>
          </div>
        </div>
      ))}
    </section>
  );
}

function AdminReservations({ reservations, equipment, onSetStatus, onDelete }) {
  if (!reservations.length)
    return <div className="card">Nėra rezervacijų.</div>;
  const eqNameById = useMemo(
    () => Object.fromEntries(equipment.map((e) => [e.id, e.name])),
    [equipment]
  );
  const statuses = ["confirmed", "rejected", "in_progress", "completed"];

  return (
    <section className="card">
      <h3>Admin: rezervacijos</h3>
      {reservations.map((r) => (
        <div key={r.id} className="res-row">
          <div>
            <b>{eqNameById[r.equipmentId] || r.equipmentId}</b> — user:{" "}
            {r.userId}
          </div>
          <div>
            🕒 {new Date(r.start).toLocaleString()} →{" "}
            {new Date(r.end).toLocaleString()}
          </div>
          <div>
            Statusas: <span className={`badge ${r.status}`}>{r.status}</span>
          </div>
          <div className="row">
            {statuses.map((s) => (
              <button key={s} onClick={() => onSetStatus(r.id, s)}>
                {s}
              </button>
            ))}
            <button className="danger" onClick={() => onDelete(r.id)}>
              🗑 Ištrinti
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [equipment, setEquipment] = useState([]);
  const [myRes, setMyRes] = useState([]);
  const [allRes, setAllRes] = useState([]);
  const isAdmin = user?.role === "admin";

  async function doLogin(email) {
    try {
      const data = await login(email);
      setToken(data.token);
      setUser(data.user);
    } catch {
      alert("Prisijungti nepavyko");
    }
  }
  function doLogout() {
    setUser(null);
    setToken(null);
    setEquipment([]);
    setMyRes([]);
    setAllRes([]);
  }

  async function refresh() {
    if (!user) return;
    const eq = await fetchEquipment(user.role);
    setEquipment(eq);
    const mine = await fetchMyReservations();
    setMyRes(mine);
    if (isAdmin) setAllRes(await fetchAllReservations());
    else setAllRes([]);
  }

  useEffect(() => {
    refresh();
  }, [user?.id, user?.role]);

  const onReserve = async (payload) => {
    await createReservation(payload);
    await refresh();
  };
  const onCancel = async (id) => {
    await cancelReservation(id);
    await refresh();
  };
  const onSetStatus = async (id, status) => {
    await setReservationStatus(id, status);
    await refresh();
  };
  const onDelete = async (id) => {
    await deleteReservation(id);
    await refresh();
  };

  return (
    <div className="app">
      <Topbar user={user} onLogin={doLogin} onLogout={doLogout} />

      {!user && (
        <main className="container">
          <div className="card">
            Prisijunkite, kad matytumėte įrangą ir rezervuotumėte.
          </div>
        </main>
      )}

      {user && (
        <main className="container">
          <section>
            <h2>Įranga</h2>
            <EquipmentList equipment={equipment} />
          </section>

          <ReserveForm equipment={equipment} onReserve={onReserve} />
          <MyReservations
            reservations={myRes}
            equipment={equipment}
            onCancel={onCancel}
          />

          {isAdmin && (
            <>
              <AdminEquipmentManager
                equipment={equipment}
                onRefresh={refresh}
              />
              <AdminReservations
                reservations={allRes}
                equipment={equipment}
                onSetStatus={onSetStatus}
                onDelete={onDelete}
              />
            </>
          )}
        </main>
      )}

      <footer className="footer">© Reservacijos MVP (React)</footer>
    </div>
  );
}
