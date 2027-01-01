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

const spkGrad = (id, hi, mid, lo) => `<linearGradient id="${id}" x1="0" x2="1">${[[0, lo], [.14, mid], [.26, hi], [.34, mid], [.55, lo], [.72, mid], [.82, hi], [1, lo]].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const spkDefs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${spkGrad("tO", "#ffe3c4", "#c9742e", "#4a2005")}${spkGrad("tP", "#f1eaff", "#8f74c4", "#2a1b4a")}${spkGrad("tG", "#fff6c8", "#c9a032", "#4d3503")}</defs></svg>`;
function spkCup(i) {
  const m = `url(#${["tO", "tP", "tG"][i]})`;
  const bowl = ["M24 16H76C76 46 66 66 54 72H46C34 66 24 46 24 16Z", "M32 10H68C66 34 72 50 55 72H45C28 50 34 34 32 10Z", "M20 24H80C78 52 66 68 54 72H46C34 68 22 52 20 24Z"][i];
  const arms = ["M26 22C6 20 10 52 38 58M74 22C94 20 90 52 62 58", "M34 20C14 6 16 50 43 66M66 20C86 6 84 50 57 66", "M22 30C4 34 14 58 34 56M78 30C96 34 86 58 66 56"][i];
  const top = [16, 10, 24][i], half = [26, 18, 30][i];
  return `<svg viewBox="0 0 100 130" aria-hidden="true"><ellipse cx="50" cy="126" rx="34" ry="4" fill="#000" opacity=".6"/>
    <path d="${arms}" fill="none" stroke="${m}" stroke-width="4" stroke-linecap="round"/><path d="${bowl}" fill="${m}"/>
    <ellipse cx="50" cy="${top}" rx="${half}" ry="4" fill="#1d1208" stroke="${m}" stroke-width="2.5"/>
    <path fill="${m}" d="M45 71h10l-2 12q8 5 0 9l3 9q10 2 12 8H32q2-6 12-8l3-9q-8-4 0-9z"/>
    <path d="M${57 - half} ${top + 9}q1 22 10 36" fill="none" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>
    <path fill="#1c0f08" d="M30 108h40l4 18H26z"/><path fill="#fff" opacity=".12" d="M32 108h7l-4 18h-7z"/><rect x="38" y="113" width="24" height="8" fill="${m}"/></svg>`;
}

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
