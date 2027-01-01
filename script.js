/* =========================================================
   SPK PREMIER LEAGUE - MAIN JAVASCRIPT
   ========================================================= */
 
let players = [];
 
let orangeCapPlayer = "";
let purpleCapPlayer = "";
 
const SHEET_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vS244ZM4MSH1YiHrQRcurfp58WixmJhUPW93RW1D6ROcsA2IDt8hWBMj3373RDfYsICp0bWiY6DFR3-/pub?output=csv";
 
 
/* =========================================================
   PLAYER PHOTOS
   ========================================================= */
 
const playerPhotos = {
    "Sanjay": "images/WhatsApp Image 2026-08-06 at 8.35.40 PM.jpeg",
    "Pranesh": "images/WhatsApp Image 2026-08-05 at 3.16.37 PM.jpeg",
    "Karthick": "images/WhatsApp Image 2026-08-05 at 3.18.47 PM.jpeg"
};
 
function escapeHTML(str) {
 
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
 
}   
/* =========================================================
   SAFE NUMBER
   ========================================================= */
 
function num(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}
 
 
// Parse common Google Sheets date formats consistently (dd/mm/yyyy, yyyy-mm-dd, etc.).
function dateSortValue(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return 0;
    let match = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);
    if (match) {
        let year = Number(match[3]);
        if (year < 100) year += 2000;
        return new Date(year, Number(match[2]) - 1, Number(match[1])).getTime();
    }
    match = raw.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
}
 
function wicketModeLabel(value) {
    const code = String(value ?? "").trim().toUpperCase();
    return ({ A: "Adichu", B: "Bowled", C: "Catched" })[code] || (code ? code : "-");
}
 
 
/* =========================================================
   DISMISSAL / DUCK HELPERS
   Google Sheet column 12 (L) should contain IsOut:
   TRUE / FALSE, OUT / NOT OUT, or 1 / 0.
   A duck is a dismissal for zero batter runs.
   ========================================================= */
function isDismissed(value) {
    const status = String(value ?? "").trim().toLowerCase();
    return ["true", "yes", "y", "1", "out", "dismissed", "wicket"].includes(status);
}
 
function isDuck(player) {
    return num(player.runs) === 0;
}
 
 
/* =========================================================
   CSV PARSER
   Handles commas inside quoted values
   ========================================================= */
 
function parseCSVLine(line) {
 
    const result = [];
    let current = "";
    let insideQuotes = false;
 
    for (let i = 0; i < line.length; i++) {
 
        const char = line[i];
 
        if (char === '"') {
 
            if (
                insideQuotes &&
                line[i + 1] === '"'
            ) {
                current += '"';
                i++;
            }
            else {
                insideQuotes = !insideQuotes;
            }
 
        }
        else if (
            char === "," &&
            !insideQuotes
        ) {
            result.push(current.trim());
            current = "";
        }
        else {
            current += char;
        }
    }
 
    result.push(current.trim());
 
    return result;
}
 
 
/* =========================================================
   LOAD GOOGLE SHEET
   ========================================================= */
 
async function loadPlayers() {
 
    // Prevent a stalled Google Sheets request from leaving the page loading forever.
    const controller = new AbortController();
    const requestTimeout = setTimeout(() => controller.abort(), 20000);
 
    try {
 
        const response = await fetch(SHEET_URL, {
            signal: controller.signal,
            cache: "no-cache"
        });
 
        if (!response.ok) {
            throw new Error(
                "Google Sheet loading failed: " +
                response.status
            );
        }
 
        const csv = await response.text();
        clearTimeout(requestTimeout);
 
        if (!csv.trim()) {
            console.warn("Google Sheet is empty.");
            players = [];
            return;
        }
 
        // Ignore empty lines before parsing; this avoids creating useless player rows.
        const rows = csv.trim().split(/\r?\n/);
 
        // Dot balls are read from whichever column header contains "dot".
        const dotColumn = parseCSVLine(rows[0]).findIndex(header => /dot/i.test(header));
 
        players = rows
            .slice(1)
            .filter(row => row.trim())
            .map(function(row) {
 
                const cols = parseCSVLine(row);
 
                return {
 
                    matchNo:
                        cols[0]?.trim() || "",
 
                    date:
                        cols[1]?.trim() || "",
 
                    name:
                        cols[2]?.trim() || "",
 
                    runs:
                        num(cols[3]),
 
                    ballsFaced:
                        num(cols[4]),
 
                    fours:
                        num(cols[5]),
 
                    sixes:
                        num(cols[6]),
 
                    wickets:
                        num(cols[7]),
 
                    ballsBowled:
                        num(cols[8]),
 
                    runsConceded:
                        num(cols[9]),
 
                    sixesGiven:
                        num(cols[10]),
 
                    // Column L in Google Sheets: TRUE/FALSE or OUT/NOT OUT
                    isOut:
                        cols[11]?.trim() || "",
 
                    // Column M: catches taken by this player (fielding).
                    catches:
                        num(cols[12]),
 
                    // Column N: wicket mode code A / B / C.
                    wicketMode:
                        String(cols[13] || "").trim().toUpperCase(),
 
                    // Dot balls bowled (0 until the sheet has a "Dot Balls" column).
                    dotBalls:
                        dotColumn >= 0 ? num(cols[dotColumn]) : 0,
 
 
                };
 
            })
            .filter(function(player) {
                return player.name;
            })
            // Calculate the date key once per record instead of reparsing during every sort comparison.
            .map(player => ({ player, sortDate: dateSortValue(player.date) }))
            .sort((a, b) => a.sortDate - b.sortDate)
            .map(item => item.player);
 
 
        console.log(
            "Players loaded:",
            players.length
        );
 
 
        /* =================================================
           RUN DASHBOARD SECTIONS ONE BY ONE
           ================================================= */
        const tasks = [
 
    updateDashboard,
    updateRecords,
    generateCapHolders,
    generatePlayerCards,
    calculateMVP,
    generateWinPercentage,
    loadComparisonPlayers,
    generateHallOfFame,
    generateLatestMatch,
    generateCharts,
    updateTrophyCabinet,
    loadDateSelector,
    renderTopInBoard,
    renderConsistencyChampion
 
];
 
 
        let index = 0;
 
 
        function runNextTask() {
 
            if (index >= tasks.length) {
 
                console.log(
                    "Dashboard completely loaded"
                );
 
                return;
            }
 
 
            // Render a small batch per frame: quicker initial completion without one
            // long synchronous burst that blocks scrolling and clicks.
            const frameEnd = Math.min(index + 2, tasks.length);
            while (index < frameEnd) {
                try {
                    if (typeof tasks[index] === "function") tasks[index]();
                } catch (error) {
                    console.error("Dashboard section error:", error);
                }
                index++;
            }
 
            if (index < tasks.length) requestAnimationFrame(runNextTask);
 
        }
 
 
        requestAnimationFrame(
            runNextTask
        );
 
    }
    catch (error) {
 
        clearTimeout(requestTimeout);
        console.error(
            error.name === "AbortError" ? "Google Sheet request timed out after 20 seconds." : "Google Sheet loading error:",
            error
        );
 
    }
 
}
 
