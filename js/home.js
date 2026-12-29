{
const { SETS, byId, $, esc, date, plural, list, first, hosts, guests, crew, clock, icon, colour, inkOn, audioUrl } = USOL;
// DJ name, bio, source numbers from the page, links to where the bio came from.
const CREW = {
  stinga: ["the founder", "Started the show in 1991, pioneered this sound on Perth radio, and sold the records too, at his shop, Purveyor. The crew who followed call him a “legend of the Perth scene”, and the one who introduced them to the music.",
    [2, 6, 9], []],
  simon: ["Spesh", "The builder. Made RTRFM’s old website and the playlist system that let listeners go back and find a song. On air, roams from jazz to dub to UK bass.",
    [], [["Scenestr", "https://scenestr.com.au/music/celebrating-rtrfm-s-40th-anniversary-interview-with-eskimo-joe-s-stu-macleod"]]],
  josh: ["Amphibia", "Got hooked in the early days of dubstep, “the fresh kind”, and the love only grew. A few guest slots on RTRFM led to a regular spot, sharing music on air or behind a mixer.",
    [], [["RTRFM", "https://rtrfm.com.au/presenters/forward-sound/"]]],
  luke: ["Hax", "The long-hauler. Fell for the underground young, as the sound of London’s Summer of Love reached Perth, then steadied the ship when a new generation took over the show. With the show turning 30: “We’re still here to fight the battle.”",
    [5], []],
  colin: ["Co Co", "Raised in Scotland on soul, funk and hip-hop, then hooked on house after moving to Edinburgh in the early 90s. House, techno or disco, if Colin loves it, there’s “soul in there somewhere”.",
    [], [["RTRFM", "https://rtrfm.com.au/presenters/colin-morrison/"]]],
  ben: ["", "“Dancer, digger, disc-jockey”, and for more than twenty years one of the people who made Perth’s dancefloors happen: the MOVE parties, Freedom Time festival, and the Interzone, Planet X and System collectives.",
    [], [["SoundCloud", "https://soundcloud.com/bentaaffe"], ["RTRFM", "https://rtrfm.com.au/presenters/ben-taaffe/"]]],
  lia: ["", "A classical pianist turned electronic musician and sound artist, making ambient music for records, theatre and installations. One mix series described it as “a delicate attempt to slow down time”.",
    [], [["WA Museum", "https://visit.museum.wa.gov.au/boolabardip/sun-returns-lia-t-stina"], ["Fake Rolex", "https://soundcloud.com/fkrlx/fr106-lia-t-perth-aus"]]],
  meg: ["Curlisu", "Moved from Sydney in 2016, and the Radiothon party was one of the first gigs. “From then on I was hooked.” DJs, runs the local collective TriplOcate, and loves nothing more than hearing what friends are digging.",
    [], [["RTRFM", "https://rtrfm.com.au/presenters/meg-scheffers/"]]],
};
const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
for (const s of SETS) s.key = fold([date(s.id), s.year || "", ...s.people.map(p => p.name), ...s.tracks.flatMap(t => [t.artist, t.title, t.extra])].join(" "));
const crewList = Object.keys(CREW).map(id => ({ id, name: SETS.flatMap(s => s.people).find(p => p.id === id)?.name, n: SETS.filter(s => s.people.some(p => p.id === id)).length })).filter(c => c.n).sort((a, b) => b.n - a.n);

/* the shelf */
const year = s => s.year || s.id.slice(0, 4);
const tabOf = s => /^199/.test(year(s)) ? "1990s" : year(s); // the 90s share one marker, so their spines carry the year
const spineText = s => tabOf(s) === year(s) || date(s.id).includes(year(s)) ? date(s.id) : `${year(s)}, ${date(s.id)}`;
let open = USOL.cur, who = "", listed = false; // the tracklist opens with the first record someone picks
const box = $("chosen");
function shelf() {
  $("shelf").innerHTML = SETS.map((s, i) => {
    const y = tabOf(s), tab = !i || tabOf(SETS[i - 1]) !== y ? `<div class="year"><b>${y}</b></div>` : "", c = colour(s);
    return tab + (s === open
      ? `<div class="out" data-id="${s.id}"><button data-list aria-label="${esc(date(s.id))}, chosen. Show the tracklist">${s.cover ? `<img src="${esc(s.cover.src)}" alt="Sleeve for ${esc(s.cover.track)}" width="500" height="500">` : `<span class="blank">${esc(date(s.id))}</span>`}</button></div>`
      : `<div class="slot" data-id="${s.id}"><button class="spine" data-pick="${s.id}" aria-label="${esc(date(s.id))}, ${esc(crew(s))}" style="--c:${c};--k:${inkOn(c)};--tall:${88 + i * 7 % 5 * 2.6}%">${esc(spineText(s))}</button></div>`);
  }).join("") + `<div class="rest"></div>`;
  place(); filter();
}
// The chosen set opens under the shelf its record stands on.
function place() {
  box.remove();
  const foot = e => e.offsetTop + e.offsetHeight, out = $("shelf").querySelector(".out");
  [...$("shelf").children].filter(e => Math.abs(foot(e) - foot(out)) < 4).at(-1).after(box);
}
addEventListener("resize", place);
function filter() {
  const words = fold($("q").value.trim()).split(/\s+/).filter(Boolean), hit = s => (!who || s.people.some(p => p.id === who)) && words.every(w => s.key.includes(w));
  let n = 0;
  for (const e of $("shelf").querySelectorAll("[data-id]")) { const h = hit(byId[e.dataset.id]); n += h; e.classList.toggle("dim", !h); }
  $("found").textContent = who || words.length ? (n ? `${plural(n, "set")} ${n === 1 ? "stands" : "stand"} out on the shelf` : "No set matches. Try an artist, a track or a host’s first name.")
    : `${plural(SETS.length, "set")}, ${SETS[0].old ? year(SETS[0]) : date(SETS[0].id)} to ${date(SETS.at(-1).id)}. Pick a spine.`;
}
function pick(s, focus) {
  const was = focus && document.activeElement.closest(".slot")?.getBoundingClientRect().top;
  open = s;
  if (!USOL.playing && USOL.cur !== s) USOL.load(s);
  shelf(); chosen();
  if (!focus) return;
  const out = $("shelf").querySelector(".out"), top = () => out.getBoundingClientRect().top;
  out.querySelector("button").focus({ preventScroll: true });
  // Keep the record where it was clicked, then make room below it for the tracklist.
  if (Number.isFinite(was)) scrollBy({ top: top() - was, behavior: "instant" });
  const short = out.getBoundingClientRect().bottom + 460 - (innerHeight - $("player").offsetHeight);
  if (short > 0 && top() > 16) scrollBy({ top: Math.min(short, top() - 16) });
}

/* the chosen set */
const track = t => `<p><b>${esc(t.artist || "Unknown artist")}</b>${esc(t.title || "Unknown title")}${t.extra ? `<small>${esc(t.extra)}</small>` : ""}</p>`;
function chosen() {
  const s = open, url = audioUrl(s), g = guests(s);
  box.innerHTML = `<div class="facts"><div><h2 tabindex="-1" id="c-title">${esc(date(s.id))}</h2><p>${s.old && s.title ? `${esc(s.year)}. ` : ""}${hosts(s).length ? `Hosted by ${esc(crew(s))}` : "No host named on air"}${g.length ? `. With ${esc(list(g.map(p => p.name)))}` : ""}</p></div>
    <p>${s.cover ? `On the sleeve: <a href="${esc(s.cover.url)}">${esc(s.cover.track)}</a><br>` : ""}${plural(s.tracks.length, "track")} named on air</p>
    <div class="acts"><button class="btn go" id="c-play"></button><button class="btn" data-list aria-expanded="${listed}">${listed ? "Hide tracklist" : "Tracklist"}</button>${url ? `<a class="btn" href="${esc(url)}">${/\.m4a$/i.test(url) ? "M4A" : "MP3"}</a>` : ""}${s.mixcloud ? `<a class="btn" href="${esc(s.mixcloud)}">Mixcloud</a>` : ""}</div></div>
    ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
    ${listed ? `<div class="list">${s.breaks.map(b => `<div class="brk" data-t="${b.t}"><button data-at="${b.t}" aria-label="Play from ${clock(b.t)}">${clock(b.t)}</button><div>${b.tracks.map(track).join("")}</div></div>`).join("")}</div>
    <p class="hint">Press a time to jump to that part of the show.</p>` : ""}`;
  state();
}
function state() {
  const here = USOL.cur === open, b = $("c-play"); if (!b) return;
  const on = here && USOL.playing, text = on ? "Pause" : here && USOL.at ? "Keep playing" : "Play set";
  if (b.dataset.s !== text) { b.dataset.s = text; b.innerHTML = `${text} ${icon(on)}`; }
  let live = null;
  if (here && USOL.at) live = open.breaks.findLast(x => x.t <= USOL.at + 1);
  document.querySelectorAll(".brk").forEach(e => e.classList.toggle("live", !!live && +e.dataset.t === live.t));
}
function setHash() { history.replaceState(null, "", `#set-${open.id}`); }
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.pick) { listed = true; b.focus({ preventScroll: true }); pick(byId[b.dataset.pick], true); setHash(); }
  if ("list" in b.dataset) { listed = b.closest(".out") ? true : !listed; chosen(); setHash(); if (b.closest(".out")) show(); else $("chosen").querySelector("[data-list]").focus(); }
  if (b.id === "c-play") USOL.toggle(open);
  if (b.dataset.at) USOL.play(open, +b.dataset.at);
  if (b.dataset.who !== undefined) { who = b.dataset.who; $("chips").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.who === who)); filter(); if (!b.closest("#chips")) $("sets").scrollIntoView(); }
});
$("q").oninput = filter;
function show() { $("chosen").scrollIntoView(); $("c-title").focus({ preventScroll: true }); }
function route() {
  const s = location.hash.startsWith("#set-") && byId[location.hash.slice(5)];
  if (s) { listed = true; pick(s); show(); }
}
addEventListener("hashchange", route);
// The same link twice doesn't fire hashchange, so the player's button is handled here.
$("p-list").addEventListener("click", e => { e.preventDefault(); listed = true; pick(USOL.cur); setHash(); show(); });

