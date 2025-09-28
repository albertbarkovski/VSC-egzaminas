import { useEffect, useRef, useState } from "react";
import { createEquipment, updateEquipment, deleteEquipment } from "./api";

export default function AdminEquipmentManager({ equipment, onRefresh }) {
  const nameRef = useRef();
  const descRef = useRef();
  const statusRef = useRef();
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (editing) {
      nameRef.current.value = editing.name || "";
      descRef.current.value = editing.desc || "";
      statusRef.current.value = editing.status || "draft";
    } else {
      nameRef.current.value = "";
      descRef.current.value = "";
      statusRef.current.value = "draft";
    }
  }, [editing]);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg("");
    const name = nameRef.current.value.trim();
    const desc = descRef.current.value.trim();
    const status = statusRef.current.value;

    if (!name) {
      setMsg("Įveskite pavadinimą");
      return;
    }

    try {
      if (editing) {
        await updateEquipment(editing.id, { name, desc, status });
        setMsg("Įranga atnaujinta");
      } else {
        await createEquipment({ name, desc, status });
        setMsg("Įranga sukurta");
      }
      setEditing(null);
      await onRefresh();
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Ar tikrai norite pašalinti įrangą?")) return;
    await deleteEquipment(id);
    if (editing?.id === id) setEditing(null);
    await onRefresh();
  }

  return (
    <section className="card">
      <h3>Admin: įrangos valdymas</h3>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 8 }}>
        <label>Pavadinimas</label>
        <input ref={nameRef} placeholder="Pvz. Sony A7 IV" />

        <label>Aprašas</label>
        <input ref={descRef} placeholder="Trumpas aprašymas" />

        <label>Statusas</label>
        <select ref={statusRef} defaultValue="draft">
          <option value="draft">draft</option>
          <option value="published">published</option>
        </select>

        <div>
          <button type="submit" className="primary">
            {editing ? "Atnaujinti" : "Sukurti"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)}>
              Atšaukti redagavimą
            </button>
          )}
        </div>

        {msg && <p className="msg">{msg}</p>}
      </form>

      <hr style={{ margin: "16px 0", borderColor: "rgba(255,255,255,0.06)" }} />

      <h4>Visi įrašai</h4>
      <div className="grid">
        {equipment.map((e) => (
          <div key={e.id} className="equip">
            <h4>{e.name}</h4>
            <p>{e.desc}</p>
            <p>
              Statusas: <span className={`badge ${e.status}`}>{e.status}</span>
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={() => setEditing(e)}>✏ Redaguoti</button>
              <button className="danger" onClick={() => handleDelete(e.id)}>
                🗑 Pašalinti
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
