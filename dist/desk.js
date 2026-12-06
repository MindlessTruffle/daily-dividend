import {chartMarkup,createChart} from "./explorer.js";

// The rehearsal uses a simulated finish. Scored rounds always use historical closes.
function practiceCandles(known, dates, side) {
  const initial = known.at(-1)[4];
  const unit = Math.max(initial*.008, known.at(-1)[2]-known.at(-1)[3]);
  const sign = side === "up" ? 1 : -1;
  let open = initial;
  return dates.map((date,i) => {
    const close = initial + sign * unit * (0.24*(i+1) + 0.22*Math.sin(i*2));
    const bar = [date,open,Math.max(open,close)+unit*.18,Math.min(open,close)-unit*.14,close];
    open = close;
    return bar;
  });
}

export function practicePopup({host,history,reduced,cue,tick,payout,report,complete,onDone}) {
  const modal = document.createElement("dialog");
  modal.className = "practice-popup";
  modal.setAttribute("aria-labelledby","practice-title");
  modal.innerHTML = `<small>Practice · No points</small><h2 id="practice-title" aria-live="polite">Open the chart</h2>
    ${chartMarkup}<p class="practice-hint"></p>
    <div class="practice-choices" hidden><button data-practice="down">▼ Down</button><button data-practice="up">▲ Up</button></div>
    <div class="practice-finish" hidden><button class="enter-chart"></button></div>
`;
  host.append(modal);
  modal.oncancel = e => e.preventDefault();
  modal.showModal();
  const end = Date.parse(history.at(-1)[0]);
  const split = history.findIndex(b => Date.parse(b[0]) > end-14*86400000);
  const known = history.slice(0,split), dates = history.slice(split).map(b=>b[0]);
  const chart = createChart(modal.querySelector(".chart-lab"),known,dates.length,()=>{},cue);
  chart.ready();
  const plot = modal.querySelector(".chart-plot");
  const cover = document.createElement("div");
  cover.className = "open-chart-prompt";
  cover.textContent = "Tap 1Y below ↓";
  plot.append(cover);
  plot.querySelector("canvas").hidden = true;
  const heading = modal.querySelector("h2"), hint = modal.querySelector(".practice-hint");
  const ranges = [...modal.querySelectorAll("[data-range]")], choices = modal.querySelector(".practice-choices");
  let frame = 0, finishTimer = 0, submitted = false, step = 0;
  function prompt() {
    ranges.forEach((b,i)=>{
      b.disabled = i!==step;
      b.classList.toggle("next-range",i===step);
      b.setAttribute("aria-pressed",String(step>0 && i===step-1));
    });
    if (step < ranges.length) {
      const [rise,fall] = host.closest(".ds-root").hasAttribute("data-chart-contrast") ? ["Blue","Orange"] : ["Green","Red"];
      heading.textContent = ["See one year","Tap 3M for three months","Tap 1M for one month"][step];
      hint.textContent = [
        "Each month, guess whether the stock will finish higher or lower two weeks later.",
        "Each candle shows one trading day.",
        `${rise} means the price rose from open to close. ${fall} means it fell.`,
      ][step];
      ranges[step].focus();
    } else {
      heading.textContent = "Look ahead two weeks";
      hint.textContent = "Will the price end higher or lower than the last candle? Pick Up or Down.";
      choices.hidden = false;
      choices.firstElementChild.focus();
    }
  }
  report("start");
  prompt();
  ranges.forEach((b,i)=>b.addEventListener("click",()=>{
    if(i!==step)return;
    if(step===0) {
      cover.remove();
      plot.querySelector("canvas").hidden = false;
    }
    report(["1y","3m","1m"][step++]);
    prompt();
  }));
  choices.onclick = e => {
    const side = e.target.closest("[data-practice]")?.dataset.practice;
    if (!side || submitted || step!==3) return;
    submitted = true;
    choices.hidden = true;
    heading.textContent = side === "up" ? "You picked Up" : "You picked Down";
    hint.textContent = "Watch the next two weeks unfold.";
    const tape = practiceCandles(known,dates,side);
    const start = performance.now(), duration = reduced ? 850 : 2050;
    let shown = 0;
    // The practice call resolves even if the browser suspends animation frames.
    finishTimer = setTimeout(() => {
      cancelAnimationFrame(frame);
      heading.textContent = side === "up" ? "It finished higher!" : "It finished lower!";
      hint.textContent = "Same idea each month. Make 12 two-week predictions to finish the year.";
      modal.querySelector(".practice-finish").hidden = false;
      modal.querySelector(".enter-chart").focus();
      complete();
      report("complete");
      chart.reveal(tape,1,1);
      payout();
    }, duration);
    chart.lock(tape);
    cue("switch");
    function print(now) {
      const progress = Math.max(0,Math.min(1,(now-start)/duration));
      const count = Math.floor(tape.length*progress);
      chart.reveal(tape.slice(0,count),Math.min(1,progress*4),progress);
      if (count>shown) tick(progress);
      shown = count;
      if (progress<1) frame=requestAnimationFrame(print);
    }
    frame=requestAnimationFrame(print);
  };
  const enter=modal.querySelector(".enter-chart");
  enter.textContent="Play";
  enter.onclick=onDone;
  return () => {clearTimeout(finishTimer);cancelAnimationFrame(frame);chart.destroy();modal.close();modal.remove();};
}
