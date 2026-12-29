{
const { $, esc, date, plural, list, colour } = USOL;
const SETS = USOL.SETS.filter(s => !s.old); // the charts cover 2022 to 2025
const ALL = SETS.flatMap(s => s.tracks.map(t => ({ ...t, set: s })));
const CLEAR = ALL.filter(t => t.clear); // names that were clear on air, or verified since
const name = t => [t.artist || "Artist not caught", t.title || "title not given"].join(", ");

function count(tracks, keys) {
  const m = new Map();
  for (const t of tracks) for (const [k, sub, key] of keys(t)) {
    const id = key || k.toLowerCase(); if (!m.has(id)) m.set(id, { name: k, sub, plays: [] });
    m.get(id).plays.push(t);
  }
  return [...m.values()].sort((a, b) => b.plays.length - a.plays.length || a.name.localeCompare(b.name));
}
// One row per entry: a sleeve or spine for every play. Opening a row lists the plays.
const groups = {};
function rows(id, data, kind, limit = data.length) {
  const max = data[0].plays.length; groups[id] = data;
  const bar = p => kind === "sleeves"
    ? `<span class="sleeves" style="--f:${p.length / max};--m:${p.length * 66}px">${p.map(t => `<span style="--c:${colour(t.set)}">${t.set.cover ? `<img src="${esc(t.set.cover.src)}" alt="" loading="lazy" width="500" height="500">` : ""}</span>`).join("")}</span>`
    : `<span class="spines" style="--f:${p.length / max}">${p.map(t => `<i style="--c:${colour(t.set)}"></i>`).join("")}</span>`;
  $(id).innerHTML = data.map((r, i) => `<details class="row" data-g="${id}" data-i="${i}"${i >= limit ? " hidden" : ""}><summary><span class="n"><b>${esc(r.name)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span><span class="v">${bar(r.plays)}${r.plays.length}</span></summary>
    <ul>${r.plays.map(t => `<li><a href="index.html#set-${t.set.id}">${date(t.set.id)}</a><span>${esc(name(t))}</span></li>`).join("")}</ul></details>`).join("") + (limit < data.length ? `<button class="btn dark show">Show all ${data.length}</button>` : "");
  const more = $(id).querySelector(".show");
  if (more) more.onclick = () => { $(id).querySelectorAll("[hidden]").forEach(x => { x.hidden = false; }); $(id).children[limit].querySelector("summary").focus(); more.remove(); };
}
// Cut the list between scores where possible, so ties aren't split.
const cut = (d, want) => { const n = [...new Set(d.map(r => r.plays.length))].map(v => d.filter(r => r.plays.length >= v).length).filter(n => n <= want).at(-1) || 0; return n >= want / 2 ? n : Math.min(want, d.length); };
const top = d => d.filter(r => r.plays.length === d[0].plays.length);
const names = d => list(top(d).map(r => r.name)), best = d => d[0].plays.length, tie = d => top(d).length > 1;

if ($("artists")) {
  const A = count(CLEAR, t => t.acts.map(a => [a])).filter(r => r.plays.length > 1);
  const T = count(CLEAR.filter(t => t.song), t => [[t.title, t.acts.join(", "), t.song]]).filter(r => r.plays.length > 1);
  $("lede").textContent = `${names(A)} turned up most, with ${best(A)} tracks${tie(A) ? " each" : ""}. Each sleeve is a set one was played on. Press a row to see them all.`;
  $("tracks-note").textContent = `${names(T)} ${tie(T) ? "were" : "was"} named ${best(T)} times${tie(T) ? " each" : ""}. ${plural(ALL.length - CLEAR.length, "track")} with doubtful names ${ALL.length - CLEAR.length === 1 ? "is" : "are"} left out of both lists.`;
  rows("artists", A, "sleeves", cut(A, 20)); rows("tracks", T, "sleeves", cut(T, 12));
}
if ($("labels")) {
  const tagged = ALL.filter(t => t.label), L = count(tagged, t => [[t.label]]), many = L.filter(r => r.plays.length > 1), one = L.filter(r => r.plays.length === 1);
  $("lede").textContent = `${names(L)} ${tie(L) ? "lead" : "leads"} with ${best(L)}. The hosts named a label for ${tagged.length} of ${ALL.length.toLocaleString("en-AU")} tracks, so this shows who got a mention, not everything they played.`;
  rows("labels", many, "sleeves", cut(many, 20));
  $("once-note").textContent = `${plural(one.length, "more label")}, mentioned a single time. Press one to open the set.`;
  $("once").innerHTML = one.map(r => `<a href="index.html#set-${r.plays[0].set.id}" title="${esc(name(r.plays[0]))}">${esc(r.name)}</a>`).join(", ");
}
if ($("genres")) {
  // genre[0] is the specific style. genre[1], its family, only organises tools/genres.json.
  const G = CLEAR.filter(t => t.genre.length), S = count(G, t => [[t.genre[0]]]), next = S.slice(top(S).length);
  $("lede").textContent = `${names(S)} ${tie(S) ? "come" : "comes"} first with ${best(S)} tracks${tie(S) ? " each" : ""}, then ${list(top(next).map(r => /^[A-Z][a-z]/.test(r.name) ? r.name[0].toLowerCase() + r.name.slice(1) : r.name))} with ${best(next)}${tie(next) ? " each" : ""}. Every spine is one track, coloured by the set it was played on.`;
  $("genres-note").textContent = `Genres are this site’s own tags, by artist. The hosts didn’t give them. They cover ${G.length} of ${ALL.length.toLocaleString("en-AU")} tracks.`;
  rows("genres", S, "spines", cut(S, 20));
}
// The show began in 1991, so say plainly how much of it these counts cover.
$("span").textContent = `So far the archive holds ${plural(SETS.length, "set")}, from ${date(SETS[0].id)} to ${date(SETS.at(-1).id)}. Nothing earlier is counted.`;
const tip = $("tip");
document.addEventListener("pointermove", e => {
  const bar = e.pointerType === "mouse" && e.target.closest(".sleeves,.spines"), cell = bar && [...bar.children].find(c => c.contains(e.target));
  if (!cell) { tip.hidden = true; return; }
  const d = bar.closest(".row"), t = groups[d.dataset.g][d.dataset.i].plays[[...bar.children].indexOf(cell)];
  tip.textContent = `${date(t.set.id)}: ${name(t)}`; tip.hidden = false;
  tip.style.left = `${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10)}px`; tip.style.top = `${e.clientY + 18}px`;
});
}