function generateLeaderboard() {
 
    const tableBody =
        document.getElementById("leaderboardBody");
 
    if (!tableBody) {
        console.warn("leaderboardBody not found");
        return;
    }
 
    let html = "";
 
    players.forEach(function(player) {
 
        const runs = Number(player.runs) || 0;
        const ballsFaced = Number(player.ballsFaced) || 0;
        const fours = Number(player.fours) || 0;
        const sixes = Number(player.sixes) || 0;
        const wickets = Number(player.wickets) || 0;
        const runsConceded = Number(player.runsConceded) || 0;
        const ballsBowled = Number(player.ballsBowled) || 0;
        const sixesGiven = Number(player.sixesGiven) || 0;
 
        const strikeRate =
            ballsFaced > 0
                ? ((runs / ballsFaced) * 100).toFixed(1)
                : "-";
 
        const economy =
            ballsBowled > 0
                ? ((runsConceded * 6) / ballsBowled).toFixed(2)
                : "-";
 
        const safeName =
            String(player.name || "")
                .replace(/\\/g, "\\\\")
                .replace(/'/g, "\\'");
 
        html += `
            <tr>
 
                <td>${player.matchNo || "-"}</td>
 
                <td>${player.date || "-"}</td>
 
                <td
                    onclick="openPlayer('${safeName}')"
                    style="
                        cursor:pointer;
                        color:#00D4FF;
                        font-weight:bold;
                    "
                >
                    ${player.name}
                </td>
 
                <td>${runs}</td>
 
                <td>${ballsFaced}</td>
 
                <td>${sixes}</td>
 
                <td>${fours}</td>
 
                <td>${strikeRate}</td>
 
                <td>${wickets}</td>
 
                <td>${runsConceded}</td>
 
                <td>${ballsBowled}</td>
 
                <td>${sixesGiven}</td>
 
                <td>${economy}</td>
                <td>${escapeHTML(wicketModeLabel(player.wicketMode))}</td>
                <td>${num(player.catches)}</td>
 
            </tr>
        `;
    });
 
    tableBody.innerHTML = html;
}
 
 
/* =========================================================
   GET PLAYER TOTALS
   ========================================================= */
 
function getPlayerTotals() {
 
    const totals = {};
 
    players.forEach(function(player) {
 
        const name =
            String(player.name || "").trim();
 
        if (!name) {
            return;
        }
 
        if (!totals[name]) {
 
            totals[name] = {
 
                name: name,
 
                runs: 0,
                wickets: 0,
                sixes: 0,
                fours: 0,
                ducks: 0,
                catches: 0,
                modeAdichu: 0,
                modeBowled: 0,
                modeCatched: 0,
 
                ballsFaced: 0,
                ballsBowled: 0,
                dotBalls: 0,
 
                runsConceded: 0,
                sixesGiven: 0,
 
                matches: 0,
 
                photo:
                    playerPhotos[name] || ""
 
            };
 
        }
 
        totals[name].runs +=
            num(player.runs);
 
        totals[name].wickets +=
            num(player.wickets);
 
        totals[name].sixes +=
            num(player.sixes);
 
        totals[name].fours +=
            num(player.fours);
 
        totals[name].ballsFaced +=
            num(player.ballsFaced);
 
        totals[name].ballsBowled +=
            num(player.ballsBowled);
 
        totals[name].dotBalls +=
            num(player.dotBalls);
 
        totals[name].runsConceded +=
            num(player.runsConceded);
 
        totals[name].sixesGiven +=
            num(player.sixesGiven);
 
        totals[name].matches++;
        totals[name].catches += num(player.catches);
        if (player.wicketMode === "A") totals[name].modeAdichu++;
        if (player.wicketMode === "B") totals[name].modeBowled++;
        if (player.wicketMode === "C") totals[name].modeCatched++;
 
        /* Count only confirmed dismissals for zero runs. */
        if (isDuck(player)) {
            totals[name].ducks++;
        }
 
    });
 
    return Object.values(totals);
 
}
 
 
/* =========================================================
   DASHBOARD
   ========================================================= */
 
function updateDashboard() {
 
    const totalRuns =
        players.reduce(function(total, player) {
 
            return total + num(player.runs);
 
        }, 0);
 
 
    const totalWickets =
        players.reduce(function(total, player) {
 
            return total + num(player.wickets);
 
        }, 0);
 
 
    const totalSixes =
        players.reduce(function(total, player) {
            return total + num(player.sixes);
        }, 0);
 
    const totalFours = players.reduce((total, player) => total + num(player.fours), 0);
    const totalBallsBowled = players.reduce((total, player) => total + num(player.ballsBowled), 0);
 
    const totalMatches =
        new Set(
            players.map(function(player) {
                return player.matchNo;
            })
        ).size;
 
 
    const runsElement =
        document.getElementById("totalRuns");
 
    const wicketsElement =
        document.getElementById("totalWickets");
 
    const sixesElement =
        document.getElementById("totalSixes");
    const foursElement = document.getElementById("totalFours");
    const ballsBowledElement = document.getElementById("totalBallsBowled");
 
    const matchesElement =
        document.getElementById("totalMatches");
 
 
    if (runsElement) {
        runsElement.textContent =
            totalRuns;
    }
 
    if (wicketsElement) {
        wicketsElement.textContent =
            totalWickets;
    }
 
    if (sixesElement) {
        sixesElement.textContent =
            totalSixes;
    }
 
    if (foursElement) foursElement.textContent = totalFours;
    if (ballsBowledElement) ballsBowledElement.textContent = totalBallsBowled;
 
    if (matchesElement) {
        matchesElement.textContent =
            totalMatches;
    }
 
}
 
 
/* =========================================================
   TOURNAMENT RECORDS
   TIES ARE DISPLAYED
   ========================================================= */
 
function updateRecords() {
 
    const totals = getPlayerTotals();
 
    if (!totals || totals.length === 0) return;
 
    totals.forEach(player => {
 
        player.strikeRate =
            player.ballsFaced > 0
                ? (player.runs / player.ballsFaced) * 100
                : 0;
 
        player.economy =
            player.ballsBowled > 0
                ? (player.runsConceded * 6) / player.ballsBowled
                : null;
 
    });
 
    const highestRuns =
        Math.max(...totals.map(p => p.runs));
 
    const highestWickets =
        Math.max(...totals.map(p => p.wickets));
 
    const highestSixes =
        Math.max(...totals.map(p => p.sixes));
 
    const highestCatches =
        Math.max(...totals.map(p => p.catches || 0));
 
    const highestFours =
        Math.max(...totals.map(p => p.fours));
 
    const highestDucks =
        Math.max(...totals.map(p => p.ducks));
 
    const highestSR =
        Math.max(...totals.map(p => p.strikeRate));
 
    const bowlingPlayers =
        totals.filter(p => p.ballsBowled > 0);
 
    const bestEconomy =
        bowlingPlayers.length
            ? Math.min(...bowlingPlayers.map(p => p.economy))
            : null;
 
    const mostRuns =
        totals.filter(p => p.runs === highestRuns);
 
    const mostWickets =
        totals.filter(p => p.wickets === highestWickets);
 
    const mostSixes =
        totals.filter(p => p.sixes === highestSixes);
 
    const mostCatches =
        totals.filter(p => (p.catches || 0) === highestCatches);
 
    const mostFours =
        totals.filter(p => p.fours === highestFours);
 
    const mostDucks =
        totals.filter(p => p.ducks === highestDucks);
 
    const highestStrikeRate =
        totals.filter(p => p.strikeRate === highestSR);
 
    const bestEconomyPlayers =
        bowlingPlayers.filter(
            p => p.economy === bestEconomy
        );
 
    orangeCapPlayer =
        mostRuns.map(p => p.name).join(" & ");
 
    purpleCapPlayer =
        mostWickets.map(p => p.name).join(" & ");
 
    setHTML("mostRuns", `${mostRuns.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestRuns}`);
 
    setHTML("mostWickets", `${mostWickets.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestWickets}`);
 
    setHTML("mostSixes", `${mostSixes.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestSixes}`);
 
    setHTML("mostCatches", highestCatches > 0
        ? `${mostCatches.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestCatches}`
        : "No Catches Yet");
 
    setHTML("mostFours", `${mostFours.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestFours}`);
 
    setHTML(
    "mostDucks",
    highestDucks > 0
        ? `${mostDucks.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestDucks} 🦆`
        : "No Ducks Yet"
);
    setHTML("highestSR", `${highestStrikeRate.map(p => escapeHTML(p.name)).join(" & ")}<br>${highestSR.toFixed(1)}`);
 
    setHTML("bestEconomy",
        bestEconomyPlayers.length
            ? `${bestEconomyPlayers.map(p => escapeHTML(p.name)).join(" & ")}<br>${bestEconomy.toFixed(2)}`
            : "-");
 
}
 
/* =========================================================
   SAFE HTML SETTER
   ========================================================= */
 
function setHTML(id, value) {
 
    const element =
        document.getElementById(id);
 
    if (element) {
        element.innerHTML = value;
    }
 
}
 
function generateCapHolders() {
 
    if (!players.length) return;
 
    // Get latest date
    const latestDate =
        players[players.length - 1].date;
 
    // Only players from latest date
    const latestPlayers =
        players.filter(
            p => p.date === latestDate
        );
 
    const totals = {};
 
    latestPlayers.forEach(player => {
 
        const name =
            String(player.name || "").trim();
 
        if (!totals[name]) {
 
            totals[name] = {
                runs: 0,
                wickets: 0,
                photo:
                    playerPhotos[name] || ""
            };
 
        }
 
        totals[name].runs +=
            Number(player.runs) || 0;
 
        totals[name].wickets +=
            Number(player.wickets) || 0;
 
    });
 
    const allPlayers =
        Object.entries(totals);
 
    if (!allPlayers.length) return;
 
    const highestRuns =
        Math.max(
            ...allPlayers.map(
                ([n, d]) => d.runs
            )
        );
 
    const highestWickets =
        Math.max(
            ...allPlayers.map(
                ([n, d]) => d.wickets
            )
        );
 
    const orangeHolders =
        allPlayers.filter(
            ([n, d]) =>
                d.runs === highestRuns
        );
 
    const purpleHolders =
        allPlayers.filter(
            ([n, d]) =>
                d.wickets === highestWickets
        );
 
    // Orange Cap
    document.getElementById(
        "orangeCapName"
    ).innerHTML =
        orangeHolders
            .map(([n]) => n)
            .join(" & ");
 
    document.getElementById(
        "orangeCapRuns"
    ).innerHTML =
        highestRuns +
        " Runs<br>" +
        latestDate;
 
    // Purple Cap
    document.getElementById(
        "purpleCapName"
    ).innerHTML =
        purpleHolders
            .map(([n]) => n)
            .join(" & ");
 
    document.getElementById(
        "purpleCapWickets"
    ).innerHTML =
        highestWickets +
        " Wickets<br>" +
        latestDate;
 
    // Photos
    const orangePhoto =
        document.getElementById(
            "orangeCapPhoto"
        );
 
    const purplePhoto =
        document.getElementById(
            "purpleCapPhoto"
        );
 
    if (orangeHolders.length === 1) {
 
        orangePhoto.src =
            orangeHolders[0][1].photo;
 
        orangePhoto.style.display =
            "block";
 
    } else {
 
        orangePhoto.style.display =
            "none";
 
    }
 
    if (purpleHolders.length === 1) {
 
        purplePhoto.src =
            purpleHolders[0][1].photo;
 
        purplePhoto.style.display =
            "block";
 
    } else {
 
        purplePhoto.style.display =
            "none";
 
    }
 
}
 
/* =========================================================
   PLAYER CARDS
   ========================================================= */
 
function generatePlayerCards() {
 
    const container =
        document.getElementById(
            "playerGrid"
        );
 
 
    if (!container) {
        return;
    }
 
 
    container.innerHTML = "";
 
 
    const playerMap = {};
 
 
    players.forEach(function(player) {
 
        const name =
            String(player.name || "").trim();
 
 
        if (!name) {
            return;
        }
 
 
        if (!playerMap[name]) {
 
            playerMap[name] = {
 
                name: name,
 
                photo:
                    playerPhotos[name] || "",
 
                runs: 0,
                wickets: 0,
                sixes: 0,
                ducks: 0,
                catches: 0,
                modeAdichu: 0,
                modeBowled: 0,
                modeCatched: 0,
 
                ballsFaced: 0,
                ballsBowled: 0,
                runsConceded: 0,
 
                matches: 0
 
            };
 
        }
 
 
        playerMap[name].runs +=
            num(player.runs);
 
        playerMap[name].wickets +=
            num(player.wickets);
 
        playerMap[name].sixes +=
            num(player.sixes);
 
        playerMap[name].ballsFaced +=
            num(player.ballsFaced);
 
        playerMap[name].ballsBowled +=
            num(player.ballsBowled);
 
        playerMap[name].runsConceded +=
            num(player.runsConceded);
        playerMap[name].catches += num(player.catches);
        if (player.wicketMode === "A") playerMap[name].modeAdichu++;
        if (player.wicketMode === "B") playerMap[name].modeBowled++;
        if (player.wicketMode === "C") playerMap[name].modeCatched++;
 
        if (isDuck(player)) {
            playerMap[name].ducks++;
        }
 
        playerMap[name].matches++;
 
    });
 
 
    Object.values(playerMap)
        .forEach(function(player) {
 
            container.innerHTML += `
 
                <div
                    class="player-card"
                    onclick="openPlayer('${escapeHTML(player.name)}')"
                    onmouseenter="preloadPlayerProfileVideo('${escapeHTML(player.name)}')"
                    onfocus="preloadPlayerProfileVideo('${escapeHTML(player.name)}')"
                >
 
                    <img src="${player.photo}" loading="lazy" decoding="async">
 
                    <h3>
                        ${escapeHTML(player.name)}
                    </h3>
 
                    
                     <div class="player-card-front-stats">
                         <p>🏏 ${player.runs} Runs</p>
                         <p>🎯 ${player.wickets} Wickets</p>
                         <p>🤲 ${player.catches} Catches</p>
                     </div>
 
 
                </div>
 
            `;
 
        });
 
}
 
function openMVPProfile() {
    const mvpNameElement = document.getElementById("mvpName");
    const mvpName = mvpNameElement ? mvpNameElement.textContent.split(" & ")[0].trim() : "";
    if (!mvpName || mvpName === "Loading...") return;
    openPlayer(mvpName, true);
}
 
function getSPKProfileVideoSource(playerName, isMVP = false) {
    const key = String(playerName || "").trim().toLowerCase();
    const sources = { karthick: "videos/karthick.mp4", pranesh: "videos/pranesh.mp4", sanjay: "videos/sanjay.mp4", saanjay: "videos/sanjay.mp4" };
    return isMVP ? "videos/mvp.mp4" : sources[key];
}
// Warm the exact video element used by the profile. This avoids downloading and
// decoding the same MP4 twice in separate video elements when the profile opens.
function preloadPlayerProfileVideo(playerName, isMVP = false) {
    const source = getSPKProfileVideoSource(playerName, isMVP);
    const video = document.getElementById("playerProfileBackgroundVideo");
    if (!source || !video || (video.src && video.src.endsWith(source))) return;
    video.preload = "auto";
    video.src = source;
    video.load();
}
 
function startPlayerProfileVideo(playerName, isMVP = false) {
    setupPlayerProfileVideoVisibilityGuard();
    const video = document.getElementById("playerProfileBackgroundVideo");
    if (!video) return;
 
    const source = getSPKProfileVideoSource(playerName, isMVP);
    if (!source) return;
 
 
    // Keep sound enabled. This function is called synchronously from the profile/MVP click.
    // Do not call load() before play(): on some mobile browsers it can interrupt the
    // click's user-activation window and cause audible playback to be rejected.
    video.pause();
    video.controls = false;
    video.removeAttribute("controls");
    video.removeAttribute("muted");
    video.defaultMuted = false;
    video.muted = false;
    video.volume = 1;
    video.autoplay = true;
    video.preload = "auto";
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("disablepictureinpicture", "");
    video.setAttribute("controlslist", "nodownload noplaybackrate nofullscreen");
 
    // Assign the new source and immediately request playback with sound from the tap.
    if (!video.src || !video.src.endsWith(source)) {
        video.src = source;
    }
    try { video.currentTime = 0; } catch (error) {}
    const playResult = video.play();
    if (playResult && typeof playResult.catch === "function") {
        playResult.catch(function(error) {
            console.warn("The browser blocked profile video playback with sound:", error);
        });
    }
}
 
function stopPlayerProfileVideo() {
    const video = document.getElementById("playerProfileBackgroundVideo");
    if (!video) return;
    video.pause();
    const modal = document.getElementById("playerModal");
    if (modal) modal.classList.remove("profile-video-dancing");
    // Keep the selected source attached so the browser can retain its buffered
    // data/cache. Removing src here forced a full network fetch on every reopen.
    try { video.currentTime = 0; } catch (error) {}
}
 
/* Stop profile video whenever its visual profile is no longer on screen. */
function isPlayerProfileVideoVisible(video) {
    if (!video || !video.isConnected || document.hidden) return false;
    const modal = document.getElementById("playerModal");
    if (modal) {
        const modalStyle = window.getComputedStyle(modal);
        if (modalStyle.display === "none" || modalStyle.visibility === "hidden" ||
            Number(modalStyle.opacity) === 0) return false;
    }
    const style = window.getComputedStyle(video);
    if (style.display === "none" || style.visibility === "hidden" ||
        Number(style.opacity) === 0) return false;
    const rect = video.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 &&
        rect.bottom > 0 && rect.right > 0 &&
        rect.top < window.innerHeight && rect.left < window.innerWidth;
}
 
function setupPlayerProfileVideoVisibilityGuard() {
    const video = document.getElementById("playerProfileBackgroundVideo");
    if (!video || video.dataset.visibilityGuardReady === "true") return;
    video.dataset.visibilityGuardReady = "true";
 
    const stopIfHidden = function() {
        if (!isPlayerProfileVideoVisible(video)) video.pause();
    };
 
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (!entry.isIntersecting || entry.intersectionRatio < 0.05) {
                    video.pause();
                }
            });
        }, { threshold: [0, 0.05, 0.25] });
        observer.observe(video);
    }
 
    document.addEventListener("visibilitychange", stopIfHidden);
    window.addEventListener("pagehide", function() { video.pause(); });
    window.addEventListener("blur", stopIfHidden);
    document.addEventListener("pointerdown", function(event) {
        const modal = document.getElementById("playerModal");
        if (!modal) {
            video.pause();
            return;
        }
        const modalStyle = window.getComputedStyle(modal);
        const modalOpen = modalStyle.display !== "none" &&
            modalStyle.visibility !== "hidden" && Number(modalStyle.opacity) !== 0;
        if (!modalOpen || !modal.contains(event.target)) video.pause();
    }, true);
    window.addEventListener("scroll", stopIfHidden, { passive: true });
    window.addEventListener("resize", stopIfHidden, { passive: true });
 
    const modal = document.getElementById("playerModal");
    if (modal && "MutationObserver" in window) {
        const modalObserver = new MutationObserver(stopIfHidden);
        modalObserver.observe(modal, {
            attributes: true,
            attributeFilter: ["style", "class", "hidden"]
        });
    }
}
 
document.addEventListener("DOMContentLoaded", setupPlayerProfileVideoVisibilityGuard);
 
function stopAllProfileSongs() {
    ["songKarthick", "songSanjay", "songPranesh", "songMVP"].forEach(function(id) {
        const audio = document.getElementById(id);
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    });
}
 
function playPlayerProfileSong(playerName, isMVP) {
    stopAllProfileSongs();
 
    let audioId = "";
    if (isMVP) {
        audioId = "songMVP";
    } else {
        const normalizedName = String(playerName || "").trim().toLowerCase();
        if (normalizedName === "karthick") audioId = "songKarthick";
        else if (normalizedName === "sanjay") audioId = "songSanjay";
        else if (normalizedName === "pranesh") audioId = "songPranesh";
    }
 
    const audio = audioId ? document.getElementById(audioId) : null;
    if (!audio) return;
 
    try {
        audio.currentTime = 0;
        const result = audio.play();
        if (result && typeof result.catch === "function") {
            result.catch(function(error) {
                console.warn("Profile song playback was blocked:", error);
            });
        }
    } catch (error) {
        console.warn("Profile song could not be played:", error);
    }
}
 
