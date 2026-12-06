import { playMarketCue } from "../market-audio.js";
import { drawExchange } from "./exchange.js";
// Krillion descent presentation from krillion.io. Adapted for local assets and custom round counts.
export const tiers = {
  plankton: {
    id: "plankton",
    name: "Plankton",
    score: 10,
    emoji: "🫧",
    blurb: "The answer everyone blurts out.",
    depth: 0.08,
    color: "var(--tier-plankton)",
  },
  tooclever: {
    id: "tooclever",
    name: "Too Clever",
    score: 15,
    emoji: "🤡",
    blurb: "A famously “obscure” pick. Everyone reaches for it.",
    depth: 0.18,
    color: "var(--tier-tooclever)",
  },
  schooler: {
    id: "schooler",
    name: "Small Cap",
    score: 30,
    emoji: "🐟",
    blurb: "Solid — swims with the school.",
    depth: 0.36,
    color: "var(--tier-schooler)",
  },
  rare: {
    id: "rare",
    name: "Growth Stock",
    score: 60,
    emoji: "🦑",
    blurb: "Genuinely uncommon. Nice pull.",
    depth: 0.6,
    color: "var(--tier-rare)",
  },
  deepcut: {
    id: "deepcut",
    name: "Deep Cut",
    score: 85,
    emoji: "🏮",
    blurb: "True obscurity. Few go this deep.",
    depth: 0.82,
    color: "var(--tier-deepcut)",
  },
  krillion: {
    id: "krillion",
    name: "Bullseye",
    score: 100,
    emoji: "🌟",
    blurb: "The designated gem. Trench floor.",
    depth: 0.97,
    color: "var(--tier-krillion)",
  },
};

let n = "krillion-muted";
class s {
  refs = 0;
  ac = null;
  sfxGain = null;
  muted;
  onMuteChange = [];
  gestureDocument = null;
  resumePromise = null;
  lifecycle = 0;
  clockSample = null;
  resumeStartedAt = null;
  onGesture = () => {
    this.unlock();
  };
  constructor() {
    let e = !1;
    try {
      e = "1" === localStorage.getItem(n);
    } catch {}
    ((this.muted = e),
      document.addEventListener("visibilitychange", () => {
        this.ac &&
          (document.hidden ? this.suspend() : this.refs > 0 && this.resume());
      }));
  }
  isMuted() {
    return this.muted;
  }
  subscribeMute(e) {
    return (
      this.onMuteChange.push(e),
      () => {
        this.onMuteChange = this.onMuteChange.filter((t) => t !== e);
      }
    );
  }
  toggleMuted() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(n, this.muted ? "1" : "0");
    } catch {}
    for (let e of (this.sfxGain &&
      (this.sfxGain.gain.value = 0.75 * !this.muted),
    this.muted ||
      !(this.refs > 0) ||
      document.hidden ||
      (this.resetContext(), this.unlock()),
    this.onMuteChange))
      e();
  }
  acquire(e) {
    (0 === this.refs && this.lifecycle++,
      this.refs++,
      1 === this.refs && this.armGestures(e.ownerDocument),
      this.ac && !e.ownerDocument.hidden && this.resume());
  }
  release() {
    (this.refs--,
      this.refs <= 0 &&
        ((this.refs = 0), this.disarmGestures(), this.ac && this.suspend()));
  }
  armGestures(e) {
    this.gestureDocument !== e &&
      (this.disarmGestures(),
      (this.gestureDocument = e),
      e.addEventListener("pointerdown", this.onGesture, {
        capture: !0,
        passive: !0,
      }),
      e.addEventListener("pointerup", this.onGesture, {
        capture: !0,
        passive: !0,
      }),
      e.addEventListener("keydown", this.onGesture, { capture: !0 }));
  }
  disarmGestures() {
    this.gestureDocument &&
      (this.gestureDocument.removeEventListener("pointerdown", this.onGesture, {
        capture: !0,
      }),
      this.gestureDocument.removeEventListener("pointerup", this.onGesture, {
        capture: !0,
      }),
      this.gestureDocument.removeEventListener("keydown", this.onGesture, {
        capture: !0,
      }),
      (this.gestureDocument = null));
  }
  unlock() {
    if (this.refs <= 0 || document.hidden) return Promise.resolve(!1);
    let e = performance.now();
    if (this.ac) {
      let t = this.ac.state,
        r = this.clockSample,
        l =
          "running" === t &&
          r &&
          this.ac.currentTime === r.audio &&
          e - r.wall >= 1e3,
        i =
          "running" !== t &&
          null !== this.resumeStartedAt &&
          e - this.resumeStartedAt >= 1e3;
      ("closed" === t || l || i) && this.resetContext();
    }
    if (!this.ac) {
      let e = window.AudioContext || window.webkitAudioContext;
      if (!e) return Promise.resolve(!1);
      try {
        ((this.ac = new e()),
          (this.sfxGain = this.ac.createGain()),
          (this.sfxGain.gain.value = 0.75 * !this.muted),
          this.connectOutput(),
          (this.ac.onstatechange = () => {
            this.clockSample = null;
          }));
      } catch {
        return ((this.ac = null), (this.sfxGain = null), Promise.resolve(!1));
      }
    }
    return this.resume(!0);
  }
  connectOutput() {
    const compressor = this.ac.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 10;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.11;
    this.sfxGain.connect(compressor);
    compressor.connect(this.ac.destination);
  }
  resetContext() {
    let e = this.ac;
    if (
      ((this.ac = null),
      (this.resumePromise = null),
      (this.resumeStartedAt = null),
      (this.clockSample = null),
      this.sfxGain && (this.sfxGain.gain.value = 0),
      (this.sfxGain = null),
      e)
    ) {
      e.onstatechange = null;
      try {
        e.close().catch(() => {});
      } catch {}
    }
  }
  sampleClock(e) {
    ((this.clockSample && this.clockSample.audio === e.currentTime) ||
      (this.clockSample = {
        audio: e.currentTime,
        wall: performance.now(),
      }),
      (this.resumeStartedAt = null));
  }
  resume(e = !1) {
    let t,
      r = this.ac;
    if (!r) return Promise.resolve(!1);
    let l = r.state;
    if ("running" === l) return (this.sampleClock(r), Promise.resolve(!0));
    if ("closed" === l) return Promise.resolve(!1);
    if (((this.clockSample = null), this.resumePromise && !e))
      return this.resumePromise;
    this.resumeStartedAt ??= performance.now();
    try {
      t = r.resume();
    } catch {
      return Promise.resolve(!1);
    }
    let i = t
      .then(() => {
        let e = this.ac === r && "running" === r.state;
        return (e && this.sampleClock(r),
        e && (this.refs <= 0 || document.hidden))
          ? (this.suspend(), !1)
          : e;
      })
      .catch(() => !1);
    return (
      (this.resumePromise = i),
      i.finally(() => {
        this.resumePromise === i && (this.resumePromise = null);
      }),
      i
    );
  }
  async suspend() {
    ((this.clockSample = null), (this.resumeStartedAt = null));
    let e = this.ac;
    if (e && "closed" !== e.state) {
      try {
        await e.suspend();
      } catch {}
      this.ac === e &&
        this.refs > 0 &&
        !document.hidden &&
        (this.resumePromise && (await this.resumePromise),
        this.ac === e && this.refs > 0 && !document.hidden && this.resume());
    }
  }
  async eventFromGesture(e) {
    let t = this.lifecycle,
      r = performance.now(),
      l = this.unlock(),
      i = this.ac;
    !(await l) ||
      this.ac !== i ||
      !this.canEmit(t) ||
      performance.now() - r > 250 ||
      this.emit(e);
  }
  canEmit(e) {
    return this.isActive(e) && !!this.ac && "running" === this.ac.state;
  }
  isActive(e) {
    return (
      this.refs > 0 &&
      this.lifecycle === e &&
      !document.hidden &&
      !this.muted &&
      !!this.ac
    );
  }
  env(e, t, r, l, i, hold = 0) {
    (e.gain.setValueAtTime(0, t),
      e.gain.linearRampToValueAtTime(l, t + r),
      hold && e.gain.setValueAtTime(l, t + r + hold),
      e.gain.exponentialRampToValueAtTime(1e-4, t + r + hold + i));
  }
  tone(e) {
    if (!this.ac || !this.sfxGain) return;
    let {
        type: t = "sine",
        f0: r,
        f1: l,
        dur: i = 0.2,
        a = 0.005,
        hold = 0,
        peak: n = 0.3,
        lp: s,
        delay: o = 0,
      } = e,
      d = this.ac.currentTime + o,
      c = this.ac.createOscillator();
    ((c.type = t),
      c.frequency.setValueAtTime(r, d),
      void 0 !== l &&
        c.frequency.exponentialRampToValueAtTime(Math.max(l, 1), d + i + hold));
    let u = this.ac.createGain();
    this.env(u, d, a, n, i, hold);
    let h = c;
    if (s) {
      let e = this.ac.createBiquadFilter();
      ((e.type = "lowpass"), (e.frequency.value = s), c.connect(e), (h = e));
    }
    (h.connect(u),
      u.connect(this.sfxGain),
      c.start(d),
      c.stop(d + i + a + hold + 0.05));
  }
  noise(e) {
    if (!this.ac || !this.sfxGain) return;
    let {
        dur: t = 0.3,
        lp: r = 1200,
        hp: l,
        peak: i = 0.25,
        a = 0.003,
        delay: n = 0,
        sweepTo: s,
      } = e,
      o = this.ac.currentTime + n,
      d = Math.ceil(this.ac.sampleRate * (t + 0.1)),
      c = this.ac.createBuffer(1, d, this.ac.sampleRate),
      u = c.getChannelData(0);
    for (let e = 0; e < d; e++) u[e] = 2 * Math.random() - 1;
    let h = this.ac.createBufferSource();
    h.buffer = c;
    let f = this.ac.createBiquadFilter();
    ((f.type = "lowpass"),
      f.frequency.setValueAtTime(r, o),
      s && f.frequency.exponentialRampToValueAtTime(s, o + t));
    let p = f;
    if ((h.connect(f), l)) {
      let e = this.ac.createBiquadFilter();
      ((e.type = "highpass"), (e.frequency.value = l), f.connect(e), (p = e));
    }
    let m = this.ac.createGain();
    (this.env(m, o, a, i, t),
      p.connect(m),
      m.connect(this.sfxGain),
      h.start(o),
      h.stop(o + t + 0.1));
  }
  arp(e, t = {}) {
    let {
      type: r = "triangle",
      step: l = 0.12,
      dur: i = 0.5,
      peak: a = 0.16,
      lp: n,
    } = t;
    e.forEach((e, t) =>
      this.tone({ type: r, f0: e, dur: i, peak: a, lp: n, delay: t * l }),
    );
  }
  event(e) {
    let t = this.lifecycle,
      r = this.ac;
    if (this.isActive(t) && r) {
      if ("running" !== r.state) {
        let l = performance.now();
        this.resume().then((i) => {
          i &&
            this.ac === r &&
            this.canEmit(t) &&
            performance.now() - l <= 250 &&
            this.emit(e);
        });
        return;
      }
      this.emit(e);
    }
  }
  emit(e) {
    if (typeof e === "object") return playMarketCue(this, e);
    switch (e) {
      case "submit":
        this.noise({dur:.038,lp:2800,peak:.10});this.tone({type:"triangle",f0:210,f1:420,dur:.085,peak:.13});break;
      case "submit_soft":
        this.tone({
          f0: 1150,
          dur: 0.16,
          a: 0.003,
          peak: "submit_soft" === e ? 0.04 : 0.16,
        });
        break;
      case "reject":
        (this.noise({ dur: 0.22, lp: 420, peak: 0.2 }),
          this.tone({ f0: 150, f1: 62, dur: 0.36, peak: 0.22, lp: 700 }));
        break;
      case "tierline":
        this.tone({
          type: "triangle",
          f0: 780,
          f1: 1560,
          dur: 0.07,
          peak: 0.13,
          lp: 2500,
        });
        break;
      case "sink":
        (this.tone({ f0: 1150, dur: 0.7, a: 0.01, peak: 0.1 }),
          this.noise({ dur: 1.3, lp: 1400, sweepTo: 180, peak: 0.16 }),
          this.tone({ f0: 300, f1: 60, dur: 1.3, peak: 0.1 }));
        break;
      case "land_small":
        (this.tone({ f0: 140, f1: 70, dur: 0.25, peak: 0.28, lp: 600 }),
          this.noise({ dur: 0.14, lp: 500, peak: 0.1 }));
        break;
      case "land_big":
        (this.tone({ f0: 80, f1: 45, dur: 0.6, peak: 0.38 }),
          this.noise({
            dur: 0.7,
            lp: 900,
            sweepTo: 200,
            peak: 0.18,
            delay: 0.02,
          }),
          this.tone({
            type: "triangle",
            f0: 523,
            dur: 0.4,
            peak: 0.09,
            delay: 0.15,
          }));
        break;
      case "spare":
        this.arp([523.25, 783.99], {
          type: "sine",
          step: 0.09,
          dur: 0.22,
          peak: 0.1,
        });
        break;
      case "category":
        (this.noise({
          dur: 0.35,
          lp: 900,
          sweepTo: 4200,
          hp: 400,
          peak: 0.07,
        }),
          this.tone({
            type: "triangle",
            f0: 988,
            dur: 0.32,
            a: 0.004,
            peak: 0.13,
            lp: 4e3,
            delay: 0.12,
          }),
          this.tone({
            type: "triangle",
            f0: 1319,
            dur: 0.55,
            a: 0.004,
            peak: 0.13,
            lp: 4e3,
            delay: 0.24,
          }));
        break;
      case "krillion":
        (this.tone({ f0: 60, f1: 40, dur: 1.2, peak: 0.34 }),
          this.arp([784, 988, 1175, 1568], {
            step: 0.13,
            dur: 0.7,
            peak: 0.15,
            lp: 3e3,
          }),
          this.noise({
            dur: 1.4,
            lp: 2500,
            hp: 1200,
            peak: 0.05,
            delay: 0.3,
          }));
        break;
      case "miss":
        (this.tone({ f0: 220, f1: 52, dur: 0.7, peak: 0.24 }),
          this.noise({ dur: 0.5, lp: 400, peak: 0.14, delay: 0.05 }));
        break;
      case "tick":
        (this.tone({ f0: 880, dur: 0.07, peak: 0.16 }),
          this.tone({ f0: 880, dur: 0.05, peak: 0.06, delay: 0.12 }));
        break;
      case "surface":
        (this.noise({ dur: 1.6, lp: 300, sweepTo: 3e3, peak: 0.16 }),
          this.tone({ f0: 80, f1: 600, dur: 1.5, peak: 0.08 }));
        break;
      case "blub": {
        let e = 0.85 + 0.45 * Math.random();
        (this.tone({
          f0: 260 * e,
          f1: 720 * e,
          dur: 0.13,
          peak: 0.22,
          lp: 2200,
        }),
          this.noise({ dur: 0.05, lp: 1800, hp: 700, peak: 0.05 }));
        break;
      }
      case "descend":
      case "begin":
        (this.noise({ dur: 1.1, lp: 2e3, sweepTo: 240, peak: 0.15 }),
          this.tone({ f0: 110, f1: 48, dur: 1.2, peak: 0.32 }),
          this.tone({
            type: "triangle",
            f0: 784,
            dur: 0.5,
            peak: 0.12,
            lp: 3e3,
          }),
          this.tone({
            type: "triangle",
            f0: 523,
            dur: 0.75,
            peak: 0.12,
            lp: 3e3,
            delay: 0.22,
          }));
    }
  }
}
let o = null;
function d() {
  return (o || (o = new s()), o);
}

