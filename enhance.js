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

let spkWinSort = "rate", spkWinRange = 0;
generateWinPercentage = function () {
  const s = getSPKMatchWinSummary();
  const no = k => parseInt(k.split("||")[1].replace(/\D/g, ""), 10) || 0;
  const keys = [...s.matches.keys()].sort((a, b) => dateSortValue(a.split("||")[0]) - dateSortValue(b.split("||")[0]) || no(a) - no(b));
  const used = spkWinRange ? keys.slice(-spkWinRange) : keys;
  const list = [...s.appearances.keys()].map(name => {
    const mine = used.filter(k => s.matches.get(k).has(name));
    const w = mine.filter(k => s.winnerByMatch.get(k) === name).length, m = mine.length;
    return { name, w, m, rate: m ? w / m * 100 : 0, form: mine.slice(-6).map(k => s.winnerByMatch.get(k) === name) };
  }).sort((a, b) => b[spkWinSort] - a[spkWinSort] || b.rate - a.rate);
  const top = Math.max(0, ...list.map(p => p[spkWinSort]));
  const btn = (attr, v, l, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}">${l}</button>`;
  setHTML("winPercentageContainer",
    `<div class="wr-tabs">${[[0, "All matches"], [20, "Last 20"], [10, "Last 10"]].map(([v, l]) => btn("data-range", v, l, v === spkWinRange)).join("")}</div>
     <div class="wr-tabs">${[["rate", "Win %"], ["w", "Wins"], ["m", "Played"]].map(([v, l]) => btn("data-sort", v, l, v === spkWinSort)).join("")}</div>` +
    list.map((p, i) => `<div class="wr-row ${top && p[spkWinSort] === top ? "lead" : ""}" style="--i:${i};--p:${p.rate}">
      <div class="wr-ring"><img src="${spkPhoto(p.name)}" alt=""></div>
      <div><h3>${top && p[spkWinSort] === top ? "👑 " : ""}${escapeHTML(p.name)}</h3><div class="wr-bar"><i></i></div>
      <small>${p.w} wins in ${p.m} matches</small><div class="wr-form" aria-label="Recent results, oldest first">${p.form.map(w => `<em class="${w ? "w" : ""}">${w ? "W" : "L"}</em>`).join("")}</div></div>
      <b>${p.rate.toFixed(1)}%</b></div>`).join(""));
  document.querySelectorAll("#winPercentageContainer button").forEach(x => x.onclick = () => {
    if (x.dataset.sort) spkWinSort = x.dataset.sort; else spkWinRange = +x.dataset.range;
    generateWinPercentage();
  });
};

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
  cab.innerHTML = rows.map(p => `<details class="shelf" ${p.v[3] === rows[0].v[3] ? "open" : ""}>
    <summary><img src="${spkPhoto(p.name)}" alt=""><span>${escapeHTML(p.name)}</span><b>🏆 ${p.v[3]}</b></summary>
    <div class="shelf-items">${["Orange Cap", "Purple Cap", "Sixer King"].map((l, i) =>
      `<div class="cup c${i} ${p.v[i] ? "" : "none"}"><svg viewBox="0 0 64 72" aria-hidden="true"><path class="m" d="M16 6h32v18c0 12-7 19-16 19S16 36 16 24z"/><path class="h" d="M16 12H6c0 11 5 16 12 16M48 12h10c0 11-5 16-12 16"/><path class="m" d="M28 42h8v12h8v6H20v-6h8z"/><path fill="#4a2a10" d="M14 60h36v10H14z"/><path fill="#fff" opacity=".5" d="M21 10h5v18q-5-3-5-10z"/></svg><strong>×${p.v[i]}</strong><small>${l}</small></div>`).join("")}</div></details>`).join("");
};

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

const spkDay = showDatePerformance;
showDatePerformance = function () {
  spkDay();
  const date = document.getElementById("dateSelector").value.trim();
  const rows = date ? spkByDate(date).sort((a, b) => b.points - a.points) : [];
  if (!rows.length) return;
  const max = k => Math.max(1, ...rows.map(r => r[k]));
  const stats = [["runs", "🏏 Runs"], ["wickets", "🎯 Wickets"], ["catches", "🧤 Catches"], ["fours", "4️⃣ Fours"], ["sixes", "💥 Sixes"]];
  setHTML("datePerformanceContainer", `<h3 class="md-title">${escapeHTML(date)}</h3><div class="md-grid">` + rows.map((r, i) => `
    <article class="md-card" style="--i:${i}"><header><img src="${spkPhoto(r.name)}" alt=""><h4>${escapeHTML(r.name)}</h4><strong>${r.points}<small>pts</small></strong></header>
    ${stats.map(([k, l]) => `<div class="md-stat"><span>${l}</span><div class="wr-bar" style="--p:${r[k] / max(k) * 100}"><i></i></div><b>${r[k]}</b></div>`).join("")}</article>`).join("") + "</div>");
};