function openPlayer(name, isMVP = false) {
 
    /* =========================================
       GET ALL RECORDS FOR SELECTED PLAYER
       ========================================= */
 
    const records = players.filter(function(player) {
        return String(player.name || "").trim() === String(name).trim();
    });
 
    if (!records.length) {
        console.warn("No records found for:", name);
        return;
    }
 
 
    /* =========================================
       TOTAL STATISTICS
       ========================================= */
 
    let totalRuns = 0;
    let totalWickets = 0;
    let totalSixes = 0;
    let totalFours = 0;
 
    let totalBallsFaced = 0;
    let totalBallsBowled = 0;
 
    let totalRunsConceded = 0;
    let totalSixesGiven = 0;
    let totalDucks = 0;
    let totalCatches = 0;
    let modeAdichu = 0;
    let modeBowled = 0;
    let modeCatched = 0;
 
 
    records.forEach(function(record) {
 
        totalRuns += Number(record.runs) || 0;
 
        totalWickets += Number(record.wickets) || 0;
 
        totalSixes += Number(record.sixes) || 0;
 
        totalFours += Number(record.fours) || 0;
 
        totalBallsFaced +=
            Number(record.ballsFaced) || 0;
 
        totalBallsBowled +=
            Number(record.ballsBowled) || 0;
 
        totalRunsConceded +=
            Number(record.runsConceded) || 0;
 
        totalSixesGiven +=
            Number(record.sixesGiven) || 0;
        totalCatches += num(record.catches);
        if (record.wicketMode === "A") modeAdichu++;
        if (record.wicketMode === "B") modeBowled++;
        if (record.wicketMode === "C") modeCatched++;
 
        if (isDuck(record)) {
            totalDucks++;
        }
 
    });
 
 
    /* =========================================
       STRIKE RATE
       ========================================= */
 
    const strikeRate =
        totalBallsFaced > 0
            ? (
                totalRuns /
                totalBallsFaced
            ) * 100
            : 0;
 
 
    /* =========================================
       ECONOMY
       ========================================= */
 
    const economy =
        totalBallsBowled > 0
            ? (
                totalRunsConceded * 6
            ) / totalBallsBowled
            : 0;
 
 
    /* =========================================
       PLAYER PHOTO
       ========================================= */
 
    const modalImg =
        document.getElementById("modalImg");
 
    if (modalImg) {
 
        modalImg.src =
            playerPhotos[name] || "";
 
    }
 
 
    /* =========================================
       BASIC PLAYER DETAILS
       ========================================= */
 
    const modalName =
        document.getElementById("modalName");
 
    if (modalName) {
        modalName.textContent = name;
    }
 
 
    /* =========================================
       UPDATE POPUP STATISTICS
       ========================================= */
 
    const modalRuns =
        document.getElementById("modalRuns");
 
    if (modalRuns) {
        modalRuns.textContent =
            totalRuns;
    }
 
 
    const modalWickets =
        document.getElementById("modalWickets");
 
    if (modalWickets) {
        modalWickets.textContent =
            totalWickets;
    }
 
 
    const modalFours =
        document.getElementById("modalFours");
 
    if (modalFours) {
        modalFours.textContent =
            totalFours;
    }
 
 
    const modalSixes =
        document.getElementById("modalSixes");
 
    if (modalSixes) {
        modalSixes.textContent =
            totalSixes;
    }
 
 
    const modalSR =
        document.getElementById("modalSR");
 
    if (modalSR) {
        modalSR.textContent =
            strikeRate.toFixed(1);
    }
 
 
    const modalEconomy =
        document.getElementById("modalEconomy");
 
    if (modalEconomy) {
        modalEconomy.textContent =
            economy.toFixed(2);
    }
 
 
    const modalBallsFaced =
        document.getElementById("modalBallsFaced");
 
    if (modalBallsFaced) {
        modalBallsFaced.textContent =
            totalBallsFaced;
    }
 
 
    const modalBallsBowled =
        document.getElementById("modalBallsBowled");
 
    if (modalBallsBowled) {
        modalBallsBowled.textContent =
            totalBallsBowled;
    }
 
 
    /* =========================================
       ⭐ RUNS CONCEDED
       THIS IS THE IMPORTANT PART
       ========================================= */
 
    const modalRunsConceded =
        document.getElementById("modalRunsConceded");
 
    if (modalRunsConceded) {
 
        modalRunsConceded.textContent =
            totalRunsConceded;
 
    } else {
 
        console.error(
            "modalRunsConceded element NOT FOUND in HTML"
        );
 
    }
 
 
    const modalSixesGiven =
        document.getElementById("modalSixesGiven");
 
    if (modalSixesGiven) {
        modalSixesGiven.textContent =
            totalSixesGiven;
    }
 
 
    const modalDucks =
        document.getElementById("modalDucks");
 
    if (modalDucks) {
        modalDucks.textContent = totalDucks;
    }
 
 
    const modalMatches =
        document.getElementById("modalMatches");
 
    if (modalMatches) {
        modalMatches.textContent =
            records.length;
    }
 
 
    const modalCatches = document.getElementById("modalCatches");
    if (modalCatches) modalCatches.textContent = totalCatches;
    const modalAdichu = document.getElementById("modalAdichu");
    if (modalAdichu) modalAdichu.textContent = modeAdichu;
    const modalBowled = document.getElementById("modalBowled");
    if (modalBowled) modalBowled.textContent = modeBowled;
    const modalCatched = document.getElementById("modalCatched");
    if (modalCatched) modalCatched.textContent = modeCatched;
 
    /* =========================================
       DEBUG
       ========================================= */
 
    console.log(
        "Player:",
        name
    );
 
    console.log(
        "Balls Bowled:",
        totalBallsBowled
    );
 
    console.log(
        "Runs Conceded:",
        totalRunsConceded
    );
 
 
    /* =========================================
       ORANGE / PURPLE CAP EFFECT
       Fireworks removed: cap holders no longer trigger repeated effects.
       ========================================= */
 
 
    /* =========================================
       SHOW MODAL
       ========================================= */
 
    // Show the profile first, then start the selected video with sound in the same click flow.
    stopAllProfileSongs();
 
    const modal = document.getElementById("playerModal");
    if (modal) modal.style.display = "flex";
 
    startPlayerProfileVideo(name, isMVP);
 
 
    /* =========================================
       DOWNLOAD DATE/TIME
       ========================================= */
 
    const downloadDateTime =
        document.getElementById(
            "downloadDateTime"
        );
 
    if (downloadDateTime) {
 
        downloadDateTime.textContent =
            new Date().toLocaleString("en-IN");
 
    }
 
}
 
 
/* =========================================================
   SAFE TEXT SETTER
   ========================================================= */
 
function setText(id, value) {
 
    const element =
        document.getElementById(id);
 
    if (element) {
        element.textContent = value;
    }
 
}
 
 
 
 
/* =========================================================
   CHARTS
   ========================================================= */
 
function generateCharts() {
 
    if (
        typeof Chart ===
        "undefined"
    ) {
 
        console.warn(
            "Chart.js is not loaded."
        );
 
        return;
    }
 
 
    const canvasRuns =
        document.getElementById(
            "runsChart"
        );
 
 
    const canvasWickets =
        document.getElementById(
            "wicketsChart"
        );
 
 
    if (
        !canvasRuns ||
        !canvasWickets
    ) {
        return;
    }
 
 
    const totals =
        getPlayerTotals();
 
 
    const playerNames =
        totals.map(function(player) {
            return player.name;
        });
 
 
    const totalRuns =
        totals.map(function(player) {
            return player.runs;
        });
 
 
    const totalWickets =
        totals.map(function(player) {
            return player.wickets;
        });
 
 
    const existingRuns =
        Chart.getChart(
            "runsChart"
        );
 
 
    if (existingRuns) {
        existingRuns.destroy();
    }
 
 
    const existingWickets =
        Chart.getChart(
            "wicketsChart"
        );
 
 
    if (existingWickets) {
        existingWickets.destroy();
    }
 
 
    new Chart(
        canvasRuns,
        {
 
            type: "bar",
 
            data: {
 
                labels: playerNames,
 
                datasets: [
 
                    {
                        label:
                            "Total Tournament Runs",
 
                        data:
                            totalRuns
                    }
 
                ]
 
            },
 
            options: {
 
                responsive: true,
 
                plugins: {
 
                    title: {
 
                        display: true,
 
                        text:
                            "Tournament Total Runs"
 
                    }
 
                }
 
            }
 
        }
    );
 
 
    new Chart(
        canvasWickets,
        {
 
            type: "bar",
 
            data: {
 
                labels: playerNames,
 
                datasets: [
 
                    {
                        label:
                            "Total Tournament Wickets",
 
                        data:
                            totalWickets
                    }
 
                ]
 
            },
 
            options: {
 
                responsive: true,
 
                plugins: {
 
                    title: {
 
                        display: true,
 
                        text:
                            "Tournament Total Wickets"
 
                    }
 
                }
 
            }
 
        }
    );
 
}
 
 
/* =========================================================
   MVP POINTS
   1 run = 2, 1 wicket = 10, 1 four = +2, 1 six = +4,
   10 dot balls = 3 (pro rata: 0.3 per dot ball).
   ========================================================= */
const MVP_POINTS = { run: 2, wicket: 10, four: 2, six: 4, dotBall: 0.3 };
 
function getPointsBreakdown(p) {
    const round = value => Math.round(value * 10) / 10;
    const parts = {
        runs: num(p.runs) * MVP_POINTS.run,
        wickets: num(p.wickets) * MVP_POINTS.wicket,
        fours: num(p.fours) * MVP_POINTS.four,
        sixes: num(p.sixes) * MVP_POINTS.six,
        dots: round(num(p.dotBalls) * MVP_POINTS.dotBall)
    };
    parts.total = round(parts.runs + parts.wickets + parts.fours + parts.sixes + parts.dots);
    return parts;
}
 
// Every player's combined figures and points for one date, highest first.
function getDatePoints(date) {
    const totals = {};
    players.forEach(p => {
        if (p.date !== date) return;
        const t = totals[p.name] ||= { name: p.name, runs: 0, wickets: 0, fours: 0, sixes: 0, dotBalls: 0 };
        ["runs", "wickets", "fours", "sixes", "dotBalls"].forEach(key => t[key] += num(p[key]));
    });
    return Object.values(totals)
        .map(t => ({ ...t, points: getPointsBreakdown(t) }))
        .sort((a, b) => b.points.total - a.points.total);
}
 
function calculateMVP() {
 
    if (!players.length) return;
 
    const selector = document.getElementById("mvpDateSelector");
 
    if (selector) {
        // Newest date first; the latest is selected by default.
        const dates = [...new Set(players.map(p => p.date).filter(Boolean))].reverse();
        selector.innerHTML = dates
            .map(date => `<option value="${escapeHTML(date)}">${escapeHTML(date)}</option>`)
            .join("");
    }
 
    showMVPForDate();
 
}
 
function showMVPForDate() {
 
    const selector = document.getElementById("mvpDateSelector");
    const latestDate = players[players.length - 1].date;
    const date = selector?.value || latestDate;
    const rows = getDatePoints(date);
    if (!rows.length) return;
 
    // Players level on points share the award.
    const best = rows[0].points.total;
    const winners = rows.filter(r => r.points.total === best);
 
    setText("mvpTitle", date === latestDate ? "👑 MVP of the Week" : "👑 MVP of " + date);
    setText("mvpName", winners.map(w => w.name).join(" & "));
    setHTML("mvpStats", `📅 ${escapeHTML(date)}<br>⭐ ${best} MVP Points`);
 
    const photo = document.getElementById("mvpPhoto");
    if (photo) photo.src = playerPhotos[winners[0].name] || "";
 
    const cell = (count, points) => `<td>${count}<small>${points} pts</small></td>`;
    setHTML("mvpBreakdown", `
        <table class="mvp-table">
            <thead><tr><th>Player</th><th>Runs</th><th>Wkts</th><th>4s</th><th>6s</th><th>Dots</th><th>Total</th></tr></thead>
            <tbody>${rows.map(r => `
                <tr class="${r.points.total === best ? "is-mvp" : ""}">
                    <th scope="row">${escapeHTML(r.name)}</th>
                    ${cell(r.runs, r.points.runs)}
                    ${cell(r.wickets, r.points.wickets)}
                    ${cell(r.fours, r.points.fours)}
                    ${cell(r.sixes, r.points.sixes)}
                    ${cell(r.dotBalls, r.points.dots)}
                    <td class="mvp-total">${r.points.total}</td>
                </tr>`).join("")}
            </tbody>
        </table>
        <p class="mvp-rule">Run 2 · Wicket 10 · Four +2 · Six +4 · 10 dot balls 3 (0.3 each)</p>`);
 
}
 
 
/* =========================================================
   LATEST MATCH
   ========================================================= */
 
function generateLatestMatch() {
 
    if (!players.length) {
        return;
    }
 
 
    const lastMatchNo =
        players[
            players.length - 1
        ].matchNo;
 
 
    const latestPlayers =
        players.filter(function(player) {
 
            return player.matchNo ===
                lastMatchNo;
 
        });
 
 
    if (!latestPlayers.length) {
        return;
    }
 
 
    let html = `
 
        <div class="latest-match-card">
 
            <h2>
                🏏 Latest Match #${lastMatchNo}
            </h2>
 
            <p>
                📅 ${latestPlayers[0].date}
            </p>
 
            <div class="latest-scroll">
 
                <table class="latest-table">
 
                    <tr>
 
                        <th>Player</th>
                        <th>Runs</th>
                        <th>Balls</th>
                        <th>4s</th>
                        <th>6s</th>
                        <th>SR</th>
                        <th>Wkts</th>
                        <th>Runs Given</th>
                        <th>Balls Bowled</th>
                        <th>Economy</th>
 
                    </tr>
 
    `;
 
 
    latestPlayers.forEach(
        function(player) {
 
            const sr =
                player.ballsFaced > 0
                    ? (
                        player.runs /
                        player.ballsFaced
                    ) * 100
                    : 0;
 
 
            const eco =
                player.ballsBowled > 0
                    ? (
                        player.runsConceded *
                        6
                    ) /
                    player.ballsBowled
                    : 0;
 
 
            html += `
 
                <tr>
 
                    <td>
                        ${escapeHTML(
                            player.name
                        )}
                    </td>
 
                    <td>
                        ${player.runs}
                    </td>
 
                    <td>
                        ${player.ballsFaced}
                    </td>
 
                    <td>
                        ${player.fours}
                    </td>
 
                    <td>
                        ${player.sixes}
                    </td>
 
                    <td>
                        ${sr.toFixed(1)}
                    </td>
 
                    <td>
                        ${player.wickets}
                    </td>
 
                    <td>
                        ${player.runsConceded}
                    </td>
 
                    <td>
                        ${player.ballsBowled}
                    </td>
 
                    <td>
                        ${eco.toFixed(2)}
                    </td>
 
                </tr>
 
            `;
 
        }
    );
 
 
    html += `
 
                </table>
 
            </div>
 
        </div>
 
    `;
 
 
    setHTML(
        "latestMatchCard",
        html
    );
 
}
 
 
/* =========================================================
   COMPARISON PLAYER DROPDOWNS
   ========================================================= */
 
function loadComparisonPlayers() {
 
    const uniquePlayers =
        [
            ...new Set(
                players.map(function(player) {
                    return player.name;
                })
            )
        ];
 
 
    const p1 =
        document.getElementById(
            "player1"
        );
 
 
    const p2 =
        document.getElementById(
            "player2"
        );
 
 
    if (!p1 || !p2) {
        return;
    }
 
 
    p1.innerHTML =
        '<option value="">Select Player 1</option>';
 
 
    p2.innerHTML =
        '<option value="">Select Player 2</option>';
 
 
    uniquePlayers.forEach(
        function(name) {
 
            p1.innerHTML +=
                `<option value="${escapeHTML(name)}">
                    ${escapeHTML(name)}
                </option>`;
 
 
            p2.innerHTML +=
                `<option value="${escapeHTML(name)}">
                    ${escapeHTML(name)}
                </option>`;
 
        }
    );
 
}
 
 
/* =========================================================
   COMPARE PLAYERS
   ========================================================= */
 