/* listeners, crew, finale */
$("quotes").innerHTML = window.USOL_QUOTES.map(q => `<figure${q.big ? ' class="big"' : ""}><blockquote>${esc(q.text)}</blockquote><figcaption><b>${esc(q.who)}</b>, ${esc(q.when)}</figcaption></figure>`).join("");
$("chips").innerHTML = [{ id: "", name: "Everyone" }, ...crewList].map(c => `<button data-who="${c.id}" aria-pressed="${!c.id}">${esc(first(c))}</button>`).join("");
$("crew-note").textContent = `How many of these ${SETS.length} sets each of them is on.`;
// The founder leads, then the crew by number of sets.
$("people").innerHTML = [...crewList].sort((a, b) => (b.id === "stinga") - (a.id === "stinga")).map(c => { const [aka, bio, src, links] = CREW[c.id]; return `<li><strong>${c.n}</strong><div><h3>${esc(c.name)}${aka ? `<span>, ${esc(aka)}</span>` : ""}</h3><p>${esc(bio)} ${src.map(n => `<a class="ref" href="#s${n}" aria-label="Source ${n}">[${n}]</a>`).join(" ")}${links.map(([t, u]) => ` <a href="${u}">${t}</a>`).join("")}</p><button data-who="${c.id}">Show ${esc(first(c))}’s sets</button></div></li>`; }).join("");
$("finale").onclick = e => {
  $("sc").innerHTML = `<iframe title="The finalé on SoundCloud" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent("https://soundcloud.com/rtrfm-92-1/33-years-of-underground-solution-the-finale")}&color=%23e2311d&auto_play=true"></iframe>`;
  if (USOL.playing) USOL.toggle(); e.currentTarget.remove();
};
shelf();
if (USOL.fresh && !byId[location.hash.slice(5)]) {
  // Nothing picked yet: pull out a random record, from the shelves in view so its sleeve is seen.
  const slots = [...$("shelf").querySelectorAll("[data-id]")], end = innerHeight - $("player").offsetHeight - 120;
  const near = slots.filter((e, i) => i < 24 || e.getBoundingClientRect().top < end).map(e => byId[e.dataset.id]).filter(s => s.cover);
  open = USOL.any(near); USOL.load(open, 0, true); shelf();
}
chosen(); USOL.onChange(state); route();
}
