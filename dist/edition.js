import { filePhotos } from "./press-photos.js";
export const gameSeasons = ["winter", "spring", "summer", "autumn"];

export function yearRoute(completed, changed = false) {
  const currentMonth = Math.min(12,completed + (changed ? 0 : 1));
  const arrow = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h3v4h3v1H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V4h3z"/></svg>';
  const panes = gameSeasons.map((season,index) => {
    const cells = Array.from({length:3}, (_,i) => {
      const month = index*3+i+1;
      const fresh = changed && month===completed ? " new-slot" : "";
      const pointer = month===currentMonth ? `<span class="rail-here">You are<br>Here${arrow}</span>` : "";
      return `<b class="rail-slot${month<=completed ? " filled" : ""}${fresh}">${pointer}</b>`;
    }).join("");
    return `<span class="season-pane" data-season="${season}" aria-hidden="true"><span class="rail-cells">${cells}</span></span>`;
  }).join("");
  const marker = label => `<span class="rail-pointer" aria-hidden="true">${label}${arrow}</span>`;
  return `<div class="year-route${changed?" rail-pop":""}" role="progressbar" aria-label="Year progress" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${completed}" aria-valuetext="Month ${currentMonth}, ${completed} of 12 calls completed">
    <div class="rail-ends">${marker("start")}${marker("end")}</div><div class="rail-track">${panes}</div><div class="rail-month" aria-hidden="true">Month [${currentMonth}/12]</div></div>`;
}

export function yearStamp(issue) {
  const logo = issue.company.toLowerCase();
  return `<div class="opening-stamp" role="img" aria-label="Predict the monthly stock price of ${issue.company} in ${issue.year}">
    <small>Predict the monthly stock price of</small><div class="stamp-line"><svg class="stamp-logo" viewBox="0 0 64 64" aria-hidden="true"><defs><mask id="pencil-reveal"><path pathLength="1" d="M-5 1 L69 5 L-5 13 L69 19 L-5 27 L69 33 L-5 41 L69 47 L-5 55 L69 61 L-5 68" /></mask></defs><image href="assets/dividend/stamp-${logo}.png" width="64" height="64" mask="url(#pencil-reveal)"/></svg>
    <strong class="stamp-name-slot" data-company="${issue.company}"><span class="stamp-name"></span></strong></div><small>in</small><div><canvas class="stamp-year" width="23" height="7" aria-hidden="true"></canvas></div></div>`;
}