function comparePlayers() {
 
    const player1 =
        document.getElementById(
            "player1"
        )?.value;
 
 
    const player2 =
        document.getElementById(
            "player2"
        )?.value;
 
 
    if (
        !player1 ||
        !player2
    ) {
 
        alert(
            "Select both players."
        );
 
        return;
    }
 
 
    if (
        player1 === player2
    ) {
 
        alert(
            "Choose different players."
        );
 
        return;
    }
 
 
    const totals =
        getPlayerTotals();
 
 
    const a =
        totals.find(function(player) {
            return player.name === player1;
        });
 
 
    const b =
        totals.find(function(player) {
            return player.name === player2;
        });
 
 
    if (!a || !b) {
        return;
    }
 
 
    const runLead =
        Math.abs(
            a.runs -
            b.runs
        );
 
 
    const wicketLead =
        Math.abs(
            a.wickets -
            b.wickets
        );
 
 
    const runLeader =
        a.runs > b.runs
            ? player1
            : b.runs > a.runs
                ? player2
                : "Both";
 
 
    const wicketLeader =
        a.wickets > b.wickets
            ? player1
            : b.wickets > a.wickets
                ? player2
                : "Both";
 
 
    const avgSR1 =
        a.ballsFaced > 0
            ? (
                a.runs /
                a.ballsFaced
            ) * 100
            : 0;
 
 
    const avgSR2 =
        b.ballsFaced > 0
            ? (
                b.runs /
                b.ballsFaced
            ) * 100
            : 0;
 
 
    const eco1 =
        a.ballsBowled > 0
            ? (
                a.runsConceded *
                6
            ) /
            a.ballsBowled
            : 0;
 
 
    const eco2 =
        b.ballsBowled > 0
            ? (
                b.runsConceded *
                6
            ) /
            b.ballsBowled
            : 0;
 
 
    // Overall points across every match in the sheet.
    const pointsA = getPointsBreakdown(a).total;
    const pointsB = getPointsBreakdown(b).total;
 
 
    let winner = "Tie";
 
 
    if (pointsA > pointsB) {
        winner = player1;
    }
    else if (pointsB > pointsA) {
        winner = player2;
    }
 
 
    const result =
        document.getElementById(
            "comparisonResult"
        );
 
 
    if (!result) {
        return;
    }
 
 
    const duelStats = [
        ["points", "⭐ MVP points", pointsA, pointsB, 1],
        ["runs", "🏏 Runs", a.runs, b.runs],
        ["wickets", "🎯 Wickets", a.wickets, b.wickets],
        ["sixes", "💥 Sixes", a.sixes, b.sixes],
        ["fours", "4️⃣ Fours", a.fours, b.fours],
        ["strikeRate", "⚡ Strike rate", avgSR1, avgSR2, 1],
        ["economy", "🛡 Economy", eco1, eco2, 2],
        ["catches", "🧤 Catches", a.catches, b.catches],
        ["ballsBowled", "🎳 Balls bowled", a.ballsBowled, b.ballsBowled]
    ];
    let leadsA = 0, leadsB = 0;
    const rows = duelStats.map(([key, label, x, y, decimals = 0], i) => {
        // Lower economy is better, and only counts when both players have bowled.
        const comparable = key !== "economy" || (a.ballsBowled > 0 && b.ballsBowled > 0);
        const aLeads = comparable && (key === "economy" ? x < y : x > y);
        const bLeads = comparable && (key === "economy" ? y < x : y > x);
        if (aLeads) leadsA++;
        if (bLeads) leadsB++;
        const max = Math.max(x, y) || 1;
        const show = (value, balls) => key === "economy" && !balls ? "—" : value.toFixed(decimals);
        const overs = balls => key === "ballsBowled" ? ` <small>(${consistencyOvers(balls)})</small>` : "";
        return `<button type="button" class="duel-row" data-comparison-stat="${key}">
            <span class="duel-val ${aLeads ? "lead" : ""}">${show(x, a.ballsBowled)}${overs(a.ballsBowled)}</span>
            <span class="duel-label">${label}</span>
            <span class="duel-val b ${bLeads ? "lead" : ""}">${show(y, b.ballsBowled)}${overs(b.ballsBowled)}</span>
            <span class="duel-bars" style="animation-delay:${i * 0.07}s">
                <span class="duel-bar" style="animation-delay:inherit"><i style="width:${x / max * 100}%"></i></span>
                <span class="duel-bar b" style="animation-delay:inherit"><i style="width:${y / max * 100}%"></i></span>
            </span>
        </button>`;
    }).join("");
    const side = (p, name, leads, cls) => `<div class="duel-player ${cls}">
        <img src="${p.photo}" alt="${escapeHTML(name)}" decoding="async">
        <h3>${escapeHTML(name)}</h3><small>Leads ${leads} of ${duelStats.length} stats</small></div>`;
 
    result.innerHTML = `
        <div class="duel">
            <div class="duel-top">${side(a, player1, leadsA, "")}<div class="duel-vs">VS</div>${side(b, player2, leadsB, "b")}</div>
            <div class="duel-rows">${rows}</div>
            <div class="comparison-metric-detail" id="comparisonMetricDetail" aria-live="polite">
                <span class="comparison-metric-hint">Select any statistic to compare the difference.</span>
            </div>
            <div class="duel-winner">🏆 Head-to-Head Winner: ${escapeHTML(winner)}<small>${escapeHTML(player1)} ${pointsA} pts · ${escapeHTML(player2)} ${pointsB} pts (all matches)</small></div>
            <div class="lead-box">
                <h3>📊 Lead Analysis</h3>
                <p>🏏 ${escapeHTML(runLeader)} leads by <b>${runLead} Runs</b></p>
                <p>🎯 ${escapeHTML(wicketLeader)} leads by <b>${wicketLead} Wickets</b></p>
            </div>
        </div>`;
 
    const metricLabels = { points: "MVP Points", runs: "Runs", wickets: "Wickets", sixes: "Sixes", fours: "Fours", strikeRate: "Strike Rate", economy: "Economy", catches: "Catches", ballsBowled: "Balls Bowled" };
    result.querySelectorAll("[data-comparison-stat]").forEach((button) => {
        button.addEventListener("click", () => {
            const key = button.dataset.comparisonStat;
            const valueA = key === "strikeRate" ? avgSR1 : key === "economy" ? eco1 : num(a[key]);
            const valueB = key === "strikeRate" ? avgSR2 : key === "economy" ? eco2 : num(b[key]);
            const max = Math.max(valueA, valueB, 1);
            const left = (valueA / max) * 100;
            const right = (valueB / max) * 100;
            const difference = Math.abs(valueA - valueB);
            const detail = result.querySelector("#comparisonMetricDetail");
            if (!detail) return;
            detail.innerHTML = `<h3>${metricLabels[key]} Difference</h3>
                <div class="comparison-metric-values"><strong>${escapeHTML(player1)}: ${Number(valueA.toFixed(2))}</strong><strong>${escapeHTML(player2)}: ${Number(valueB.toFixed(2))}</strong></div>
                <div class="comparison-connector"><span class="comparison-endpoint" style="left:${left}%"></span><span class="comparison-line"></span><span class="comparison-endpoint second" style="left:${right}%"></span><b class="comparison-difference">Difference: ${Number(difference.toFixed(2))}</b></div>
                <p>${difference === 0 ? "Both players are equal." : `${escapeHTML((key === "economy" ? valueA < valueB : valueA > valueB) ? player1 : player2)} leads by ${Number(difference.toFixed(2))} ${metricLabels[key]}.`}</p>`;
            result.querySelectorAll("[data-comparison-stat]").forEach(el => el.classList.toggle("is-selected", el.dataset.comparisonStat === key));
        });
    });
 
}
 
 
 
 
/* Close the comparison result when the user moves to another section. */
document.addEventListener("click", function(event) {
    const section = document.querySelector(".head2head");
    const result = document.getElementById("comparisonResult");
    if (!section || !result || !result.innerHTML.trim()) return;
    if (!section.contains(event.target)) {
        result.innerHTML = "";
        const p1 = document.getElementById("player1");
        const p2 = document.getElementById("player2");
        if (p1) p1.value = "";
        if (p2) p2.value = "";
    }
}, true);
 
/* =========================================================
   HALL OF FAME
   ========================================================= */
 
function generateHallOfFame() {
 
    if (!players || players.length === 0) {
        return;
    }
 
    /*
    =========================================
    HIGHEST SCORE
    =========================================
    */
 
    const highestScoreValue =
        Math.max(
            ...players.map(function(player) {
                return num(player.runs);
            })
        );
 
    const highestScorePlayers =
        players.filter(function(player) {
            return num(player.runs) === highestScoreValue;
        });
 
 
    /*
    =========================================
    BEST BOWLING
    =========================================
    */
 
    const highestWicketsValue =
        Math.max(
            ...players.map(function(player) {
                return num(player.wickets);
            })
        );
 
    const bestBowlingPlayers =
        players.filter(function(player) {
            return num(player.wickets) === highestWicketsValue;
        });
 
 
    /*
    =========================================
    MOST SIXES
    =========================================
    */
 
    const highestSixesValue =
        Math.max(
            ...players.map(function(player) {
                return num(player.sixes);
            })
        );
 
    const mostSixesPlayers =
        players.filter(function(player) {
            return num(player.sixes) === highestSixesValue;
        });
 
 
    /*
    =========================================
    FASTEST FIFTY
    =========================================
    */
 
    const fiftyPlayers =
        players.filter(function(player) {
 
            return (
                num(player.runs) >= 50 &&
                num(player.ballsFaced) > 0
            );
 
        });
 
 
    let fastestFiftyPlayers = [];
 
    if (fiftyPlayers.length > 0) {
 
        const fastestBalls =
            Math.min(
                ...fiftyPlayers.map(function(player) {
                    return num(player.ballsFaced);
                })
            );
 
        fastestFiftyPlayers =
            fiftyPlayers.filter(function(player) {
 
                return (
                    num(player.ballsFaced) ===
                    fastestBalls
                );
 
            });
 
    }
 
 
    /*
    =========================================
    MOST DUCKS
    =========================================
    */
 
    const totals =
        getPlayerTotals();
 
    const highestDucks =
        totals.length
            ? Math.max(
                ...totals.map(function(player) {
                    return num(player.ducks);
                })
            )
            : 0;
 
    const mostDuckPlayers =
        totals.filter(function(player) {
 
            return (
                num(player.ducks) ===
                highestDucks
            );
 
        });
 
 
    /*
    =========================================
    HELPER
    =========================================
    */
 
    function playerNames(playersList) {
 
        return playersList
            .map(function(player) {
                return player.name;
            })
            .filter(function(name, index, array) {
                return array.indexOf(name) === index;
            })
            .join(" & ");
 
    }
 
 
    /*
    =========================================
    DISPLAY HALL OF FAME
    =========================================
    */
 
    const highestScoreElement =
        document.getElementById("highestScore");
 
    if (highestScoreElement) {
 
        highestScoreElement.innerHTML =
            highestScoreValue +
            " Runs<br>" +
            playerNames(highestScorePlayers);
 
    }
 
 
    const bestBowlingElement =
        document.getElementById("bestBowling");
 
    if (bestBowlingElement) {
 
        bestBowlingElement.innerHTML =
            highestWicketsValue +
            " Wickets<br>" +
            playerNames(bestBowlingPlayers);
 
    }
 
 
    const mostSixesElement =
        document.getElementById("mostSixesMatch");
 
    if (mostSixesElement) {
 
        mostSixesElement.innerHTML =
            highestSixesValue +
            " Sixes<br>" +
            playerNames(mostSixesPlayers);
 
    }
 
 
    const fastestFiftyElement =
        document.getElementById("fastestFifty");
 
    if (fastestFiftyElement) {
 
        if (fastestFiftyPlayers.length > 0) {
 
            fastestFiftyElement.innerHTML =
                num(
                    fastestFiftyPlayers[0].ballsFaced
                ) +
                " Balls<br>" +
                playerNames(
                    fastestFiftyPlayers
                );
 
        }
        else {
 
            fastestFiftyElement.innerHTML =
                "No Fifty Yet";
 
        }
 
    }
 
 
    /*
    =========================================
    MOST DUCKS
    =========================================
    */
 
    const mostDucksElement =
        document.getElementById("mostDucks");
 
    if (mostDucksElement) {
 
        if (highestDucks > 0) {
 
            mostDucksElement.innerHTML =
                highestDucks +
                " Ducks<br>" +
                playerNames(mostDuckPlayers);
 
        }
        else {
 
            mostDucksElement.innerHTML =
                "No Ducks Yet";
 
        }
 
    }
 
}
 
 
/* =========================================================
   SHARED MATCH WINNER CALCULATION
   One unique match = date + match number. Aggregate duplicate rows
   per player, then highest runs; fewer balls faced breaks a tie;
   exact ties use a stable alphabetical fallback so refreshes cannot change counts.
   ========================================================= */
let spkMatchWinCacheSignature = "";
let spkMatchWinCache = null;
function getSPKMatchWinSummary() {
    const signature = JSON.stringify(players.map(p => [p.date, p.matchNo, p.name, num(p.runs), num(p.ballsFaced)]));
    if (spkMatchWinCache && signature === spkMatchWinCacheSignature) return spkMatchWinCache;
 
    const matches = new Map();
    const appearances = new Map();
    players.forEach(p => {
        const name = String(p.name || "").trim();
        const matchNo = String(p.matchNo || "").trim();
        if (!name || !matchNo) return;
        const date = String(p.date || "").trim();
        const matchKey = `${date}||${matchNo}`;
        if (!matches.has(matchKey)) matches.set(matchKey, new Map());
        const perPlayer = matches.get(matchKey);
        if (!perPlayer.has(name)) perPlayer.set(name, { name, runs: 0, ballsFaced: 0 });
        const row = perPlayer.get(name);
        row.runs += num(p.runs);
        row.ballsFaced += num(p.ballsFaced);
        if (!appearances.has(name)) appearances.set(name, new Set());
        appearances.get(name).add(matchKey);
    });
 
    const wins = new Map();
    const winnerByMatch = new Map();
    matches.forEach((playerMap, matchKey) => {
        const entries = [...playerMap.values()];
        if (!entries.length) return;
        const topRuns = Math.max(...entries.map(x => x.runs));
        let candidates = entries.filter(x => x.runs === topRuns);
        const fewestBalls = Math.min(...candidates.map(x => x.ballsFaced));
        candidates = candidates.filter(x => x.ballsFaced === fewestBalls);
        // Match-win statistics must never change on refresh.
        // Exact score ties use a stable alphabetical fallback; award rotation is separate.
        candidates.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
        const winner = candidates[0];
        winnerByMatch.set(matchKey, winner.name);
        wins.set(winner.name, (wins.get(winner.name) || 0) + 1);
    });
 
    spkMatchWinCacheSignature = signature;
    spkMatchWinCache = { matches, appearances, wins, winnerByMatch };
    return spkMatchWinCache;
}
 
/* =========================================================
   WIN PERCENTAGE
   ========================================================= */
 
function generateWinPercentage() {
    const summary = getSPKMatchWinSummary();
    const names = [...summary.appearances.keys()];
    let html = '<div class="win-grid">';
    const bestRate = Math.max(0, ...names.map(n => (summary.wins.get(n) || 0) / (summary.appearances.get(n)?.size || 1)));
 
    names.forEach(function(name, index) {
        const matches = summary.appearances.get(name)?.size || 0;
        const wins = summary.wins.get(name) || 0;
        const winPercent = matches > 0 ? (wins / matches * 100).toFixed(1) : "0.0";
        let glowClass = name === "Sanjay" ? "sanjay-glow" : name === "Karthick" ? "karthick-glow" : name === "Pranesh" ? "pranesh-glow" : "";
        html += `
            <div class="win-card fx ${glowClass} ${bestRate && wins / matches === bestRate ? "is-leader" : ""}" style="--i:${index};--p:${winPercent}">
                <div class="win-ring"><img src="${playerPhotos[name] || ""}" alt="${escapeHTML(name)}" decoding="async"></div>
                <h2>${escapeHTML(name)}</h2>
                <div class="win-percent" data-count="${winPercent}" data-decimals="1" data-suffix="%">${winPercent}%</div>
                <div class="win-rate-track" role="img" aria-label="${winPercent}% win rate"><span style="width:${Math.max(0, Math.min(100, Number(winPercent)))}%"></span></div>
                <p class="win-stat-line">🏆 Wins: ${wins}</p>
                <p class="win-stat-line">🎯 Matches: ${matches}</p>
            </div>`;
    });
    html += "</div>";
    setHTML("winPercentageContainer", html);
    spkAnimate(document.getElementById("winPercentageContainer"));
}
 
/* =========================================================
   PERSISTENT ROTATING TIE-BREAKER FOR BEST BATSMAN AWARDS
   - Runs first, fewer balls second.
   - Exact ties rotate through alphabetical player order.
   - Saved locally so refreshes do not change an existing winner.
   ========================================================= */
