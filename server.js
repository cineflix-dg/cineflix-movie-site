const express = require("express");
const session = require("express-session");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads");
const DB_FILE = path.join(DATA_DIR, "movies.json");

for (const dir of [DATA_DIR, UPLOAD_DIR]) fs.mkdirSync(dir, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

app.use(express.json({ limit: "1mb" }));
app.use(session({
  name: "movie_site_session",
  secret: process.env.SESSION_SECRET || "development-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false }));
app.use(express.static(path.join(__dirname, "public")));

function readMovies() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch { return []; }
}
function writeMovies(movies) {
  fs.writeFileSync(DB_FILE, JSON.stringify(movies, null, 2));
}
function adminOnly(req, res, next) {
  if (!req.session.isAdmin) return res.status(401).json({ error: "Admin login required" });
  next();
}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    const allowed = file.fieldname === "video"
      ? ["video/mp4", "video/webm", "video/ogg"]
      : ["image/jpeg", "image/png", "image/webp"];
    cb(allowed.includes(file.mimetype) ? null : new Error("Unsupported file type"), allowed.includes(file.mimetype));
  }
});

app.get("/api/movies", (_req, res) => {
  res.json(readMovies().sort((a, b) => b.createdAt - a.createdAt));
});
app.post("/api/admin/login", (req, res) => {
  if (!req.body || req.body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: "Password did not match" });
  req.session.isAdmin = true;
  res.json({ ok: true });
});
app.post("/api/admin/logout", adminOnly, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.get("/api/admin/status", (req, res) => res.json({ isAdmin: !!req.session.isAdmin }));
app.post("/api/admin/movies", adminOnly, upload.fields([{ name: "video", maxCount: 1 }, { name: "poster", maxCount: 1 }]), (req, res) => {
  const { title, year, genre, description } = req.body;
  if (!title || !req.files?.video?.[0]) return res.status(400).json({ error: "Movie title and video are required" });
  const movie = {
    id: Date.now().toString(),
    title: String(title).slice(0, 120),
    year: String(year || "").slice(0, 10),
    genre: String(genre || "Movie").slice(0, 60),
    description: String(description || "").slice(0, 1000),
    videoUrl: "/uploads/" + req.files.video[0].filename,
    posterUrl: req.files.poster?.[0] ? "/uploads/" + req.files.poster[0].filename : "",
    createdAt: Date.now()
  };
  const movies = readMovies();
  movies.push(movie);
  writeMovies(movies);
  res.json(movie);
});
app.delete("/api/admin/movies/:id", adminOnly, (req, res) => {
  const movies = readMovies();
  const movie = movies.find(m => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: "Movie not found" });
  for (const url of [movie.videoUrl, movie.posterUrl]) {
    if (url) {
      const filename = path.basename(url);
      const full = path.join(UPLOAD_DIR, filename);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }
  }
  writeMovies(movies.filter(m => m.id !== req.params.id));
  res.json({ ok: true });
});
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(400).json({ error: err.message || "Request failed" });
});
app.listen(PORT, () => console.log(`Movie site running at http://localhost:${PORT}`));