function promptOffset(width, cardHeight, dockTop) {
  return Math.max(
    8,
    Math.min(width < 700 ? 175 : 210, (dockTop - cardHeight) / 2),
  );
}
function createWorldRenderer(e, t = {}) {
  let r,
    l = window.matchMedia("(prefers-reduced-motion: reduce)"),
    i = false,
    prefersCalm = () => l.matches || e.closest(".ds-root")?.hasAttribute("data-calm"),
    a = prefersCalm(),
    n = 0,
    s = !0,
    o = !0,
    d = !1,
    c = null,
    u = null,
    h = 0,
    f = 0,
    p = 0,
    m = () => !1,
    g = e.closest(".ds-root") ?? e,
    v = () => {
      (g.toggleAttribute("data-low-power", i),
        g.toggleAttribute("data-reduced-motion", a));
    },
    b = () => {
      let e = false;
      (e !== i || prefersCalm() !== a) &&
        ((i = e), (a = prefersCalm()), n++, (s = !0), (o = !0), v());
    },
    k = () => {};
  function M(e) {
    var l, n, g;
    if (((c = null), d || document.hidden || !r)) return;
    ((o || m()) && (p = e + 1500), (o = !1));
    let v =
      1e3 /
      Math.min(
        ((l = e < p),
        (n = i),
        (g = a),
        l ? (n || g ? 30 : 1 / 0) : g ? 2 : n ? 15 : 30),
        t.maxFrameRate ?? 1 / 0,
      );
    if ((v !== f && (s = !0), (f = v), s || null === u || e >= h - 0.5)) {
      let t = null === u ? 0 : Math.min(0.1, (e - u) / 1e3);
      ((h = s || null === u ? e + v : Math.max(e, h + v)),
        (u = e),
        (s = !1),
        r(e, t, a ? 0 : e / 1e3));
    }
    d || (c = requestAnimationFrame(M));
  }
  (l.addEventListener("change", b), g.addEventListener("motionchange", b), v());
  let x = () => {
    (null !== c && cancelAnimationFrame(c),
      (c = null),
      (u = null),
      (s = !0),
      (o = !0),
      d || document.hidden || !r || (c = requestAnimationFrame(M)));
  };
  return (
    document.addEventListener("visibilitychange", x),
    {
      get revision() {
        return n;
      },
      get reducedMotion() {
        return a;
      },
      get particleScale() {
        return a ? 0 : i ? 0.4 : 1;
      },
      pixelRatio: (e, t) => {
        var r;
        return Math.min(
          window.devicePixelRatio || 1,
          (r = i) ? 1 : 2,
          Math.sqrt((r ? 15e5 : 83e5) / Math.max(1, e * t)),
        );
      },
      invalidate() {
        ((s = !0), (o = !0));
      },
      start(e, t) {
        ((r = e), (m = t), x());
      },
      destroy() {
        ((d = !0),
          null !== c && cancelAnimationFrame(c),
          k(),
          l.removeEventListener("change", b),
          g.removeEventListener("motionchange", b),
          document.removeEventListener("visibilitychange", x),
          g.removeAttribute("data-low-power"),
          g.removeAttribute("data-reduced-motion"));
      },
    }
  );
}