const SPK_BATSMAN_TIE_STORAGE_KEY = "spk_batsman_tie_rotation_v1";
 
function getSPKBatsmanTieState() {
    try {
        const saved = JSON.parse(localStorage.getItem(SPK_BATSMAN_TIE_STORAGE_KEY) || "{}");
        return {
            winners: saved.winners && typeof saved.winners === "object" ? saved.winners : {},
            lastWinner: String(saved.lastWinner || "")
        };
    } catch (error) {
        return { winners: {}, lastWinner: "" };
    }
}
 
function chooseRotatingBatsmanTieWinner(candidates, eventKey) {
    const eligible = (candidates || [])
        .map(item => typeof item === "string" ? item.trim() : String(item.name || "").trim())
        .filter(Boolean);
    const uniqueEligible = [...new Set(eligible)].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    if (!uniqueEligible.length) return null;
    if (uniqueEligible.length === 1) return uniqueEligible[0];
 
    const state = getSPKBatsmanTieState();
    const savedWinner = state.winners[eventKey];
    if (savedWinner && uniqueEligible.includes(savedWinner)) return savedWinner;
 
    const allNames = [...new Set(players.map(p => String(p.name || "").trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
 
    let selected = uniqueEligible[0];
    if (state.lastWinner && allNames.length) {
        const lastIndex = allNames.findIndex(name => name.toLowerCase() === state.lastWinner.toLowerCase());
        for (let step = 1; step <= allNames.length; step++) {
            const nextName = allNames[(Math.max(lastIndex, -1) + step) % allNames.length];
            const eligibleName = uniqueEligible.find(name => name.toLowerCase() === nextName.toLowerCase());
            if (eligibleName) {
                selected = eligibleName;
                break;
            }
        }
    }
 
    state.winners[eventKey] = selected;
    state.lastWinner = selected;
    try {
        localStorage.setItem(SPK_BATSMAN_TIE_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        console.warn("Could not save the SPK tie-breaker rotation:", error);
    }
    return selected;
}
 
/* =========================================================
   AWARD HISTORY
   ========================================================= */
function generateAwardHistory() {
 
    const matches = {};
 
    /* ================================
       GROUP DATA BY MATCH
    ================================= */
 
    players.forEach(function(player) {
 
        const matchNo = String(player.matchNo || "").trim();
        if (!matchNo) return;
        const date = String(player.date || "").trim();
        const matchKey = `${date}||${matchNo}`;
        if (!matches[matchKey]) matches[matchKey] = [];
        matches[matchKey].push(player);
 
    });
 
 
    let html = "";
 
 
    /* ================================
       SORT MATCHES
    ================================= */
 
    Object.keys(matches)
        .sort(function(a, b) {
 
            const numA =
                parseInt(
                    String(a).replace(/\D/g, ""),
                    10
                ) || 0;
 
            const numB =
                parseInt(
                    String(b).replace(/\D/g, ""),
                    10
                ) || 0;
 
            return numB - numA;
 
        })
        .forEach(function(matchKey) {
 
            const matchPlayers = matches[matchKey];
            const matchNo = String(matchKey).split("||").slice(1).join("||");
 
 
            if (!matchPlayers.length) {
                return;
            }
 
 
            /* ================================
               BEST BATSMAN: RUNS, THEN FEWEST BALLS,
               THEN RANDOM ONLY IF BOTH ARE IDENTICAL
            ================================= */
            const battingTotals = new Map();
            matchPlayers.forEach(player => {
                const name = String(player.name || "").trim();
                if (!name) return;
                if (!battingTotals.has(name)) battingTotals.set(name, { name, runs: 0, ballsFaced: 0 });
                const item = battingTotals.get(name);
                item.runs += num(player.runs);
                item.ballsFaced += num(player.ballsFaced);
            });
            const battingRows = [...battingTotals.values()];
            const highestRuns = battingRows.length ? Math.max(...battingRows.map(x => x.runs)) : 0;
            let bestBatsmen = battingRows.filter(x => x.runs === highestRuns);
            if (bestBatsmen.length) {
                const fewestBalls = Math.min(...bestBatsmen.map(x => x.ballsFaced));
                bestBatsmen = bestBatsmen.filter(x => x.ballsFaced === fewestBalls);
                const selectedName = chooseRotatingBatsmanTieWinner(
                    bestBatsmen,
                    `match-award:${matchKey}`
                );
                bestBatsmen = bestBatsmen.filter(batter => batter.name === selectedName).slice(0, 1);
            }
 
            /* ================================
               HIGHEST WICKETS
            ================================= */
 
            let highestWickets = 0;
 
            matchPlayers.forEach(function(player) {
 
                const wickets =
                    Number(player.wickets) || 0;
 
                if (wickets > highestWickets) {
                    highestWickets = wickets;
                }
 
            });
 
 
            /* ================================
               ALL BEST BOWLERS
            ================================= */
 
            const bestBowlers = [];
 
            matchPlayers.forEach(function(player) {
 
                const wickets =
                    Number(player.wickets) || 0;
 
                if (wickets === highestWickets) {
 
                    const name =
                        String(
                            player.name || ""
                        ).trim();
 
                    if (
                        name &&
                        !bestBowlers.includes(name)
                    ) {
                        bestBowlers.push(name);
                    }
 
                }
 
            });
 
 
            /* ================================
               DATE
            ================================= */
 
            const matchDate =
                String(
                    matchPlayers[0].date || "-"
                ).trim();
 
 
            /* ================================
               BATSMEN DISPLAY
            ================================= */
 
            let batsmanDisplay = "";
 
            bestBatsmen.forEach(function(batter) {
                batsmanDisplay += `<span class="award-holder">${escapeHTML(batter.name)}</span>`;
            });
 
 
            /* ================================
               BOWLERS DISPLAY
            ================================= */
 
            let bowlerDisplay = "";
 
            bestBowlers.forEach(function(name) {
 
                bowlerDisplay += `
                    <span class="award-holder">
                        ${name}
                    </span>
                `;
 
            });
 
 
            /* ================================
               CREATE AWARD CARD
            ================================= */
 
            html += `
 
                <div class="award-card">
 
                    <h3>
                        🏏 Match ${matchNo}
                    </h3>
 
                    <p>
                        📅 ${matchDate}
                    </p>
 
 
                    <div class="award-row">
 
 
                        <!-- BEST BATSMAN -->
 
                        <div class="award-box">
 
                            <h4>
                                🔥 Best Batsman
                            </h4>
 
                            <div class="award-names">
                                ${batsmanDisplay}
                            </div>
 
                            <p>
                                <strong>
                                    ${highestRuns} Runs
                                </strong>
                                ${bestBatsmen.length ? `<small class="daily-award-match-count">Balls faced: ${bestBatsmen[0].ballsFaced}</small>` : ""}
                            </p>
 
                        </div>
 
 
                        <!-- BEST BOWLER -->
 
                        <div class="award-box">
 
                            <h4>
                                🎯 Best Bowler
                            </h4>
 
                            <div class="award-names">
                                ${bowlerDisplay}
                            </div>
 
                            <p>
                                <strong>
                                    ${highestWickets} Wickets
                                </strong>
                            </p>
 
                        </div>
 
 
                    </div>
 
                </div>
 
            `;
 
        });
 
 
    /* ================================
       SHOW AWARDS
    ================================= */
 
    const awardHistory =
        document.getElementById(
            "awardHistory"
        );
 
    if (awardHistory) {
 
        awardHistory.innerHTML =
            html;
 
    }
 
 
    console.log(
        "Award history generated:",
        matches
    );
 
}
 
function showBestBatsmanHistory() {
 
    const container =
        document.getElementById("awardHistory");
 
    if (!container) return;
 
    /* If batsman results are already open,
       close them */
    if (
        container.classList.contains("award-open") &&
        container.dataset.type === "batsman"
    ) {
 
        container.classList.remove("award-open");
        container.dataset.type = "";
 
        setTimeout(function() {
            container.innerHTML = "";
        }, 350);
 
        return;
    }
 
 
    const dailyData = {};
 
    players.forEach(function(player) {
 
        const date =
            String(player.date || "").trim();
 
        const name =
            String(player.name || "").trim();
 
        if (!date || !name) return;
 
 
        if (!dailyData[date]) {
            dailyData[date] = {};
        }
 
 
        if (!dailyData[date][name]) {
            dailyData[date][name] = { runs: 0, ballsFaced: 0, matches: new Set() };
        }
 
        dailyData[date][name].runs += Number(player.runs) || 0;
        dailyData[date][name].ballsFaced += Number(player.ballsFaced) || 0;
        dailyData[date][name].matches.add(String(player.matchNo || date).trim());
 
    });
 
 
    const dates =
        Object.keys(dailyData).sort(function(a, b) {
 
            return dateSortValue(a) - dateSortValue(b);
 
        });
 
 
    let html = `
 
        <div class="award-history-title">
 
            <h3>🏏 Best Batsman</h3>
 
            <p>
                Highest runs from each full match day
            </p>
            <button type="button" class="award-history-close" aria-label="Close daily batting records" onclick="closeAwardHistory()">✕ Close</button>
 
        </div>
 
        <div class="daily-award-history">
 
    `;
 
 
    dates.forEach(function(date) {
 
        const dayPlayers =
            Object.entries(dailyData[date]);
 
 
        if (!dayPlayers.length) return;
 
 
        const highestRuns =
            Math.max.apply(
                null,
                dayPlayers.map(function(item) {
                    return item[1].runs;
                })
            );
 
 
        let tiedBatsmen = dayPlayers.filter(function(item) {
            return item[1].runs === highestRuns;
        });
        if (tiedBatsmen.length) {
            const fewestBalls = Math.min(...tiedBatsmen.map(item => item[1].ballsFaced));
            tiedBatsmen = tiedBatsmen.filter(item => item[1].ballsFaced === fewestBalls);
        }
        const selectedDailyWinner = tiedBatsmen.length > 1
            ? chooseRotatingBatsmanTieWinner(tiedBatsmen.map(item => item[0]), `daily-award:${date}`)
            : (tiedBatsmen[0] ? tiedBatsmen[0][0] : "");
        const winners = tiedBatsmen.filter(item => item[0] === selectedDailyWinner);
 
 
        html += `
 
            <div class="daily-award-card daily-batting-card">
 
                <div class="daily-award-date">
                    📅 ${escapeHTML(date)}
                </div>
 
                <div class="daily-award-title">
                    🏏 Best Batsman
                </div>
 
                <div class="daily-winners">
 
        `;
 
 
        winners.forEach(function(item) {
 
            const name = item[0];
            const dayMatches = item[1].matches.size;
            const photo = playerPhotos[name] || "";
 
 
            html += `
 
                <div class="daily-winner">
 
                    <img
                        src="${escapeHTML(photo)}"
                        class="daily-award-photo"
                        alt="${escapeHTML(name)}"
                        loading="lazy"
                        decoding="async"
                    >
 
                    <div class="daily-winner-name">
                        ${escapeHTML(name)}
                    </div>
 
                    <div class="daily-winner-stat">
                        🏏 ${highestRuns} Runs
                        <small class="daily-award-match-count">Matches: ${dayMatches}</small>
                    </div>
 
                </div>
 
            `;
 
        });
 
 
        html += `
 
                </div>
 
            </div>
 
        `;
 
    });
 
 
    html += `</div>`;
 
 
    /* Replace previous results */
 
    container.innerHTML = html;
 
    container.dataset.type = "batsman";
 
    /* Force animation */
 
    requestAnimationFrame(function() {
 
        container.classList.add("award-open");
 
    });
 
}
 
function showBestBowlerHistory() {
 
    const container =
        document.getElementById("awardHistory");
 
    if (!container) return;
 
 
    /* If bowler results are already open,
       close them */
 
    if (
        container.classList.contains("award-open") &&
        container.dataset.type === "bowler"
    ) {
 
        container.classList.remove("award-open");
        container.dataset.type = "";
 
        setTimeout(function() {
            container.innerHTML = "";
        }, 350);
 
        return;
    }
 
 
    const dailyData = {};
 
 
    players.forEach(function(player) {
 
        const date =
            String(player.date || "").trim();
 
        const name =
            String(player.name || "").trim();
 
        if (!date || !name) return;
 
 
        if (!dailyData[date]) {
            dailyData[date] = {};
        }
 
 
        if (!dailyData[date][name]) {
            dailyData[date][name] = { wickets: 0, matches: new Set() };
        }
 
        dailyData[date][name].wickets += Number(player.wickets) || 0;
        dailyData[date][name].matches.add(String(player.matchNo || date).trim());
 
    });
 
 
    const dates =
        Object.keys(dailyData).sort(function(a, b) {
 
            return dateSortValue(a) - dateSortValue(b);
 
        });
 
 
    let html = `
 
        <div class="award-history-title">
 
            <h3>🎯 Best Bowler</h3>
 
            <p>
                Highest wickets from each full match day
            </p>
            <button type="button" class="award-history-close" aria-label="Close daily bowling records" onclick="closeAwardHistory()">✕ Close</button>
 
        </div>
 
        <div class="daily-award-history">
 
    `;
 
 
    dates.forEach(function(date) {
 
        const dayPlayers =
            Object.entries(dailyData[date]);
 
 
        if (!dayPlayers.length) return;
 
 
        const highestWickets =
            Math.max.apply(
                null,
                dayPlayers.map(function(item) {
                    return item[1].wickets;
                })
            );
 
 
        /* Don't show days where
           nobody took a wicket */
 
        if (highestWickets <= 0) {
            return;
        }
 
 
        const winners =
            dayPlayers.filter(function(item) {
 
                return item[1].wickets === highestWickets;
 
            });
 
 
        html += `
 
            <div class="daily-award-card daily-bowling-card">
 
                <div class="daily-award-date">
                    📅 ${escapeHTML(date)}
                </div>
 
                <div class="daily-award-title">
                    🎯 Best Bowler
                </div>
 
                <div class="daily-winners">
 
        `;
 
 
        winners.forEach(function(item) {
 
            const name = item[0];
            const dayMatches = item[1].matches.size;
            const photo = playerPhotos[name] || "";
 
 
            html += `
 
                <div class="daily-winner">
 
                    <img
                        src="${escapeHTML(photo)}"
                        class="daily-award-photo"
                        alt="${escapeHTML(name)}"
                        loading="lazy"
                        decoding="async"
                    >
 
                    <div class="daily-winner-name">
                        ${escapeHTML(name)}
                    </div>
 
                    <div class="daily-winner-stat">
                        🎯 ${highestWickets} Wickets
                        <small class="daily-award-match-count">Matches: ${dayMatches}</small>
                    </div>
 
                </div>
 
            `;
 
        });
 
 
        html += `
 
                </div>
 
            </div>
 
        `;
 
    });
 
 
    html += `</div>`;
 
 
    container.innerHTML = html;
 
    container.dataset.type = "bowler";
 
 
    requestAnimationFrame(function() {
 
        container.classList.add("award-open");
 
    });
 
}
/* =========================================================
   CLOSE PLAYER MODAL
   ========================================================= */
 
function closeModal() {
 
    const modal =
        document.getElementById(
            "playerModal"
        );
 
 
    if (modal) {
 
        modal.style.display =
            "none";
 
    }
 
    stopAllProfileSongs();
    stopPlayerProfileVideo();
 
}
 
// Escape also closes the profile and stops its background video.
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        const modal = document.getElementById("playerModal");
        if (modal && modal.style.display !== "none") closeModal();
    }
});
 
 
/* =========================================================
   DOWNLOAD PLAYER CARD
   ========================================================= */
function downloadPlayerCard() {
 
    const card =
        document.getElementById("downloadCard");
 
    if (!card) {
        console.error("downloadCard not found");
        alert("Player card not found");
        return;
    }
 
 
    /*
    =========================================
    SET DATE + TIME BEFORE CAPTURE
    =========================================
    */
 
    const dateTime =
        document.getElementById(
            "downloadDateTime"
        );
 
    const now = new Date();
 
    const formattedDateTime =
        now.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }) +
        " | " +
        now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });
 
 
    if (dateTime) {
 
        dateTime.textContent =
            formattedDateTime;
 
        /*
        Make sure html2canvas sees it
        */
 
        dateTime.style.display =
            "inline";
 
        dateTime.style.visibility =
            "visible";
 
        dateTime.style.opacity =
            "1";
 
    }
 
 
    /*
    =========================================
    WAIT FOR DOM TO UPDATE
    =========================================
    */
 
    setTimeout(function() {
 
        html2canvas(card, {
 
            scale: 2,
 
            useCORS: true,
 
            allowTaint: false,
 
            backgroundColor: "#111827",
 
            logging: false,
 
            windowWidth:
                card.scrollWidth,
 
            windowHeight:
                card.scrollHeight
 
        }).then(function(canvas) {
 
 
            /*
            =================================
            DOWNLOAD IMAGE
            =================================
            */
 
            const playerName =
                document.getElementById(
                    "modalName"
                )?.textContent.trim() ||
                "Player";
 
 
            const link =
                document.createElement("a");
 
 
            link.download =
                playerName +
                "_PlayerCard.png";
 
 
            link.href =
                canvas.toDataURL(
                    "image/png"
                );
 
 
            document.body.appendChild(link);
 
            link.click();
 
            document.body.removeChild(link);
 
 
        }).catch(function(error) {
 
            console.error(
                "Player card download error:",
                error
            );
 
            alert(
                "Unable to download player card."
            );
 
        });
 
    }, 200);
 
}
 
 
/* =========================================================
   FIREWORKS
   ========================================================= */
 
