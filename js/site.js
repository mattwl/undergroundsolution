// Shared by every page: small helpers and the player.
const USOL = (() => {
  const SETS = window.USOL_SETS, AUDIO = window.USOL_AUDIO || {};
  const byId = Object.fromEntries(SETS.map(s => [s.id, s]));
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  // A set goes by its date. Some older shows have a title instead.
  const date = id => { if (byId[id]?.title) return byId[id].title; const [y, m, d] = id.split("-").map(Number); return `${d} ${MON[m - 1]} ${y}`; };
  const plural = (n, w) => `${n.toLocaleString("en-AU")} ${w}${n === 1 ? "" : "s"}`;
  const list = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;
  const SHORT = { ben: "Ben T", stinga: "Ben S" }; // two Bens hosted the show
  const first = p => SHORT[p.id] || (p.id ? p.name.split(" ")[0] : p.name); // the crew go by first names
  const hosts = s => s.people.filter(p => p.role === "host"), guests = s => s.people.filter(p => p.role !== "host");
  const crew = s => hosts(s).length ? list(hosts(s).map(first)) : "Host not named";
  const clock = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const icon = on => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${on ? "M4 2.500h4.500v15H4zM11.5 2.500H16v15h-4.500z" : "M5 2.500v15l12-7.500z"}"/></svg>`;
  // Spine colour, with whichever ink reads better on it.
  const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const colour = s => s.cover?.spine || "#a9b6b0";
  const inkOn = h => (lum(h) + .05) / .061 > 1.05 / (lum(h) + .05) ? "#17201c" : "#fff";
  const audioUrl = s => AUDIO.files?.[s.id] || (AUDIO.base ? AUDIO.base.replace(/\/?$/, "/") + s.file : "");
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

  $("player").innerHTML = `<div class="w"><button class="pp" id="p-play"></button>
    <div class="pt"><b id="p-title"></b><span id="p-sub"></span></div>
    <a class="btn" id="p-list">Tracklist</a>
    <button class="sk" id="p-back" aria-label="Back 30 seconds">−30</button><button class="sk" id="p-fwd" aria-label="Forward 30 seconds">+30</button>
    <div class="seek"><span id="p-now"></span><input id="p-seek" type="range" min="0" value="0" step="1" aria-label="Position in the set"><span id="p-len"></span></div>
    <audio id="audio" preload="none"></audio></div>`;
  const audio = $("audio"), listeners = [];
  // Go back to a set they were part-way through, or one picked on this visit. Otherwise start anywhere.
  const visit = { get() { try { return sessionStorage.getItem("usol-pick"); } catch { return null; } }, set(id) { try { sessionStorage.setItem("usol-pick", id); } catch {} } };
  const any = a => a[Math.floor(Math.random() * a.length)], half = byId[store.get("usol-set")];
  const known = half && audioUrl(half) && +store.get("usol-pos") > 0 ? half : byId[visit.get()];
  let cur = known || any(SETS.filter(s => s.cover)), pending = 0, message = "", saved = 0;
  const length = () => Number.isFinite(audio.duration) ? audio.duration : cur.duration;
  const position = () => audio.readyState && !pending ? audio.currentTime : pending;

  function load(s, at = 0, start) {
    audio.pause();
    if (!start) visit.set(s.id);
    cur = s; message = ""; pending = at;
    const url = audioUrl(s);
    if (url) audio.src = url; else { audio.removeAttribute("src"); audio.load(); }
    store.set("usol-set", s.id); store.set("usol-pos", at);
    if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({
      title: date(s.id), artist: "Underground Solution", album: "RTRFM 92.1", artwork: s.cover ? [{ src: new URL(s.cover.src, location.href).href, sizes: "500x500", type: "image/jpeg" }] : [] });
    draw();
  }
  function play(s = cur, at = null) {
    if (s !== cur) load(s, at ?? 0);
    if (!audioUrl(s)) { message = "No MP3 linked yet"; if (at !== null) pending = at; return draw(); }
    if (at !== null) seek(at);
    audio.play().catch(e => { if (e.name !== "AbortError") { message ||= "The audio for this set isn’t up yet"; draw(); } });
  }
  const toggle = (s = cur) => s === cur && !audio.paused ? audio.pause() : play(s);
  function seek(t) {
    t = Math.min(Math.max(0, t), length());
    if (audio.readyState) { audio.currentTime = t; pending = 0; } else pending = t;
    draw();
  }
  function draw() {
    const t = position(), len = length(), on = !audio.paused, b = cur.breaks.findLast(b => b.t <= t + 1);
    if ($("p-play").dataset.on !== String(on)) { $("p-play").dataset.on = on; $("p-play").innerHTML = icon(on); $("p-play").setAttribute("aria-label", on ? "Pause" : "Play"); }
    $("p-title").textContent = date(cur.id);
    $("p-sub").textContent = message || (b && t ? list(b.tracks.slice(0, 2).map(x => x.artist || x.title || "Unnamed")) : crew(cur));
    $("p-list").href = `index.html#set-${cur.id}`;
    $("p-now").textContent = clock(t); $("p-len").textContent = clock(len);
    $("p-seek").max = Math.floor(len); $("p-seek").value = t; $("p-seek").style.setProperty("--p", `${t / len * 100}%`);
    $("p-seek").setAttribute("aria-valuetext", clock(t));
    listeners.forEach(f => f());
  }
  // Tracks named within two minutes of each other belong to one talk break.
  for (const s of SETS) {
    s.breaks = [];
    for (const t of s.tracks) {
      const b = s.breaks.at(-1);
      if (b && t.t - b.end <= 120) { b.tracks.push(t); b.end = t.t; } else s.breaks.push({ t: t.t, end: t.t, tracks: [t] });
    }
  }
  $("p-play").onclick = () => toggle();
  $("p-back").onclick = () => seek(position() - 30); $("p-fwd").onclick = () => seek(position() + 30);
  $("p-seek").oninput = e => seek(+e.target.value);
  audio.addEventListener("loadedmetadata", () => { if (pending) { audio.currentTime = pending; pending = 0; } draw(); });
  audio.addEventListener("timeupdate", () => { if (Math.abs(audio.currentTime - saved) > 3) store.set("usol-pos", saved = audio.currentTime); });
  for (const e of ["timeupdate", "play", "pause", "ended", "seeked"]) audio.addEventListener(e, draw);
  audio.addEventListener("error", () => { if (audio.getAttribute("src")) { message = "The audio for this set isn’t up yet"; draw(); } });
  if ("mediaSession" in navigator) for (const [a, f] of [["play", () => play()], ["pause", () => audio.pause()], ["seekbackward", () => seek(position() - 30)], ["seekforward", () => seek(position() + 30)]]) try { navigator.mediaSession.setActionHandler(a, f); } catch {}
  // Carry playback across pages: remember that it was playing, and pick it up again where the browser allows.
  addEventListener("pagehide", () => { store.set("usol-on", audio.paused ? "" : "1"); if (audioUrl(cur)) store.set("usol-pos", position()); });
  const resume = store.get("usol-on"), at = audioUrl(cur) ? +store.get("usol-pos") || 0 : 0;
  load(cur, at, true);
  if (resume && audioUrl(cur)) audio.play().catch(() => {});

  return { SETS, byId, any, fresh: !known, $, esc, date, plural, list, first, hosts, guests, crew, clock, icon, colour, inkOn, audioUrl, load, play, toggle,
    onChange: f => { listeners.push(f); f(); }, get cur() { return cur; }, get playing() { return !audio.paused; }, get at() { return position(); } };
})();
