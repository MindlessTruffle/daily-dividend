import { easternDate as today, nextEasternMidnight, remainingClock } from "./calendar.js";
import { enabled as reporting, event as metric, playVisit } from "./analytics.js";
import { payoutBeats } from "./market-audio.js";
let practicing = false,
  guidePending = false,
  replayJanuary = false,
  closeGuide;
import { createDescentEngine } from "./vendor/descent.js";
import { gameSeasons, yearRoute, yearStamp, countYear, newspaper, celebrate } from "./edition.js";
import { practicePopup } from "./desk.js";
import { chartMarkup, createChart } from "./explorer.js";
const MOVE_MS = 60000;
const DELIVERY_MS = 4000;
let deliveryTimer = 0,
  deliveryDue = 0,
  openingPaperDue = 0;
let explorer;
const $ = (s, p = document) => p.querySelector(s);
const ocean = $("#ocean"),
  root = $(".ds-root"),
  controls = $("#controls"),
  panel = $("#panel");
const [archive, schedule, history, editions, pressLeads] = await Promise.all(
  ["archive", "schedule", "history", "editions", "press-leads"].map((n) =>
    fetch("./" + n + ".json" + new URL(import.meta.url).search).then((r) => r.json()),
  ),
);
const byId = new Map(archive.map((c) => [c.id, c]));

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Keep the company name as readable text, including inside highlighted headlines.
const brandAliases = { amzn: "amazon", aapl: "apple", aws: "amazon", msft:"microsoft", nvda:"nvidia", nflx:"netflix", dis:"disney" };
function brandText(value) {
  return esc(value).replace(
    /\b(Amazon|Apple|AMZN|AAPL|AWS|MSFT|NVDA|NFLX|DIS|Microsoft|Nvidia|Netflix|Disney|Roku|Nokia|HTC|Yahoo)\b/gi,
    (name) => {
      const key = brandAliases[name.toLowerCase()] || name.toLowerCase();
      return (
        '<span class="brand-name"><img class="brand-mark" alt="" src="assets/dividend/' +
        (["apple","amazon","microsoft","nvidia","netflix","disney"].includes(key) ? "stamp-" : "logo-") + key +
        '.png">' +
        name +
        "</span>"
      );
    },
  );
}
const monthName = (i) =>
  new Date(Date.UTC(2000, i, 1)).toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
const miniDate = (d) =>
  new Date(d + "T12:00Z").toLocaleString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
const price = (n) => "$" + n.toFixed(n < 10 ? 3 : 2);
const prefix = "bullrun.closingcall.v1.",
  fallback = new Map();