function showFireworks(color) {
    const burstCount = 7;
    const burstInterval = 650;
    const particleLifetime = 3600;
    let burstNumber = 0;
 
    function createBurst() {
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
 
        for (let i = 0; i < 40; i++) {
            const particle = document.createElement("div");
            particle.className = "firework-particle";
            particle.style.background = color;
 
            const angle = (Math.PI * 2 * i) / 40;
            const distance = 150 + Math.random() * 100;
 
            particle.style.left = centerX + "px";
            particle.style.top = centerY + "px";
            particle.style.setProperty("--x", Math.cos(angle) * distance + "px");
            particle.style.setProperty("--y", Math.sin(angle) * distance + "px");
 
            document.body.appendChild(particle);
 
            setTimeout(() => particle.remove(), particleLifetime);
        }
 
        burstNumber++;
 
        if (burstNumber < burstCount) {
            setTimeout(createBurst, burstInterval);
        }
    }
 
    createBurst();
}
 
 
/* =========================================================
   LOGO HIT ANIMATION
   ========================================================= */
 
/* =========================================================
   SPK LOGO - ONE BY ONE CRICKET BALL FORMATION
   ========================================================= */
 
let logoHitInProgress = false;
let spkFormationTimer = null;
 
function setupSPKLogoSound() {
    const sound = document.getElementById("hitSound");
    if (!sound || sound.dataset.spkCustomSoundReady === "true") return;
    sound.dataset.spkCustomSoundReady = "true";
    sound.src = "logo-song.mp3";
    sound.preload = "auto";
    sound.load();
}
 
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupSPKLogoSound, { once: true });
} else {
    setupSPKLogoSound();
}
 
function logoHit() {
 
    if (logoHitInProgress) return;
 
    const logoArea = document.getElementById("logoArea");
    const logo = document.getElementById("mainLogo");
    const oldBall = document.getElementById("ball");
    const stage = document.getElementById("spkBallStage");
    const sound = document.getElementById("hitSound");
 
    if (!logo || !stage || !oldBall) return;
 
    logoHitInProgress = true;
 
    clearTimeout(spkFormationTimer);
 
    stage.replaceChildren();
    stage.classList.add("active");
    oldBall.style.display = "none";
 
    if (logoArea) logoArea.classList.add("logo-hit");
 
    if (sound) {
    try {
        sound.pause();
        sound.currentTime = 0;
        sound.playbackRate = 1;
        sound.defaultPlaybackRate = 1;
 
        const promise = sound.play();
        if (promise) promise.catch(function () {});
    } catch (e) {}
}
 
    const width = stage.clientWidth;
    const height = stage.clientHeight;
 
    if (!width || !height) {
        logoHitInProgress = false;
        return;
    }
 
    // Find the exact logo position.
    const logoRect = logo.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
 
    const startX =
        logoRect.left + logoRect.width / 2 -
        (stageRect.left + stageRect.width / 2);
 
    const startY =
        logoRect.top + logoRect.height / 2 -
        (stageRect.top + stageRect.height / 2);
 
    // Create SPK letter positions.
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
 
    const ctx = canvas.getContext("2d");
 
    if (!ctx) {
        logoHitInProgress = false;
        return;
    }
 
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 76px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SPK", width / 2, height / 2);
 
    const pixels = ctx.getImageData(
        0, 0, width, height
    ).data;
 
    const points = [];
 
    for (let y = 8; y < height - 8; y += 5) {
        for (let x = 5; x < width - 5; x += 5) {
 
            const index = (y * width + x) * 4;
 
            if (pixels[index + 3] > 100) {
                points.push({ x: x, y: y });
            }
        }
    }
 
    // Limit the number of balls for smooth performance.
    const maxBalls = 100;
    const step = Math.max(1, Math.ceil(points.length / maxBalls));
 
    const selectedPoints = points.filter(function (_, index) {
        return index % step === 0;
    });
 
    const balls = [];
 
    selectedPoints.forEach(function (point, index) {
 
        const ball = document.createElement("span");
        ball.className = "spk-ball";
 
        ball.style.backgroundImage =
            'url("' + oldBall.getAttribute("src") + '")';
 
        ball.style.left = "50%";
        ball.style.top = "50%";
 
        stage.appendChild(ball);
 
        const targetX = point.x - width / 2;
        const targetY = point.y - height / 2;
 
        // Every ball starts at the logo and travels separately.
        ball.animate([
            {
                transform:
                    "translate3d(" + startX + "px," +
                    startY + "px,0) scale(.45)",
                opacity: 0
            },
            {
                transform:
                    "translate3d(" + targetX + "px," +
                    targetY + "px,0) scale(1)",
                opacity: 1
            }
        ], {
            duration: 900,
            delay: index * 9,
            easing: "cubic-bezier(.16,.75,.25,1)",
            fill: "forwards"
        });
 
        balls.push({
            element: ball,
            x: targetX,
            y: targetY
        });
 
    });
 
    // Wait until every ball has arrived, then hold SPK for 3 seconds.
    const formationTime =
        900 + Math.max(0, selectedPoints.length - 1) * 9;
 
    spkFormationTimer = window.setTimeout(function () {
 
        // Disperse all balls smoothly.
        balls.forEach(function (item, index) {
 
            const angle = Math.random() * Math.PI * 2;
            const distance = 60 + Math.random() * 130;
 
            item.element.animate([
                {
                    transform:
                        "translate3d(" + item.x + "px," +
                        item.y + "px,0) scale(1)",
                    opacity: 1
                },
                {
                    transform:
                        "translate3d(" +
                        (item.x + Math.cos(angle) * distance) + "px," +
                        (item.y + Math.sin(angle) * distance) + "px,0) scale(.15)",
                    opacity: 0
                }
            ], {
                duration: 600,
                delay: index * 2,
                easing: "ease-out",
                fill: "forwards"
            });
 
        });
 
        window.setTimeout(function () {
 
            stage.replaceChildren();
            stage.classList.remove("active");
 
            if (logoArea) {
                logoArea.classList.remove("logo-hit");
            }
 
            logoHitInProgress = false;
 
        }, 850);
 
    }, formationTime + 3000);
 
}
 
 
 
 
function updateTrophyCabinet() {
 
 
const orangeWins = {};
const purpleWins = {};
const sixerWins = {};
 
 
// ==========================================
// GET DATE
// ==========================================
 
function getDateKey(player) {
 
    const rawDate =
        player.matchDate ||
        player.date ||
        player.Date ||
        player.MatchDate;
 
    if (!rawDate) {
        return null;
    }
 
    const date = new Date(rawDate);
 
    if (!isNaN(date.getTime())) {
 
        return date
            .toISOString()
            .split("T")[0];
 
    }
 
    return String(rawDate).trim();
}
 
 
// ==========================================
// GET UNIQUE DATES
// ==========================================
 
const dates = [
    ...new Set(
        players
            .map(function(player) {
                return getDateKey(player);
            })
            .filter(function(date) {
                return date;
            })
    )
];
 
 
// ==========================================
// CALCULATE DAILY TROPHIES
// ==========================================
 
dates.forEach(function(date) {
 
    const dayTotals = {};
 
 
    players.forEach(function(player) {
 
        if (getDateKey(player) !== date) {
            return;
        }
 
        const name =
            String(player.name || "").trim();
 
        if (!name) {
            return;
        }
 
 
        if (!dayTotals[name]) {
 
            dayTotals[name] = {
                runs: 0,
                wickets: 0,
                sixes: 0
            };
 
        }
 
 
        dayTotals[name].runs +=
            Number(player.runs) || 0;
 
        dayTotals[name].wickets +=
            Number(player.wickets) || 0;
 
        dayTotals[name].sixes +=
            Number(player.sixes) || 0;
 
    });
 
 
    const names =
        Object.keys(dayTotals);
 
 
    if (names.length === 0) {
        return;
    }
 
 
    // ======================================
    // ORANGE CAP
    // ======================================
 
    const highestRuns =
        Math.max(
            ...names.map(function(name) {
                return dayTotals[name].runs;
            })
        );
 
 
    if (highestRuns > 0) {
 
        names
            .filter(function(name) {
 
                return (
                    dayTotals[name].runs ===
                    highestRuns
                );
 
            })
            .forEach(function(name) {
 
                orangeWins[name] =
                    (orangeWins[name] || 0) + 1;
 
            });
 
    }
 
 
    // ======================================
    // PURPLE CAP
    // ======================================
 
    const highestWickets =
        Math.max(
            ...names.map(function(name) {
 
                return dayTotals[name].wickets;
 
            })
        );
 
 
    if (highestWickets > 0) {
 
        names
            .filter(function(name) {
 
                return (
                    dayTotals[name].wickets ===
                    highestWickets
                );
 
            })
            .forEach(function(name) {
 
                purpleWins[name] =
                    (purpleWins[name] || 0) + 1;
 
            });
 
    }
 
 
    // ======================================
    // SIXER KING
    // ======================================
 
    const highestSixes =
        Math.max(
            ...names.map(function(name) {
 
                return dayTotals[name].sixes;
 
            })
        );
 
 
    if (highestSixes > 0) {
 
        names
            .filter(function(name) {
 
                return (
                    dayTotals[name].sixes ===
                    highestSixes
                );
 
            })
            .forEach(function(name) {
 
                sixerWins[name] =
                    (sixerWins[name] || 0) + 1;
 
            });
 
    }
 
});
 
 
// ==========================================
// GET ALL PLAYERS
// ==========================================
 
const allPlayers = [
    ...new Set(
        players
            .map(function(player) {
 
                return String(
                    player.name || ""
                ).trim();
 
            })
            .filter(function(name) {
                return name;
            })
    )
];
 
 
// ==========================================
// SORT PLAYERS
// ==========================================
 
allPlayers.sort(function(a, b) {
 
    const totalA =
        (orangeWins[a] || 0) +
        (purpleWins[a] || 0) +
        (sixerWins[a] || 0);
 
 
    const totalB =
        (orangeWins[b] || 0) +
        (purpleWins[b] || 0) +
        (sixerWins[b] || 0);
 
 
    return totalB - totalA;
 
});
 
 
// ==========================================
// CREATE TABLE
// ==========================================
 
const best = Math.max(0, ...allPlayers.map(n => (orangeWins[n] || 0) + (purpleWins[n] || 0) + (sixerWins[n] || 0)));
let html = "";
 
allPlayers.forEach(function(name, i) {
    const orange = orangeWins[name] || 0;
    const purple = purpleWins[name] || 0;
    const sixes = sixerWins[name] || 0;
    const total = orange + purple + sixes;
 
    const rank = allPlayers.filter(n => (orangeWins[n] || 0) + (purpleWins[n] || 0) + (sixerWins[n] || 0) > total).length;
    const medal = ["🥇", "🥈", "🥉"][rank] || rank + 1;
    html += `
        <tr class="fx ${best && total === best ? "is-leader" : ""}" style="--i:${i}">
            <th scope="row"><span class="tt-name"><img src="${playerPhotos[name] || ""}" alt=""><span>${escapeHTML(name)}<small>${medal}</small></span></span></th>
            <td data-count="${orange}">${orange}</td>
            <td data-count="${purple}">${purple}</td>
            <td data-count="${sixes}">${sixes}</td>
            <td class="tt-total"><b data-count="${total}">${total}</b><i><u style="width:${best ? total / best * 100 : 0}%"></u></i></td>
        </tr>`;
});
 
 
// ==========================================
// DISPLAY
// ==========================================
 
const table =
    document.getElementById(
        "trophyTableBody"
    );
 
 
if (table) {
 
    table.innerHTML = html;
    spkAnimate(table);
 
}
 
}
 
 
 
 
/* =========================================================
   TOP IN BOARD - BEST SINGLE-DATE PLAYER RECORDS
   ========================================================= */
