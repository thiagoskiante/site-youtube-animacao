/* global React, ReactDOM */
const { useEffect, useRef, useState } = React;

// ---- Defaults persisted via host ----
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "radius": 220,
  "accent": "#FF1F7B",
  "mode": "lens",
  "lerp": 0.16,
  "openSpeed": 0.06,
  "closeSpeed": 0.035,
  "closeDelayMs": 700,
  "echoes": true,
  "breathing": true,
  "headline": "show",
  "monogram": "LD",
  "name": "Luan Detoni",
  "city": "São Paulo · BR",
  "youtubeHandle": "@luandetoni",
  "youtubeUrl": "https://www.youtube.com/watch?v=-27IhOleTnU&t=11s",
  "showYoutube": true
}/*EDITMODE-END*/;

// ---- Easing helpers ----
const smoothstep = (t) => t * t * (3 - 2 * t);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function RevealHero() {
  const [tweaks, setTweak] = window.useTweaks(TWEAK_DEFAULTS);

  // refs to DOM nodes we mutate every frame
  const defaultImgRef = useRef(null);
  const ringRef       = useRef(null);
  const crossRef      = useRef(null);
  const echo1Ref      = useRef(null);
  const echo2Ref      = useRef(null);
  const stageRef      = useRef(null);

  // animation state stored in a ref (no re-renders)
  const stateRef = useRef({
    tx: 0, ty: 0,      // target
    x: 0, y: 0,        // current (lerped)
    open: 0,           // 0..1
    targetOpen: 0,     // 0 or 1
    closeAt: 0,        // timestamp to start close
    hovering: false,
    touchMode: false,
    autoT: 0,
    initialized: false,
  });

  // sync accent var
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", tweaks.accent);
  }, [tweaks.accent]);

  // detect touch
  useEffect(() => {
    const touch = window.matchMedia("(hover: none)").matches;
    stateRef.current.touchMode = touch;
  }, []);

  // main rAF loop
  useEffect(() => {
    const stage = stageRef.current;
    const defaultImg = defaultImgRef.current;
    const ring = ringRef.current;
    const cross = crossRef.current;
    const echo1 = echo1Ref.current;
    const echo2 = echo2Ref.current;
    if (!stage || !defaultImg) return;

    let raf;
    let startTs = performance.now();

    const init = () => {
      const r = stage.getBoundingClientRect();
      const s = stateRef.current;
      if (!s.initialized) {
        s.x = s.tx = r.width / 2;
        s.y = s.ty = r.height * 0.55;
        s.initialized = true;
      }
    };
    init();

    const onMove = (e) => {
      const r = stage.getBoundingClientRect();
      const s = stateRef.current;
      s.tx = e.clientX - r.left;
      s.ty = e.clientY - r.top;
      if (!s.hovering) {
        s.hovering = true;
        s.targetOpen = 1;
        s.closeAt = 0;
      }
    };
    const onEnter = (e) => {
      const s = stateRef.current;
      s.hovering = true;
      s.targetOpen = 1;
      s.closeAt = 0;
      onMove(e);
    };
    const onLeave = () => {
      const s = stateRef.current;
      s.hovering = false;
      s.closeAt = performance.now() + tweaks.closeDelayMs;
    };

    if (!stateRef.current.touchMode) {
      stage.addEventListener("mousemove", onMove);
      stage.addEventListener("mouseenter", onEnter);
      stage.addEventListener("mouseleave", onLeave);
    }

    const frame = (now) => {
      const s = stateRef.current;
      const dt = (now - startTs) / 1000;

      // touch / auto loop path
      if (s.touchMode || tweaks.mode === "auto") {
        const r = stage.getBoundingClientRect();
        const period = 6.5;
        const p = (now / 1000) / period;
        const phase = (p - Math.floor(p));
        const sweep = smoothstep(phase < 0.5 ? phase * 2 : (1 - phase) * 2);
        s.tx = r.width * (0.15 + 0.70 * sweep);
        s.ty = r.height * (0.45 + 0.10 * Math.sin(now / 900));
        s.targetOpen = 1;
      }

      // open / close
      if (s.targetOpen === 1) {
        s.open = Math.min(1, s.open + tweaks.openSpeed);
      } else {
        s.open = Math.max(0, s.open - tweaks.closeSpeed);
      }
      // delayed-close trigger
      if (!s.hovering && s.closeAt && now > s.closeAt) {
        s.targetOpen = 0;
      }

      // crossfade mode: whole top image opacity fades; lens still visible
      if (tweaks.mode === "crossfade") {
        defaultImg.style.opacity = String(1 - s.open);
      } else {
        defaultImg.style.opacity = "1";
      }

      // smooth follow (lerp)
      s.x += (s.tx - s.x) * tweaks.lerp;
      s.y += (s.ty - s.y) * tweaks.lerp;

      // breathing
      const breath = tweaks.breathing
        ? (Math.sin(now / 850) * 0.07 + Math.sin(now / 410) * 0.04)
        : 0;
      const eased = smoothstep(clamp(s.open, 0, 1));
      const radius = tweaks.radius * eased * (1 + breath);

      // apply mask to top image (lens mode)
      if (tweaks.mode === "lens" || tweaks.mode === "auto") {
        const inner = Math.max(0, radius - 1);
        const outer = radius + 22;
        // soft-edged hole that reveals the layer below
        const mask = `radial-gradient(circle ${outer}px at ${s.x}px ${s.y}px, transparent 0, transparent ${inner}px, #000 ${outer}px)`;
        defaultImg.style.webkitMaskImage = mask;
        defaultImg.style.maskImage = mask;
      } else {
        defaultImg.style.webkitMaskImage = "none";
        defaultImg.style.maskImage = "none";
      }

      // ring
      if (ring) {
        const visible = radius > 1;
        ring.style.opacity = visible ? "1" : "0";
        ring.style.left = `${s.x}px`;
        ring.style.top = `${s.y}px`;
        ring.style.width = `${radius * 2}px`;
        ring.style.height = `${radius * 2}px`;
      }
      // crosshair
      if (cross) {
        const showCross = (!s.touchMode) && (tweaks.mode !== "crossfade" || s.open < 0.5);
        cross.style.opacity = showCross ? "1" : "0";
        cross.style.left = `${s.x}px`;
        cross.style.top = `${s.y}px`;
      }

      // echo rings (only while open, lens mode)
      if (tweaks.echoes && tweaks.mode !== "crossfade") {
        const period = 2200;
        const update = (el, offset) => {
          if (!el) return;
          const phase = ((now + offset) % period) / period;
          const baseR = tweaks.radius * 0.6;
          const r = baseR + phase * tweaks.radius * 1.2;
          const op = (1 - phase) * 0.45 * eased;
          el.style.left = `${s.x}px`;
          el.style.top  = `${s.y}px`;
          el.style.width  = `${r * 2}px`;
          el.style.height = `${r * 2}px`;
          el.style.opacity = String(op);
        };
        update(echo1, 0);
        update(echo2, -1600);
      } else {
        if (echo1) echo1.style.opacity = "0";
        if (echo2) echo2.style.opacity = "0";
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("mousemove", onMove);
      stage.removeEventListener("mouseenter", onEnter);
      stage.removeEventListener("mouseleave", onLeave);
    };
  }, [tweaks.radius, tweaks.lerp, tweaks.openSpeed, tweaks.closeSpeed, tweaks.closeDelayMs, tweaks.mode, tweaks.echoes, tweaks.breathing]);

  // dynamic clock for the bottom-right status
  const [clock, setClock] = useState(() => fmtClock());
  useEffect(() => {
    const id = setInterval(() => setClock(fmtClock()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <div className="stage" ref={stageRef}>
        {/* revealed layer: astronaut composite, behind */}
        <img className="photo revealed" src="assets/foto-revelada.jpg" alt="" />
        {/* default layer: original photo, masked at lens */}
        <img className="photo default" ref={defaultImgRef} src="assets/foto-padrao.jpg" alt="" />

        {/* atmospheric */}
        <div className="vignette" />
        <div className="grain" />

        {/* lens chrome */}
        <div className="lens-ring" ref={ringRef} style={{opacity: 0}} />
        <div className="echo" ref={echo1Ref} style={{opacity: 0}} />
        <div className="echo" ref={echo2Ref} style={{opacity: 0}} />
        <div className="crosshair" ref={crossRef} style={{opacity: 0}} />
      </div>

      {/* Chrome — corners */}
      <div className="chrome top-left">
        <div className="monogram">{tweaks.monogram}<sup>·26</sup></div>
        <div className="mono dim" style={{marginTop: 8}}>Estúdio Detoni / Talks</div>
      </div>

      <div className="chrome top-right name-block">
        <span className="role">Index — 01 / 04</span>
        <div className="name">{tweaks.name}</div>
        <div className="meta">{tweaks.city}  ·  Lat −23.55°</div>
      </div>

      {/* YouTube CTA */}
      {tweaks.showYoutube && (
        <a className="yt-cta" href={tweaks.youtubeUrl} target="_blank" rel="noreferrer noopener">
          <span className="yt-mark" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 12 12">
              <polygon points="3,2 10,6 3,10" fill="#fff" />
            </svg>
          </span>
          <span className="yt-text">
            <span className="lo">Assista no YouTube</span>
            <span className="hi">{tweaks.youtubeHandle}</span>
          </span>
        </a>
      )}

      {/* Headline */}
      {tweaks.headline === "show" && (
        <div className="headline">
          Um palco<br/><em>fora da órbita.</em>
          <span className="sub">Reveal — passe o cursor</span>
        </div>
      )}

      {/* Side rails */}
      <div className="rail left">
        <div className="tick"><span className="bar" /><span>F · 1.4</span></div>
        <div className="tick"><span className="bar" /><span>ISO 800</span></div>
        <div className="tick"><span className="bar" /><span>50mm</span></div>
        <div className="tick"><span className="bar" /><span>1 / 250s</span></div>
      </div>
      <div className="rail right">
        <div className="tick"><span>Mission 04</span><span className="bar" /></div>
        <div className="tick"><span>Frame 0247</span><span className="bar" /></div>
        <div className="tick"><span>Take 02</span><span className="bar" /></div>
        <div className="tick"><span>Roll A</span><span className="bar" /></div>
      </div>

      {/* Bottom prompt */}
      <div className="chrome bot-center">
        <div className="prompt">
          <span className="dot" />
          <span>Passe o cursor sobre a foto</span>
        </div>
      </div>
      <div className="touch-hint">Toque & deslize · revelação automática</div>

      {/* Bottom-left mini caption */}
      <div className="chrome bot-left">
        <div className="mono dim">Cap. <span style={{color: "var(--fg)"}}>“Da plateia ao cosmos”</span></div>
        <div className="mono dim" style={{marginTop: 4}}>Reveal · Lens v1.0</div>
      </div>

      {/* Bottom-right status */}
      <div className="chrome bot-right status">
        <div className="row"><span className="k">Live</span><span className="v"><span className="live-dot" />{clock}</span></div>
        <div className="row"><span className="k">Mode</span><span className="v">{tweaks.mode.toUpperCase()}</span></div>
      </div>

      {/* Tweaks panel */}
      <window.TweaksPanel title="Tweaks">
        <window.TweakSection label="Lente">
          <window.TweakSlider
            label="Raio"
            value={tweaks.radius}
            min={120} max={400} step={2}
            onChange={(v) => setTweak("radius", v)}
            unit="px"
          />
          <window.TweakSlider
            label="Suavidade"
            value={tweaks.lerp}
            min={0.04} max={0.4} step={0.01}
            onChange={(v) => setTweak("lerp", v)}
          />
          <window.TweakSlider
            label="Abertura"
            value={tweaks.openSpeed}
            min={0.01} max={0.2} step={0.005}
            onChange={(v) => setTweak("openSpeed", v)}
          />
          <window.TweakSlider
            label="Fechamento"
            value={tweaks.closeSpeed}
            min={0.005} max={0.15} step={0.005}
            onChange={(v) => setTweak("closeSpeed", v)}
          />
          <window.TweakSlider
            label="Delay fechar"
            value={tweaks.closeDelayMs}
            min={0} max={2000} step={50}
            onChange={(v) => setTweak("closeDelayMs", v)}
            unit="ms"
          />
        </window.TweakSection>

        <window.TweakSection label="Modo">
          <window.TweakRadio
            label="Revelação"
            value={tweaks.mode}
            options={[
              { value: "lens",      label: "Lupa" },
              { value: "crossfade", label: "Fade" },
              { value: "auto",      label: "Auto" },
            ]}
            onChange={(v) => setTweak("mode", v)}
          />
          <window.TweakToggle
            label="Anéis de eco"
            value={tweaks.echoes}
            onChange={(v) => setTweak("echoes", v)}
          />
          <window.TweakToggle
            label="Respiração"
            value={tweaks.breathing}
            onChange={(v) => setTweak("breathing", v)}
          />
          <window.TweakRadio
            label="Manchete"
            value={tweaks.headline}
            options={[
              { value: "show", label: "Mostrar" },
              { value: "hide", label: "Esconder" },
            ]}
            onChange={(v) => setTweak("headline", v)}
          />
        </window.TweakSection>

        <window.TweakSection label="Marca">
          <window.TweakColor
            label="Acento"
            value={tweaks.accent}
            options={["#FF1F7B", "#FF6A1A", "#3CE1A6", "#7C5CFF", "#F4F2EE"]}
            onChange={(v) => setTweak("accent", v)}
          />
          <window.TweakText
            label="Monograma"
            value={tweaks.monogram}
            onChange={(v) => setTweak("monogram", v)}
          />
          <window.TweakText
            label="Nome"
            value={tweaks.name}
            onChange={(v) => setTweak("name", v)}
          />
          <window.TweakText
            label="Cidade"
            value={tweaks.city}
            onChange={(v) => setTweak("city", v)}
          />
          <window.TweakToggle
            label="Selo YouTube"
            value={tweaks.showYoutube}
            onChange={(v) => setTweak("showYoutube", v)}
          />
          <window.TweakText
            label="Handle YT"
            value={tweaks.youtubeHandle}
            onChange={(v) => setTweak("youtubeHandle", v)}
          />
          <window.TweakText
            label="URL YT"
            value={tweaks.youtubeUrl}
            onChange={(v) => setTweak("youtubeUrl", v)}
          />
        </window.TweakSection>
      </window.TweaksPanel>
    </>
  );
}

function fmtClock() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

ReactDOM.createRoot(document.getElementById("root")).render(<RevealHero />);
