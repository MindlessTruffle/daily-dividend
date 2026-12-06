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
  modal.innerHTML = `<small>Practice tape · Unscored</small><h2 id="practice-title" aria-live="polite">Explore one year</h2>
    ${chartMarkup}<p class="practice-hint">A green candle closes higher than it opens. A red one closes lower.</p>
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
  cover.textContent = "Open the chart below ↓";
  plot.append(cover);
  plot.querySelector("canvas").hidden = true;
  const heading = modal.querySelector("h2"), hint = modal.querySelector(".practice-hint");
  const ranges = [...modal.querySelectorAll("[data-range]")], choices = modal.querySelector(".practice-choices");
  let frame = 0, submitted = false, step = 0;
  function prompt() {
    ranges.forEach((b,i)=>{
      b.disabled = i!==step;
      b.classList.toggle("next-range",i===step);
      b.setAttribute("aria-pressed",String(step>0 && i===step-1));
    });
    if (step < ranges.length) {
      heading.textContent = ["Tap 1Y","Zoom to 3M","Zoom to 1M"][step];
      hint.textContent = step === 0 ? "Choose 1Y to see a year of trading." : (host.closest(".ds-root").hasAttribute("data-chart-contrast") ? "Blue closes above its open. Orange closes below." : "Green closes above its open. Red closes below.");
      ranges[step].focus();
    } else {
      heading.textContent = "Up or down in two weeks?";
      hint.textContent = "Pick up or down to print the practice tape.";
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
    heading.textContent = side === "up" ? "Up call locked" : "Down call locked";
    hint.textContent = "Watch the closing candles.";
    const tape = practiceCandles(known,dates,side);
    chart.lock(tape);
    cue("switch");
    const start = performance.now(), duration = reduced ? 850 : 2050;
    let shown = 0;
    function print(now) {
      const progress = Math.min(1,(now-start)/duration);
      const count = Math.floor(tape.length*progress);
      chart.reveal(tape.slice(0,count),Math.min(1,progress*4),progress);
      if (count>shown) tick(progress);
      shown = count;
      if (count<tape.length) { frame=requestAnimationFrame(print); return; }
      payout();
      heading.textContent = "Right on the money!";
      hint.textContent = "Ready for your first two-week call?";
      modal.querySelector(".practice-finish").hidden = false;
      modal.querySelector(".enter-chart").focus();
      report("complete");
      complete();
    }
    frame=requestAnimationFrame(print);
  };
  const enter=modal.querySelector(".enter-chart");
  enter.textContent="Play";
  enter.onclick=onDone;
  return () => {cancelAnimationFrame(frame);chart.destroy();modal.close();modal.remove();};
}
