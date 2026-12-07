// Daily candles are indexed by trading session. Drawings use price/session
// coordinates so they remain attached when the viewport or scale changes.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const bodyCenter = bar => (bar[1] + bar[4]) / 2;

function cameraPrice(bars, position) {
  const index = Math.floor(position);
  const fraction = position - index;
  const ease = fraction * fraction * (3 - 2 * fraction);
  const from = bodyCenter(bars[index]);
  return from + (bodyCenter(bars[Math.min(index + 1, bars.length - 1)]) - from) * ease;
}

const dateLabel = (d) =>
  new Date(d + "T12:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
function toolIcon(name) {
  return `<img class="tool-icon" alt="" src="assets/dividend/tool-${name}.png?v=ink2">`;
}
export const chartMarkup = `<section class="chart-lab">
  <div class="chart-tools" role="toolbar" aria-label="Chart controls">
    <div class="ranges"><button data-range="year">1Y</button><button data-range="63">3M</button><button data-range="21">1M</button></div>
    <div class="instruments">
      <button data-tool="pan" aria-label="Pan" aria-pressed="true" title="Drag to pan">${toolIcon("pan")}</button>
      <button data-tool="line" aria-label="Trend line" aria-pressed="false" title="Trend line: connect two points">${toolIcon("line")}</button>
      <button data-tool="level" aria-label="Price level" aria-pressed="false" title="Mark a price level">${toolIcon("level")}</button>
      <button data-tool="pen" aria-label="Freehand pen" aria-pressed="false" title="Draw freehand">${toolIcon("pencil")}</button>
      <button data-undo aria-label="Undo drawing" title="Undo last drawing" disabled>${toolIcon("undo")}</button>
    </div>
    <div class="chart-nav">
      <button data-zoom="1.35" aria-label="Zoom out" title="Zoom out">${toolIcon("zoom-out")}</button>
      <button data-zoom=".74" aria-label="Zoom in" title="Zoom in">${toolIcon("zoom-in")}</button>
      <button data-fit aria-pressed="true" title="Fit price range">Fit Y</button>
      <button data-reset aria-label="Latest candle" title="Return to latest candle">${toolIcon("latest")}</button>
    </div>
  </div><div class="chart-plot"><canvas class="tape" tabindex="0" role="img" aria-label="Historical candlestick chart. Drag to pan, scroll to zoom, or use left and right arrow keys."></canvas><div class="chart-replay" hidden><span>YEAR IN REVIEW</span><b></b></div></div></section>`;
export function createChart(host, known, sealed, sound) {
  const canvas = host.querySelector("canvas"),
    g = canvas.getContext("2d"),
    replay = host.querySelector(".chart-replay"),
    cut = known.length - 1,
    total = known.length + sealed;
  let bars = known.slice(),
    end = total,
    count = Math.min(63 + sealed, total),
    shown = known.length,
    playing = true,
    locked = false,
    fitY = true,
    yShift = 0,
    tool = "pan",
    hover = null,
    anchor = null,
    draft = null,
    drag = null,
    pinch = null,
    view;
  const root = host.closest(".ds-root");
  const ranges = [...host.querySelectorAll("[data-range]")];
  let lastRangeCount, revealStart, heldScale;
  const printTimes = [];
  const bloomMs = 320;
  let fadeFrame = 0;
  let landingGlow;
  function lightScreenEdge(finalClose) {
    if (landingGlow) return;
    landingGlow = document.createElement("div");
    landingGlow.className = "landing-glow";
    landingGlow.dataset.move = finalClose > known[cut][4] ? "up" : finalClose < known[cut][4] ? "down" : "flat";
    landingGlow.setAttribute("aria-hidden","true");
    (host.closest("dialog") || root || document.body).append(landingGlow);
    const calm = root?.hasAttribute("data-calm") || motionPreference.matches;
    const pulse = landingGlow.animate([
      {opacity:calm ? .12 : .62},
      {opacity:calm ? .24 : .88, offset:calm ? .45 : .22},
      {opacity:0}
    ], {duration:calm ? 520 : 740,easing:"ease-in-out"});
    pulse.onfinish = () => landingGlow.remove();
  }
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  function revealSessions() {
    const width = canvas.clientWidth;
    const plotWidth = width - (width > 650 ? 98 : 55);
    // Widen the time window on desktops while leaving room for thicker candles.
    if (width <= 650) return Math.min(total, Math.max(10,Math.floor(plotWidth / 8)));
    return Math.min(total, Math.round(58 * Math.sqrt(Math.max(280, plotWidth) / 335)));
  }
  const floor = host.closest(".trading-floor");
  let topInset = 5,
    bottomInset = 20;
  const marks = [],
    pointers = new Map();
  function bounds() {
    count = clamp(count, 10, total);
    end = clamp(end, count, cut + 0.5 + count / 2);
  }
  function draw() {
    if (lastRangeCount !== count) {
      lastRangeCount = count;
      for (const button of ranges) {
        const sessions =
          button.dataset.range === "year"
            ? total
            : Math.min(total, Number(button.dataset.range) + sealed);
        button.setAttribute("aria-pressed", String(count === sessions));
      }
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 10 || h < 10) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    const left = w > 650 ? 34 : 8,
      right = w - (w > 650 ? 64 : 47),
      top = topInset,
      bottom = Math.max(top + 30, h - bottomInset),
      step = (right - left) / count,
      start = end - count;
    const lo = Math.max(0, Math.floor(start)),
      hi = Math.min(shown, Math.ceil(end)),
      visible = bars.slice(lo, hi);
    if (!visible.length) return;
    const low = Math.min(...visible.map((b) => b[3])),
      high = Math.max(...visible.map((b) => b[2])),
      pad = (high - low || 1) * 0.018,
      fullMin = low - pad,
      fullMax = high + pad;
    const span = (fullMax - fullMin) / (fitY || playing ? 1 : 1.25);
    const center = clamp(
      (visible.at(-1)[4] + (low + high) / 2) / 2,
      fullMin + span / 2,
      fullMax - span / 2,
    );
    const min = (heldScale?.min ?? (center - span / 2)) + yShift,
      max = (heldScale?.max ?? (center + span / 2)) + yShift;
    const x = (i) => left + (i - start + 0.5) * step,
      y = (p) => bottom - ((p - min) / (max - min)) * (bottom - top);
    view = {
      min, max,
      start,
      step,
      left,
      right,
      top,
      bottom,
      x,
      y,
      index: (px) => start + (px - left) / step - 0.5,
      price: (py) => min + ((bottom - py) / (bottom - top)) * (max - min),
    };
    function line(ax, ay, bx, by, color, dash = [], width = 1) {
      g.strokeStyle = color;
      g.setLineDash(dash);
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
      g.setLineDash([]);
    }
    g.font = (w > 650 ? "17" : "14") + "px VT323, monospace";
    g.textAlign = "left";
    const rows = h < 150 ? 2 : 4;
    for (let i = 0; i <= rows; i++) {
      const v = min + (i * (max - min)) / rows,
        py = y(v);
      line(left, py, right, py, "#acbeae30");
      g.fillStyle = "#bdc9bf";
      g.fillText(v.toFixed(2), right + 4, py + 4);
    }
    const tick = Math.max(1, Math.ceil(count / (w > 650 ? 8 : 4)));
    for (let i = Math.ceil(start / tick) * tick; i < hi; i += tick) {
      line(x(i), top, x(i), bottom, "#acbeae21");
      g.fillStyle = "#c0cec2";
      g.textAlign = "center";
      g.fillText(
        dateLabel(bars[i][0]),
        clamp(x(i), left + 32, right - 30),
        bottom + 15,
      );
    }
    g.save();
    g.beginPath();
    g.rect(left, top - 3, right - left, bottom - top + 4);
    g.clip();
    if (!playing && end > cut) {
      const boundary = x(cut) + step / 2;
      g.fillStyle = "#0b161949";
      const sealedEdge = Math.min(right, x(total - 0.5));
      g.fillRect(boundary, 0, sealedEdge - boundary, bottom);
      line(boundary, 0, boundary, bottom, "#f0ca80aa", [3, 4]);
      line(
        left,
        y(known[cut][4]),
        right,
        y(known[cut][4]),
        "#e4bb75aa",
        [4, 4],
      );
      if (shown === known.length && sealedEdge - boundary > 42) {
        g.fillStyle = "#c8cbbd";
        g.textAlign = "center";
        g.fillText("SEALED", (boundary + sealedEdge) / 2, top + 14);
      }
    }
    const blueOrange = root?.hasAttribute("data-chart-contrast");
    const rise = blueOrange ? "#91deff" : "#93efb3";
    const fall = blueOrange ? "#ffae60" : "#ff988e";
    const now = performance.now();
    const calm = root?.hasAttribute("data-calm") || motionPreference.matches;
    for (let i = lo; i < hi; i++) {
      const b = bars[i],
        cx = x(i),
        body = Math.max(1, step * (w <= 650 ? .68 : .6));
      const printed = printTimes[i-known.length];
      if (printed !== undefined) {
        const age = (now-printed)/bloomMs;
        const direction = Math.sign(b[4]-bars[i-1][4]);
        if (age >= 0 && age < 1 && direction) {
          const strength = Math.sin(Math.PI * age) * (1-age);
          const tint = direction > 0 ? rise : fall;
          const cy = y(b[4]) - (calm ? 0 : direction*age*5);
          const radius = clamp(step*1.4,9,20) * (calm ? 1 : .8+age*.6);
          const halo = g.createRadialGradient(cx,cy,0,cx,cy,radius);
          halo.addColorStop(0,tint+"8c");
          halo.addColorStop(1,tint+"00");
          g.save();
          g.globalAlpha = strength;
          g.shadowBlur = 0;
          g.fillStyle = halo;
          g.fillRect(cx-radius,cy-radius,2*radius,2*radius);
          g.restore();
        }
      }
      g.fillStyle = b[4] >= b[1] ? rise : fall;
      g.shadowColor = g.fillStyle + "80";
      g.shadowBlur = 5;
      g.fillRect(
        Math.round(cx),
        y(b[2]),
        Math.max(1, Math.min(2, body * 0.15)),
        Math.max(1, y(b[3]) - y(b[2])),
      );
      g.fillRect(
        Math.round(cx - body / 2),
        Math.min(y(b[1]), y(b[4])),
        body,
        Math.max(2, Math.abs(y(b[4]) - y(b[1]))),
      );
    }
    g.shadowBlur = 0;
    function mark(m) {
      const a = m.a,
        b = m.b;
      if (m.type === "pen") {
        g.strokeStyle = "#b5e6fc";
        g.lineWidth = 2;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        m.path.forEach((p, i) => {
          if (i === 0) g.moveTo(x(p.i), y(p.p));
          else g.lineTo(x(p.i), y(p.p));
        });
        g.stroke();
        if (m.path.length === 1) {
          const p = m.path[0];
          g.fillStyle = g.strokeStyle;
          g.fillRect(x(p.i) - 1, y(p.p) - 1, 2, 2);
        }
      } else if (m.type === "level") {
        line(left, y(a.p), right, y(a.p), "#9be5ef", [5, 3], 2);
      } else {
        line(x(a.i), y(a.p), x(b.i), y(b.p), "#f8da8f", [], 2);
        for (const v of [a, b]) {
          g.fillStyle = "#ffe5aa";
          g.fillRect(x(v.i) - 2, y(v.p) - 2, 5, 5);
        }
      }
    }
    for (const m of marks) mark(m);
    if (draft) mark(draft);
    else if (anchor && hover) mark({ type: "line", a: anchor, b: hover });
    const index = hover ? Math.round(hover.i) : hi - 1;
    if (hover && !playing) {
      line(x(index), top, x(index), bottom, "#dcead5a0", [2, 3]);
      line(left, y(hover.p), right, y(hover.p), "#dcead588", [2, 3]);
    }
    g.restore();

  }
  function holdScale() {
    heldScale = { min: view.min - yShift, max: view.max - yShift };
  }
  function latestCount() {
    return canvas.clientWidth <= 650 ? revealSessions() : Math.min(63 + sealed, total);
  }
  function latest() {
    heldScale = null;
    yShift = 0;
    count = latestCount();
    end = total;
    bounds();
    hover = null;
    draw();
  }
  function zoom(f, frac = 0.5, continuous = false) {
    const old = count;
    count = clamp(continuous ? old * f : Math.round(old * f), 10, total);
    zoomSound(old, continuous);
    end += (count - old) * (1 - frac);
    bounds();
    hover = null;
    draw();
  }
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function coord(p) {
    return { i: Math.max(0, view.index(p.x)), p: view.price(p.y) };
  }
  const gestureTimes = new Map();
  function gestureSound(name, interval = 95) {
    const now = performance.now();
    const family = name.startsWith("zoom-") ? "zoom" : name;
    if (now - (gestureTimes.get(family) ?? -Infinity) >= interval) {
      gestureTimes.set(family, now);
      sound(name);
    }
  }
  function zoomSound(previous, continuous) {
    if (count === previous) return;
    const cue = count < previous ? "zoom-in" : "zoom-out";
    if (continuous) gestureSound(cue, 160);
    else sound(cue);
  }
  function interactive() {
    return !playing && !locked && !!view;
  }
  host.onclick = (e) => {
    if (!interactive()) return;
    const b = e.target.closest("button");
    if (!b) return;
    const previous = count;
    if (b.dataset.range) {
      heldScale = null;
      yShift = 0;
      count =
        b.dataset.range === "year"
          ? total
          : Math.min(total, +b.dataset.range + sealed);
      end = total;
      bounds();
      hover = null;
    }
    if (b.dataset.tool) {
      tool = b.dataset.tool;
      draft = null;
      anchor = null;
      canvas.dataset.tool = tool;
      for (const t of host.querySelectorAll("[data-tool]"))
        if (t.tagName === "BUTTON")
          t.setAttribute("aria-pressed", String(t.dataset.tool === tool));
    }
    if (b.hasAttribute("data-undo")) {
      if (anchor) anchor = null;
      else marks.pop();
    }
    if (b.hasAttribute("data-fit")) {
      heldScale = null;
      fitY = !fitY;
      yShift = 0;
      b.setAttribute("aria-pressed", String(fitY));
    }
    if (b.dataset.zoom) zoom(+b.dataset.zoom);
    if (b.hasAttribute("data-reset")) latest();
    if (!b.dataset.zoom) {
      if ((b.dataset.range || b.hasAttribute("data-reset")) && previous !== count) zoomSound(previous, false);
      else sound("switch");
    }
    host.querySelector("[data-undo]").disabled = !marks.length && !anchor;
    draw();
  };
  canvas.onwheel = (e) => {
    if (!interactive()) return;
    e.preventDefault();
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      holdScale();
      end += (e.deltaX || e.deltaY) / view.step;
      bounds();
      draw();
    } else
      zoom(
        Math.exp(clamp(e.deltaY, -120, 120) * 0.003),
        clamp((point(e).x - view.left) / (view.right - view.left), 0, 1),
        true,
      );
  };
  canvas.onpointerdown = (e) => {
    if (!interactive()) return;
    if (tool !== "pan" && pointers.size === 0) sound("mark");
    canvas.setPointerCapture(e.pointerId);
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (tool === "pan") holdScale();
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = {
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        count,
        session: view.index((a.x + b.x) / 2) + 0.5,
      };
      draft = null;
      drag = null;
      anchor = null;
      return;
    }
    drag = { x: p.x, y: p.y, end, yShift, unit: view.price(0) - view.price(1) };
    hover = coord(p);
    if (tool === "line") draft = { type: tool, a: anchor || hover, b: hover };
    if (tool === "level") draft = { type: tool, a: hover };
    if (tool === "pen") draft = { type: tool, path: [hover] };
    draw();
  };
  canvas.onpointermove = (e) => {
    if (!interactive()) return;
    const p = point(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (draft && drag) gestureSound("draw");
    if (pinch && pointers.size === 2) {
      const previous = count;
      const [a, b] = [...pointers.values()];
      count = clamp(pinch.count * pinch.distance / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), 10, total);
      zoomSound(previous, true);
      const fraction = ((a.x + b.x) / 2 - view.left) / (view.right - view.left);
      end = pinch.session + count * (1 - fraction);
      bounds();
      hover = null;
    } else if (drag && tool === "pan") {
      end = drag.end - (p.x - drag.x) / view.step;
      yShift = drag.yShift + (p.y - drag.y) * drag.unit;
      bounds();
      drag = { ...p, end, yShift, unit: drag.unit };
      hover = null;
    } else {
      hover = coord(p);
      if (draft?.type === "line") draft.b = hover;
      else if (draft?.type === "level") draft.a = hover;
      else if (draft?.type === "pen") {
        const samples = e.getCoalescedEvents?.() || [];
        for (const sample of samples) draft.path.push(coord(point(sample)));
        draft.path.push(hover);
      }
    }
    draw();
  };
  canvas.onpointerup = (e) => {
    const p = point(e);
    pointers.delete(e.pointerId);
    if (pinch) {
      pinch = null;
      const remaining = pointers.values().next().value;
      drag = remaining && tool === "pan" ? { ...remaining, end, yShift, unit: view.price(0) - view.price(1) } : null;
      return;
    }
    if (interactive() && drag && tool !== "pan") {
      sound("mark");
      const here = coord(p);
      if (tool === "pen" && draft) {
        draft.path.push(here);
        marks.push(draft);
      } else if (tool === "level") marks.push({ type: "level", a: here });
      else if (anchor) {
        marks.push({ type: "line", a: anchor, b: here });
        anchor = null;
      } else if (Math.hypot(p.x - drag.x, p.y - drag.y) > 5) {
        marks.push({ type: "line", a: coord(drag), b: here });
      } else anchor = here;
      host.querySelector("[data-undo]").disabled = false;
    }
    draft = null;
    drag = null;
    draw();
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    pinch = null;
    draft = null;
    drag = null;
    draw();
  };
  canvas.onpointerleave = () => {
    if (!drag) {
      hover = null;
      draw();
    }
  };
  canvas.onkeydown = (e) => {
    if (!interactive()) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      holdScale();
      end +=
        (e.key === "ArrowLeft" ? -1 : 1) * Math.max(1, Math.round(count / 8));
      bounds();
      hover = null;
      draw();
    } else if (e.key === "+" || e.key === "-")
      zoom(e.key === "+" ? 0.75 : 1.35, 0.5, e.repeat);
    else if (e.key === "Escape" && (anchor || draft)) {
      e.preventDefault();
      draft = null;
      anchor = null;
      draw();
    }
  };
  function resizePlot() {
    if (floor && canvas.clientHeight) {
      const rect = canvas.getBoundingClientRect();
      topInset = Math.max(
        5,
        floor.querySelector(".year-route").getBoundingClientRect().bottom -
          rect.top +
          15,
      );
      bottomInset = Math.max(
        20,
        rect.bottom -
          host.querySelector(".chart-tools").getBoundingClientRect().top +
          19,
      );
    }
    draw();
  }
  const resize = new ResizeObserver(resizePlot);
  resize.observe(canvas);
  if (floor) resize.observe(host.querySelector(".chart-tools"));
  return {
    replay(f,settle = 0) {
      replay.hidden = false;
      replay.style.opacity = Math.min(1,f*8)*(1-settle);
      shown = clamp(Math.round(known.length * f), 1, known.length);
      count = known.length + (latestCount()-known.length)*settle;
      end = known.length + sealed*settle;
      bounds();
      replay.querySelector("b").textContent = dateLabel(known[shown - 1][0]);
      draw();
    },
    ready(camera, openingSessions = 0, progress = 1) {
      playing = false;
      locked = progress < 1;
      shown = known.length - openingSessions + Math.floor(openingSessions * progress);
      replay.hidden = true;
      const index = camera ? known.findIndex(bar => bar[0] === camera.date) : -1;
      if (index < 0) return latest();
      count = camera.responsiveZoom ? revealSessions() : camera.count;
      end = index + 0.5 + count / 2;
      const opening = known.slice(index);
      const startCenter = (camera.min + camera.max) / 2;
      const position = (opening.length - 1) * progress;
      // Blend from the saved viewport, including saves from earlier versions.
      const center = cameraPrice(opening, position) +
        (startCenter - bodyCenter(opening[0])) * (1 - progress);
      const span = camera.max - camera.min;
      const wickSpan = Math.max(...opening.map(bar =>
        2.2 * Math.max(bar[2] - bodyCenter(bar), bodyCenter(bar) - bar[3])));
      const half = (span + Math.max(0, wickSpan - span) * progress) / 2;
      heldScale = { min: center - half, max: center + half };
      bounds();
      draw();
    },
    lock(upcoming) {
      locked = true;
      draft = null;
      drag = null;
      anchor = null;
      hover = null;
      host.querySelector(".chart-tools").inert = true;
      const focusedCount = revealSessions();
      const closingBars = known.slice(-Math.ceil(focusedCount / 2)).concat(upcoming);
      const low = Math.min(...closingBars.map(bar => bar[3]));
      const high = Math.max(...closingBars.map(bar => bar[2]));
      const pad = (high - low || 1) * 0.025;
      revealStart = { count, focusedCount, center: end - count / 2, min: view.min, max: view.max,
        half: (high - low + 2 * pad) / 2, path: [known[cut], ...upcoming] };
      yShift = 0;
    },
    reveal(extra, approach, progress) {
      const ease = 1 - (1 - approach) ** 3;
      count = revealStart.count + (revealStart.focusedCount - revealStart.count) * ease;
      const center = cut + 0.5 + sealed * progress;
      end = revealStart.center + (center - revealStart.center) * ease + count / 2;
      const price = cameraPrice(revealStart.path, sealed * progress);
      heldScale = {
        min: revealStart.min + (price - revealStart.half - revealStart.min) * ease,
        max: revealStart.max + (price + revealStart.half - revealStart.max) * ease,
      };
      if (extra.length > printTimes.length) {
        // When several sessions arrive in one frame, accent only the newest print.
        printTimes[extra.length-1] = performance.now();
      }
      bars = known.concat(extra);
      shown = bars.length;
      draw();
      if (extra.length === sealed && sealed) lightScreenEdge(extra.at(-1)[4]);
      if (progress === 1 && !fadeFrame && printTimes.length) {
        function fade(now) {
          draw();
          fadeFrame = now-printTimes.at(-1) < bloomMs ? requestAnimationFrame(fade) : 0;
        }
        fadeFrame = requestAnimationFrame(fade);
      }
    },
    redraw: draw,
    closingView() {
      return { date: bars.at(-1)[0], count, responsiveZoom: true, min: view.min, max: view.max };
    },
    destroy() {
      cancelAnimationFrame(fadeFrame);
      landingGlow?.remove();
      resize.disconnect();
    },
  };
}