function bindMascotTap(e, t) {
  let r = (t) => {
    let r = e.ownerDocument.activeElement;
    0 === t.button &&
      r?.matches("input.ds-input") &&
      e.closest(".ds-root")?.contains(r) &&
      t.preventDefault();
  };
  return (
    e.addEventListener("pointerdown", r),
    e.addEventListener("mousedown", r),
    e.addEventListener("click", t),
    () => {
      (e.removeEventListener("pointerdown", r),
        e.removeEventListener("mousedown", r),
        e.removeEventListener("click", t));
    }
  );
}

function b(image, onChange) {
  const krill = { color: "#ff5d8f", blub: "Hot off the press!", poke: "roll", pokeMs: 950 };
  onChange(krill);
  const setGold = (gold) => {
    image.src = gold
      ? "assets/dividend/mascot.png"
      : "assets/dividend/mascot.png";
  };
  return {
    current: () => krill,
    setGold,
    preview: (_, gold) => setGold(gold),
    destroy() {},
  };
}

let k = {
  plankton: "#8fa3c4",
  tooclever: "#ff9f43",
  schooler: "#4de3ff",
  rare: "#ff5252",
  deepcut: "#9d7bff",
  krillion: "#ffd166",
};

let x = {
  world: "ocean",
  skyTop: "#81cbe8",
  skyFallback: ["#8fd0f0", "#d8f0ff"],
  sky: "assets/gen/optimized/v1/bg-sky.webp",
  bgTop: "assets/gen/optimized/v1/bg-top.webp",
  bgMid: "assets/gen/optimized/v1/bg-mid.webp",
  bgTrench: "assets/gen/optimized/v1/bg-trench.webp",
  floor: "assets/water-bg.webp",
  stops: [
    [0, "#1d5580"],
    [150, "#123a5e"],
    [350, "#0b1526"],
    [800, "#081020"],
    [1400, "#050a14"],
    [2600, "#03070f"],
    [5200, "#02050b"],
  ],
  ambient: [[250,"a little market depth","L"],[900,"buy the dip","R"],[1800,"liquid assets","L"],[3200,"deep value territory","R"]],
  snow: ["200,220,255", "220,235,255"],
  particle: "200,235,255",
  sparkle: "#4de3ff",
  copy: {
    promptWord: "MONTH",
    surfaceLabel: "OPENING BELL",
    completeLabel: "MARKET CLOSED",
    hint: "Read the tape. Call the close.",
    sinkVerb: "move",
    unit: "",
  },
};

