const $ = (s) => document.querySelector(s);
let movies = [], activeFilter = "All";
$("#yearNow").textContent = new Date().getFullYear();

async function loadMovies() {
  try {
    const res = await fetch("/api/movies");
    movies = await res.json();
    renderMovies();
    renderAdminMovies();
  } catch {
    $("#movieGrid").innerHTML = '<p class="empty">Could not load movies. Please refresh the page.</p>';
  }
}
function renderMovies() {
  const q = $("#search").value.trim().toLowerCase();
  const list = movies.filter(m => (activeFilter === "All" || m.genre.toLowerCase() === activeFilter.toLowerCase()) &&
    (m.title.toLowerCase().includes(q) || (m.description || "").toLowerCase().includes(q)));
  $("#movieGrid").innerHTML = list.length ? list.map(m => `
    <article class="movie-card" data-id="${m.id}">
      <div class="poster">${m.posterUrl ? `<img src="${m.posterUrl}" alt="">` : `<div class="poster-placeholder">${escapeHtml(m.title)}</div>`}</div>
      <h3>${escapeHtml(m.title)}</h3><div class="movie-meta">${escapeHtml(m.year || "Movie")} · ${escapeHtml(m.genre)}</div>
    </article>`).join("") : '<p class="empty">No movies found yet. Check back soon.</p>';
  document.querySelectorAll(".movie-card").forEach(card => card.addEventListener("click", () => playMovie(card.dataset.id)));
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function playMovie(id) {
  const m = movies.find(x => x.id === id); if (!m) return;
  $("#playerTitle").textContent = m.title;
  $("#playerMeta").textContent = `${m.year || ""} · ${m.genre}`;
  $("#playerDescription").textContent = m.description || "";
  $("#videoPlayer").src = m.videoUrl;
  $("#playerModal").classList.remove("hidden");
}
function closeModal(id) {
  $( "#" + id).classList.add("hidden");
  if (id === "playerModal") { $("#videoPlayer").pause(); $("#videoPlayer").removeAttribute("src"); $("#videoPlayer").load(); }
}
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => closeModal(b.dataset.close)));
document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) closeModal(m.id); }));
$("#browseBtn").addEventListener("click", () => $("#catalog").scrollIntoView({behavior:"smooth"}));
$("#search").addEventListener("input", renderMovies);
$("#filters").addEventListener("click", e => {
  const b = e.target.closest("[data-filter]"); if (!b) return;
  activeFilter = b.dataset.filter;
  document.querySelectorAll(".filter").forEach(x => x.classList.toggle("active", x === b));
  renderMovies();
});
$("#adminOpen").addEventListener("click", async () => {
  $("#adminModal").classList.remove("hidden");
  const r = await fetch("/api/admin/status"); const s = await r.json();
  showDashboard(s.isAdmin);
});
function showDashboard(loggedIn) {
  $("#loginView").classList.toggle("hidden", loggedIn);
  $("#dashboardView").classList.toggle("hidden", !loggedIn);
  if (loggedIn) renderAdminMovies();
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("#loginMessage").textContent = "";
  const r = await fetch("/api/admin/login", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("#adminPassword").value})});
  const d = await r.json();
  if (!r.ok) { $("#loginMessage").textContent = d.error || "Login failed"; return; }
  $("#adminPassword").value = ""; showDashboard(true);
});
$("#logoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", {method:"POST"}); showDashboard(false);
});
$("#uploadForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#uploadMessage"); msg.textContent = "Uploading…";
  const data = new FormData(e.target);
  try {
    const r = await fetch("/api/admin/movies", {method:"POST",body:data});
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Upload failed");
    msg.textContent = "Movie uploaded successfully.";
    e.target.reset(); await loadMovies();
  } catch (err) { msg.textContent = err.message; }
});
function renderAdminMovies() {
  if (!$("#adminMovieList")) return;
  $("#adminMovieList").innerHTML = movies.length ? movies.map(m => `<div class="admin-row"><span>${escapeHtml(m.title)} · ${escapeHtml(m.genre)}</span><button class="delete-btn" data-delete="${m.id}">Delete</button></div>`).join("") : '<p class="movie-meta">No uploads yet.</p>';
  document.querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", async () => {
    if (!confirm("Delete this movie?")) return;
    const r = await fetch("/api/admin/movies/" + encodeURIComponent(b.dataset.delete), {method:"DELETE"});
    if (r.ok) await loadMovies(); else alert("Could not delete movie.");
  }));
}
loadMovies();