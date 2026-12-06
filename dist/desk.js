import {chartMarkup,createChart} from "./explorer.js";

// The rehearsal uses a simulated finish. Scored rounds always use historical closes.
function practiceCandles(known, dates, side) {
  const initial = known.at(-1)[4];
  const unit = Math.max(initial*.008, known.at(-1)[2]-known.at(-1)[3]);
  const sign = side === "up" ? 1 : -1;
  let open = initial;
  return dates.map((date,i) => {
    const close = initial + sign * unit * [.55,.34,.86,1.15,.98,1.62,1.94][i];
    const bar = [date,open,Math.max(open,close)+unit*.18,Math.min(open,close)-unit*.14,close];
    open = close;
    return bar;
  });
}

export function practicePopup({host,history,reduced,paper,cue,tick,payout,report,complete,onDone}) {
  const modal = document.createElement("dialog");
  modal.className = "practice-popup";
  modal.setAttribute("aria-labelledby","practice-title");
  modal.innerHTML = `<small>Practice tape · Unscored</small><h2 id="practice-title" aria-live="polite">Explore one year</h2>
    ${chartMarkup}<p class="practice-hint">A green candle closes higher than it opens. A red one closes lower.</p>
    <div class="practice-choices" hidden><button data-practice="down">▼ Down</button><button data-practice="up">▲ Up</button></div>
    <div class="practice-finish" hidden><button class="sample-paper"><img alt="" src="assets/dividend/mail-full.png"> Read paper</button><button class="enter-chart"></button></div>
`;
  host.append(modal);
  modal.oncancel = e => e.preventDefault();
  modal.showModal();
  const known = history.slice(0,-7), dates = history.slice(-7).map(b=>b[0]);
  const chart = createChart(modal.querySelector(".chart-lab"),known,dates.length,()=>{},cue);
  chart.ready();
  const heading = modal.querySelector("h2"), hint = modal.querySelector(".practice-hint");
  const ranges = [...modal.querySelectorAll("[data-range]")], choices = modal.querySelector(".practice-choices");
  let frame = 0, submitted = false, step = 0;
  function prompt() {
    ranges.forEach((b,i)=>{b.disabled = i!==step;});
    if (step < ranges.length) {
      heading.textContent = ["Tap 1Y","Zoom to 3M","Zoom to 1M"][step];
      ranges[step].focus();
    } else {
      heading.textContent = "Where will it close?";
      hint.textContent = "Pick up or down to print the practice tape.";
      choices.hidden = false;
      choices.firstElementChild.focus();
    }
  }
  report("start");
  prompt();
  ranges.forEach((b,i)=>b.addEventListener("click",()=>{
    if(i!==step)return;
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
      hint.textContent = "The mailbox delivers four stories each month.";
      modal.querySelector(".practice-finish").hidden = false;
      modal.querySelector(".enter-chart").focus();
      report("complete");
      complete();
    }
    frame=requestAnimationFrame(print);
  };
  const read=modal.querySelector(".sample-paper");
  let paperDialog;
  read.onclick = () => {
    paperDialog = document.createElement("dialog");
    paperDialog.className = "paper-dialog";
    paperDialog.setAttribute("aria-label","The Dividend Dispatch");
    paperDialog.innerHTML = `<div class="paper-page">${paper()}</div><footer><button class="fold-edition">Fold paper</button><button class="paper-play">Play</button></footer>`;
    host.append(paperDialog);
    paperDialog.querySelector(".fold-edition").onclick=()=>paperDialog.close();
    paperDialog.querySelector(".paper-play").onclick=onDone;
    paperDialog.addEventListener("close",()=>{paperDialog?.remove();paperDialog=null;},{once:true});
    paperDialog.showModal();
    cue("paper");
  };
  const enter=modal.querySelector(".enter-chart");
  enter.textContent="Play";
  enter.onclick=onDone;
  return () => {cancelAnimationFrame(frame);chart.destroy();paperDialog?.remove();modal.close();modal.remove();};
}