// Five-by-seven bitmap numerals keep the same baseline and pixel pitch throughout the count.
const numerals = [
  [14,17,19,21,25,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],
  [30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
  [14,16,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,1,14],
];
export function countYear(canvas,year,reduced,onBeat,onSettled) {
  const ctx=canvas.getContext("2d"), start=performance.now();
  const digits = String(year).split("").map(Number);
  const spinMs = 900, pauseMs = 150, leadMs = 320, finalHoldMs = 700;
  const reelMs = spinMs + pauseMs;
  const spinEnd = (digits.length-1)*reelMs + spinMs;
  let lastBeat = -1;
  function numeral(digit, column, offset) {
    numerals[digit].forEach((row,y) => {
      for(let x=0;x<5;x++) if(row & (16>>x)) ctx.fillRect(column*6+x,y+offset,1,1);
    });
  }
  function draw(now) {
    if (!canvas.isConnected) return;
    const elapsed = reduced ? spinEnd + finalHoldMs : now-start-leadMs;
    ctx.clearRect(0,0,23,7);
    ctx.fillStyle="#fff2cf";
    let visible = "";
    digits.forEach((target,i) => {
      const progress = Math.min(1,Math.max(0,(elapsed-i*reelMs)/spinMs));
      const turns = (10+target)*(1-(1-progress)**2);
      const value = Math.floor(turns);
      const offset = Math.floor((turns-value)*8);
      visible += value%10;
      numeral(value%10,i,-offset);
      if(offset) numeral((value+1)%10,i,8-offset);
    });
    canvas.dataset.year = visible;
    const beat = elapsed >= spinEnd ? 8 : Math.floor(Math.max(0,elapsed)/reelMs*2);
    if(beat !== lastBeat && !reduced) onBeat(beat);
    lastBeat = beat;
    if(elapsed < spinEnd + finalHoldMs) requestAnimationFrame(draw);
    else onSettled();
  }
  draw(start);
}

export function newspaper(issue, month, items, extras, formatDate, esc, pressLeads) {
  const m = issue.months[month], tape = m.bars.slice(0,m.cutoff+1), last = tape.at(-1);
  const money = value => "$"+value.toFixed(2);
  const issueDate = new Date(last[0]+"T12:00Z").toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
  const briefs = items.slice();
  if (briefs.length === 1) {
    const supplement = m.news.find(n => !briefs.some(b => b.url === n.url));
    if (supplement) briefs.push(supplement);
  }
  const [wire, photo] = extras;
  const local = briefs.map(item => {
    const market = item.source === "Market tape";
    const body = market
      ? `The five-session S&P 500 move above gives traders a benchmark for ${issue.company}. Over the same five trading intervals, ${issue.symbol} moved from ${money(tape.at(-6)[4])} to ${money(last[4])}. The two series can move in different directions.`
      : `On the trading desk, ${issue.company} opened the month at ${money(tape[0][1])}. Through ${formatDate(last[0])}, shares traded between ${money(Math.min(...tape.map(b=>b[3])))} and ${money(Math.max(...tape.map(b=>b[2])))}. The last available close was ${money(last[4])}.`;
    return {...item, section:market?"Market tape":"Company desk",body:item.body || body, quote:pressLeads[item.url]};
  });
  // Keep every figure on the same side of the player's information cutoff.
  const biggest = tape.reduce((best,bar)=>Math.abs(bar[4]/bar[1]-1)>Math.abs(best[4]/best[1]-1)?bar:best);
  const change = 100*(biggest[4]/biggest[1]-1);
  const spotlight = {section:"Trading floor",date:biggest[0],title:`${issue.symbol}’s biggest session so far: ${Math.abs(change).toFixed(1)}% ${change>=0?"higher":"lower"}`,
    body:`Shares opened at ${money(biggest[1])} and closed at ${money(biggest[4])}. That was the largest open-to-close percentage move so far this month. The session’s high was ${money(biggest[2])} and its low was ${money(biggest[3])}.`,source:"Daily Dividend price archive"};
  const articles = [...local,spotlight,wire].slice(0,4);
  const story = (a,i) => {
    const image = a === wire ? filePhotos[a.filePhoto] : a === spotlight ? filePhotos.floor :
      a.source === "Market tape" ? filePhotos.market : filePhotos[issue.company.toLowerCase()];
    return `<article class="press-story ${i===0?"lead-story":""}"><div class="press-kicker">${esc(a.section)} · ${formatDate(a.date)}</div>
    <h3>${esc(a.title)}</h3><figure class="story-photo"><img loading="lazy" decoding="async" alt="${esc(image.title)}" src="${esc(image.image)}"><figcaption>File photo · ${esc(image.title)}</figcaption></figure><details><summary>Story details</summary>
    ${a.quote ? `<blockquote>“${esc(a.quote)}” <cite>— ${esc(a.source)}</cite></blockquote>` : ""}
    <p>${esc(a.body)}</p><div class="press-credit">${esc(a.source)}${a.license ? " · CC BY-SA 4.0" : ""}</div><small class="press-credit">Photo: ${esc(image.credit)}</small></details></article>`;
  };
  const picture = photo?.image ? `<details open class="picture-wire"><summary>Photo archive · ${formatDate(photo.date)}</summary><figure>
    <img loading="lazy" alt="${esc(photo.title)}" src="${esc(photo.image)}"><figcaption>${esc(photo.title)} · ${esc(photo.credit)}</figcaption></figure></details>` : "";
  return `<div class="broadsheet"><header><small>WALL STREET &nbsp; ✦ &nbsp; FINANCIAL EDITION</small><h2>The Dividend Dispatch</h2><div class="press-folio"><b>${issueDate}</b><span>${esc(issue.company)} · ${esc(issue.symbol)}</span></div></header><div class="press-columns">${articles.map(story).join("")}</div>${picture}</div>`;

}

export function celebrate(host) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const shower = document.createElement("div");
  shower.className = "closing-confetti";
  shower.setAttribute("aria-hidden","true");
  for (let i=0;i<56;i++) {
    const piece = document.createElement("i");
    piece.style.cssText = `left:${Math.random()*100}%;--drift:${Math.random()*150-75}px;--spin:${Math.random()*600-300}deg;animation-delay:${Math.random()*.48}s;background:${["#95e8b7","#ffc875","#f68e9b","#95cafa"][i%4]}`;
    shower.append(piece);
  }
  host.append(shower);
  setTimeout(()=>shower.remove(),3200);
}
