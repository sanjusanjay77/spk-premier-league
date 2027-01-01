/* Loaded after script.js: upgrades the renderers without touching the data code. */
const spkPhoto = n => playerPhotos[n] || "";
function spkByDate(date) {
  const t = {};
  players.filter(p => String(p.date).trim() === date).forEach(p => {
    const r = t[p.name] ||= { name: p.name, runs: 0, wickets: 0, fours: 0, sixes: 0, catches: 0 };
    ["runs", "wickets", "fours", "sixes", "catches"].forEach(k => r[k] += num(p[k]));
    r.points = getPointsBreakdown(r).total;
  });
  return Object.values(t);
}

const spkTrophy = updateTrophyCabinet;
updateTrophyCabinet = function () {
  spkTrophy();
  const body = document.getElementById("trophyTableBody");
  if (!body) return;
  const wrap = body.closest(".tt-wrap");
  let cab = document.getElementById("cabinet");
  if (!cab) { wrap.insertAdjacentHTML("beforebegin", '<div id="cabinet"></div>'); cab = document.getElementById("cabinet"); wrap.hidden = true; }
  const rows = [...body.rows].map(r => ({ name: r.querySelector(".tt-name>span").firstChild.textContent,
    v: [...r.querySelectorAll("[data-count]")].map(e => +e.dataset.count) })).sort((a, b) => b.v[3] - a.v[3]);
  cab.innerHTML = spkDefs + rows.map(p => `<div class="case ${p.v[3] && p.v[3] === rows[0].v[3] ? "champ" : ""}">
    <div class="plate"><img src="${spkPhoto(p.name)}" alt=""><span>${escapeHTML(p.name)}</span><b>${p.v[3]} total</b></div>
    <div class="stands">${["Orange Cap", "Purple Cap", "Sixer King"].map((l, i) =>
      `<figure tabindex="0" class="${p.v[i] ? "" : "none"}">${spkCup(i)}<figcaption><strong>${p.v[i]}</strong>${l}</figcaption></figure>`).join("")}</div></div>`).join("");
};

const spkGrad = (id, a, b, c) => `<linearGradient id="${id}" x1="0" x2="1"><stop stop-color="${c}"/><stop offset=".3" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const spkDefs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${spkGrad("tO", "#fff0d6", "#ff8a1f", "#7a3200")}${spkGrad("tP", "#f3e6ff", "#9b4dff", "#36106b")}${spkGrad("tG", "#fffbe0", "#e8b923", "#6e4b00")}</defs></svg>`;
function spkCup(i) {
  const art = [
    // Orange: two-handled championship chalice
    `<path fill="none" stroke="url(#tO)" stroke-width="5" d="M27 28C4 22 8 60 39 62M73 28c23-6 19 32-12 34"/><path fill="url(#tO)" d="M24 20h52c0 32-8 46-22 50l1 20q2 8 12 10H33q10-2 12-10l1-20C32 66 24 52 24 20z"/><ellipse cx="50" cy="20" rx="26" ry="5" fill="#5a2500" stroke="url(#tO)" stroke-width="3"/>`,
    // Purple: cricket ball held on a twisted column
    `<path fill="url(#tP)" d="M36 100c20-22-8-36 8-56h12c-16 20 20 34 8 56z"/><path fill="url(#tP)" d="M30 42q20 14 40 0l-8 14H38z"/><circle cx="50" cy="27" r="21" fill="url(#tP)"/><path fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2" d="M38 10q14 17 0 34M45 7q14 20 0 40"/>`,
    // Gold: bat striking a ball into the stars
    `<g transform="rotate(32 50 60)"><rect x="46" y="8" width="8" height="30" rx="3" fill="url(#tG)"/><path fill="url(#tG)" d="M40 36h20l2 60q-12 8-24 0z"/></g><circle cx="27" cy="31" r="11" fill="url(#tG)"/><path fill="#fff3b0" d="M18 3l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>`
  ][i];
  return `<svg viewBox="0 0 100 132" aria-hidden="true">${art}<path fill="#23150c" d="M30 100h40l5 26H25z"/><rect x="36" y="107" width="28" height="11" rx="2" fill="url(#tG)"/></svg>`;
}

const spkCaps = generateCapHolders;
generateCapHolders = function () {
  spkCaps();
  if (!players.length) return;
  const rows = spkByDate(String(players[players.length - 1].date).trim());
  [["orange", "runs"], ["purple", "wickets"]].forEach(([c, k]) => {
    const card = document.querySelector(".capx." + c);
    const sorted = [...rows].sort((a, b) => b[k] - a[k]);
    const next = sorted.find(r => r[k] < sorted[0][k]);
    let el = card.querySelector(".cap-chase");
    if (!el) { card.insertAdjacentHTML("beforeend", '<div class="cap-chase"></div>'); el = card.lastElementChild; }
    el.innerHTML = next ? `${escapeHTML(next.name)} is ${sorted[0][k] - next[k]} ${k} behind<div class="wr-bar" style="--p:${next[k] / sorted[0][k] * 100}"><i></i></div>` : "Level at the top";
    card.onpointermove = e => { const b = card.getBoundingClientRect();
      card.style.transform = `perspective(700px) rotateY(${((e.clientX - b.left) / b.width - .5) * 10}deg) rotateX(${(.5 - (e.clientY - b.top) / b.height) * 10}deg)`; };
    card.onpointerleave = () => card.style.transform = "";
  });
};

/* Tap or press Enter on a trophy: it spins and throws stars. */
function spkCelebrate(f) {
  if (f.classList.contains("none") || f.classList.contains("spin")) return;
  f.classList.add("spin");
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("i"), a = i * Math.PI / 6;
    s.className = "burst"; s.textContent = "★";
    s.style.setProperty("--x", Math.cos(a) * 60 + "px"); s.style.setProperty("--y", Math.sin(a) * 60 + "px");
    f.appendChild(s); setTimeout(() => s.remove(), 900);
  }
  setTimeout(() => f.classList.remove("spin"), 900);
}
const spkTap = ev => { const f = ev.target.closest("#cabinet figure"); if (f && (ev.type === "click" || ev.key === "Enter")) spkCelebrate(f); };
document.addEventListener("click", spkTap);
document.addEventListener("keydown", spkTap);