function renderTopInBoard() {
    const container = document.getElementById("topInBoardContainer");
    if (!container) return;
 
    const daily = {};
    players.forEach((p) => {
        const date = String(p.date || "").trim();
        const name = String(p.name || "").trim();
        if (!date || !name) return;
        const key = `${date}||${name}`;
        if (!daily[key]) daily[key] = { date, name, runs: 0, sixes: 0, fours: 0, wickets: 0, catches: 0, ballsBowled: 0, matchIds: new Set() };
        const d = daily[key];
        d.runs += num(p.runs);
        d.sixes += num(p.sixes);
        d.fours += num(p.fours);
        d.wickets += num(p.wickets);
        d.catches += num(p.catches);
        d.ballsBowled += num(p.ballsBowled);
        d.matchIds.add(String(p.matchNo || date).trim());
    });
 
    const dailyRows = Object.values(daily);
    const records = [
        { key: "sixes", title: "Most Sixes in a Day", icon: "6️⃣", unit: "sixes" },
        { key: "fours", title: "Most Fours in a Day", icon: "4️⃣", unit: "fours" },
        { key: "wickets", title: "Most Wickets in a Day", icon: "🎯", unit: "wickets" },
        { key: "runs", title: "Most Runs in a Day", icon: "🏏", unit: "runs" },
        { key: "catches", title: "Most Catches in a Day", icon: "🧤", unit: "catches" },
        { key: "ballsBowled", title: "Most Balls Bowled in a Day", icon: "🎳", unit: "balls bowled", color: "#21ebd3" }
    ];
 
    const cards = records.map((record) => {
        const highest = dailyRows.reduce((max, row) => Math.max(max, row[record.key]), 0);
        const winners = highest > 0 ? dailyRows.filter(row => row[record.key] === highest) : [];
        const winnerText = winners.length
            ? winners.map(w => `${escapeHTML(w.name)} <small>(${escapeHTML(w.date)})</small><small class="top-board-match-count">Matches: ${w.matchIds.size}</small>`).join("<br>")
            : "Awaiting match data";
        return `
            <article class="top-board-card">
                <div class="top-board-icon">${record.icon}</div>
                <h3>${record.title}</h3>
                <strong class="top-board-value"${record.color ? ` style="color:${record.color};text-shadow:0 0 16px ${record.color}55"` : ""}>${highest}</strong>
                <span class="top-board-unit">${record.unit}</span>
                ${record.key === "ballsBowled" ? `<span class="top-board-overs">(${Math.floor(highest / 6)}.${highest % 6} overs)</span>` : ""}
                <div class="top-board-winner">${winnerText}</div>
            </article>`;
    });
 
    // Use exactly the same unique-match winners and tie-breaks as Win Percentage.
    const winSummary = getSPKMatchWinSummary();
    const winsByPlayer = winSummary.wins;
    const mostWins = Math.max(0, ...winsByPlayer.values());
    const winLeaders = [...winsByPlayer.entries()].filter(([, wins]) => wins === mostWins);
    const winsCard = `
        <article class="top-board-card top-board-overall-wins">
            <div class="top-board-icon">🏆</div>
            <h3>Most Match Wins Overall</h3>
            <strong class="top-board-value">${mostWins}</strong>
            <span class="top-board-unit">match wins</span>
            <div class="top-board-winner">${winLeaders.length ? winLeaders.map(([name]) => {
                const played = winSummary.appearances.get(name)?.size || 0;
                return `${escapeHTML(name)}<small class="top-board-match-count">Matches: ${played}</small>`;
            }).join('<br>') : 'Awaiting match data'}</div>
        </article>`;
 
    container.innerHTML = winsCard + cards.join("");
}
 
 
/* =========================================================
   CONSISTENCY CHAMPION
   Uses existing Google Sheet columns A-N only:
   A Match No, B Date, C Player, D Runs, E Balls Faced,
   F Fours, G Sixes, H Wickets, I Balls Bowled,
   J Runs Conceded, L IsOut, M Catches, N Wicket Mode.
   No new spreadsheet columns are required.
   ========================================================= */
function getConsistencyMatchRows() {
    const grouped = new Map();
    players.forEach((p) => {
        const date = String(p.date || '').trim();
        const name = String(p.name || '').trim();
        if (!date || !name || !dateSortValue(date)) return;
        const matchNo = String(p.matchNo || '').trim();
        const key = `${date}||${matchNo}||${name.toLowerCase()}`;
        if (!grouped.has(key)) {
            grouped.set(key, {
                date, dateValue: dateSortValue(date), matchNo, name,
                runs: 0, ballsFaced: 0, fours: 0, sixes: 0,
                wickets: 0, ballsBowled: 0, runsConceded: 0,
                catches: 0, dismissals: 0, wicketModes: { A: 0, B: 0, C: 0 },
                hasBattingRecord: false, hasBowlingRecord: false
            });
        }
        const row = grouped.get(key);
        row.runs += num(p.runs);
        row.ballsFaced += num(p.ballsFaced);
        row.fours += num(p.fours);
        row.sixes += num(p.sixes);
        row.wickets += num(p.wickets);
        row.ballsBowled += num(p.ballsBowled);
        row.runsConceded += num(p.runsConceded);
        row.catches += num(p.catches);
        if (isDismissed(p.isOut)) row.dismissals += 1;
        const mode = String(p.wicketMode || '').trim().toUpperCase();
        if (Object.prototype.hasOwnProperty.call(row.wicketModes, mode)) row.wicketModes[mode] += 1;
        if (num(p.ballsFaced) > 0 || num(p.runs) > 0 || num(p.fours) > 0 || num(p.sixes) > 0 || isDismissed(p.isOut)) row.hasBattingRecord = true;
        if (num(p.ballsBowled) > 0 || num(p.wickets) > 0 || num(p.runsConceded) > 0) row.hasBowlingRecord = true;
    });
    const allPlayerRows = [...grouped.values()];
    // In the three-player format, treat a match as completed only after
    // records for at least three distinct players exist for that date/match number.
    const participantsByMatch = new Map();
    allPlayerRows.forEach(row => {
        const matchKey = `${row.date}||${row.matchNo}`;
        if (!participantsByMatch.has(matchKey)) participantsByMatch.set(matchKey, new Set());
        participantsByMatch.get(matchKey).add(row.name.toLowerCase());
    });
    return allPlayerRows
        .filter(row => (participantsByMatch.get(`${row.date}||${row.matchNo}`)?.size || 0) >= 3)
        .sort((a, b) => a.dateValue - b.dateValue || a.matchNo.localeCompare(b.matchNo, undefined, { numeric: true }));
}
 
function consistencyOvers(balls) {
    const n = num(balls);
    return `${Math.floor(n / 6)}.${n % 6}`;
}
 
function consistencyPct(success, total) {
    return total ? (success / total) * 100 : 0;
}
 
function renderConsistencyChampion() {
    const leaderboard = document.getElementById('consistencyLeaderboard');
    const latestLabel = document.getElementById('consistencyLatestDate');
    const detail = document.getElementById('consistencyPlayerDetail');
    if (!leaderboard || !latestLabel || !detail) return;
 
    const matchRows = getConsistencyMatchRows();
    if (!matchRows.length) {
        latestLabel.textContent = 'No completed three-player match records found yet.';
        leaderboard.innerHTML = '<div class="consistency-empty">Add all three player records for a match to calculate consistency.</div>';
        detail.innerHTML = '<div class="consistency-empty">Player summaries will appear here when you select a player.</div>';
        return;
    }
 
    const latestValue = Math.max(...matchRows.map(r => r.dateValue));
    const latestDate = matchRows.find(r => r.dateValue === latestValue).date;
    const eligibleRows = matchRows.filter(r => r.dateValue <= latestValue);
    latestLabel.textContent = `Updated through latest completed match day: ${latestDate}`;
 
    const byPlayer = new Map();
    eligibleRows.forEach(row => {
        const key = row.name.toLowerCase();
        if (!byPlayer.has(key)) byPlayer.set(key, { name: row.name, matches: [] });
        byPlayer.get(key).matches.push(row);
    });
 
    const rankings = [...byPlayer.values()].map(player => {
        const rows = player.matches;
        const battingRows = rows;
        const bowlingRows = rows.filter(r => r.hasBowlingRecord);
        const battingSuccess = battingRows.filter(r => r.runs >= 10).length;
        const bowlingSuccess = bowlingRows.filter(r => r.wickets >= 1 || (r.ballsBowled >= 6 && (r.runsConceded / (r.ballsBowled / 6)) <= 6)).length;
        const fieldingSuccess = rows.filter(r => r.catches >= 1).length;
        const batting = consistencyPct(battingSuccess, battingRows.length);
        const bowling = bowlingRows.length ? consistencyPct(bowlingSuccess, bowlingRows.length) : null;
        const fielding = consistencyPct(fieldingSuccess, rows.length);
        // Equal-weight average of available categories; no comparison against another player's totals.
        const activeScores = [batting, fielding];
        if (bowling !== null) activeScores.push(bowling);
        const overall = activeScores.reduce((a, b) => a + b, 0) / activeScores.length;
        return { ...player, batting, bowling, fielding, overall, battingSuccess, bowlingSuccess, fieldingSuccess,
            totalRuns: rows.reduce((s, r) => s + r.runs, 0),
            totalWickets: rows.reduce((s, r) => s + r.wickets, 0),
            totalCatches: rows.reduce((s, r) => s + r.catches, 0),
            totalFours: rows.reduce((s, r) => s + r.fours, 0),
            totalSixes: rows.reduce((s, r) => s + r.sixes, 0),
            totalBallsBowled: rows.reduce((s, r) => s + r.ballsBowled, 0),
            totalConceded: rows.reduce((s, r) => s + r.runsConceded, 0) };
    }).sort((a, b) => b.overall - a.overall || a.name.localeCompare(b.name));
 
    const sameScore = (a, b) => Math.abs(a - b) < 0.000001;
    let currentRank = 0;
    let previousScore = null;
    leaderboard.innerHTML = rankings.map((p, index) => {
        if (previousScore === null || !sameScore(p.overall, previousScore)) currentRank = index + 1;
        previousScore = p.overall;
        const tied = rankings.filter(x => sameScore(x.overall, p.overall)).length > 1;
        const rankLabel = currentRank === 1 ? (tied ? '🤝 TIED #1' : '🏆 #1') : `#${currentRank}${tied ? ' TIED' : ''}`;
        return `<button type="button" class="consistency-player fx ${currentRank === 1 ? 'is-champion' : ''}" style="--i:${index};--p:${p.overall.toFixed(1)}" data-consistency-player="${escapeHTML(p.name)}" aria-label="View ${escapeHTML(p.name)} consistency summary">
            <span class="consistency-rank">${rankLabel}</span>
            <span class="consistency-player-main"><strong>${escapeHTML(p.name)}</strong>
            <small>${p.matches.length} matches · ${p.totalRuns} runs · ${p.totalWickets} wickets · ${p.totalCatches} catches</small></span>
            <span class="cons-ring"><img src="${playerPhotos[p.name] || ""}" alt="" decoding="async"></span><span class="consistency-score" data-count="${p.overall.toFixed(1)}" data-decimals="1" data-suffix="%">${p.overall.toFixed(1)}%</span><span class="consistency-open">View player summary ↗</span>
        </button>`;
    }).join('');
 
    spkAnimate(leaderboard);
    leaderboard.querySelectorAll('[data-consistency-player]').forEach(button => {
        button.addEventListener('click', () => {
            const player = rankings.find(p => p.name === button.dataset.consistencyPlayer);
            if (player) {
                leaderboard.querySelectorAll('.consistency-player').forEach(card => card.classList.toggle('is-selected', card === button));
                renderConsistencyPlayerDetail(player);
            }
        });
    });
    detail.innerHTML = '<div class="consistency-empty">Select any player above to view their overall tournament summary. All three players are scored independently.</div>';
}
 
function renderConsistencyPlayerDetail(player) {
    const detail = document.getElementById('consistencyPlayerDetail');
    if (!detail || !player) return;
    const rows = player.matches;
    const totalRuns = rows.reduce((s, r) => s + r.runs, 0);
    const totalBalls = rows.reduce((s, r) => s + r.ballsFaced, 0);
    const totalDismissals = rows.reduce((s, r) => s + r.dismissals, 0);
    const totalWickets = rows.reduce((s, r) => s + r.wickets, 0);
    const totalBowled = rows.reduce((s, r) => s + r.ballsBowled, 0);
    const totalConceded = rows.reduce((s, r) => s + r.runsConceded, 0);
    const totalCatches = rows.reduce((s, r) => s + r.catches, 0);
    const totalFours = rows.reduce((s, r) => s + r.fours, 0);
    const totalSixes = rows.reduce((s, r) => s + r.sixes, 0);
    const battingAverage = totalDismissals ? (totalRuns / totalDismissals).toFixed(2) : (totalRuns ? totalRuns.toFixed(2) : '—');
    const strikeRate = totalBalls ? ((totalRuns / totalBalls) * 100).toFixed(2) : '—';
    const economy = totalBowled ? (totalConceded / (totalBowled / 6)).toFixed(2) : '—';
    const wicketModes = rows.reduce((sum, r) => ({ A: sum.A + r.wicketModes.A, B: sum.B + r.wicketModes.B, C: sum.C + r.wicketModes.C }), { A: 0, B: 0, C: 0 });
    detail.innerHTML = `
        <div class="consistency-detail-heading"><div><span class="consistency-kicker">PLAYER TOURNAMENT SUMMARY</span><h3>${escapeHTML(player.name)}</h3><p>${rows.length} completed match appearances · independently calculated</p></div><div class="consistency-overall"><strong>${player.overall.toFixed(1)}%</strong><span>Overall consistency</span></div></div>
        <div class="consistency-metric-grid">
            <article><span>🏏 Batting consistency</span><strong>${player.batting.toFixed(1)}%</strong><small>${player.battingSuccess}/${rows.length} matches with 10+ runs</small><i class="cons-bar"><u style="width:${player.batting}%"></u></i></article>
            <article><span>🎯 Bowling consistency</span><strong>${player.bowling === null ? 'N/A' : player.bowling.toFixed(1) + '%'}</strong><small>${player.bowling === null ? 'No bowling entries recorded' : `${player.bowlingSuccess} successful bowling appearances`}</small><i class="cons-bar"><u style="width:${player.bowling || 0}%"></u></i></article>
            <article><span>🧤 Fielding consistency</span><strong>${player.fielding.toFixed(1)}%</strong><small>${player.fieldingSuccess}/${rows.length} matches with catches</small><i class="cons-bar"><u style="width:${player.fielding}%"></u></i></article>
        </div>
        <div class="consistency-stat-columns">
            <section><h4>🏏 Batting totals</h4><div class="consistency-stat-list"><span>Runs <b>${totalRuns}</b></span><span>Balls faced <b>${totalBalls}</b></span><span>Strike rate <b>${strikeRate}</b></span><span>Fours <b>${totalFours}</b></span><span>Sixes <b>${totalSixes}</b></span></div></section>
            <section><h4>🎯 Bowling totals</h4><div class="consistency-stat-list"><span>Wickets <b>${totalWickets}</b></span><span>Balls bowled <b>${totalBowled}</b></span><span>Overs <b>${consistencyOvers(totalBowled)}</b></span><span>Runs conceded <b>${totalConceded}</b></span><span>Economy <b>${economy}</b></span><span>Adichu / Bowled / Catched <b>${wicketModes.A} / ${wicketModes.B} / ${wicketModes.C}</b></span></div></section>
            <section><h4>🧤 Fielding totals</h4><div class="consistency-stat-list"><span>Catches <b>${totalCatches}</b></span><span>Matches played <b>${rows.length}</b></span><span>Fours + Sixes <b>${totalFours + totalSixes}</b></span></div><small class="consistency-note">Catches are the dedicated fielding statistic in the current Google Sheet. No extra columns are needed.</small></section>
        </div>`;
}
 
// Close daily award records cleanly when another field is opened or the user leaves the award area.
function closeAwardHistory() {
    const panel = document.getElementById('awardHistory');
    if (!panel || !panel.classList.contains('award-open')) return;
    panel.classList.remove('award-open');
    panel.dataset.type = '';
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '';
    panel.setAttribute('aria-hidden', 'false');
}
 
