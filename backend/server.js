import express from "express";
import cors from "cors";

const app = express();
const allowedOrigins = [
  "http://localhost:5173",
  "https://vsc-egzaminas.onrender.com",
];
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

let equipment = [
  {
    id: "eq1",
    name: "Canon EOS R",
    status: "published",
    desc: "Full-frame kamera",
  },
  {
    id: "eq2",
    name: "DJI Mavic 3",
    status: "published",
    desc: "Dronas filmavimui",
  },
  {
    id: "eq3",
    name: "Blackmagic Pocket",
    status: "draft",
    desc: "Kino kamera",
  },
];

let reservations = [];

const USERS = [
  { id: "u1", email: "admin@example.com", role: "admin" },
  { id: "u2", email: "user@example.com", role: "user" },
];

app.post("/api/auth/login", (req, res) => {
  const { email } = req.body || {};
  const user = USERS.find((u) => u.email === email);
  if (!user) return res.status(401).json({ message: "User not found" });
  const token = `token-${user.id}-${user.role}`;
  res.json({ token, user });
});

function parseAuth(req, _res, next) {
  const auth = req.header("Authorization") || "";
  const parts = auth.replace("Bearer ", "").split("-");
  req.user = { id: parts[1] || null, role: parts[2] || "guest" };
  next();
}
app.use(parseAuth);

// --- Equipment ---
app.get("/api/equipment", (_req, res) => {
  res.json(equipment.filter((e) => e.status === "published"));
});

app.get("/api/equipment/all", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  res.json(equipment);
});

app.post("/api/equipment", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  const { name, desc = "", status = "draft" } = req.body || {};
  if (!name) return res.status(400).json({ message: "Name is required" });
  const id = `eq${Date.now()}`;
  const item = { id, name, desc, status };
  equipment.push(item);
  res.status(201).json(item);
});

app.patch("/api/equipment/:id", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  const item = equipment.find((e) => e.id === req.params.id);
  if (!item) return res.status(404).json({ message: "Not found" });
  const { name, desc, status } = req.body || {};
  if (name !== undefined) item.name = name;
  if (desc !== undefined) item.desc = desc;
  if (status !== undefined) item.status = status;
  res.json(item);
});

app.delete("/api/equipment/:id", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  const before = equipment.length;
  equipment = equipment.filter((e) => e.id !== req.params.id);
  if (equipment.length === before)
    return res.status(404).json({ message: "Not found" });
  reservations = reservations.filter((r) => r.equipmentId !== req.params.id);
  res.json({ ok: true });
});

// --- Reservations ---
function overlaps(aStart, aEnd, bStart, bEnd) {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd);
}

app.get("/api/reservations/mine", (req, res) => {
  if (!req.user.id) return res.status(401).json({ message: "Unauthorized" });
  res.json(reservations.filter((r) => r.userId === req.user.id));
});

app.get("/api/reservations", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  res.json(reservations);
});

app.post("/api/reservations", (req, res) => {
  if (!req.user.id) return res.status(401).json({ message: "Unauthorized" });
  const { equipmentId, start, end } = req.body || {};
  if (!equipmentId || !start || !end)
    return res.status(400).json({ message: "Missing fields" });
  if (new Date(start) < new Date())
    return res.status(400).json({ message: "Negalima rezervuoti praeitin." });
  if (new Date(end) <= new Date(start))
    return res
      .status(400)
      .json({ message: "Pabaiga turi būti vėliau nei pradžia." });

  const sameEq = reservations.filter(
    (r) =>
      r.equipmentId === equipmentId &&
      ["confirmed", "in_progress", "pending"].includes(r.status)
  );
  const clash = sameEq.some((r) => overlaps(start, end, r.start, r.end));
  if (clash)
    return res.status(400).json({ message: "Laikas užimtas šiai įrangai." });

  const reservation = {
    id: `res${Date.now()}`,
    equipmentId,
    start,
    end,
    userId: req.user.id,
    status: "pending",
  };
  reservations.push(reservation);
  res.status(201).json(reservation);
});

app.patch("/api/reservations/:id/status", (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Forbidden" });
  const r = reservations.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ message: "Not found" });
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ message: "Missing status" });
  r.status = status;
  res.json(r);
});

app.patch("/api/reservations/:id", (req, res) => {
  const r = reservations.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ message: "Not found" });
  if (req.user.id !== r.userId)
    return res.status(403).json({ message: "Forbidden" });
  const { start, end } = req.body || {};
  if (!start || !end)
    return res.status(400).json({ message: "Missing fields" });
  if (new Date(start) < new Date())
    return res.status(400).json({ message: "Negalima keisti į praeitį." });
  if (new Date(end) <= new Date(start))
    return res
      .status(400)
      .json({ message: "Pabaiga turi būti vėliau nei pradžia." });
  const sameEq = reservations.filter(
    (x) =>
      x.equipmentId === r.equipmentId &&
      x.id !== r.id &&
      ["confirmed", "in_progress", "pending"].includes(x.status)
  );
  const clash = sameEq.some((x) => overlaps(start, end, x.start, x.end));
  if (clash) return res.status(400).json({ message: "Laikas užimtas." });
  r.start = start;
  r.end = end;
  r.status = "pending";
  res.json(r);
});

app.delete("/api/reservations/:id", (req, res) => {
  const idx = reservations.findIndex((x) => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: "Not found" });
  const r = reservations[idx];
  if (req.user.role !== "admin" && req.user.id !== r.userId) {
    return res.status(403).json({ message: "Forbidden" });
  }
  reservations.splice(idx, 1);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`✅ Backend veikia: http://localhost:${PORT}`)
);