export function createDescentEngine(e, n = {}) {
  const roundCount = n.roundCount || 7;
  const roamingMascot = n.roamingMascot !== false;
  let s = n.theme ?? x,
    o = "cinema" === s.world,
    c = s.copy,
    u = e.clientWidth || innerWidth,
    h = e.clientHeight || innerHeight,
    f = 0,
    p = 0,
    m = 0,
    g = 0,
    v = () => -f,
    M = () => u + f + p,
    S = () => -m,
    w = () => h + m + g,
    T = () => u / 2 - 24 * (u < 700),
    L = u < 700 ? 175 : 210,
    C = () => (h / 2 - L) / 2,
    E = createWorldRenderer(e),
    A = E.revision,
    P = E.pixelRatio(u, h),
    $ = (e, t, r) => e + (t - e) * r,
    q = (e, t) => e + Math.random() * (t - e),
    I = (e) => (e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2),
    G = (e) => 1 - Math.pow(1 - e, 3);
  e.innerHTML = `
    <div class="ds-stage">
      <canvas class="ds-sea"></canvas>
      <div class="ds-world">
        <div class="ds-surface">
          <div class="ds-title"></div>
          <div class="ds-tagline"></div>
          <div class="ds-subline"></div>
        </div>
        <img class="ds-floor" src="${s.floor}" alt="">
      </div>
      <canvas class="ds-fore"></canvas>
      <div class="ds-dim"></div>
      <div class="ds-vignette"></div>
      <div class="ds-edge"></div>
      <div class="ds-flash"></div>
      <div class="ds-hud">
        <div class="ds-pod ds-px"><div class="label">STREAK</div><div class="ds-depth-num">0</div></div>
        <div class="ds-hud-mid"><div class="ds-dots"></div><div class="ds-prompt-count">SURFACE</div></div>
        <div class="ds-pod ds-px ds-score-pod"><div class="label">SCORE</div><div class="ds-score-num">0</div></div>
      </div>
      <div class="ds-mascot" title="a friend">
        <span class="ds-mascot-sprite">
          <img src="assets/dividend/mascot.png" alt="Ticker, the printing machine">
        </span>
        <span class="ds-blub">Hot off the press!</span>
      </div>
      <div class="ds-crt"></div>
      <button class="ds-mute" type="button" aria-label="toggle sound"></button>
    </div>`;
  let D = e.querySelector(".ds-stage"),
    F = e.querySelector(".ds-sea");
  n.steadyBackdrop && e.insertBefore(F, D);
  let O = e.querySelector(".ds-fore"),
    W = F.getContext("2d"),
    H = O.getContext("2d"),
    j = e.querySelector(".ds-world"),
    N = e.querySelector(".ds-dim"),
    B = e.querySelector(".ds-edge"),
    _ = e.querySelector(".ds-flash"),
    K = e.querySelector(".ds-crt"),
    z = e.querySelector(".ds-mascot"),
    V = z.querySelector("img"),
    U = (e, t) => {
      let r = parseInt(e.slice(1), 16);
      return `rgba(${(r >> 16) & 255}, ${(r >> 8) & 255}, ${255 & r}, ${t})`;
    },
    Y = b(V, (t) => {
      (z.style.setProperty("--dsm-color", t.color),
        z.style.setProperty("--dsm-glow", U(t.color, 0.7)),
        z.style.setProperty("--dsm-shadow", U(t.color, 0.45)),
        (e.querySelector(".ds-blub").textContent = t.blub));
    }),
    X = e.querySelector(".ds-depth-num"),
    Z = e.querySelector(".ds-score-num"),
    J = e.querySelector(".ds-dots"),
    Q = e.querySelector(".ds-prompt-count");
  {
    z.hidden = !roamingMascot;
    let t = e.querySelector(".ds-title");
    if (
      ("DAILY DIVIDEND".split("").forEach((e, r) => {
        let l = document.createElement("span");
        ((l.textContent = e),
          (l.style.animationDelay = 0.18 * r + "s"),
          t.appendChild(l));
      }),
      (e.querySelector(".ds-surface").style.top = "-336px"),
      (e.querySelector(".ds-tagline").textContent =
        n.tagline ?? "THE DAILY DIVE"),
      (e.querySelector(".ds-subline").textContent =
        n.subline ?? "7 prompts · 25 seconds each · rarer answers sink deeper"),
      n.surfaceNote)
    ) {
      let t = document.createElement("div");
      ((t.className = "ds-surface-note"),
        (t.textContent = n.surfaceNote),
        e.querySelector(".ds-surface").appendChild(t));
    }
    e.querySelector(".ds-floor").style.top = "14020px";
    for (let e = 0; e < roundCount; e++)
      J.appendChild(document.createElement("i"));
  }
  let ee = !1;
  function et() {
    ((ee = !0), E.invalidate());
  }
  function er() {
    ((ee = !1),
      (u = e.clientWidth || innerWidth),
      (h = e.clientHeight || innerHeight));
    let t = e.getBoundingClientRect();
    ((f = Math.max(0, Math.round(t.left))),
      (m = Math.max(0, Math.round(t.top))),
      (p = Math.max(0, Math.round(innerWidth - t.right))),
      (g = Math.max(0, Math.round(innerHeight - t.bottom))),
      (P = E.pixelRatio(M(), w())),
      O.width !== Math.floor(u * P) && (O.width = u * P),
      O.height !== Math.floor(h * P) && (O.height = h * P),
      (O.style.width = u + "px"),
      (O.style.height = h + "px"),
      H.setTransform(P, 0, 0, P, 0, 0),
      F.width !== Math.floor(M() * P) && (F.width = M() * P),
      F.height !== Math.floor(w() * P) && (F.height = w() * P),
      (F.style.width = M() + "px"),
      (F.style.height = w() + "px"),
      (F.style.left = v() + "px"),
      (F.style.top = S() + "px"),
      W.setTransform(P, 0, 0, P, f * P, m * P),
      (function () {
        let e = (M() * w()) / 304500,
          t = Math.round(70 * E.particleScale * Math.min(e, 2.4)),
          r = Math.round(26 * E.particleScale * Math.min(e, 2.4));
        ((tg.length = Math.min(tg.length, t)),
          (tv.length = Math.min(tv.length, r)));
        for (let e = tg.length; e < t; e++)
          tg.push({
            x: v() + Math.random() * M(),
            y: S() + Math.random() * w(),
            par: 0.35 + 0.5 * Math.random(),
            r: 0.6 + 1.4 * Math.random(),
            a: 0.12 + 0.25 * Math.random(),
            ph: 9 * Math.random(),
          });
        for (let e = tv.length; e < r; e++)
          tv.push({
            x: v() + Math.random() * M(),
            y: S() + Math.random() * w(),
            par: 1.15 + 0.45 * Math.random(),
            r: 1 + 1.8 * Math.random(),
            a: 0.18 + 0.3 * Math.random(),
            ph: 9 * Math.random(),
          });
      })());
  }
  addEventListener("resize", et);
  let el = new ResizeObserver(() => {
    (e.clientWidth !== u || e.clientHeight !== h) && et();
  });
  el.observe(e);
  let ei =
      ("function" == typeof getComputedStyle &&
        getComputedStyle(e).fontFamily) ||
      "monospace",
    ea = d();
  ea.acquire(e);
  let en = e.querySelector(".ds-mute"),
    eo = '<img class="control-sprite" src="assets/dividend/sound-on.png" alt="">',
    ed = '<img class="control-sprite" src="assets/dividend/sound-off.png" alt="">',
    ec = () => {
      let e = ea.isMuted();
      ((en.innerHTML = e ? ed : eo),
        en.setAttribute("aria-label", e ? "turn sound on" : "turn sound off"),
        en.setAttribute("aria-pressed", e ? "true" : "false"),
        en.classList.toggle("off", e));
    };
  ec();
  let eu = ea.subscribeMute(ec),
    eh = () => { ea.toggleMuted(); if (!ea.isMuted()) ea.eventFromGesture({ name: "switch" }); };
  en.addEventListener("click", eh);
  let ef = -1,
    ep = -45,
    em = -45,
    eg = -45,
    ev = -45,
    eb = (e) => {
      ep = em = eg = ev = e;
    },
    ey = (e) => (e - eg) * 2 + h / 2,
    ek = [],
    eM = (e, t, r, l) =>
      ek.push({
        t0: performance.now(),
        dur: e,
        ease: t,
        upd: r,
        done: l,
      }),
    ex = "intro",
    eS = 0,
    ew = 0,
    eT = 0,
    eL = 0,
    eC = 0,
    eE = !1,
    eR = null,
    eA = null,
    eP = 0,
    e$ = 0,
    eq = null,
    eI = !1,
    eG = [],
    eD = (e, t) => eG.push(setTimeout(e, t));
  function eF() {
    (Array.from(J.children).forEach((e, t) => {
      e.className =
        t < eS
          ? "done"
          : t === eS && "intro" !== ex && eS < roundCount
            ? "cur"
            : "";
    }),
      (Q.textContent =
        "intro" === ex
          ? c.surfaceLabel
          : eS >= roundCount
            ? c.completeLabel
            : c.promptWord +
              " " +
              Math.min(eS + 1, roundCount) +
              " OF " +
              roundCount));
  }
  function eO(e, t) {
    let r = eT;
    eT = e;
    let l = t ? 1100 : 700,
      i = performance.now(),
      a = (n) => {
        if (eI) return;
        let s = Math.min((n - i) / l, 1),
          o = 1 - Math.pow(1 - s, 4);
        ((Z.textContent = String(
          Math.round(r + (e - r) * (t && o < 0.9 ? 1.06 * o : o)),
        )),
          s < 1
            ? requestAnimationFrame(a)
            : ((Z.textContent = String(e)),
              t &&
                (Z.classList.add("slam"),
                setTimeout(() => Z.classList.remove("slam"), 520))));
      };
    requestAnimationFrame(a);
  }
  for (let [e, t, r, l] of s.ambient) {
    let i = document.createElement("div");
    ((i.className = "ds-amb " + r + (l ? " major" : "")),
      (i.innerHTML =
        "L" === r
          ? '<span class="dash">──</span> ' + t
          : t + ' <span class="dash">──</span>'),
      (i.style.top = 2 * e - 9 + "px"),
      j.appendChild(i));
  }
  function eW(e = !1) {
    if (eq) {
      for (let t of eq)
        if (e) t.el.remove();
        else {
          let e = t.el;
          ((e.style.transition = "opacity .6s"),
            (e.style.opacity = "0"),
            setTimeout(() => e.remove(), 650));
        }
      eq = null;
    }
  }
  function eH(t, r, l, i = 0) {
    eA?.remove();
    let a = document.createElement("div");
    ((a.className = "ds-card ds-px"),
      (a.style.top = 2 * l + "px"),
      i && (a.style.animationDelay = i + "s"),
      (a.innerHTML = `<div class="rnd">${c.promptWord} ${t + 1} OF ${roundCount}</div><div class="prompt"></div><div class="hint">${c.hint}</div>`),
      (a.querySelector(".prompt").textContent = r),
      j.appendChild(a),
      (eA = a));
    let n = e.parentElement?.querySelector(".ds-dock");
    return ((L = promptOffset(u, a.offsetHeight, n?.offsetTop ?? h)), a);
  }
  function ej(e, r) {
    if (e.tier && eq)
      for (let t of eq)
        t.tier === e.tier &&
          ((t.el.style.transition = "opacity .5s"), (t.el.style.opacity = "0"));
    let l = document.createElement("div"),
      i = e.tier ? `var(--tier-${e.tier})` : "var(--tier-miss)";
    return (
      (l.className = "ds-landed" + (e.tier ? "" : " miss")),
      (l.style.top = 2 * r + "px"),
      l.style.setProperty("--tc", i),
      (l.innerHTML =
        (e.tier
          ? `<img class="icon" src="${`assets/tiers/${e.tier}.png`}" alt="">`
          : "") +
        `<div class="tname">${e.tier ? tiers[e.tier].name.toUpperCase() : "MARKET CLOSED"}</div>` +
        '<div class="tans"></div>' +
        `<div class="tpts"><b>+${e.points} PTS</b>${e.points > 0 ? ` &middot; ${c.sinkVerb} ${(10 * e.points).toLocaleString()}${c.unit}` : ""}</div>` +
        '<div class="tsub"></div>'),
      (l.querySelector(".tans").textContent = e.answerText
        ? `“${e.answerText}”`
        : "—"),
      (l.querySelector(".tsub").textContent = e.sub),
      j.appendChild(l),
      l
    );
  }
  function eN() {
    (D.classList.remove("ds-shake"),
      D.offsetWidth,
      D.classList.add("ds-shake"));
  }
  function eB() {
    (K.classList.remove("zap"), K.offsetWidth, K.classList.add("zap"));
  }
  function e_(e, t, r) {
    let l = 0,
      i = () => {
        ((_.style.transition = "none"),
          (_.style.background = e),
          (_.style.opacity = ".42"),
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              ((_.style.transition = "opacity " + r + "ms ease-out"),
                (_.style.opacity = "0"));
            }),
          ),
          ++l < t && eD(i, 2.1 * r));
      };
    i();
  }
  function eK(e, t, r) {
    let l = r || 66;
    N.style.background = `radial-gradient(circle at calc(${e}px + var(--kr-ad-left, 0px)) calc(${t}px + var(--kr-ad-top, 0px)), transparent ${l}px, rgba(2,4,10,.72) ${l + 90}px, rgba(2,4,10,.96) ${l + 260}px)`;
  }
  let ez = null,
    eV = null,
    eU = 0,
    eY = null,
    eX = null,
    eZ = null,
    eJ = !1;
  function eQ(e) {
    if (((eJ = !0), Y.setGold(!0), z.classList.add("gold"), !e)) {
      (z.classList.remove("gilding"),
        z.offsetWidth,
        z.classList.add("gilding"),
        eD(() => z.classList.remove("gilding"), 1200),
        te(tx, tS, "#ffd166", 16, 0.7));
      for (let e = 0; e < 12; e++) {
        var t, r;
        ((t = tx + q(-18, 18)),
          (r = tS + q(-18, 18)),
          e3.length > 250 ||
            e3.push({
              x: t,
              d: e8(r),
              vx: q(-24, 24),
              vd: q(-8, 20) / 2,
              r: 1.6 + 2.6 * Math.random(),
              life: 0.5 + 0.7 * Math.random(),
              t: 0,
              color: ["#ffd166", "#ffe9a8", "#ff5d8f", "#4de3ff"][
                (4 * Math.random()) | 0
              ],
            }));
      }
    }
  }
  function e0() {
    ((eJ = !1), Y.setGold(!1), z.classList.remove("gold", "gilding"));
  }
  function e1() {
    ((eZ = null), z.classList.remove("perched"));
  }
  let e2 = {
    plankton: {
      dur: 3400,
      ease: (e) => -(Math.cos(Math.PI * e) - 1) / 2,
    },
    tooclever: { dur: 3e3, ease: I },
    schooler: { dur: 3e3, ease: I },
    rare: { dur: 3400, ease: I },
    deepcut: { dur: 4300, ease: I },
    krillion: { dur: 4600, ease: I },
  };
  function e5(e, t) {
    (V.classList.remove(
      "celebrate",
      "faint",
      "sad",
      "roll",
      "dart",
      "jet",
      "chomp",
      "punch",
    ),
      V.offsetWidth,
      e && V.classList.add(e),
      clearTimeout(tC),
      e && t && (tC = setTimeout(() => V.classList.remove(e), t)));
  }
  let e4 = [],
    e3 = [],
    e6 = [],
    e8 = (e) => eg + (e - h / 2) / 2;
  function e7(e, t, r, l) {
    e4.length > 90 ||
      e4.push({
        x: e + q(-3, 3),
        d: e8(t),
        r,
        vd: 14 + 18 * Math.random(),
        wob: 9 * Math.random(),
        life: 4,
        col: l || s.particle,
      });
  }
  function e9(e, t) {
    e7(e, t, 1.2 + 1.8 * Math.random(), "143,163,196");
    let r = e4[e4.length - 1];
    r && (r.vd = 5 + 6 * Math.random());
  }
  function te(e, t, r, l, i) {
    let a = e8(t);
    for (let t = 0; t < l && e3.length < 260; t++) {
      let t = Math.random() * Math.PI * 2,
        l = (30 + 130 * Math.random()) * i;
      e3.push({
        x: e,
        d: a,
        vx: Math.cos(t) * l,
        vd: (Math.sin(t) * l) / 2,
        r: 1.5 + 2.5 * Math.random(),
        life: 0.6 + 0.8 * Math.random(),
        t: 0,
        color: r,
      });
    }
  }
  function tt(e, t, r) {
    let l = e8(t);
    for (let t = 0; t < r && e6.length < 30; t++) {
      let t = Math.random() * Math.PI * 2,
        r = q(6, 60);
      e6.push({
        x: e,
        d: l,
        vx: Math.cos(t) * r,
        vd: (Math.sin(t) * r) / 2,
        r: q(12, 44),
        life: q(1.2, 2.2),
        t: 0,
      });
    }
  }
  let tr = (e) => {
      let t = new Image();
      return ((t.src = e), t);
    },
    tl = s.skyTop,
    ti = tr(s.sky),
    ta =
      s.sky === x.sky
        ? tr("assets/gen/optimized/v1/bg-sky-upper-clean.webp")
        : null,
    tn = tr(s.bgTop),
    ts = tr(s.bgMid),
    to = tr(s.bgTrench),
    td = tr("assets/dividend/mascot.png"),
    tu = tr("assets/tiers/schooler.png"),
    th = s.stops,
    tf = (e) => [
      parseInt(e.slice(1, 3), 16),
      parseInt(e.slice(3, 5), 16),
      parseInt(e.slice(5, 7), 16),
    ];
  function tp(e) {
    if (e <= th[0][0]) return th[0][1];
    for (let t = 0; t < th.length - 1; t++) {
      let [r, l] = th[t],
        [i, a] = th[t + 1];
      if (e <= i) {
        let t = (e - r) / (i - r),
          n = tf(l),
          s = tf(a);
        return `rgb(${Math.round($(n[0], s[0], t))},${Math.round($(n[1], s[1], t))},${Math.round($(n[2], s[2], t))})`;
      }
    }
    return th[th.length - 1][1];
  }
  let tm = (e, t) => tp(e).replace("rgb(", "rgba(").replace(")", `,${t})`),
    tg = [],
    tv = [];
  function tb(e, t, r, l) {
    if (!e.complete || !e.naturalWidth) return;
    let i = ey(t),
      a = ey(r);
    if (a < S() - 60 || i > h + g + 60) return;
    let n = (M() * e.naturalHeight) / e.naturalWidth;
    (W.save(),
      (W.globalAlpha = l),
      W.beginPath(),
      W.rect(v(), i, M(), a - i),
      W.clip());
    let s = i + Math.floor(Math.max(0, S() - i) / n) * n;
    for (let t = s; t < Math.min(a, h + g); t += n)
      W.drawImage(e, v(), t, M(), n + 1);
    if ((W.restore(), (W.globalAlpha = 1), i > S() - 150 && i < h + g)) {
      let e = W.createLinearGradient(0, i, 0, i + 150);
      (e.addColorStop(0, tm(t, l)),
        e.addColorStop(1, tm(t, 0)),
        (W.fillStyle = e),
        W.fillRect(v(), i, M(), 150));
    }
    if (a > S() && a < h + g + 150) {
      let e = W.createLinearGradient(0, a - 150, 0, a);
      (e.addColorStop(0, tm(r, 0)),
        e.addColorStop(1, tm(r, l)),
        (W.fillStyle = e),
        W.fillRect(v(), a - 150, M(), 150));
    }
  }
  function ty(e, t, r, l, i) {
    (e.beginPath(),
      e.ellipse(t, r, l, 0.45 * l, 0, 0, 7),
      e.moveTo(t - i * l, r),
      e.lineTo(t - i * l * 1.7, r - 0.5 * l),
      e.lineTo(t - i * l * 1.7, r + 0.5 * l),
      e.closePath(),
      e.fill());
  }
  let tk = [];
  for (let t = 0; t < 4; t++)
    tk.push({
      x: Math.random() * (e.clientWidth || 375),
      dOff: q(-180, 180),
      sp: q(14, 34) * (0.5 > Math.random() ? -1 : 1),
      s: q(7, 14),
      ph: 9 * Math.random(),
    });
  let tM = (e, t) => {
      let r = ey(e);
      return r > -t && r < h + t;
    },
    tx = -120,
    tS = 300,
    tw = 0,
    tT = 0,
    tL = 0,
    tC = null,
    tE = bindMascotTap(z, () => {
      let t = Y.current();
      (ea.event("blub"), e5(t.poke, t.pokeMs));
      let r = e.querySelector(".ds-blub");
      (r.classList.remove("show"), r.offsetWidth, r.classList.add("show"));
      for (let e = 0; e < 6; e++)
        e7(tx + q(-16, 26), tS - 16, 1 + 3 * Math.random());
      te(tx, tS, eJ ? "#ffd166" : t.color, 10, 0.5);
    }),
    tR = 0,
    tA = (t) => {
      let r = performance.now();
      !E.reducedMotion &&
        eg > 550 &&
        r - tR > 50 &&
        e3.length < 250 &&
        ((tR = r),
        E.invalidate(),
        e3.push({
          x: t.clientX - e.getBoundingClientRect().left + q(-6, 6),
          d: e8(t.clientY - e.getBoundingClientRect().top) + q(-4, 4),
          vx: q(-14, 14),
          vd: q(-10, 10) / 2,
          r: 1.6,
          life: 0.9,
          t: 0,
          color: s.sparkle,
        }));
    };
  return (
    e.addEventListener("pointermove", tA),
    er(),
    eb(-45),
    eF(),
    E.start(
      function (t, r, l) {
        if (eI) return;
        A !== E.revision && ((A = E.revision), et());
        let i = C();
        if ((ee && er(), eA && ("round" === ex || "descend" === ex))) {
          let t = e.parentElement?.querySelector(".ds-dock");
          L = promptOffset(u, eA.offsetHeight, t?.offsetTop ?? h);
        }
        let a = C() - i;
        a && ((em += a), (eg += a), (ev += a), "round" === ex && (ep += a));
        for (let e = ek.length - 1; e >= 0; e--) {
          let r = ek[e],
            l = (t - r.t0) / r.dur;
          l >= 1
            ? (r.upd(r.ease(1)), ek.splice(e, 1), r.done?.())
            : r.upd(r.ease(Math.max(0, l)));
        }
        ((em += (ep - em) * (1 - Math.exp(-6 * r))),
          (ev = eg),
          (eg = em + (E.reducedMotion ? 0 : 2.2 * Math.sin(0.45 * l))),
          (j.style.transform = `translate3d(0,${h / 2 - 2 * eg}px,0)`));
        let n = e.dataset.streak ?? "0";
        (X.textContent !== n && (X.textContent = n),
          (e.querySelector(".ds-vignette").style.opacity = Math.min(
            0.72,
            0.25 + Math.max(0, eg) / 2400,
          ).toFixed(3)),
          drawExchange(W, v(), S(), M(), w(), eg),
          (function (e, t) {
            H.clearRect(0, 0, u, h);
            let r = (eg - ev) * 2;
            for (let l of tv)
              ((l.y -= r * l.par - 12 * t),
                (l.x += 13.2 * Math.sin(0.5 * e + l.ph) * t),
                l.y > h + 12 && (l.y -= h + 24),
                l.y < -12 && (l.y += h + 24),
                l.x > u + 12 && (l.x = -12),
                l.x < -12 && (l.x = u + 12),
                (H.fillStyle = `rgba(${s.snow[1]},${l.a})`),
                H.fillRect(l.x, l.y, l.r, l.r));
            if (eE) {
              let t = T() + eC,
                r = ey(eL),
                l = H.createRadialGradient(t, r - 32, 6, t, r - 32, 80);
              if (
                (l.addColorStop(0, "rgba(77,227,255,.14)"),
                l.addColorStop(1, "rgba(77,227,255,0)"),
                (H.fillStyle = l),
                H.beginPath(),
                H.arc(t, r - 32, 80, 0, 7),
                H.fill(),
                "schooler" === eR && tu.complete)
              ) {
                let l = [
                  [-64, -26],
                  [-88, 10],
                  [64, -18],
                  [88, 18],
                  [-40, 34],
                  [44, 38],
                ];
                for (let i = 0; i < l.length; i++) {
                  let a = t + l[i][0],
                    n = r + l[i][1] + 6 * Math.sin(4 * e + i),
                    s = l[i][0] > 0 ? -1 : 1;
                  (H.save(),
                    H.translate(a, n),
                    H.scale(s, 1),
                    H.drawImage(tu, -16, -16, 32, 32),
                    H.restore());
                }
              }
            }
            if (roamingMascot && ez) {
              let t, r;
              ("follow" === eV && eE
                ? ((t = T() + eC), (r = ey(eL)))
                : eY
                  ? ((t = eY.x), (r = ey(eY.d)))
                  : ((t = T()), (r = h / 2)),
                (function (e, t, r, l) {
                  if (!ez || (!o && !td.complete)) return;
                  let i = "hold" === eV ? 0.62 : 1;
                  for (let a of ez) {
                    let n = a.rad * i * (1 + 7 * eU),
                      s = r + Math.cos(a.ang + t * a.w) * n * 1.12,
                      d =
                        l +
                        Math.sin(a.ang + t * a.w) * n * 0.62 +
                        4 * Math.sin(2.2 * t + a.ph),
                      c = -Math.sin(a.ang + t * a.w) * a.w > 0 ? 1 : -1;
                    if (
                      ((e.globalAlpha = Math.max(0, 0.92 - 1.15 * eU)),
                      e.save(),
                      e.translate(s, d),
                      o)
                    ) {
                      let r = 0.8 * a.s,
                        l = 0.7 + 0.3 * Math.sin(5 * t + a.ph);
                      ((e.fillStyle = `rgba(255,209,102,${l})`),
                        e.fillRect(-r / 2, -1.5, r, 3),
                        e.fillRect(-1.5, -r / 2, 3, r),
                        (e.fillStyle = `rgba(255,233,168,${l})`),
                        e.fillRect(-2, -2, 4, 4));
                    } else
                      (e.scale(c, 1),
                        e.drawImage(td, -a.s / 2, -a.s / 2, a.s, a.s));
                    e.restore();
                  }
                  e.globalAlpha = 1;
                })(H, e, t, r));
            }
            for (let r = e4.length - 1; r >= 0; r--) {
              let l = e4[r];
              ((l.d -= l.vd * t * (o ? 0.45 : 1)), (l.life -= t));
              let i = ey(l.d);
              if (l.life <= 0 || i < -30 || i > h + 60) {
                e4.splice(r, 1);
                continue;
              }
              let a = l.x + 3 * Math.sin(3 * e + l.wob),
                n = Math.min(0.7, 0.5 * l.life);
              if (o)
                if (((H.fillStyle = `rgba(${l.col},${n})`), l.r > 2.6)) {
                  let e = 1.6 * l.r;
                  (H.fillRect(a - e / 2, i - 1, e, 2),
                    H.fillRect(a - 1, i - e / 2, 2, e),
                    H.fillRect(a - 1.5, i - 1.5, 3, 3));
                } else H.fillRect(a - l.r / 2, i - l.r / 2, l.r, l.r);
              else
                ((H.strokeStyle = `rgba(${l.col},${n})`),
                  (H.lineWidth = 1.2),
                  H.beginPath(),
                  H.arc(a, i, l.r, 0, 7),
                  H.stroke());
            }
            for (let e = e6.length - 1; e >= 0; e--) {
              let r = e6[e];
              r.t += t;
              let l = r.t / r.life;
              if (l >= 1) {
                e6.splice(e, 1);
                continue;
              }
              ((r.vx *= 1 - 1.6 * t),
                (r.vd *= 1 - 1.6 * t),
                (r.x += r.vx * t),
                (r.d += r.vd * t));
              let i = ey(r.d),
                a = r.r * (0.4 + l);
              H.globalAlpha = 0.55 * (1 - l);
              let n = H.createRadialGradient(r.x, i, 0, r.x, i, a);
              (n.addColorStop(0, "rgba(60,4,14,.95)"),
                n.addColorStop(1, "rgba(20,0,6,0)"),
                (H.fillStyle = n),
                H.beginPath(),
                H.arc(r.x, i, a, 0, 7),
                H.fill());
            }
            H.globalAlpha = 1;
            for (let e = e3.length - 1; e >= 0; e--) {
              let r = e3[e];
              if (((r.t += t), r.t > r.life)) {
                e3.splice(e, 1);
                continue;
              }
              ((r.x += r.vx * t),
                (r.d += r.vd * t),
                (r.vx *= 1 - 2.4 * t),
                (r.vd *= 1 - 2.4 * t),
                (r.vd += (r.grav ? 26 : -8) * t),
                (H.globalAlpha = 1 - r.t / r.life),
                (H.fillStyle = r.color),
                H.fillRect(r.x - r.r / 2, ey(r.d) - r.r / 2, r.r, r.r));
            }
            ((H.globalAlpha = 1),
              (function () {
                let e = eg - h / 4,
                  t = eg + h / 4,
                  r = u - 14;
                ((H.strokeStyle = "rgba(125,147,184,.55)"),
                  (H.lineWidth = 2),
                  (H.font = "13px " + ei),
                  (H.textAlign = "right"));
                let l = Math.max(0, ey(0));
                l < h &&
                  (H.beginPath(), H.moveTo(r, l), H.lineTo(r, h), H.stroke());
                let i = ey(eS > 0 ? eP : -100);
                for (
                  let l = Math.max(0, 10 * Math.floor(e / 10));
                  l <= t;
                  l += 10
                ) {
                  let e = ey(l);
                  if (e < -4 || e > h + 4) continue;
                  let t = l % 100 == 0 ? 16 : l % 50 == 0 ? 10 : 5;
                  (H.beginPath(),
                    H.moveTo(r - t, e),
                    H.lineTo(r, e),
                    H.stroke(),
                    l % 100 != 0 ||
                      (eS > 0 && 14 > Math.abs(e - i)) ||
                      ((H.fillStyle = "rgba(125,147,184,.95)"),
                      H.fillText(
                        0 === l
                          ? "0" + c.unit
                          : "-" + l.toLocaleString() + c.unit,
                        r - t - 5,
                        e + 4,
                      )));
                }
                i > -20 &&
                  i < h + 20 &&
                  eS > 0 &&
                  ((H.fillStyle = "#ff5d8f"),
                  H.beginPath(),
                  H.moveTo(r + 4, i),
                  H.lineTo(r + 12, i - 5),
                  H.lineTo(r + 12, i + 5),
                  H.closePath(),
                  H.fill(),
                  (H.strokeStyle = "rgba(255,93,143,.85)"),
                  H.beginPath(),
                  H.moveTo(r - 20, i),
                  H.lineTo(r + 4, i),
                  H.stroke(),
                  (H.font = "12px " + ei),
                  H.fillText("YOU", r - 24, i + 4));
              })());
          })(l, r),
          (function (t, r) {
            if (!roamingMascot) return;
            let l;
            if ((eZ && !eZ.isConnected && e1(), eX))
              l = {
                x: eX.x + 44 * Math.cos(1.5 * t) * (1 + 3.5 * eU),
                y: ey(eX.d) + 24 * Math.sin(1.5 * t) * (1 + 3.5 * eU),
                rot: 18 * Math.sin(1.5 * t),
              };
            else if (eZ) {
              let t = eZ.getBoundingClientRect();
              ((l = {
                x: t.left - e.getBoundingClientRect().left + t.width / 2,
                y: t.top - e.getBoundingClientRect().top + t.height / 2,
                rot: 0,
              }),
                z.classList.add("perched"));
            } else
              l =
                "intro" === ex
                  ? { x: 0.72 * u, y: ey(0) + 105, rot: 0 }
                  : "plunge" === ex
                    ? {
                        x: Math.min(T() + 95, u - 44),
                        y: ey(eL) - 14,
                        rot: 24,
                      }
                    : "landed" === ex
                      ? { x: 0.16 * u, y: 0.28 * h, rot: -8 }
                      : "round" === ex
                        ? { x: 48, y: h - 168, rot: 0 }
                        : "finale" === ex
                          ? { x: 0.82 * u, y: 0.16 * h, rot: -6 }
                          : { x: 0.72 * u, y: 0.4 * h, rot: 6 };
            let i = 1 - Math.exp((eX ? -4.6 : eZ ? -3.4 : -2.6) * r);
            ((tx += (l.x - tx) * i),
              (tS += (l.y - tS) * i),
              (tw += (l.rot - tw) * i));
            let a = Math.sin(1.7 * t) * (eZ ? 3 : 6),
              n = z.offsetWidth / 2;
            ((z.style.transform = `translate3d(${tx - n}px,${tS - n + a}px,0) rotate(${tw + Math.sin(1.1 * t) * (eZ ? 1.5 : 4)}deg)`),
              !E.reducedMotion &&
                t - tT > 2.2 + Math.random() &&
                ((tT = t), e7(tx + 20, tS + a - 8, 1.5 + 2 * Math.random())),
              !E.reducedMotion &&
                eJ &&
                t - tL > 0.55 &&
                e3.length < 200 &&
                ((tL = t),
                e3.push({
                  x: tx + q(-10, 10),
                  d: e8(tS + a + q(-4, 12)),
                  vx: q(-10, 10),
                  vd: q(-14, 6) / 2,
                  r: 1.2 + 1.6 * Math.random(),
                  life: 0.6 + 0.5 * Math.random(),
                  t: 0,
                  color: 0.5 > Math.random() ? "#ffd166" : "#ffe9a8",
                })));
          })(l, r));
      },
      () =>
        ek.length > 0 ||
        "plunge" === ex ||
        "descend" === ex ||
        Math.abs(ep - em) > 0.1,
    ),
    {
      previewMascot(e, t) {
        (Y.preview(e, t), z.classList.toggle("gold", t ?? eJ));
      },
      intro() {
        (E.invalidate(),
          j
            .querySelectorAll(".ds-landed,.ds-card,.ds-tierline,.ds-chip")
            .forEach((e) => e.remove()),
          (eq = null),
          (eA = null),
          j.classList.remove("ds-reveal"),
          N.classList.remove("on"),
          (ek.length = 0),
          (ez = null),
          (eV = null),
          (eU = 0),
          (eY = null),
          (eX = null),
          e1(),
          e0(),
          (eP = 0),
          (eS = 0),
          (ew = 0),
          (eT = 0),
          (Z.textContent = "0"),
          (ex = "intro"),
          (ep = -45),
          eF());
      },
      finale() {
        (E.invalidate(),
          Y.setGold(eJ),
          j
            .querySelectorAll(".ds-landed,.ds-card,.ds-tierline,.ds-chip")
            .forEach((e) => e.remove()),
          (eq = null),
          (eA = null),
          j.classList.remove("ds-reveal"),
          N.classList.remove("on"),
          (ez = null),
          (eV = null),
          (eU = 0),
          (eY = null),
          (eX = null),
          e1(),
          (ex = "finale"),
          (ek.length = 0));
        let e = ep;
        (eM(Math.min(9e3, Math.max(2500, 3 * e)), G, (t) => {
          ep = $(e, -45, t);
        }),
          ea.event({ name: "report" }),
          eF());
      },
      descendToRound(e, t, r = 2200) {
        (E.invalidate(),
          eW(),
          j.classList.remove("ds-reveal"),
          e1(),
          (eX = null),
          j.querySelectorAll(".ds-landed").forEach((e) => {
            ((e.style.transition = "opacity .6s"),
              (e.style.opacity = "0"),
              setTimeout(() => e.remove(), 650));
          }),
          eH(e, t, (e$ = eP), 0.45),
          (ex = "descend"),
          eB(),
          eF());
        let l = ep;
        eM(
          r,
          I,
          (e) => {
            ep = $(l, e$ + C(), e);
          },
          () => {
            ((ex = "round"), eF());
          },
        );
      },
      restore(e, t, r) {
        (E.invalidate(),
          j
            .querySelectorAll(".ds-landed,.ds-card,.ds-tierline")
            .forEach((e) => e.remove()),
          (eq = null),
          (eA = null),
          (eS = r.length),
          e1(),
          r.some((e) => "krillion" === e.tier) ? eQ(!0) : e0());
        let l = r.reduce((e, t) => e + t.points, 0);
        ((ew = eP = 10 * l),
          (eT = l),
          (Z.textContent = String(l)),
          (e$ = eP),
          e < roundCount && t && eH(e, t, e$),
          eb(e$ + C()),
          (ex = "round"),
          eF());
      },
      plunge(e, r) {
        (E.invalidate(),
          null !== e.tier &&
            (function (e) {
              for (let r of (eW(!0), (eq = []), ["schooler", "rare", "krillion"])) {
                let l = tiers[r],
                  i = e + 10 * l.score,
                  n = document.createElement("div");
                ((n.className = "ds-tierline"),
                  (n.style.top = 2 * i + "px"),
                  n.style.setProperty("--tc", `var(--tier-${r})`),
                  (n.innerHTML = `<div class="tag"><img src="${`assets/tiers/${r}.png`}" alt="">${l.name.toUpperCase()} &middot; ${l.score}</div>`),
                  (n.style.opacity = "0"),
                  j.appendChild(n));
                let s = 90 * eq.length;
                (requestAnimationFrame(() => {
                  ((n.style.transition = "opacity .55s ease-out " + s + "ms"),
                    (n.style.opacity = "1"));
                }),
                  eq.push({ d: i, el: n, tier: r, passed: !1 }));
              }
            })(e$),
          (function (e, t) {
            ((ex = "plunge"), j.classList.add("ds-reveal"));
            let r = e$,
              l = e.tier ?? "miss";
            if (((eR = l), eA)) {
              let e = eA;
              (te(T(), ey(r + 60), "#4de3ff", 12, 0.6),
                e.classList.add("gone"),
                setTimeout(() => e.remove(), 650),
                (eA = null));
            }
            if (!e.tier) {
              let l = r + 40;
              (eN(),
                eB(),
                ea.event("miss"),
                e_("rgba(61,79,110,.5)", 1, 200),
                e5("sad", 2600),
                eD(() => {
                  (ej(e, l),
                    (eP = r),
                    eS++,
                    (ep = l + 30),
                    (ew = r),
                    eO(e.newScore, !1),
                    (ex = "landed"),
                    eF(),
                    eD(() => j.classList.remove("ds-reveal"), 900),
                    t());
                }, 900));
              return;
            }
            let i = tiers[e.tier],
              n = e2[e.tier],
              s = r + 10 * i.score,
              d = e.answerText.toUpperCase(),
              c = document.createElement("div");
            ((c.className = "ds-chip ds-px"),
              c.style.setProperty("--cc", `var(--tier-${e.tier})`),
              (c.textContent = `“${d}”`),
              j.appendChild(c));
            let f = r + 90,
              p = ew;
            switch (((eL = f), (eE = !0), ea.event("sink"), l)) {
              case "plankton":
                e5("sad", n.dur + 800);
                break;
              case "tooclever":
                (e_("rgba(255,159,67,.7)", 3, 130),
                  eN(),
                  e5("faint", 2400),
                  (function (e) {
                    let t = u < 700 ? 8 : 11;
                    for (let r = 0; r < t; r++) {
                      let t;
                      if (o)
                        (t = document.createElement("span")).className =
                          "ds-swarm-fish ds-swarm-ticket";
                      else {
                        let e = document.createElement("img");
                        ((e.src = "assets/tiers/schooler.png"),
                          (e.alt = ""),
                          (e.className = "ds-swarm-fish"),
                          (t = e));
                      }
                      D.appendChild(t);
                      let l = r % 2 == 0,
                        i = l ? -70 : u + 70,
                        a = l ? u + 70 : -70,
                        n = 0.42 * h + q(-130, 130),
                        s = 110 * r,
                        d = q(1300, 2e3);
                      (t.animate(
                        [
                          {
                            transform: `translate(${i}px,${n}px) scaleX(${l ? 1 : -1})`,
                          },
                          {
                            transform: `translate(${(i + a) / 2}px,${0.42 * h + q(-30, 30)}px) scaleX(${l ? 1 : -1}) rotate(${q(-14, 14)}deg)`,
                            offset: 0.5,
                          },
                          {
                            transform: `translate(${a}px,${n + q(-60, 60)}px) scaleX(${l ? 1 : -1})`,
                          },
                        ],
                        {
                          duration: d,
                          delay: s,
                          easing: "cubic-bezier(.45,.05,.55,.95)",
                          fill: "both",
                        },
                      ),
                        setTimeout(
                          () => t.remove(),
                          Math.min(s + d + 100, e + 1400),
                        ));
                    }
                  })(n.dur));
                break;
              case "rare":
                (e_("rgba(255,82,82,.4)", 1, 220), tt(T(), ey(f), 10));
                break;
              case "deepcut":
                (eK(T(), ey(f)), N.classList.add("on"));
                break;
              case "krillion":
                (e_("rgba(255,209,102,.45)", 1, 180),
                  c.classList.add("gold"),
                  (eV = "follow"),
                  (eU = 0),
                  (ez = []));
                let m = u < 700 ? 14 : 20;
                for (let e = 0; e < m; e++)
                  ez.push({
                    ang: Math.random() * Math.PI * 2,
                    rad: 30 + 48 * Math.random(),
                    w:
                      (0.7 + 1.5 * Math.random()) *
                      (0.5 > Math.random() ? -1 : 1),
                    ph: 9 * Math.random(),
                    s: 15 + 13 * Math.random(),
                  });
            }
            eM(
              n.dur,
              n.ease,
              (t) => {
                eL = $(f, s, t);
                let r = 0;
                ("plankton" === l
                  ? (r = 0.55 * (eC = 36 * Math.sin(7 * t) * (1 - 0.25 * t)))
                  : "tooclever" === l
                    ? ((eC = 7 * Math.sin(42 * t) + q(-2, 2)), (r = q(-3, 3)))
                    : (r =
                        "krillion" === l
                          ? 0.5 * (eC = Math.sin(24 * t) * (1 - t) * 26)
                          : 0.4 * (eC = Math.sin(16 * t) * (1 - t) * 14)),
                  (c.style.transform = `translate3d(calc(-50% + ${eC}px),${2 * eL}px,0) rotate(${r}deg)`),
                  (ep = eL + 30),
                  "krillion" !== l && (ew = $(p, s, t)));
                let i = T() + eC,
                  a = ey(eL);
                if (
                  ("plankton" === l
                    ? 0.25 > Math.random() && e9(i + q(-30, 30), a)
                    : "rare" === l
                      ? 0.09 > Math.random() && tt(i + q(-20, 20), a - 10, 3)
                      : "krillion" === l
                        ? 0.5 > Math.random() &&
                          e7(i + q(-30, 30), a, 1.5 + 2 * Math.random())
                        : "deepcut" === l
                          ? (eK(i, a),
                            0.3 > Math.random() &&
                              e7(i + q(-20, 20), a, 1 + 2 * Math.random()))
                          : 0.6 > Math.random() &&
                            e7(
                              i + q(-34, 34),
                              a + q(-8, 4),
                              1.5 + 2.5 * Math.random(),
                            ),
                  eq)
                )
                  for (let t of eq)
                    !t.passed &&
                      eL > t.d - 4 &&
                      ((t.passed = !0),
                      t.el.classList.add("passed"),
                      ea.event("tierline"),
                      t.tier !== e.tier && te(T(), ey(t.d), k[t.tier], 7, 0.5));
              },
              () => {
                ((eE = !1),
                  c.remove(),
                  (function (e, t, r) {
                    ex = "landed";
                    let l = e.tier;
                    ea.event(
                      "krillion" === l
                        ? "krillion"
                        : "plankton" === l || "tooclever" === l
                          ? "land_small"
                          : "land_big",
                    );
                    let i = ej(e, t);
                    ((eP = t), eS++, (ep = t + 30));
                    let a = T(),
                      n = ey(t),
                      s = k[l];
                    switch (l) {
                      case "plankton":
                        (te(a, n, "#8fa3c4", 8, 0.4),
                          (ew = t),
                          eO(e.newScore, !1));
                        break;
                      case "tooclever":
                        (e_("rgba(255,159,67,.6)", 2, 130),
                          eN(),
                          te(a, n, s, 18, 0.7),
                          (ew = t),
                          eO(e.newScore, !1));
                        break;
                      case "schooler":
                        (te(a, n, s, 22, 0.8), (ew = t), eO(e.newScore, !1));
                        break;
                      case "rare":
                        (tt(a, n, 22),
                          te(a, n, s, 26, 0.9),
                          eN(),
                          e_("rgba(255,82,82,.45)", 1, 240),
                          (ew = t),
                          eO(e.newScore, !1));
                        break;
                      case "deepcut":
                        (eK(a, n, 200),
                          te(a, n, s, 18, 0.7),
                          (ew = t),
                          eO(e.newScore, !1),
                          eD(() => N.classList.remove("on"), 2300));
                        break;
                      case "krillion":
                        ((eV = "hold"),
                          (eY = { x: a, d: t }),
                          i.classList.add("perched"),
                          e_("rgba(255,209,102,.35)", 1, 220),
                          e5("celebrate", 1250),
                          (eX = { x: a, d: t }),
                          eD(() => {
                            (eQ(),
                              eM(
                                1500,
                                G,
                                (e) => {
                                  eU = e;
                                },
                                () => {
                                  ((ez = null), (eV = null), (eU = 0));
                                },
                              ),
                              eO(e.newScore, !0),
                              eD(() => {
                                let e, r, l;
                                return (
                                  (e = ew),
                                  (r = 0),
                                  (l = setInterval(() => {
                                    ((ew = Math.round(
                                      e +
                                        (t - e) *
                                          (1 - Math.pow(1 - ++r / 8, 2)),
                                    )),
                                      X.classList.remove("crank"),
                                      X.offsetWidth,
                                      X.classList.add("crank"),
                                      r >= 8 && (clearInterval(l), (ew = t)));
                                  }, 110)),
                                  void eG.push(l)
                                );
                              }, 350),
                              eD(() => {
                                ((eX = null),
                                  "landed" === ex &&
                                    (eZ = i.querySelector(".icon")));
                              }, 900));
                          }, 1e3));
                    }
                    (eF(), eW(), j.classList.remove("ds-reveal"), r());
                  })(e, s, t));
              },
            );
          })(e, r));
      },
      marketCue(name, season) { ea.event({ name, season }); },
      yearBeat(beat) { ea.event({ name: "year-count", beat }); },
      replayBeat(beat) { ea.event({ name: "reel-tick", beat }); },
      printTick(progress) { ea.event({ name: "print", progress }); },
      ringClose(hit, streak) {
        ea.event({ name: hit ? "win" : "miss", streak });
        e_(hit ? "rgba(114,222,150,.30)" : "rgba(237,118,117,.20)", 0.7, 200);
        if (hit) te(T(), h * 0.48, "#abefbc", streak >= 3 ? 24 : 12, 0.6);
      },
      showLanded(e, t) {
        E.invalidate();
        let r = e.tier ? e$ + 10 * e.points : e$ + 40;
        (eA?.remove(), (eA = null));
        let l = ej(e, r);
        ("krillion" === e.tier
          ? (eQ(!0),
            l.classList.add("perched"),
            (eZ = l.querySelector(".icon")))
          : e1(),
          (eP = e.tier ? r : e$),
          eS++,
          (ew = eP),
          (eT = e.newScore),
          (Z.textContent = String(e.newScore)),
          eb(r + 30),
          (ex = "landed"),
          eF(),
          t && requestAnimationFrame(() => t()));
      },
      setUrgency(t) {
        if (
          (e.style.setProperty("--ds-urgency", t.toFixed(3)),
          B.classList.toggle("danger", t > 0.8),
          t > 0.8 && t < 1)
        ) {
          let e = Math.ceil((1 - t) * 15);
          e !== ef && ((ef = e), ea.event("tick"));
        } else ef = -1;
      },
      typeFx(e, t) {
        (E.invalidate(),
          e7(e + q(-3, 3), t + q(4, 12), 1 + 2 * Math.random()),
          0.3 > Math.random() &&
            e7(e + q(-8, 8), t + q(2, 10), 1 + 1.6 * Math.random()));
      },
      submitFx(t, direction) {
        (E.invalidate(), eB(), ea.event({ name: "call", direction }));
        let r = e.getBoundingClientRect().left,
          l = e.getBoundingClientRect().top;
        for (let e = 0; e < 12; e++)
          e7(
            t.left - r + q(0, t.width),
            t.top - l + q(0, t.height),
            2 + 3 * Math.random(),
          );
        (B.classList.remove("danger"),
          e.style.setProperty("--ds-urgency", "0"));
      },
      rejectFx() {
        (E.invalidate(),
          eB(),
          ea.event("reject"),
          e9(T() + q(-40, 40), h - 120),
          e9(T() + q(-40, 40), h - 130));
      },
      destroy() {
        ((eI = !0),
          Y.destroy(),
          E.destroy(),
          removeEventListener("resize", et),
          el.disconnect(),
          e.removeEventListener("pointermove", tA),
          tE(),
          en.removeEventListener("click", eh),
          eu(),
          ea.release(),
          eG.forEach((e) => {
            (clearTimeout(e), clearInterval(e));
          }),
          (eG = []),
          (ek.length = 0),
          (e.innerHTML = ""));
      },
    }
  );
}