document.addEventListener('click', event => {
    const panel = document.getElementById('awardHistory');
    if (!panel || !panel.classList.contains('award-open')) return;
    if (event.target.closest('.award-card') || event.target.closest('#awardHistory')) return;
    closeAwardHistory();
});
 
// Light one-time entrance motion for the visual sections as they enter view.
(function setupSectionEntranceEffects() {
    if (!('IntersectionObserver' in window)) return;
    const sections = document.querySelectorAll('.hall-of-fame, .cap-section, .win-section, .trophy-section, .date-performance-section, .consistency-section');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('spk-section-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    sections.forEach(section => observer.observe(section));
})();
 
 
/* =========================================================
   START WEBSITE
   ========================================================= */
 
loadPlayers();
 
function loadDateSelector() {
 
    const selector =
        document.getElementById("dateSelector");
 
    if (!selector) {
        console.log("dateSelector not found");
        return;
    }
 
    const uniqueDates =
        [...new Set(
            players
                .map(p => String(p.date || "").trim())
                .filter(date => date)
        )];
 
    uniqueDates.sort((a, b) => dateSortValue(a) - dateSortValue(b));
 
    selector.innerHTML =
        '<option value="">Select Date</option>';
 
    uniqueDates.forEach(date => {
 
        const option =
            document.createElement("option");
 
        option.value = date;
        option.textContent = date;
 
        selector.appendChild(option);
 
    });
 
    console.log(
        "Dates Loaded:",
        uniqueDates
    );
 
}
 
function showDatePerformance() {
 
    const selector =
        document.getElementById("dateSelector");
 
    const container =
        document.getElementById("datePerformanceContainer");
 
    if (!selector || !container) {
        return;
    }
 
    const selectedDate =
        String(selector.value || "").trim();
    container.classList.remove("match-day-enter");
    void container.offsetWidth;
    container.classList.add("match-day-enter");
 
    /* No date selected */
    if (!selectedDate) {
        container.innerHTML = `
            <div class="date-empty">
                📅 Select a match date to view performance
            </div>
        `;
        return;
    }
 
 
    /* =========================================
       GET ALL RECORDS FROM SELECTED DATE
       ========================================= */
 
    const datePlayers = players.filter(function(player) {
 
        return String(player.date || "").trim() === selectedDate;
 
    });
 
 
    if (!datePlayers.length) {
 
        container.innerHTML = `
            <div class="date-empty">
                ❌ No performance data found for ${selectedDate}
            </div>
        `;
 
        return;
    }
 
 
    /* =========================================
       COMBINE ALL MATCHES OF THAT DATE
       PLAYER BY PLAYER
       ========================================= */
 
    const totals = {};
 
 
    datePlayers.forEach(function(player) {
 
        const name =
            String(player.name || "").trim();
 
        if (!name) {
            return;
        }
 
 
        if (!totals[name]) {
 
            totals[name] = {
 
                name: name,
 
                runs: 0,
 
                wickets: 0,
 
                matches: 0,
 
                photo:
                    playerPhotos[name] || ""
 
            };
 
        }
 
 
        totals[name].runs +=
            Number(player.runs) || 0;
 
 
        totals[name].wickets +=
            Number(player.wickets) || 0;
 
 
        totals[name].matches++;
 
    });
 
 
    /* =========================================
       CONVERT OBJECT → ARRAY
       ========================================= */
 
    const playersForDate =
        Object.values(totals);
 
 
    /* =========================================
       DISPLAY TOTAL FOR SELECTED DATE
       ========================================= */
 
    let html = `
 
        <div class="date-performance-header">
 
            <h3>
                📅 ${selectedDate}
            </h3>
 
            <p>
                Match Day Total Performance
            </p>
 
        </div>
 
        <div class="date-performance-grid">
 
    `;
 
 
    playersForDate.forEach(function(player) {
 
        const photo =
            player.photo || "";
 
 
        html += `
 
            <div class="date-player-card">
 
                <div class="date-player-photo-wrapper">
 
                    ${
                        photo
                        ?
                        `<img
                            src="${photo}"
                            class="date-player-img"
                            alt="${player.name}"
                        >`
                        :
                        `<div class="date-player-img no-photo">
                            🏏
                         </div>`
                    }
 
                </div>
 
 
                <h3>
                    ${player.name}
                </h3>
 
 
                <div class="date-stat runs-stat">
 
                    <span>🏏</span>
 
                    <div>
                        <small>Total Runs</small>
 
                        <strong>
                            ${player.runs}
                        </strong>
                    </div>
 
                </div>
 
 
                <div class="date-stat wickets-stat">
 
                    <span>🎯</span>
 
                    <div>
                        <small>Total Wickets</small>
 
                        <strong>
                            ${player.wickets}
                        </strong>
                    </div>
 
                </div>
 
 
                <div class="date-match-count">
 
                    🎮 ${player.matches} match${player.matches === 1 ? "" : "es"}
 
                </div>
 
            </div>
 
        `;
 
    });
 
 
    html += `
 
        </div>
 
    `;
 
 
    container.innerHTML = html;
 
 
    console.log(
        "Date Performance:",
        selectedDate,
        playersForDate
    );
 
}
 
 
/* =========================================================
   AUTO-CLOSE: comparison, match day and consistency panels
   close when you tap elsewhere or scroll past the section.
   ========================================================= */
(function setupPanelAutoClose() {
    const byId = id => document.getElementById(id);
    const panels = [
        {
            section: document.querySelector('.head2head'),
            isOpen: () => !!byId('comparisonResult')?.innerHTML.trim(),
            close: () => {
                byId('comparisonResult').innerHTML = '';
                [1, 2].forEach(n => { byId('player' + n).value = ''; showPickFace(n); });
            }
        },
        {
            section: document.querySelector('.date-performance-section'),
            isOpen: () => !!byId('datePerformanceContainer')?.innerHTML.trim(),
            close: () => {
                byId('datePerformanceContainer').innerHTML = '';
                byId('dateSelector').value = '';
            }
        },
        {
            section: byId('consistencyChampionSection'),
            isOpen: () => !!document.querySelector('#consistencyPlayerDetail .consistency-detail-heading'),
            close: () => {
                byId('consistencyPlayerDetail').innerHTML = '<div class="consistency-empty">Select any player above to view their overall tournament summary.</div>';
                document.querySelectorAll('.consistency-player.is-selected').forEach(el => el.classList.remove('is-selected'));
            }
        }
        ,{
            section: document.querySelector('.awards-section'),
            isOpen: () => !!byId('awardHistory')?.classList.contains('award-open'),
            close: closeAwardHistory
        }
    ].filter(panel => panel.section);
 
    // Close a panel while keeping what the viewer is looking at in place.
    function closeSteady(panel, anchor, edge) {
        const root = document.documentElement;
        const before = anchor.getBoundingClientRect()[edge];
        root.style.overflowAnchor = 'none';
        panel.close();
        if (anchor.isConnected) {
            const shift = anchor.getBoundingClientRect()[edge] - before;
            if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
        }
        requestAnimationFrame(() => { root.style.overflowAnchor = ''; });
    }
 
    function closeOthers(event) {
        if (event.type === 'click' && event.target.closest('select')) return;
        panels.forEach(panel => {
            if (panel.section.contains(event.target) || !panel.isOpen()) return;
            closeSteady(panel, event.target, 'top');
        });
    }
    document.addEventListener('click', closeOthers, true);
    document.addEventListener('change', closeOthers, true);
 
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            const panel = panels.find(p => p.section === entry.target);
            if (entry.isIntersecting || !panel || !panel.isOpen()) return;
            if (entry.boundingClientRect.bottom <= 0) closeSteady(panel, panel.section, 'bottom');
            else panel.close();
        });
    });
    panels.forEach(panel => observer.observe(panel.section));
})();
 
/* Entrance and count-up animation, played once when a card first appears on screen. */
function spkAnimate(root) {
    if (!root) return;
    const items = root.querySelectorAll('.fx');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('go')); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        entry.target.classList.add('go');
        entry.target.querySelectorAll('[data-count]').forEach(el => {
            const end = Number(el.dataset.count), places = Number(el.dataset.decimals || 0), suffix = el.dataset.suffix || '';
            let start;
            requestAnimationFrame(function step(now) {
                start ??= now;
                const t = Math.min(1, (now - start) / 900);
                el.textContent = (end * (1 - Math.pow(1 - t, 3))).toFixed(places) + suffix;
                if (t < 1) requestAnimationFrame(step);
            });
        });
    }), { threshold: 0.2 });
    items.forEach(el => observer.observe(el));
}
 
/* Speed: pause looping animations in sections that are off screen. */
if ('IntersectionObserver' in window) {
    const pauser = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('spk-offscreen', !e.isIntersecting)), { rootMargin: '100px' });
    document.querySelectorAll('body > section, body > header').forEach(el => pauser.observe(el));
}
 
function showPickFace(n) {
    const name = document.getElementById('player' + n).value, face = document.getElementById('face' + n);
    face.innerHTML = name ? `<img src="${playerPhotos[name] || ''}" alt="${escapeHTML(name)}">` : '?';
}
 
/* Slow fireworks + party paper, replayed every time these sections come into view. */
(function setupCelebrations() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'party';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const colors = ['#ffd54a', '#fa57fa', '#4fd8ff', '#7dff8a', '#ff6b6b', '#fff'];
    const pick = () => colors[Math.random() * colors.length | 0];
    const DURATION = 3.5;
    let bits = [], frame = 0, age = 0, last = 0, nextBurst = 0, w = 0, h = 0;
 
    function burst() {
        const x = w * (.15 + Math.random() * .7), y = h * (.15 + Math.random() * .35), color = pick();
        for (let i = 0; i < 18; i++) {
            const angle = i / 18 * Math.PI * 2, speed = 50 + Math.random() * 60;
            bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, life: 2.2, spark: true });
        }
    }
    function tick(now) {
        const dt = Math.min(.05, (now - last) / 1000 || 0);
        last = now; age += dt;
        if (age > nextBurst && age < DURATION - 1.5) { burst(); nextBurst += .8; }
        ctx.clearRect(0, 0, w, h);
        bits = bits.filter(p => {
            p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
            p.vy += (p.spark ? 25 : 12) * dt;
            if (p.spark) { p.vx *= .99; p.vy *= .99; }
            if (p.life <= 0 || p.y > h + 20) return false;
            ctx.globalAlpha = Math.min(1, p.life);
            ctx.fillStyle = p.color;
            if (p.spark) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
            else ctx.fillRect(p.x + Math.sin(age * 2 + p.phase) * 14, p.y, 8 * Math.abs(Math.cos(age * 3 + p.phase)) + 1, 12);
            return true;
        });
        if (age < DURATION) frame = requestAnimationFrame(tick);
        else { ctx.clearRect(0, 0, w, h); bits = []; frame = 0; canvas.style.display = 'none'; }
    }
    function celebrate() {
        const scale = 1;
        canvas.style.display = 'block';
        w = window.innerWidth; h = window.innerHeight;
        canvas.width = w * scale; canvas.height = h * scale;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        bits = Array.from({ length: w < 600 ? 28 : 55 }, () => ({ x: Math.random() * w, y: -Math.random() * h * .6,
            vx: Math.random() * 20 - 10, vy: 70 + Math.random() * 60, color: pick(), life: DURATION, phase: Math.random() * 7 }));
        age = 0; nextBurst = 0; last = performance.now();
        if (!frame) frame = requestAnimationFrame(tick);
    }
    // Fires when a section reaches the middle of the screen; re-arms once it leaves.
    const observer = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) celebrate(); }),
        { rootMargin: '-35% 0px -35% 0px' });
    document.querySelectorAll('.top-in-board-section, .cap-section').forEach(s => observer.observe(s));
    const logo = document.getElementById('logoArea');
    if (logo) {
        new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) celebrate(); }), { threshold: .6 }).observe(logo);
        logo.addEventListener('click', celebrate);
    }
})();
 
/* Keep the popup video running: resume unexpected pauses and quieten the page behind it. */
(function keepProfileVideoPlaying() {
    const video = document.getElementById('playerProfileBackgroundVideo');
    const modal = document.getElementById('playerModal');
    if (!video || !modal) return;
    const isOpen = () => getComputedStyle(modal).display !== 'none';
    const resume = () => setTimeout(() => {
        if (isOpen() && !document.hidden && video.paused) video.play().catch(() => {});
    }, 150);
    video.addEventListener('pause', resume);
    document.addEventListener('visibilitychange', resume);
    new MutationObserver(() => document.body.classList.toggle('spk-video-open', isOpen()))
        .observe(modal, { attributes: true, attributeFilter: ['style', 'class'] });
})();
 
/* =========================================================
   VISITOR LOG: saves visit time and typed name to your Google Sheet.
   Stays off until you paste your web app URL below.
   ========================================================= */
const VISIT_URL = "https://script.google.com/macros/s/AKfycbyKJ7NsL9HwoUU1qqL4FGYK2HZkrlSyjv_aqxOnwsysNZjSx3JklLZD_3WZWhnfUlMK/exec";
 
(function logVisit() {
    if (!VISIT_URL.startsWith("https://")) return;
 
    const send = name => fetch(VISIT_URL, { method: "POST", mode: "no-cors", body: name, keepalive: true }).catch(() => {});
    const valid = name => /\p{L}.*\p{L}/u.test(name) && name.toLowerCase() !== "guest";
 
    let saved = "";
    try { saved = (localStorage.getItem("spkVisitor") || "").trim(); } catch (e) {}
    if (valid(saved)) { send(saved); return; }
 
    // Full-screen name screen: the site stays locked until a name is entered.
    const behind = [...document.body.children];
    behind.forEach(el => el.inert = true);
    document.documentElement.style.overflow = "hidden";
 
    const gate = document.createElement("form");
    gate.id = "nameGate";
    gate.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#0b1226;color:#fff;text-align:center;font-family:Poppins,sans-serif";
    gate.innerHTML = `
        <h2 style="margin:0;color:#ffd45c">SPK Premier League</h2>
        <label for="nameGateInput">Enter your name to continue</label>
        <input id="nameGateInput" maxlength="40" autocomplete="name" required style="width:min(320px,100%);padding:13px;border-radius:12px;border:2px solid #ffd45c;background:#17233b;color:#fff;font-size:16px;text-align:center">
        <button type="submit" style="padding:13px 40px;border:0;border-radius:30px;background:#ffd45c;color:#1b1230;font-weight:800;font-size:16px;cursor:pointer">Enter</button>
        <p id="nameGateError" role="alert" style="margin:0;min-height:1.4em;color:#ff9a9a"></p>
        <small style="opacity:.7">Your name and visit time are saved</small>`;
 
    gate.addEventListener("submit", event => {
        event.preventDefault();
        const name = gate.querySelector("input").value.trim();
        if (!valid(name)) {
            gate.querySelector("#nameGateError").textContent = "Please enter your real name.";
            return;
        }
        try { localStorage.setItem("spkVisitor", name); } catch (e) {}
        send(name);
        gate.remove();
        behind.forEach(el => el.inert = false);
        document.documentElement.style.overflow = "";
    });
 
    document.body.appendChild(gate);
    gate.querySelector("input").focus();
})();
 