let engine,
  mode,
  run,
  issue,
  phase,
  current,
  clockId,
  anchor,
  base,
  remaining,
  animation = 0,
  hold = 0,
  advance = 0,
  noticeId;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(prefix + k)) ?? fallback.get(k);
  } catch {
    return fallback.get(k);
  }
};
const write = (k, v) => {
  fallback.set(k, structuredClone(v));
  try {
    localStorage.setItem(prefix + k, JSON.stringify(v));
  } catch {}
};
root.toggleAttribute("data-calm", read("calmerEffects") === true);
root.toggleAttribute("data-chart-contrast", read("chartContrast") === true);
const reducedMotionOn = () => root.hasAttribute("data-calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const key = (m, d = today()) => (m === "daily" ? "daily." + d : "endless");
function save() {
  if (replayJanuary) return;
  if (deliveryTimer && run)
    run.paperWait = Math.max(0, deliveryDue - performance.now());
  if (run) write(key(mode, run.date), run);
}
function dailyId(date) {
  const n = Math.round(
      (Date.parse(date) - Date.parse(schedule.epoch)) / 86400000,
    ),
    pool = schedule.daily;
  return (
    schedule.dates[date] ||
    pool[((n % pool.length) + pool.length) % pool.length]
  );
}
function fresh(m, previous) {
  const poolKey = schedule.endless.join(",");
  let queue =
      previous?.poolKey === poolKey ? previous.queue?.slice() || [] : [],
    id;
  if (m === "daily") id = dailyId(today());
  else {
    if (!queue.length) {
      queue = schedule.endless.slice();
      for (let i = queue.length - 1; i; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      if (queue.length > 1 && queue.at(-1) === previous?.id)
        [queue[0], queue[queue.length - 1]] = [queue.at(-1), queue[0]];
    }
    id = queue.pop();
  }
  const news = byId
    .get(id)
    .months.map((m, i) =>
      structuredClone(schedule.overrides[id]?.[i] || m.news),
    );
  return {
    date: today(),
    id,
    queue,
    poolKey,
    news,
    results: [],
    remaining: MOVE_MS,
    moveDuration: MOVE_MS,
    board: (previous?.board || 0) + 1,
    career: previous?.career || 0,
  };
}
function setPhase(v) {
  phase = root.dataset.phase = v;
}
function clearFlow() {
  clearTimeout(deliveryTimer);
  deliveryTimer = 0;
  clearInterval(clockId);
  clockId = 0;
  cancelAnimationFrame(animation);
  clearTimeout(hold);
  clearTimeout(advance);
}
function notify(text) {
  $("#notice").textContent = text;
  clearTimeout(noticeId);
  noticeId = setTimeout(() => ($("#notice").textContent = ""), 2600);
}
function create(tag, sub) {
  clearFlow();
  explorer?.destroy();
  engine?.destroy();
  ocean.dataset.streak = "0";
  engine = createDescentEngine(ocean, {
    roundCount: 12,
    roamingMascot: false,
    tagline: tag,
    subline: sub,
  });
  engine.intro();
  $(".ds-tagline").innerHTML = brandText(tag);
  $(".ds-subline").innerHTML = brandText(sub);
  $(".ds-title").setAttribute("role", "heading");
  $(".ds-title").setAttribute("aria-level", "1");
}
function wallStreetSeason(month) {
  return ["winter", "spring", "summer", "autumn"][
    Math.floor(((month + 1) % 12) / 3)
  ];
}
function home() {
  closeGuide?.();
  closeGuide = undefined;
  replayJanuary = false;
  guidePending = false;
  practicing = false;
  root.dataset.season = wallStreetSeason(Number(today().slice(5,7))-1);
  run = null;
  delete root.dataset.quarter;
  setPhase("intro");
  const date = today(),
    prior = read(key("daily", date)),
    c = byId.get(prior?.id || dailyId(date));
  create(
    "TODAY’S CHART",
    prior ? c.company + " · " + c.year : "??? · ????",
  );
  const theme = document.createElement("section");
  theme.className = "daily-theme";
  if (!prior) {
    const title = $(".ds-subline");
    title.setAttribute("aria-label","Mystery company, mystery year");
    title.innerHTML = `<span class="mystery-chip" aria-hidden="true"><img alt="" src="assets/dividend/stamp-${c.company.toLowerCase()}.png"><b>?</b></span><span aria-hidden="true">??? · ????</span>`;
  }
  theme.append($(".ds-tagline"), $(".ds-subline"));
  controls.innerHTML =
    '<section class="ds-intro"><div class="ds-intro-inner"><button class="learn" data-act="learn"><img class="ticker-guide" src="assets/dividend/ticker-pal.png" alt=""> How to play</button><div class="intro-actions"><button class="edit-promo" data-act="endless"><small>After hours</small><img class="endless-icon" src="assets/dividend/endless.png" alt="">Endless market</button><button class="ds-begin-btn" data-act="daily"><svg class="daily-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 8h10V3h3v3h3v3h3v2h2v2h-2v2h-3v3h-3v3h-3v-5H2z" fill="#fff" stroke="#07170d" stroke-width="2" stroke-linejoin="round"/></svg> ' +
    (prior?.results.length === 12
      ? "DAILY RECEIPT"
      : prior
        ? "RESUME DAILY"
        : "Play to Reveal") +
    '</button></div><div class="ds-intro-meta"><button data-act="menu">Settings</button></div></div></section>';
  controls.prepend(theme);
  hold = setTimeout(home,Math.max(1,nextEasternMidnight(date)-Date.now()));
}
const total = () => run.results.reduce((s, r) => s + r.points, 0);
function streak() {
  let n = 0;
  for (const r of run.results) n = r.points ? n + 1 : 0;
  return n;
}
function start(m, more = false) {
  openingPaperDue = 0;
  mode = m;
  const prior = read(key(m));
  run = replayJanuary
    ? {
        ...prior,
        results: [],
        remaining: MOVE_MS,
        paperWait: DELIVERY_MS,
        openingSeen: true,
      }
    : (!more && prior) || fresh(m, prior);
  if (run.moveDuration !== MOVE_MS) {
    const elapsed = Math.max(0, (run.moveDuration ?? 8000) - run.remaining);
    run.remaining = Math.max(0, MOVE_MS - elapsed);
    run.moveDuration = MOVE_MS;
    save();
  }
  if (reporting && !replayJanuary && run.results.length < 12) {
    playVisit();
    const day = today();
    const last = read("lastPlayDay");
    if (last !== day) {
      metric("player_day", { type: last && last < day ? "returning" : "first_observed" });
      write("lastPlayDay", day);
    }
    if (!run.results.length && !run.measured) {
      run.measured = true;
      metric("game_start", { mode, puzzle_day: run.date });
    }
  }
  guidePending ||= !read("twoWeekPracticeCompleted");
  issue = byId.get(run.id);
  // Earlier saves may contain stories written after the new forecasting cutoff.
  run.news = issue.months.map((m,i) => {
    const saved = run.news[i].filter(n => n.date <= m.bars[m.cutoff][0]);
    return [...saved, ...m.news.filter(n => !saved.some(old => old.url === n.url))].slice(0,2);
  });
  save();
  create(issue.company.toUpperCase() + " · " + issue.year, "THE CLOSING CALL");
  engine.restore(run.results.length, "", run.results);
  ocean.dataset.streak = String(streak());
  if (run.results.length === 12) finish();
  else if (guidePending || (!run.results.length && !run.briefed && !run.openingSeen)) openingDesk();
  else round();
}
function round(animateOpening = false, introducePaper = false) {
  explorer?.destroy();
  clearFlow();
  setPhase("preview");
  current = run.results.length;
  const m = issue.months[current],
    cut = m.bars[m.cutoff],
    label = monthName(current) + " " + issue.year;
  const quarter = Math.floor(current / 3);
  root.dataset.quarter = String(quarter);
  root.dataset.season = gameSeasons[quarter];
  engine.descendToRound(current, label, 350);
  controls.innerHTML =
    '<section class="trading-floor"><header class="month-head"><div><span class="eyebrow">' +
    brandText(issue.symbol) +
    " · " +
    issue.year +
    "</span><h1>" +
    monthName(current) +
    '</h1></div></header>' + yearRoute(run.results.length) +
    '<nav class="floor-tabs" aria-label="Trading floor"><button class="fold-paper" data-view="chart" hidden><img class="action-sprite point-back" src="assets/dividend/play.png" alt=""> Back to chart</button><button class="paper-delivery" data-view="news" aria-expanded="false" aria-controls="monthly-paper" title="Monthly newspaper delivery" disabled><img class="mailbox" src="assets/dividend/mail-empty.png" alt=""><span>Paper</span></button></nav><span class="delivery-status sr-only" role="status"></span>' +
    chartMarkup +
    '<section id="monthly-paper" class="news-room" aria-label="Monthly newspaper" tabindex="0" hidden>' + paperFor(current) + '</section><div class="command"><div class="decision"><span class="question">Up or down from ' +
    price(cut[4]) +
    '?</span><div class="call-controls"><button data-act="down" disabled><img class="action-sprite point-down" src="assets/dividend/play.png" alt=""> DOWN</button><button data-act="up" disabled><img class="action-sprite point-up" src="assets/dividend/play.png" alt=""> UP</button></div></div><div class="timebox" aria-label="Time remaining"><span class="ds-time-digits">1:00</span></div><div class="ds-fuse"><div class="ds-fuse-fill"></div></div></div></section>';
  if (current > 0) {
    const room = $(".news-room");
    room.insertAdjacentHTML("afterbegin", `<label class="edition-picker">Edition <select>${issue.months.slice(0,current+1).map((_,i)=>`<option value="${i}" ${i===current?"selected":""}>${monthName(i)} ${issue.year}</option>`).join("")}</select></label>`);
    room.querySelector("select").onchange = e => {
      room.querySelector(".broadsheet").outerHTML = paperFor(Number(e.target.value));
      room.scrollTop = 0;
      engine.marketCue("paper");
    };
  }
  const date = new Date(cut[0] + "T12:00:00Z");
  date.setUTCFullYear(date.getUTCFullYear() - 1);
  const from = date.toISOString().slice(0, 10);
  const known = history[issue.id]
    .concat(
      issue.months.slice(0, current).flatMap((v) => v.bars),
      m.bars.slice(0, m.cutoff + 1),
    )
    .filter((b) => b[0] > from);
  remaining = run.remaining;
  save();
  function ready() {
    if (phase !== "preview") return;

    $(".trading-floor").hidden = false;
    const openingBell = current === 0 && !run.openingSeen;
    run.openingSeen = true;
    save();
    cancelAnimationFrame(animation);
    clearTimeout(hold);
    floor.classList.remove("replaying-year");
    explorer.ready(camera);
    const delay = current === 0 ? 2000 : DELIVERY_MS;
    if (run.deliveryDuration !== delay && run.paperWait != null) {
      const elapsed = (run.deliveryDuration ?? 10000) - run.paperWait;
      run.paperWait = Math.max(0, delay - Math.max(0, elapsed));
    }
    run.deliveryDuration = delay;
    if (current === 0 && openingPaperDue) {
      run.paperWait = Math.max(0,openingPaperDue-performance.now());
      openingPaperDue = 0;
    }
    run.paperWait ??= Math.max(0, delay - (MOVE_MS - remaining));
    if (!run.paperWait) deliverPaper(firstReplay);
    else schedulePaper();
    setPhase("answering");
    if (openingBell) engine.marketCue("bell");
    document
      .querySelectorAll(".call-controls button")
      .forEach((b) => (b.disabled = false));
    if (document.hidden && !panel.open) menu();
    else clock();
  }
  const camera = current && run.camera?.month === current ? run.camera : null;
  const firstReplay = current === 0 && !run.openingSeen;
  const floor = $(".trading-floor");
  floor.classList.toggle("replaying-year",firstReplay);
  explorer = createChart(
    $(".chart-lab"),
    known,
    m.bars.length - m.cutoff - 1,
    name => engine.marketCue(name),
  );
  if (introducePaper) {
    floor.inert = true;
    stampHeadlines(floor);
    return;
  }
  startPreview();
  function startPreview() {
    if (animateOpening && camera) {
      const sessions = m.cutoff + 1;
      const started = performance.now();
      let lastOpeningSession = 0;
      function opening(t) {
        if (phase !== "preview") return;
        const progress = Math.min(1, Math.max(0, t - started) / (sessions * 85));
        const session = Math.floor(progress * sessions);
        if (session > lastOpeningSession) {
          engine.printTick(progress);
          lastOpeningSession = session;
        }
        if (progress === 1) return ready();
        explorer.ready(camera, sessions, progress);
        animation = requestAnimationFrame(opening);
      }
      opening(started);
      return;
    }
    if (current !== 0 || run.openingSeen) {
      ready();
      return;
    }
    const reduced = reducedMotionOn();
    const duration = reduced ? 300 : 2400;
    const handoff = reduced ? 0 : 720;
    const entered = performance.now();
    let lastReplayBeat = 0;
    engine.marketCue("reel-start");
    function playback(t) {
      if (phase !== "preview") return;
      const elapsed = Math.max(0,t-entered);
      const f = Math.min(1,elapsed/duration);
      const blend = handoff ? Math.max(0,Math.min(1,(elapsed-duration)/handoff)) : f;
      const settle = blend*blend*(3-2*blend);
      floor.style.setProperty("--replay-opacity",String(reduced ? 1 : Math.min(1,elapsed/300)));
      explorer.replay(reduced ? 1 : f,settle);
      const beat = Math.min(11,Math.floor(f*12));
      if (!reduced && beat > lastReplayBeat) {
        engine.replayBeat(beat);
        lastReplayBeat = beat;
      }
      if (blend < 1) animation = requestAnimationFrame(playback);
      else ready();
    }
    playback(entered);
  }

  function stampHeadlines(floor) {
    const paper = $(".paper-delivery");
    const target = paper.getBoundingClientRect();
    const stack = document.createElement("div");
    stack.className = "headline-stack";
    const reduced = reducedMotionOn();
    for (const story of [...floor.querySelectorAll(".press-story")].slice(0,2)) {
      const clipping = document.createElement("strong");
      const thumbnail = story.querySelector(".story-photo img").cloneNode();
      thumbnail.loading = "eager";
      thumbnail.alt = "";
      clipping.append(thumbnail,story.querySelector("h3").textContent);
      stack.append(clipping);
    }
    floor.append(stack);
    engine.marketCue("paper");
    const finish = reduced ? 1150 : 2550;
    [...stack.children].forEach((clipping,i) => {
      const rect = clipping.getBoundingClientRect();
      const dx = target.left+target.width/2-rect.left-rect.width/2;
      const dy = target.top+target.height/2-rect.top-rect.height/2;
      if (!reduced) clipping.animate([
        {opacity:0,transform:"scale(1.3) rotate(-4deg)"},
        {opacity:1,transform:"scale(1)",offset:.09},
        {opacity:1,transform:"scale(1)",offset:.76},
        {opacity:0,transform:`translate(${dx}px,${dy}px) scale(.05)`}
      ],{duration:finish-i*260,delay:i*260,fill:"both",easing:"ease-in-out"});
    });
    hold = setTimeout(() => {
      stack.remove();
      floor.inert = false;
      run.paperWait = 0;
      if (!firstReplay) deliverPaper(true);
      startPreview();
    },finish);
  }
}
function deliverPaper(animate) {
  const button = $(".paper-delivery");
  button.disabled = false;
  button.querySelector(".mailbox").src = "assets/dividend/mail-full.png";
  button.title = "Read this month's newspaper";
  button.querySelector("span").textContent = "Read paper";
  if (animate) {
    engine.marketCue("mail");
    $(".delivery-status").textContent =
      "Newspaper delivered. Open the mailbox to read.";
    button.classList.add("just-delivered");
    button.addEventListener("animationend", function settled(e) {
      if (e.animationName !== "mail-arrived") return;
      button.classList.remove("just-delivered");
      button.removeEventListener("animationend", settled);
    });
  }
}
function schedulePaper() {
  if (deliveryTimer || !run.paperWait) return;
  deliveryDue = performance.now() + run.paperWait;
  function tick() {
    const wait = Math.max(0, deliveryDue - performance.now());
    if (!wait) {
      deliveryTimer = 0;
      run.paperWait = 0;
      deliverPaper(true);
      save();
      return;
    }
    const seconds = Math.ceil(wait / 1000);
    $(".paper-delivery span").textContent = "Paper · " + seconds + "s";
    deliveryTimer = setTimeout(tick, wait - (seconds - 1) * 1000);
  }
  tick();
}
function clockText(ms) {
  const seconds = Math.ceil(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function clock() {
  if (
    phase !== "answering" ||
    practicing ||
    panel.open ||
    document.hidden ||
    clockId
  )
    return;
  schedulePaper();
  anchor = performance.now();
  base = remaining;
  const relaxed = mode === "endless" && read("relaxed") === true;
  $(".ds-time-digits").textContent = relaxed ? "∞" : clockText(remaining);
  if (relaxed) {
    run.usedUntimed = true;
    save();
    engine.setUrgency(0);
    return;
  }
  clockId = setInterval(() => {
    remaining = Math.max(0, base - performance.now() + anchor);
    run.remaining = remaining;
    $(".ds-time-digits").textContent = clockText(remaining);
    $(".ds-fuse-fill").style.transform = "scaleX(" + remaining / MOVE_MS + ")";
    engine.setUrgency(1 - remaining / MOVE_MS);
    if (!remaining) call(null);
    else if (Math.floor(remaining / 100) % 5 === 0) save();
  }, 80);
}
function freeze() {
  if (deliveryTimer) {
    run.paperWait = Math.max(0, deliveryDue - performance.now());
    clearTimeout(deliveryTimer);
    deliveryTimer = 0;
    if (!run.paperWait) deliverPaper(false);
    save();
  }
  if (phase === "answering" && clockId) {
    remaining = Math.max(0, base - performance.now() + anchor);
    run.remaining = remaining;
    clearInterval(clockId);
    clockId = 0;
    save();
  }
}
function call(choice) {
  if (phase !== "answering" || panel.open || practicing) return;
  if (clockId && performance.now() - anchor >= base) choice = null;
  clearFlow();
  const monthBars = issue.months[current];
  explorer.lock(monthBars.bars.slice(monthBars.cutoff + 1));
  $(".floor-tabs").inert = true;
  setPhase("feedback");
  engine.setUrgency(0);
  const m = issue.months[current],
    start = m.bars[m.cutoff][4],
    end = m.bars.at(-1)[4],
    direction = end > start ? "up" : end < start ? "down" : "flat";
  const hit = !!choice && (choice === direction || direction === "flat"),
    points = hit ? 100 : 0,
    pct = 100 * (end / start - 1);

  const result = {
    choice,
    direction,
    pct,
    points,
    cutoff: m.cutoff,
    tier: hit ? "rare" : null,
    newScore: total() + points,
    answerText:
      monthName(current) + " " + (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%",
    sub: hit
      ? "Right on the money."
      : choice
        ? "A bear of a call."
        : "The bell got there first.",
  };
  run.results.push(result);
  $(".year-route").outerHTML = yearRoute(run.results.length,true);
  engine.marketCue("season-slot");
  if (reporting && !replayJanuary && run.measured) {
    const data = {mode, puzzle_day: run.date};
    metric("month_" + String(current + 1).padStart(2, "0"), {...data, call: choice ? "picked" : "timeout"});
    if (current === 11) metric("game_complete", data);
  }
  if (reporting && !replayJanuary && mode === "daily" && current === 0) {
    const recent = Array.from({length:6}, (_,i) =>
      new Date(Date.parse(run.date) - (i+1)*86400000).toISOString().slice(0,10));
    const days = 1 + recent.filter(day => read(key("daily",day))?.results?.length).length;
    metric("daily_player", { loyalty: days >= 4 ? "loyal" : "occasional" });
  }
  run.remaining = MOVE_MS;
  run.paperWait = DELIVERY_MS;
  run.deliveryDuration = DELIVERY_MS;
  run.career += hit ? 1 : 0;
  save();
  ocean.dataset.streak = String(streak());
  if (choice)
    engine.submitFx($('[data-act="' + choice + '"]').getBoundingClientRect(), choice);
  const move = (pct > 0 ? "+" : "") + pct.toFixed(2) + "%";
  const outcome = hit ? "Hit" : choice ? "Miss" : "No call";
  $(".command").innerHTML =
    '<div class="ds-next-wrap reveal-dock" role="status"><div class="result-strip">' +
    '<span class="result-outcome ' + (hit ? "hit" : "miss") + '">' +
    (hit ? "✓" : choice ? "×" : "◷") + " " + outcome + '</span>' +
    '<span class="result-move">' + move + '</span></div></div>';
  const card = $(".trading-floor");
  card.classList.add(hit ? "right-call" : "wrong-call");
  const summary = document.createElement("span");
  summary.className = "question sr-only";
  card.append(summary);
  $(".question").textContent =
    (choice ? "You called " + choice.toUpperCase() + ". " : "") +
    "The month closed " +
    direction.toUpperCase() +
    ".";
  const t0 = performance.now(),
    duration = reducedMotionOn() ? 0 : 1650;
  const banner = $(".reveal-dock"),
    verdict = banner.innerHTML,
    finalLine = $(".question").textContent;
  banner.innerHTML = '<div class="call-result">UNSEALING THE TAPE…</div>';
  $(".question").textContent = choice
    ? "Your " + choice.toUpperCase() + " call is locked."
    : "Time is up. Here comes the closing tape.";
  card.classList.remove("right-call", "wrong-call");
  let printed = m.cutoff;
  function reveal(t) {
    const elapsed = Math.max(0, t - t0);
    const approach = duration ? Math.min(1, elapsed / 380) : 1;
    const f = duration ? Math.max(0, Math.min(1, (elapsed - 380) / (duration - 380))) : 1;
    explorer.reveal(
      m.bars.slice(
        m.cutoff + 1,
        m.cutoff + 1 + Math.round(f * (m.bars.length - 1 - m.cutoff)),
      ),
      approach,
      f,
    );
    const tick = m.cutoff + Math.round(f * (m.bars.length - 1 - m.cutoff));
    if (tick > printed) {
      engine.printTick(f);
      printed = tick;
    }
    if (f < 1) animation = requestAnimationFrame(reveal);
    else {
      run.camera = { ...explorer.closingView(), month: current + 1 };
      save();
      banner.innerHTML = verdict;
      $(".question").textContent = finalLine;
      card.classList.add(hit ? "right-call" : "wrong-call");
      const chain = streak();
      engine.ringClose(hit, chain);
      if (hit) showPayout(banner, result, chain);
    }
  }
  animation = requestAnimationFrame(reveal);
  const titleDelay = Math.max(1550, duration + 600);
  hold = setTimeout(() => {
    if (phase !== "feedback") return;
    if (replayJanuary) return;
    const leaf = document.createElement("div");
    leaf.className = "calendar-turn";
    leaf.setAttribute("aria-hidden", "true");
    const nextLabel = current === 11 ? "Year closed" : monthName(current + 1);
    if (current < 11) leaf.classList.add("next-month");
    leaf.dataset.season = gameSeasons[Math.floor(Math.min(current + 1, 11)/3)];
    const letters = Array.from(
      nextLabel,
      (letter, i) =>
        '<i style="--letter:' +
        i +
        '">' +
        (letter === " " ? "&nbsp;" : letter) +
        "</i>",
    ).join("");
    leaf.innerHTML =
      "<small>" +
      (current === 11 ? issue.year : "NEXT BELL") +
      '</small><span class="month-letters">' +
      letters +
      '</span><div class="season-fx">' +
      Array.from(
        { length: 9 },
        (_, i) => '<b style="--n:' + i + ";left:" + (8 + i * 10) + '%"></b>',
      ).join("") +
      "</div>";
    engine.marketCue("turn", leaf.dataset.season);
    card.append(leaf);
  }, titleDelay);
  advance = setTimeout(next, titleDelay + (current < 11 && !replayJanuary ? 2000 : 2450));
}
function showPayout(banner, result, chain) {
  const beats = payoutBeats(chain);
  const start = performance.now();
  const before = result.newScore - result.points;
  const payout = document.createElement("div");
  payout.className = "point-payout";
  payout.style.setProperty("--power", Math.min(chain, 12));
  payout.innerHTML = '<span class="payout-total" aria-hidden="true"></span><span class="points-unit">PTS</span>';
  if (chain > 1) {
    const badge = document.createElement("strong");
    badge.className = "streak-count";
    badge.textContent = chain + " STREAK";
    payout.append(badge);
  }
  const reducedMotion = reducedMotionOn();
  if (!reducedMotion) {
    const sparks = 6 + chain * 2;
    for (let i = 0; i < sparks; i++) {
      const spark = document.createElement("i");
      const angle = Math.PI * (0.04 + 0.92 * i / (sparks - 1));
      const distance = (42 + chain * 3) * (i % 2 ? 1.35 : 1);
      spark.setAttribute("aria-hidden", "true");
      spark.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      spark.style.setProperty("--dy", -Math.sin(angle) * distance + "px");
      payout.append(spark);
    }
  }
  banner.querySelector(".result-outcome").replaceWith(payout);
  const counter = payout.firstElementChild;
  const score = document.querySelector(".ds-score-num");
  payout.setAttribute("aria-label", result.points + " points, " + result.newScore + " total");
  let last = -1;
  function tick(now) {
    const beat = beats.filter(note => note.at * 1000 <= now - start).length;
    if (beat !== last) {
      last = beat;
      const earned = Math.round(result.points * beat / beats.length);
      counter.textContent = "+" + earned;
      if (score) score.textContent = before + earned;
      if (beat && !reducedMotion)
        counter.animate([{transform:"scale(" + (1.08 + chain * .012) + ")"},{transform:"scale(1)"}], {duration:95});
    }
    if (beat < beats.length) animation = requestAnimationFrame(tick);
  }
  tick(start);
}
function next() {
  if (phase !== "feedback") return;
  if (practicing || panel.open || document.hidden) {
    advance = setTimeout(next, 200);
    return;
  }
  if (replayJanuary) {
    home();
    return;
  }
  run.results.length === 12 ? finish(true) : round(true);
}
function finish(justCompleted = false) {
  explorer?.destroy();
  clearFlow();
  setPhase("done");
  engine.finale();
  const wins = total() / 100;
  let best = 0,
    chain = 0;
  for (const r of run.results) {
    chain = r.points ? chain + 1 : 0;
    best = Math.max(chain, best);
  }
  const cells = run.results
    .map((r, i) => {
      const outcome = r.points ? "correct" : r.choice ? "missed" : "no call",
        symbol = r.points ? "✓" : r.choice ? "×" : "–";
      return (
        '<button class="month-cell ' +
        (r.points ? "won" : r.choice ? "lost" : "neutral") +
        '" data-month="' +
        i +
        '" aria-label="' +
        monthName(i) +
        ", " +
        outcome +
        ', review month"><span>' +
        monthName(i).slice(0, 3) +
        "</span><b>" +
        symbol +
        "</b></button>"
      );
    })
    .join("");
  controls.innerHTML =
    '<section class="ds-done closing-sheet"><div class="report"><header><span class="edition">CLOSING REPORT</span><span>' +
    esc(
      mode === "daily"
        ? miniDate(run.date)
        : "Board " + run.board + " · " + run.career + " career hits",
    ) +
    '</span></header><h1 tabindex="-1">' +
    brandText(issue.company) +
    " <small>" +
    issue.year +
    '</small></h1><div class="report-stats"><div><strong>' +
    wins +
    "<small>/12</small></strong><span>Correct calls</span></div><div><strong>" +
    total() +
    "</strong><span>Points</span></div><div><strong>" +
    best +
    '</strong><span>Best streak</span></div></div><div class="month-caption">Select a month to review</div><div class="month-grid">' +
    cells +
    '</div><div class="report-actions"><button data-act="share">Copy result</button><button data-act="more">' +
    (mode === "daily" ? "Play endless" : "Next year") +
    '</button><button data-act="home">Home</button></div></div></section>';
  if (wins > 0) {
    $(".report .edition").textContent = wins === 12 ? "PERFECT YEAR" : mode === "daily" ? "DAILY COMPLETE" : "YEAR COMPLETE";
    if (justCompleted && !reducedMotionOn()) celebrate(controls);
  }
  $(".report h1").focus({ preventScroll: true });
  if (mode === "daily") closingBell(wins,justCompleted);
  $(".month-grid").onclick = (e) => {
    const button = e.target.closest("[data-month]");
    if (!button) return;
    const i = Number(button.dataset.month),
      r = run.results[i],
      m = issue.months[i],
      cut = m.bars[r.cutoff ?? m.legacyCutoff],
      last = m.bars.at(-1);
    panel.innerHTML =
      '<header><h2 id="panel-title">' +
      monthName(i) +
      " " +
      issue.year +
      '</h2><button class="close" data-act="close" aria-label="Close review">×</button></header><div class="panel-body month-review"><p>Your call: <b>' +
      esc(r.choice?.toUpperCase() || "NO CALL") +
      "</b> · Actual: <b>" +
      esc(r.direction.toUpperCase()) +
      "</b> · +" +
      r.points +
      " pts</p><p>" +
      miniDate(cut[0]) +
      " " +
      price(cut[4]) +
      " → " +
      miniDate(last[0]) +
      " " +
      price(last[4]) +
      " (" +
      (r.pct >= 0 ? "+" : "") +
      r.pct.toFixed(2) +
      "%)</p>" +
      paperFor(i) +
      '</div><footer><button data-act="close">Back to report</button></footer>';
    panel.showModal();
  };
}
function closingBell(wins,justCompleted) {
  const reminder = document.createElement("div");
  reminder.className = "closing-reminder";
  reminder.innerHTML = '<button class="next-bell" type="button" aria-haspopup="dialog">Next daily <strong role="timer"></strong></button>';
  $(".report-actions").before(reminder);

  const popup = document.createElement("dialog");
  popup.className = "closing-bell";
  popup.setAttribute("aria-labelledby","closing-bell-title");
  const months = run.results.map((result,i) => {
    const state = result.points ? "correct" : result.choice ? "missed" : "no-call";
    const label = monthName(i)+" · "+state.replace("-"," ");
    return `<span role="img" class="bell-month ${state}" title="${label}" aria-label="${label}">${result.points ? "✓" : result.choice ? "×" : "–"}</span>`;
  }).join("");
  const units = ["Hours","Minutes","Seconds"].map(() =>
    '<span class="clock-unit" aria-hidden="true"><b>00</b></span>').join("");
  popup.innerHTML = `<h2 id="closing-bell-title"><img class="bell-ticker" src="assets/dividend/ticker-pal.png" alt=""><span aria-label="${wins} correct out of 12">${wins}<small>/12</small></span></h2>
    <div class="bell-months" role="group" aria-label="January through December">${months}</div>
    <div class="bell-next">Next daily in</div>
    <div class="bell-clock" role="timer">${units}</div>
    <div class="bell-actions"><button data-act="share">Copy result</button><button class="bell-dismiss" autofocus>View report</button></div>`;
  controls.append(popup);
  const clock = popup.querySelector(".bell-clock");
  const digits = [...clock.querySelectorAll("b")];
  const nextDay = nextEasternMidnight(run.date);
  const nextButton = reminder.firstElementChild;
  nextButton.onclick = () => popup.showModal();
  popup.querySelector(".bell-dismiss").onclick = () => popup.close();
  popup.addEventListener("close",() => nextButton.focus({preventScroll:true}));
  function countdown() {
    const remaining = nextDay-Date.now();
    if (remaining <= 0) {
      reminder.innerHTML = '<button data-act="home">Today’s chart is ready →</button>';
      if (popup.open) popup.close();
      popup.remove();
      clearInterval(clockId);
      clockId = 0;
      return;
    }
    const value = remainingClock(remaining);
    nextButton.querySelector("strong").textContent = value;
    clock.setAttribute("aria-label",value+" until the next daily");
    value.split(":").forEach((pair,i) => {
      const digit = digits[i];
      if (digit.textContent === pair) return;
      digit.textContent = pair;
      if (popup.open && !reducedMotionOn())
        digit.animate([{transform:"perspective(160px) rotateX(-56deg)",opacity:.65},{transform:"none",opacity:1}],{duration:250,easing:"ease-out"});
    });
  }
  if (justCompleted && Date.now()<nextDay) popup.showModal();
  clockId = setInterval(countdown,1000);
  countdown();
}
function menu() {
  freeze();
  engine.marketCue("menu");
  const homeScreen = phase === "intro";
  panel.innerHTML = `<section class="pause-sheet"><h2 id="panel-title">${homeScreen ? "Settings" : "Paused"}</h2>
    <button class="primary" data-act="close" autofocus>${homeScreen ? "Done" : "Resume"}</button>
    <label class="pref-row"><span>Blue/orange candles</span><input type="checkbox" id="chart-contrast" ${root.hasAttribute("data-chart-contrast") ? "checked" : ""}></label>
    <label class="pref-row"><span>Calmer effects</span><input type="checkbox" id="calmer-effects" ${root.hasAttribute("data-calm") ? "checked" : ""}></label>
    ${!homeScreen && mode === "endless" ? `<label><input type="checkbox" id="relaxed" ${read("relaxed") ? "checked" : ""}> No timer</label>` : '<button class="quiet untimed-lock" data-act="locked-time">No timer · Locked</button>'}
    ${homeScreen ? "" : '<button class="quiet" data-act="home">Back to home</button>'}</section>`;
  if (!panel.open) panel.showModal();
  $("#chart-contrast").onchange = ({target}) => {
    write("chartContrast", target.checked);
    root.toggleAttribute("data-chart-contrast", target.checked);
    if (phase === "answering" || phase === "news") explorer?.redraw();
    engine.marketCue("switch");
  };
  $("#calmer-effects").onchange = ({target}) => {
    write("calmerEffects", target.checked);
    root.toggleAttribute("data-calm", target.checked);
    root.dispatchEvent(new Event("motionchange"));
    engine.marketCue("switch");
  };
  $("#relaxed")?.addEventListener("change", (e) => {
    engine.marketCue("switch");
    write("relaxed", e.target.checked);
  });
}
panel.onclose = () => {
  engine.marketCue("switch");
  clock();
};
$("#menu").onclick = menu;
document.addEventListener("visibilitychange", () => {
  if (!practicing && document.hidden && phase === "answering" && !panel.open)
    menu();
  else if (!document.hidden) clock();
});
window.addEventListener("pagehide", freeze);
document.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    practicing ||
    e.defaultPrevented
  )
    return;
  if (e.key === "Escape" && phase === "news" && !panel.open) {
    e.preventDefault();
    $(".fold-paper").click();
    return;
  }
  if (
    (e.key === "Escape" || e.code === "KeyP") &&
    ["answering", "news", "feedback", "preview"].includes(phase)
  ) {
    e.preventDefault();
    panel.open ? panel.close() : menu();
    return;
  }
  if (panel.open || phase !== "answering") return;
  const dir = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" }[
    e.code
  ];
  if (dir) {
    e.preventDefault();
    call(dir);
  }
});
function paperFor(i) {
  const month = issue.months[i].bars[0][0].slice(0,7);
  return newspaper(issue,i,run.news[i],editions[month],miniDate,esc,pressLeads);
}

function openingDesk() {
  clearFlow();
  setPhase("opening");
  const reduced = reducedMotionOn();
  controls.innerHTML = `<section class="opening-floor printed"><div class="opening-center">${yearStamp(issue)}<div class="ready-slot"><button class="opening-ready" hidden>I'm Ready!</button></div></div></section>`;
  const readyButton = $(".opening-ready");
  async function reveal() {
    const logo = $(".stamp-logo"), name = $(".stamp-name"), year = $(".stamp-year");
    const image = new Image();
    image.src = logo.querySelector("image").getAttribute("href");
    try { await image.decode(); } catch { /* Keep the game playable if artwork fails. */ }
    if (!logo.isConnected) return;
    const pen = logo.querySelector("path");
    if (!reduced) {
      await pen.animate([{strokeDashoffset:1},{strokeDashoffset:0}], {
        duration:900, easing:"ease-in-out", fill:"forwards"
      }).finished;
    }
    pen.style.strokeDashoffset = "0";
    let length = reduced ? issue.company.length : 0;
    function typeNext() {
      if (!name.isConnected) return;
      name.textContent = issue.company.slice(0,length);
      if (length < issue.company.length) {
        length++;
        hold = setTimeout(typeNext,75);
      } else {
        countYear(year,issue.year,reduced,beat => engine.yearBeat(beat),() => {
          readyButton.hidden = false;
          readyButton.focus({preventScroll:true});
        });
      }
    }
    typeNext();
  }
  openingPaperDue = performance.now() + 2000;
  function reportGuide(name) {
    if (!reporting || replayJanuary || !run.measured) return;
    run.guideEvents ??= [];
    if (run.guideEvents.includes(name)) return;
    run.guideEvents.push(name);
    metric("tutorial_"+name,{mode,puzzle_day:run.date});
    save();
  }
  function launch() {
    closeGuide?.();
    closeGuide = undefined;
    practicing = guidePending = false;
    if (replayJanuary) {
      replayJanuary = false;
      const prior = read(key("daily"));
      return prior?.results.length === 12 ? start("endless",read(key("endless"))?.results.length === 12) : start("daily");
    }
    run.briefed = true;
    if (!run.results.length) {
      run.paperWait = Math.max(0,openingPaperDue-performance.now());
      run.deliveryDuration = 2000;
    }
    save();
    round(false,true);
  }
  readyButton.addEventListener("click", () => {
    readyButton.disabled = true;
    engine.marketCue("switch");
    if (!guidePending) return launch();
    practicing = true;
    closeGuide = practicePopup({
      host: controls, history: history[issue.id], reduced,
      cue: name => engine.marketCue(name),
      tick: progress => engine.printTick(progress),
      payout: () => engine.ringClose(true,1),
      report: reportGuide,
      complete: () => write("twoWeekPracticeCompleted",true),
      onDone: launch,
    });
  }, {once:true});
  reveal();
}
function guidedDaily(manual) {
  const prior = read(key("daily"));
  replayJanuary = manual && !!prior?.results?.length;
  guidePending =
    manual || !read("twoWeekPracticeCompleted");
  start("daily");
}
document.addEventListener("click", e => {
  if (e.target.closest('[data-act="daily"], [data-act="endless"], [data-act="learn"], [data-act="home"], [data-act="more"], [data-act="share"], [data-month], .guide-note button[aria-label], .month-review a')) engine.marketCue("switch");
}, true);
document.addEventListener("click", async (e) => {
  const tab = e.target.closest("[data-view]");
  if (tab && (phase === "answering" || phase === "news")) {
    const news = tab.dataset.view === "news";
    engine.marketCue(news ? "paper" : "switch");
    if (news) freeze();
    setPhase(news ? "news" : "answering");
    $(".trading-floor").classList.toggle("reading-news", news);
    $(".news-room").hidden = !news;
    const delivery = $(".paper-delivery"),
      fold = $(".fold-paper");
    delivery.setAttribute("aria-expanded", String(news));
    delivery.hidden = news;
    fold.hidden = !news;
    (news ? fold : delivery).focus();
    if (!news) clock();
    return;
  }
  const a = e.target.closest("[data-act]")?.dataset.act;
  if (a === "locked-time") {
    engine.marketCue("locked");
    panel.innerHTML = '<section class="pause-sheet"><h2 id="panel-title">Endless only</h2><p>Choose No timer in Endless mode.</p><button class="primary" data-act="back-settings">Got it</button></section>';
    panel.querySelector("button").focus();
    return;
  }
  if (a === "back-settings") {
    menu();
    panel.querySelector(".untimed-lock").focus();
    return;
  }
  if (!a) return;
  if (a === "home") {
    freeze();
    if (panel.open) panel.close();
    home();
  }
  if (a === "learn") guidedDaily(true);
  if (a === "menu") menu();
  if (a === "close") panel.close();
  if (a === "daily") guidedDaily(false);
  if (a === "endless") start("endless");
  if (a === "more") {
    const prev = read(key("endless"));
    start("endless", prev?.results.length === 12);
  }
  if (a === "up" || a === "down") call(a);
  if (a === "share") {
    const s =
      "Daily Dividend · " +
      issue.company +
      " " +
      issue.year +
      " · " +
      (mode === "daily" ? miniDate(run.date) : "After hours") +
      "\n" +
      run.results
        .map((r) => (r.points ? "🟩" : r.choice ? "🟥" : "⬛"))
        .join("") +
      " " +
      total() / 100 +
      "/12" +
      (run.usedUntimed ? " · No timer" : "") + "\n" + document.querySelector('link[rel="canonical"]').href;
    try {
      await navigator.clipboard.writeText(s);
      const button = e.target.closest('[data-act="share"]');
      button.textContent = "Copied!";
      setTimeout(() => { button.textContent = "Copy result"; },1800);
      notify("Receipt copied.");
    } catch {
      $(".closing-bell[open]")?.close();
      panel.innerHTML =
        '<header><h2 id="panel-title">Your receipt</h2></header><div class="panel-body"><textarea readonly aria-label="Share receipt"></textarea></div><footer><button data-act="close">Close</button></footer>';
      panel.querySelector("textarea").value = s;
      panel.showModal();
      panel.querySelector("textarea").select();
    }
  }
});
// A pane picks a fresh color while dark, before its next afterglow.
function chooseWindowColor(flare) {
  flare.querySelector("use").setAttribute("href",Math.random()<.5 ? "#window-atlas" : "#window-atlas-alt");
}
document.querySelectorAll(".office-flare").forEach(chooseWindowColor);
$(".home-windows").addEventListener("animationiteration", e => {
  if (e.animationName === "office-afterglow") chooseWindowColor(e.target);
});

home();
