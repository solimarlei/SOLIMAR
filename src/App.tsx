import { useEffect, useRef, useState } from "react";
import {
  newGame, advance, drawGameWrap, place, demolish, invest, unlockRegion,
  acceptOffer, declineOffer, startResearch, buyRival, marketShare,
  serialize, deserialize, hasSave, clearSave, tileInfo, canPlace,
  CANVAS_W, CANVAS_H, TILE, COLS, BUILDINGS, TOOL_ORDER, REGION_INFO,
  TECHS, ACHIEVEMENTS, GOALS, VICTORIES, WEATHER_INFO, LEVEL_TITLES,
  xpForLevel, dayOf, hourOfDay, fmtMoney, fmtMW, fmtInt, fmtPct, SAVE_KEY,
} from "./game/bridge";
import type { GameState, StructKind } from "./game/core";
import { GROWTH_NEED, daylightFactor } from "./game/core";
import { audio } from "./game/audio";

// =============== ÍCONES (SVG inline, estilo pixel) ===============
function ToolIcon({ kind }: { kind: string }) {
  const s = { width: 22, height: 22, viewBox: "0 0 16 16" };
  switch (kind) {
    case "pole": return <svg {...s}><path fill="currentColor" d="M7 3h2v11H7z" /><path fill="currentColor" d="M3 5h10v1.6H3z" /><path fill="currentColor" d="M4.5 8h7v1.4h-7z" /></svg>;
    case "solar": return <svg {...s}><rect x="2" y="4" width="12" height="9" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 4v9M2 8.5h12" stroke="currentColor" strokeWidth="1.2" /></svg>;
    case "wind": return <svg {...s}><path fill="currentColor" d="M7.3 7h1.4v8H7.3z" /><circle cx="8" cy="5.4" r="1.5" fill="currentColor" /><path d="M8 5.4L11.8 2.6M8 5.4L4.2 2.6M8 5.4V1" stroke="currentColor" strokeWidth="1.3" /></svg>;
    case "battery": return <svg {...s}><rect x="3.5" y="4" width="9" height="10.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><rect x="6" y="2" width="4" height="2" fill="currentColor" /><rect x="5.5" y="9" width="5" height="4" fill="currentColor" /></svg>;
    case "thermal": return <svg {...s}><path fill="currentColor" d="M2 14V8l4 2.2V8l4 2.2V5h4v9z" /><circle cx="12" cy="2.6" r="1.4" fill="none" stroke="currentColor" strokeWidth="1.1" /></svg>;
    case "hydro": return <svg {...s}><path fill="currentColor" d="M8 1.5S3.4 7.6 3.4 10.6a4.6 4.6 0 0 0 9.2 0C12.6 7.6 8 1.5 8 1.5z" /></svg>;
    case "geothermal": return <svg {...s}><path fill="currentColor" d="M2 14L8 5l6 9z" /><path d="M6 3.2c.8-.8 1.2-1.4.8-2.2M10 3.2c.8-.8 1.2-1.4.8-2.2" stroke="currentColor" strokeWidth="1.2" fill="none" /></svg>;
    case "nuclear": return <svg {...s}><circle cx="8" cy="8" r="1.8" fill="currentColor" /><ellipse cx="8" cy="8" rx="6" ry="2.6" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(30 8 8)" /><ellipse cx="8" cy="8" rx="6" ry="2.6" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(-30 8 8)" /></svg>;
    case "resid": return <svg {...s}><path fill="currentColor" d="M2 8L8 2.6 14 8v6H2z" /><rect x="6.7" y="10" width="2.6" height="4" fill="#0a1118" /></svg>;
    case "commer": return <svg {...s}><path fill="currentColor" d="M2.5 6.5h11V14h-11z" /><path fill="currentColor" d="M3 6.5L4.4 3h7.2L13 6.5z" /><rect x="5" y="9" width="6" height="3" fill="#0a1118" /></svg>;
    case "indus": return <svg {...s}><path fill="currentColor" d="M2 14V8.6l3.6 2V8.6l3.6 2V4.5h4.8V14z" /><path fill="currentColor" d="M11 2h2v3h-2z" /></svg>;
    case "bulldoze": return <svg {...s}><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="2" /></svg>;
    default: return null;
  }
}
function WIcon({ kind }: { kind: string }) {
  const s = { width: 15, height: 15, viewBox: "0 0 16 16" };
  switch (kind) {
    case "sun": return <svg {...s}><circle cx="8" cy="8" r="3.4" fill="currentColor" /><path d="M8 1v2.4M8 12.6V15M1 8h2.4M12.6 8H15M3 3l1.7 1.7M11.3 11.3L13 13M13 3l-1.7 1.7M4.7 11.3L3 13" stroke="currentColor" strokeWidth="1.3" /></svg>;
    case "rain": return <svg {...s}><path fill="currentColor" d="M4.5 9a3 3 0 0 1 .6-5.9 4 4 0 0 1 7.6 1.2A2.8 2.8 0 0 1 12 9.6z" /><path d="M5 11.5l-1 3M9 11.5l-1 3M12.5 11l-1 3" stroke="currentColor" strokeWidth="1.3" /></svg>;
    case "storm": return <svg {...s}><path fill="currentColor" d="M4.5 8a3 3 0 0 1 .6-5.9 4 4 0 0 1 7.6 1.2A2.8 2.8 0 0 1 12 8.6z" /><path fill="currentColor" d="M8.6 8L6 12h2l-1.2 3.4L11 11H8.8z" /></svg>;
    case "heat": return <svg {...s}><path fill="currentColor" d="M7 2a1.6 1.6 0 0 1 3.2 0v6.2a3.6 3.6 0 1 1-3.2 0z" /><circle cx="8.6" cy="11.6" r="1.9" fill="#0a1118" /></svg>;
    case "drought": return <svg {...s}><path fill="currentColor" d="M2 6h12v7H2z" /><path d="M5 6v3l2 1v3M10 6l-1 3 2 2" stroke="#0a1118" strokeWidth="1.2" fill="none" /></svg>;
    case "wind": return <svg {...s}><path d="M1.5 5h9a2 2 0 1 0-2-2M1.5 8.5h12a2 2 0 1 1-2 2M1.5 12h6" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>;
    default: return null;
  }
}
const SpeedIcons = {
  pause: <svg width="13" height="13" viewBox="0 0 16 16"><path fill="currentColor" d="M3 2h4v12H3zM9 2h4v12H9z" /></svg>,
  play: <svg width="13" height="13" viewBox="0 0 16 16"><path fill="currentColor" d="M4 2l10 6-10 6z" /></svg>,
  ff: <svg width="13" height="13" viewBox="0 0 16 16"><path fill="currentColor" d="M1 2l7 6-7 6zM8 2l7 6-7 6z" /></svg>,
  fff: <svg width="13" height="13" viewBox="0 0 16 16"><path fill="currentColor" d="M0.5 3l5.5 5-5.5 5zM6 3l5.5 5L6 13zM11.5 3L17 8l-5.5 5z" /></svg>,
};

// =============== APP ===============
type Screen = "start" | "game";
type Modal = null | "tech" | "contracts" | "goals" | "achv" | "market" | "menu" | "help";
type Tool = StructKind | "bulldoze" | null;

export default function App() {
  const [screen, setScreen] = useState<Screen>("start");
  const [modal, setModal] = useState<Modal>(null);
  const [tool, setTool] = useState<Tool>(null);
  const [selected, setSelected] = useState(-1);
  const [hover, setHover] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [, setUiTick] = useState(0);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const stateRef = useRef<GameState>(null as unknown as GameState);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef({ hover: -1, tool: null as Tool, selected: -1 });
  const watchRef = useRef({ alertSeq: 0, level: 1, research: 0, victory: 0, gameOver: false });
  const prevSpeedRef = useRef(1);

  viewRef.current.hover = hover;
  viewRef.current.tool = tool;
  viewRef.current.selected = selected;

  const startNew = () => {
    stateRef.current = newGame();
    watchRef.current = { alertSeq: stateRef.current.alertSeq, level: 1, research: 0, victory: 0, gameOver: false };
    setTool(null);
    setSelected(-1);
    setModal(null);
    setScreen("game");
    audio.init();
    audio.startMusic();
    audio.good();
  };
  const continueGame = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const loaded = raw ? deserialize(raw) : null;
      if (loaded) {
        stateRef.current = loaded;
        watchRef.current = { alertSeq: loaded.alertSeq, level: loaded.level, research: loaded.research.done.length, victory: loaded.flags.victoryShown.length, gameOver: !!loaded.flags.gameOver };
        setScreen("game");
        audio.init();
        audio.startMusic();
        audio.good();
        return;
      }
    } catch { /* fallthrough */ }
    startNew();
  };

  // loop principal
  useEffect(() => {
    if (screen !== "game") return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      if (st) {
        advance(st, dt);
        // eventos de áudio
        const w = watchRef.current;
        if (st.alertSeq > w.alertSeq) {
          const news = st.alerts.filter((a) => a.id >= w.alertSeq && a.id < st.alertSeq);
          for (const a of news) {
            if (a.sev === "red") { audio.blackout(); }
            else if (a.sev === "amber") audio.error();
            else if (a.sev === "green") { if (a.text.includes("Contrato")) audio.cash(); else audio.good(); }
            else if (a.sev === "blue") audio.research();
            else audio.unlock();
          }
          w.alertSeq = st.alertSeq;
        }
        if (st.level > w.level) { audio.levelup(); w.level = st.level; }
        if (st.research.done.length > w.research) { w.research = st.research.done.length; }
        if (st.flags.victoryShown.length > w.victory) { audio.victory(); w.victory = st.flags.victoryShown.length; }
        if (st.flags.gameOver && !w.gameOver) { w.gameOver = true; audio.alarm(); }
        audio.crisis = st.flags.crisis;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (canvas && ctx) drawGameWrap(ctx, st, viewRef.current, now / 1000, dt);
        acc += dt;
        if (acc > 0.12) {
          acc = 0;
          setUiTick((t) => t + 1);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [screen]);

  // teclado
  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (!st) return;
      const k = e.key.toLowerCase();
      if (k === " ") {
        e.preventDefault();
        togglePause();
        return;
      }
      if (k === "escape") {
        setModal(null);
        setTool(null);
        setSelected(-1);
        return;
      }
      const hot: Record<string, StructKind> = {};
      for (const b of TOOL_ORDER) hot[BUILDINGS[b].hotkey.toLowerCase()] = b;
      if (hot[k]) { setTool((t) => (t === hot[k] ? null : hot[k])); audio.click(); return; }
      if (k === "x" || k === "b") { setTool((t) => (t === "bulldoze" ? null : "bulldoze")); audio.click(); return; }
      if (k === "+" || k === "=") { st.speed = st.speed >= 4 ? 4 : [0, 1, 2, 4].find((v) => v > st.speed) || 4; setUiTick((t) => t + 1); return; }
      if (k === "-") { st.speed = st.speed <= 1 ? 1 : [4, 2, 1].find((v) => v < st.speed) || 1; setUiTick((t) => t + 1); return; }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const togglePause = () => {
    const st = stateRef.current;
    if (!st) return;
    if (st.speed === 0) st.speed = prevSpeedRef.current || 1;
    else {
      prevSpeedRef.current = st.speed;
      st.speed = 0;
    }
    audio.click();
    setUiTick((t) => t + 1);
  };

  // mouse no canvas
  const canvasPos = (e: React.MouseEvent): number => {
    const canvas = canvasRef.current;
    if (!canvas) return -1;
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / CANVAS_W, r.height / CANVAS_H);
    const ox = (r.width - CANVAS_W * scale) / 2;
    const oy = (r.height - CANVAS_H * scale) / 2;
    const x = (e.clientX - r.left - ox) / scale;
    const y = (e.clientY - r.top - oy) / scale;
    const cx = Math.floor(x / TILE);
    const cy = Math.floor(y / TILE);
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= stateRef.current.rows) return -1;
    return cy * COLS + cx;
  };

  const onClick = (e: React.MouseEvent) => {
    const st = stateRef.current;
    const i = canvasPos(e);
    if (!st || i < 0) return;
    if (tool === "bulldoze") {
      if (demolish(st, i)) audio.demolish();
      else audio.error();
      setUiTick((t) => t + 1);
      return;
    }
    if (tool) {
      const chk = canPlace(st, i, tool);
      if (chk.ok) {
        place(st, i, tool);
        audio.build();
      } else {
        audio.error();
        st.shake = Math.max(st.shake, 2);
      }
      setUiTick((t) => t + 1);
      return;
    }
    setSelected(i);
    audio.click();
  };

  const onContext = (e: React.MouseEvent) => {
    e.preventDefault();
    const st = stateRef.current;
    const i = canvasPos(e);
    if (!st || i < 0) return;
    if (tool) { setTool(null); return; }
    if (demolish(st, i)) audio.demolish();
    setUiTick((t) => t + 1);
  };

  if (screen === "start") return <StartScreen onNew={startNew} onContinue={continueGame} canContinue={hasSave()} />;

  const st = stateRef.current;
  if (!st) return null;
  const d = st.derived;
  const day = dayOf(st);
  const hh = String(hourOfDay(st)).padStart(2, "0");
  const wInfo = WEATHER_INFO[st.weather.kind];
  const share = marketShare(st);
  const lvlTitle = LEVEL_TITLES[Math.min(st.level, LEVEL_TITLES.length - 1)];

  return (
    <div className="h-screen flex flex-col bg-[#05080d] select-none overflow-hidden">
      {/* ================= TOP HUD ================= */}
      <div className="panel z-20 flex items-stretch shrink-0 border-x-0 border-t-0" style={{ borderColor: "#1d3242" }}>
        <div className="flex items-center px-3 border-r-2 border-[#1d3242] bg-[#0d1720]">
          <div>
            <div className="font-display text-[11px] text-[#ffb000]" style={{ textShadow: "0 0 10px rgba(255,176,0,0.6)" }}>SOLINERGY</div>
            <div className="text-[13px] text-[#6f8fa0] leading-none mt-0.5">Nv {st.level} · {lvlTitle}</div>
          </div>
        </div>
        <Stat label="DINHEIRO" val={fmtMoney(st.money)} color={st.money < 0 ? "#ff3355" : "#ffb000"} warn={st.money < 0} />
        <Stat label="GERAÇÃO" val={fmtMW(d.supply)} color="#33ff88" sub={`instalado ${fmtMW(d.installedCap)}`} />
        <Stat label="DEMANDA" val={fmtMW(d.demand)} color="#33e0ff" sub={`entregue ${fmtMW(d.delivered)}`} />
        <Stat label="REDE" val={fmtPct(Math.min(d.gridPct, 1.5))} color={d.gridPct < 1 ? "#ff3355" : "#7dffb5"} />
        <Stat label="ESTABILIDADE" val={fmtPct(d.stability)} color={d.stability < 0.7 ? "#ff3355" : d.stability < 0.95 ? "#ffb000" : "#33ff88"} />
        <Stat label="REPUTAÇÃO" val={String(Math.round(st.rep))} color={st.rep < 30 ? "#ff3355" : "#66d9ff"} />
        <Stat label="POPULAÇÃO" val={fmtInt(d.population)} color="#cfe8e0" />
        <Stat label={`DIA ${day}`} val={`${hh}:00`} color="#cfe8e0" />
        <div className="flex items-center gap-2 px-3 border-l-2 border-[#1d3242]">
          <span style={{ color: wInfo.color }} title={wInfo.name}><WIcon kind={wInfo.icon} /></span>
          <div className="text-[15px] leading-tight">
            <div className="text-[#9fdcff]">💨 {Math.round(st.wind)}%</div>
            <div className="text-[#ff9a6a]">{Math.round(st.temp)}°C</div>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1 px-2">
          {[{ v: 0, ic: SpeedIcons.pause, t: "Pausar (Espaço)" }, { v: 1, ic: SpeedIcons.play, t: "Normal" }, { v: 2, ic: SpeedIcons.ff, t: "Rápido" }, { v: 4, ic: SpeedIcons.fff, t: "Muito rápido" }].map((b) => (
            <button key={b.v} title={b.t} className={`btn !px-2.5 !py-2 ${st.speed === b.v ? "btn-green" : ""}`} onClick={() => { st.speed = b.v; if (b.v > 0) prevSpeedRef.current = b.v; audio.click(); setUiTick((t) => t + 1); }}>{b.ic}</button>
          ))}
          <button className="btn !px-2.5 !py-2" title="Som" onClick={() => { const m = !muted; setMuted(m); audio.setMuted(m); }}>{muted ? "🔇" : "🔊"}</button>
          <button className="btn btn-amber !py-2" onClick={() => { setModal("menu"); audio.click(); }}>MENU</button>
        </div>
      </div>

      {/* ================= CORPO ================= */}
      <div className="flex-1 flex min-h-0">
        {/* canvas */}
        <div className="flex-1 relative min-w-0 flex items-center justify-center p-2 crt">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="game-canvas max-w-full max-h-full"
            style={{ border: "2px solid #1d3242", boxShadow: "0 0 40px rgba(20,80,110,0.25), inset 0 0 60px rgba(0,0,0,0.4)", cursor: tool ? "crosshair" : "pointer", background: "#0a1420" }}
            onMouseMove={(e) => { const i = canvasPos(e); setHover(i); const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect(); setMouse({ x: e.clientX - r.left, y: e.clientY - r.top }); }}
            onMouseLeave={() => setHover(-1)}
            onClick={onClick}
            onContextMenu={onContext}
          />
          {/* faixa de crise */}
          {st.flags.crisis && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 pop-in">
              <div className="font-display text-[10px] px-4 py-2 bg-[#2b060f] border-2 border-[#ff3355] text-[#ff3355] pulse-red" style={{ boxShadow: "0 0 20px rgba(255,51,85,0.5)" }}>
                ⚠ CRISE ENERGÉTICA — DÉFICIT DE {fmtMW(d.demand - d.supply)}
              </div>
            </div>
          )}
          {st.speed === 0 && !st.flags.gameOver && (
            <div className="absolute top-3 right-4 z-30 font-display text-[9px] text-[#33e0ff] blink bg-[#0a1118] border-2 border-[#1d3242] px-3 py-2">❚❚ PAUSADO</div>
          )}
          {/* alertas */}
          <div className="absolute top-3 left-3 z-30 flex flex-col gap-1 w-[270px] pointer-events-none">
            {st.alerts.slice(0, 6).map((a) => (
              <div key={a.id} className={`slide-in text-[15px] leading-tight px-2 py-1 border-l-4 bg-[rgba(6,12,18,0.88)] ${sevStyle(a.sev)}`}>
                <span className="opacity-60 mr-1">D{a.day}</span>{a.text}
              </div>
            ))}
          </div>
          {/* tooltip */}
          {hover >= 0 && !modal && (
            <div className="absolute z-30 pointer-events-none panel px-2 py-1 text-[15px] leading-tight" style={{ left: Math.min(mouse.x + 16, 9999), top: mouse.y + 14, maxWidth: 220 }}>
              {tileInfo(st, hover).map((l, i) => (
                <div key={i} className={i === 0 ? "text-[#9fdcff]" : l.includes("!") ? "text-[#ff3355]" : "text-[#cfe8e0]"}>{l}</div>
              ))}
            </div>
          )}
          {/* overlays */}
          {modal && <ModalLayer modal={modal} st={st} close={() => setModal(null)} tick={() => setUiTick((t) => t + 1)} onNew={startNew} onHome={() => setScreen("start")} muted={muted} setMuted={(m) => { setMuted(m); audio.setMuted(m); }} />}
          {st.flags.victory && <VictoryOverlay st={st} close={() => { st.flags.victory = null; setUiTick((t) => t + 1); }} />}
          {st.flags.gameOver && <GameOverOverlay st={st} onRestart={startNew} onHome={() => setScreen("start")} />}
        </div>

        {/* ================= PAINEL DIREITO ================= */}
        <div className="w-[248px] shrink-0 panel border-y-0 border-r-0 flex flex-col min-h-0 z-20">
          <SidePanel st={st} selected={selected} tool={tool} onInvest={() => { if (invest(st, selected)) { audio.cash(); } else audio.error(); setUiTick((t) => t + 1); }}
            onDemolish={() => { if (demolish(st, selected)) audio.demolish(); setSelected(-1); setUiTick((t) => t + 1); }}
            onUnlock={(r) => { if (unlockRegion(st, r)) audio.unlock(); else audio.error(); setUiTick((t) => t + 1); }}
            setModal={(m) => { setModal(m); audio.click(); }}
          />
        </div>
      </div>

      {/* ================= PALETA DE CONSTRUÇÃO ================= */}
      <div className="panel shrink-0 border-x-0 border-b-0 z-20 flex items-center gap-2 px-2 py-1.5 overflow-x-auto">
        <div className="font-display text-[8px] text-[#6f8fa0] shrink-0 pr-1" style={{ writingMode: "vertical-rl" }}>CONSTRUIR</div>
        {TOOL_ORDER.map((k) => {
          const def = BUILDINGS[k];
          const locked = def.unlockLevel > st.level;
          const poor = st.money < def.cost;
          return (
            <button key={k} disabled={locked} title={locked ? `Desbloqueia no nível ${def.unlockLevel}` : def.desc}
              className={`tool-btn ${tool === k ? "active" : ""} ${locked ? "locked" : poor ? "poor" : ""}`}
              style={{ color: def.color }}
              onClick={() => { if (locked) { audio.error(); return; } setTool((t) => (t === k ? null : k)); setSelected(-1); audio.click(); }}>
              <span className="hotkey">{def.hotkey}</span>
              <ToolIcon kind={k} />
              <span className="text-[13px] leading-none text-[#cfe8e0] whitespace-nowrap">{def.name}</span>
              <span className="text-[13px] leading-none" style={{ color: poor && !locked ? "#ff8ba0" : "#7dffb5" }}>{locked ? `Nv ${def.unlockLevel}` : fmtMoney(def.cost)}</span>
            </button>
          );
        })}
        <div className="w-px h-10 bg-[#1d3242] shrink-0" />
        <button className={`tool-btn ${tool === "bulldoze" ? "active" : ""}`} style={{ color: "#ff3355", borderColor: tool === "bulldoze" ? "#ff3355" : undefined }}
          onClick={() => { setTool((t) => (t === "bulldoze" ? null : "bulldoze")); setSelected(-1); audio.click(); }} title="Demolir (X) — clique direito também demole">
          <span className="hotkey">X</span>
          <ToolIcon kind="bulldoze" />
          <span className="text-[13px] leading-none text-[#cfe8e0]">Demolir</span>
          <span className="text-[13px] leading-none text-[#ff8ba0]">50% volta</span>
        </button>
        <div className="ml-auto shrink-0 hidden lg:flex flex-col text-[13px] text-[#6f8fa0] leading-tight pr-1 text-right">
          <span><span className="kbd">1-9</span> <span className="kbd">Q</span> <span className="kbd">W</span> construir · <span className="kbd">X</span> demolir</span>
          <span><span className="kbd">ESPAÇO</span> pausar · <span className="kbd">ESC</span> cancelar · <span className="kbd">+/-</span> velocidade</span>
        </div>
      </div>
    </div>
  );
}

// =============== componentes de apoio ===============
const sevStyle = (sev: string) =>
  sev === "red" ? "border-[#ff3355] text-[#ff9db0]" :
  sev === "amber" ? "border-[#ffb000] text-[#ffd76a]" :
  sev === "green" ? "border-[#33ff88] text-[#9dffcb]" :
  sev === "blue" ? "border-[#33e0ff] text-[#9fdcff]" : "border-[#ff8844] text-[#ffb88a]";

function Stat({ label, val, color, sub, warn }: { label: string; val: string; color: string; sub?: string; warn?: boolean }) {
  return (
    <div className="stat-chip">
      <span className="lbl">{label}</span>
      <span className={`val ${warn ? "pulse-red" : ""}`} style={{ color }}>{val}</span>
      {sub && <span className="text-[12px] text-[#6f8fa0] leading-none">{sub}</span>}
    </div>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return <div className="meter w-full"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct))})`, background: color, boxShadow: `0 0 8px ${color}` }} /></div>;
}

function SidePanel({ st, selected, tool, onInvest, onDemolish, onUnlock, setModal }: {
  st: GameState; selected: number; tool: Tool;
  onInvest: () => void; onDemolish: () => void; onUnlock: (r: number) => void; setModal: (m: Modal) => void;
}) {
  const d = st.derived;
  const t = selected >= 0 ? st.tiles[selected] : null;
  const stt = t?.struct;

  return (
    <>
      <div className="panel-title px-3 py-2 border-b-2 border-[#1d3242] flex items-center justify-between">
        <span>{t ? "INSPETOR" : "CENTRAL"}</span>
        {tool && <span className="text-[#7dffb5]">MODO: {tool === "bulldoze" ? "DEMOLIR" : BUILDINGS[tool].name.toUpperCase()}</span>}
      </div>
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 text-[16px] leading-tight">
        {t && t.locked ? (
          <div className="space-y-2">
            <div className="text-[#ffd76a] text-[18px]">{REGION_INFO[t.region].name}</div>
            <div className="text-[#9fb8c8]">{REGION_INFO[t.region].desc}</div>
            <div>Custo: <span className="text-[#ffb000]">{fmtMoney(st.regions[t.region].cost)}</span></div>
            <div>Reputação mínima: <span className={st.rep >= st.regions[t.region].repReq ? "text-[#7dffb5]" : "text-[#ff8ba0]"}>{st.regions[t.region].repReq}</span> (você: {Math.round(st.rep)})</div>
            <button className="btn btn-amber w-full" disabled={st.money < st.regions[t.region].cost || st.rep < st.regions[t.region].repReq} onClick={() => onUnlock(t.region)}>EXPANDIR IMPÉRIO</button>
            <div className="text-[13px] text-[#6f8fa0]">Vento ×{REGION_INFO[t.region].windMult} · Sol ×{REGION_INFO[t.region].solarMult}</div>
          </div>
        ) : t && stt ? (
          <div className="space-y-2">
            <div className="text-[18px] text-[#9fdcff]">{stt.city ? stt.name : BUILDINGS[stt.kind].name}</div>
            {BUILDINGS[stt.kind].zone && (
              <>
                <div className="text-[#ffd76a]">{zoneName(stt.kind, stt.level)} · Nível {stt.level}/6</div>
                <Row k="Demanda" v={fmtMW(zoneDemandOf(st, stt))} />
                <Row k="Recebendo" v={fmtMW(stt.delivered)} c={stt.ratio > 0.95 ? "#7dffb5" : stt.ratio > 0.02 ? "#ffd76a" : "#ff8ba0"} />
                <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>FORNECIMENTO</span><span>{fmtPct(stt.ratio)}</span></div><Bar pct={stt.ratio} color={stt.ratio > 0.95 ? "#33ff88" : "#ffb000"} /></div>
                <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>SATISFAÇÃO</span><span>{Math.round(stt.satisfaction)}%</span></div><Bar pct={stt.satisfaction / 100} color="#66d9ff" /></div>
                {stt.kind !== "indus" && stt.level < 6 && (
                  <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>CRESCIMENTO → {zoneName(stt.kind, stt.level + 1)}</span></div><Bar pct={stt.growth / GROWTH_NEED_LV(stt.level)} color="#ffb000" /></div>
                )}
                {stt.kind !== "indus" && stt.level < 6 && (
                  <button className="btn btn-green w-full" onClick={onInvest} disabled={st.money < 8000 * stt.level}>INVESTIR {fmtMoney(8000 * stt.level)}</button>
                )}
                {stt.ratio <= 0.02 && <div className="text-[#ff8ba0] text-[15px]">{stt.wasPowered ? "⚠ SEM ENERGIA — conecte à rede!" : "Não conectada à rede. Traga postes até aqui."}</div>}
              </>
            )}
            {!BUILDINGS[stt.kind].zone && (
              <>
                <div className="text-[#9fb8c8]">{BUILDINGS[stt.kind].desc}</div>
                {BUILDINGS[stt.kind].gen > 0 && <Row k="Gerando agora" v={`${fmtMW(structOutput(st, selected))} / ${BUILDINGS[stt.kind].gen} MW`} c="#7dffb5" />}
                {stt.kind === "pole" && <Row k="Capacidade" v={`${Math.round(BUILDINGS.pole.cap * capMultOf(st))} MW`} c="#9fdcff" />}
                {stt.kind === "battery" && <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>CARGA</span><span>{fmtPct(d.batPct)}</span></div><Bar pct={d.batPct} color="#3aff8f" /></div>}
                <Row k="Manutenção" v={`${fmtMoney(BUILDINGS[stt.kind].upkeep)}/dia`} c="#ffd76a" />
              </>
            )}
            {!stt.city && <button className="btn btn-red w-full" onClick={onDemolish}>DEMOLIR (+{fmtMoney(BUILDINGS[stt.kind].cost * 0.5)})</button>}
            {stt.city && <div className="text-[13px] text-[#6f8fa0]">Cidade independente — não pode ser demolida.</div>}
          </div>
        ) : t ? (
          <div className="space-y-1 text-[#9fb8c8]">
            {tileInfo(st, selected).map((l, i) => <div key={i}>{l}</div>)}
            <div className="text-[13px] text-[#6f8fa0] pt-2">Selecione uma construção na paleta abaixo e clique no mapa para construir.</div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>NÍVEL {st.level} — {LEVEL_TITLES[Math.min(st.level, LEVEL_TITLES.length - 1)].toUpperCase()}</span><span>{fmtInt(st.xp)}/{fmtInt(xpForLevel(st.level + 1))} XP</span></div><Bar pct={st.xp / xpForLevel(st.level + 1)} color="#ffb000" /></div>
            <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>MERCADO ENERGÉTICO</span><span>{fmtPct(marketShare(st))}</span></div><Bar pct={marketShare(st)} color="#33ff88" /></div>
            <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>BATERIAS</span><span>{fmtPct(d.batPct)}{d.batMW !== 0 && (d.batMW > 0 ? " ▲" : " ▼")}</span></div><Bar pct={d.batPct} color="#3aff8f" /></div>
            <Row k="Zonas conectadas" v={`${d.zonesConnected}/${d.zonesTotal}`} c={d.zonesDark > 0 ? "#ff8ba0" : "#7dffb5"} />
            <Row k="Saldo projetado" v={`${fmtMoney(d.netPerDay)}/dia`} c={d.netPerDay >= 0 ? "#7dffb5" : "#ff8ba0"} />
            <Row k="Energia renovável" v={fmtPct(d.renewable)} c="#7dffb5" />
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button className="btn" onClick={() => setModal("tech")}>PESQUISA</button>
              <button className="btn relative" onClick={() => setModal("contracts")}>CONTRATOS{st.offers.length > 0 && <span className="absolute -top-1.5 -right-1.5 bg-[#33ff88] text-[#052b14] text-[12px] px-1">{st.offers.length}</span>}</button>
              <button className="btn" onClick={() => setModal("goals")}>OBJETIVOS</button>
              <button className="btn" onClick={() => setModal("achv")}>CONQUISTAS</button>
              <button className="btn" onClick={() => setModal("market")}>MERCADO</button>
              <button className="btn" onClick={() => setModal("help")}>AJUDA</button>
            </div>
            {st.research.active && (
              <div><div className="flex justify-between text-[13px] text-[#6f8fa0]"><span>PESQUISA: {TECHS.find((x) => x.id === st.research.active)?.name.toUpperCase()}</span></div><Bar pct={st.research.progress / (TECHS.find((x) => x.id === st.research.active)?.hours || 1)} color="#33e0ff" /></div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function Row({ k, v, c }: { k: string; v: string; c?: string }) {
  return <div className="flex justify-between"><span className="text-[#6f8fa0]">{k}</span><span style={{ color: c || "#cfe8e0" }}>{v}</span></div>;
}
const GROWTH_NEED_LV = (lv: number) => GROWTH_NEED[lv] || 1300;
const zoneName = (kind: string, lv: number) => {
  const Z = { resid: ["Casa Pequena", "Casa Média", "Casa Grande", "Condomínio", "Prédio", "Complexo Urbano"], commer: ["Loja", "Mercado", "Galeria", "Shopping", "Centro Comercial", "Mega Shopping"], indus: ["Indústria", "Indústria", "Indústria", "Indústria", "Indústria", "Indústria"] } as Record<string, string[]>;
  return (Z[kind] || Z.resid)[Math.min(lv, 6) - 1];
};
function zoneDemandOf(st: GameState, stt: { kind: StructKind; level: number }): number {
  const Z = { resid: [3, 8, 18, 40, 80, 150], commer: [8, 20, 45, 90, 160, 280], indus: [30, 30, 30, 30, 30, 30] } as Record<string, number[]>;
  const heat = st.weather.kind === "heat" ? 1.45 : 1;
  return (Z[stt.kind] || Z.resid)[Math.min(stt.level, 6) - 1] * heat;
}
function capMultOf(st: GameState): number {
  const d = st.research.done;
  return (d.includes("grid1") ? 1.5 : 1) * (d.includes("grid2") ? 1.5 : 1);
}
function structOutput(st: GameState, i: number): number {
  const t = st.tiles[i];
  if (!t.struct) return 0;
  // usa o último cálculo do motor (aproximação fiel: recomputeTick é caro; usamos delivered/derivado)
  const m = capMultOf(st);
  void m;
  const def = BUILDINGS[t.struct.kind];
  if (def.gen === 0) return 0;
  // reaproveita valores derivados do engine através de tileInfo seria string; calcula direto:
  return plantOutputApprox(st, t.struct.kind, t.region);
}
function plantOutputApprox(st: GameState, kind: StructKind, region: number): number {
  const def = BUILDINGS[kind];
  const w = st.weather.kind;
  const solarW = w === "rain" ? 0.5 : w === "storm" ? 0.25 : w === "heat" ? 1.05 : w === "drought" ? 1.1 : w === "windy" ? 0.9 : 1;
  const ri = REGION_INFO[region];
  const done = st.research.done;
  if (kind === "solar") return def.gen * daylightFactor(st.hour % 24) * solarW * (done.includes("solar1") ? 1.3 : 1) * (done.includes("solar2") ? 1.3 : 1) * ri.solarMult;
  if (kind === "wind") return Math.min(def.gen * 1.3, def.gen * (st.wind / 100) * (done.includes("wind1") ? 1.3 : 1) * ri.windMult);
  if (kind === "hydro") return def.gen * (w === "drought" ? 0.35 : 1) * (done.includes("hydro1") ? 1.25 : 1);
  return def.gen;
}

// =============== MODAIS ===============
function ModalLayer({ modal, st, close, tick, onNew, onHome, muted, setMuted }: {
  modal: Modal; st: GameState; close: () => void; tick: () => void; onNew: () => void; onHome: () => void; muted: boolean; setMuted: (m: boolean) => void;
}) {
  const titles: Record<string, string> = { tech: "ÁRVORE TECNOLÓGICA", contracts: "CONTRATOS", goals: "OBJETIVOS", achv: "CONQUISTAS", market: "MERCADO ENERGÉTICO", menu: "MENU", help: "MANUAL DO OPERADOR" };
  return (
    <div className="absolute inset-0 z-40 bg-[rgba(3,6,10,0.78)] flex items-center justify-center p-4" onClick={close}>
      <div className="panel pop-in w-full max-w-[720px] max-h-[86%] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-[#1d3242] bg-[#0d1720]">
          <span className="panel-title !text-[10px]">{titles[modal || ""]}</span>
          <button className="btn !py-1 !px-2.5" onClick={close}>FECHAR [ESC]</button>
        </div>
        <div className="p-4 overflow-y-auto">
          {modal === "tech" && <TechTree st={st} tick={tick} />}
          {modal === "contracts" && <Contracts st={st} tick={tick} />}
          {modal === "goals" && <Goals st={st} />}
          {modal === "achv" && <Achievements st={st} />}
          {modal === "market" && <Market st={st} tick={tick} />}
          {modal === "menu" && <Menu st={st} tick={tick} close={close} onNew={onNew} onHome={onHome} muted={muted} setMuted={setMuted} />}
          {modal === "help" && <Help />}
        </div>
      </div>
    </div>
  );
}

function TechTree({ st, tick }: { st: GameState; tick: () => void }) {
  const groups = ["GERAÇÃO", "REDE", "ARMAZENAMENTO", "MERCADO"] as const;
  return (
    <div className="grid grid-cols-2 gap-3">
      {groups.map((g) => (
        <div key={g}>
          <div className="font-display text-[8px] text-[#6f8fa0] mb-2">{g}</div>
          <div className="space-y-2">
            {TECHS.filter((t) => t.group === g).map((t) => {
              const done = st.research.done.includes(t.id);
              const active = st.research.active === t.id;
              const reqOk = !t.req || st.research.done.includes(t.req);
              const can = !done && !st.research.active && reqOk && st.money >= t.cost;
              return (
                <div key={t.id} className={`border-2 p-2 ${done ? "border-[#177a45] bg-[#062b17]" : active ? "border-[#33e0ff] bg-[#0a2534]" : "border-[#1d3242] bg-[#0a141d]"} ${!reqOk && !done ? "opacity-45" : ""}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[17px] text-[#eaffff]">{t.name} {done && <span className="text-[#33ff88]">✔</span>}</span>
                    <span className="text-[14px] text-[#ffd76a]">{fmtMoney(t.cost)}</span>
                  </div>
                  <div className="text-[14px] text-[#9fb8c8]">{t.desc} · {t.hours}h {t.req && !done && !st.research.done.includes(t.req) && `(exige ${TECHS.find((x) => x.id === t.req)?.name})`}</div>
                  {active ? (
                    <div className="mt-1"><Bar pct={st.research.progress / t.hours} color="#33e0ff" /><div className="text-[13px] text-[#9fdcff]">{Math.round(t.hours - st.research.progress)}h restantes</div></div>
                  ) : !done && (
                    <button className="btn btn-green w-full mt-1.5 !py-1" disabled={!can} onClick={() => { if (startResearch(st, t.id)) audio.research(); else audio.error(); tick(); }}>PESQUISAR</button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Contracts({ st, tick }: { st: GameState; tick: () => void }) {
  return (
    <div className="space-y-3">
      <div>
        <div className="font-display text-[8px] text-[#6f8fa0] mb-2">OFERTAS NA MESA</div>
        {st.offers.length === 0 && <div className="text-[#6f8fa0] text-[15px]">Sem ofertas no momento. Novos contratos chegam a cada poucos dias — reputação alta atrai ofertas melhores.</div>}
        <div className="space-y-2">
          {st.offers.map((o) => (
            <div key={o.id} className="border-2 border-[#7a5a10] bg-[#1a1405] p-2.5">
              <div className="text-[17px] text-[#ffd76a]">{o.title}</div>
              <div className="text-[15px] text-[#9fb8c8]">{o.desc}</div>
              <div className="text-[15px]">
                {o.type === "supply" ? <span className="text-[#7dffb5]">Recompensa: {fmtMoney(o.reward)} +{o.repReward} reputação</span> : <span className="text-[#7dffb5]">Paga {fmtMoney(o.dailyPay)}/dia · Multa {fmtMoney(o.penalty)} se falhar</span>}
              </div>
              <div className="flex gap-2 mt-2">
                <button className="btn btn-green flex-1 !py-1" onClick={() => { acceptOffer(st, o.id); audio.cash(); tick(); }}>ACEITAR</button>
                <button className="btn btn-red !py-1" onClick={() => { declineOffer(st, o.id); audio.click(); tick(); }}>RECUSAR</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="font-display text-[8px] text-[#6f8fa0] mb-2">CONTRATOS ATIVOS</div>
        {st.contracts.length === 0 && <div className="text-[#6f8fa0] text-[15px]">Nenhum contrato ativo.</div>}
        <div className="space-y-2">
          {st.contracts.map((c) => (
            <div key={c.id} className="border-2 border-[#1d3242] bg-[#0a141d] p-2.5">
              <div className="flex justify-between"><span className="text-[17px] text-[#9fdcff]">{c.title}</span><span className={`text-[14px] ${c.daysFail > 0 ? "text-[#ff8ba0]" : "text-[#6f8fa0]"}`}>{c.daysFail > 0 ? `${c.daysFail} falha(s)` : ""}</span></div>
              <div className="text-[14px] text-[#9fb8c8]">{c.type === "supply" ? `Rede ≥95% por ${c.daysTotal} dias` : `${c.mw} MW por ${c.daysTotal} dias — pagando ${fmtMoney(c.dailyPay)}/dia`}</div>
              <div className="mt-1"><Bar pct={c.daysDone / c.daysTotal} color={c.type === "supply" ? "#33ff88" : "#ffb000"} /><div className="text-[13px] text-[#6f8fa0]">{Math.min(c.daysDone, c.daysTotal).toFixed(1)}/{c.daysTotal} dias</div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Goals({ st }: { st: GameState }) {
  return (
    <div className="space-y-2">
      {GOALS.map((g) => {
        const done = st.goalsDone.includes(g.id);
        return (
          <div key={g.id} className={`flex items-center justify-between border-2 p-2.5 ${done ? "border-[#177a45] bg-[#062b17]" : "border-[#1d3242] bg-[#0a141d]"}`}>
            <div>
              <div className={`text-[17px] ${done ? "text-[#7dffb5]" : "text-[#eaffff]"}`}>{done ? "✔ " : "▸ "}{g.name}</div>
              <div className="text-[14px] text-[#9fb8c8]">{g.desc}</div>
            </div>
            <span className="text-[15px] text-[#ffd76a] whitespace-nowrap pl-3">{done ? "PAGO" : fmtMoney(g.reward)}</span>
          </div>
        );
      })}
    </div>
  );
}

function Achievements({ st }: { st: GameState }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {ACHIEVEMENTS.map((a) => {
        const got = st.achievements.includes(a.id);
        return (
          <div key={a.id} className={`border-2 p-2.5 ${got ? "border-[#7a5a10] bg-[#1a1405]" : "border-[#1d3242] bg-[#0a141d] opacity-55"}`}>
            <div className={`text-[16px] ${got ? "text-[#ffd76a]" : "text-[#9fb8c8]"}`}>{got ? "🏆 " : "🔒 "}{a.name}</div>
            <div className="text-[13px] text-[#9fb8c8]">{a.desc}</div>
          </div>
        );
      })}
      <div className="col-span-2 text-[14px] text-[#6f8fa0]">Cada conquista paga R$ 25.000 de bônus.</div>
    </div>
  );
}

function Market({ st, tick }: { st: GameState; tick: () => void }) {
  const share = marketShare(st);
  return (
    <div className="space-y-3">
      <div>
        <div className="flex justify-between text-[15px]"><span className="text-[#6f8fa0]">PARTICIPAÇÃO DE MERCADO (capacidade instalada)</span><span className="text-[#33ff88]">{fmtPct(share)}</span></div>
        <div className="flex h-4 border-2 border-[#1d3242] mt-1 overflow-hidden">
          <div style={{ width: `${share * 100}%`, background: "#33ff88", boxShadow: "0 0 10px #33ff88" }} />
          {st.rivals.filter((r) => !r.bought).map((r) => {
            const total = st.derived.installedCap + st.rivals.filter((x) => !x.bought).reduce((a, x) => a + x.cap, 0);
            return <div key={r.id} style={{ width: `${(r.cap / total) * 100}%`, background: r.color, opacity: 0.75 }} />;
          })}
        </div>
        <div className="text-[14px] text-[#6f8fa0] mt-1">Domine 60%+ do mercado para se tornar a maior energética do país.</div>
      </div>
      <div className="space-y-2">
        {st.rivals.map((r) => (
          <div key={r.id} className={`flex items-center justify-between border-2 p-2.5 ${r.bought ? "border-[#177a45] bg-[#062b17]" : "border-[#1d3242] bg-[#0a141d]"}`}>
            <div>
              <div className="text-[17px]" style={{ color: r.bought ? "#7dffb5" : r.color }}>{r.name} {r.bought && "— ADQUIRIDA"}</div>
              <div className="text-[14px] text-[#9fb8c8]">{r.bought ? "Integrada ao grupo SOLINERGY." : `${fmtMW(r.cap)} instalados · crescendo a cada dia`}</div>
            </div>
            {!r.bought && <button className="btn btn-amber !py-1.5" disabled={st.money < r.buyCost} onClick={() => { if (buyRival(st, r.id)) audio.levelup(); else audio.error(); tick(); }}>COMPRAR {fmtMoney(r.buyCost)}</button>}
          </div>
        ))}
      </div>
      <div className="font-display text-[8px] text-[#6f8fa0]">CONDIÇÕES DE DOMÍNIO</div>
      <div className="grid grid-cols-1 gap-1.5">
        {VICTORIES.map((v) => {
          const got = st.flags.victoryShown.includes(v.id);
          return <div key={v.id} className={`border-2 px-2.5 py-1.5 flex justify-between text-[15px] ${got ? "border-[#7a5a10] text-[#ffd76a]" : "border-[#1d3242] text-[#9fb8c8]"}`}><span>{v.name}</span><span className="text-[#6f8fa0]">{v.desc}{got && " ✔"}</span></div>;
        })}
      </div>
    </div>
  );
}

function Menu({ st, tick, close, onNew, onHome, muted, setMuted }: { st: GameState; tick: () => void; close: () => void; onNew: () => void; onHome: () => void; muted: boolean; setMuted: (m: boolean) => void }) {
  return (
    <div className="space-y-2 max-w-[340px] mx-auto">
      <button className="btn btn-green w-full" onClick={() => { try { localStorage.setItem(SAVE_KEY, serialize(st)); } catch { /* ignore */ } audio.good(); close(); }}>SALVAR IMPÉRIO</button>
      <button className="btn w-full" onClick={() => setMuted(!muted)}>{muted ? "ATIVAR SOM" : "SILENCIAR"}</button>
      <button className="btn btn-amber w-full" onClick={onNew}>REINICIAR DO ZERO</button>
      <button className="btn btn-red w-full" onClick={onHome}>VOLTAR À TELA INICIAL</button>
      <div className="text-[14px] text-[#6f8fa0] text-center pt-2">O jogo salva automaticamente a cada novo dia.<br />Dica: pause com ESPAÇO para planejar a rede.</div>
    </div>
  );
}

function Help() {
  return (
    <div className="text-[16px] space-y-3 text-[#cfe8e0]">
      <div>
        <div className="font-display text-[8px] text-[#ffb000] mb-1">O CICLO DO IMPÉRIO</div>
        Gere energia → conecte zonas com postes → receba por MWh → invista no crescimento das cidades → elas passam a consumir mais → construa mais usinas → expanda para novas regiões.
      </div>
      <div>
        <div className="font-display text-[8px] text-[#ffb000] mb-1">REDE ELÉTRICA</div>
        Uma zona só recebe energia se um <b className="text-[#9fdcff]">poste ou usina</b> estiver num tile adjacente (↑↓←→). Postes conduzem até as usinas. Cada poste carrega 80 MW — redes longas e finas sobrecarregam e racionam energia.
      </div>
      <div>
        <div className="font-display text-[8px] text-[#ffb000] mb-1">FONTES</div>
        <b className="text-[#66d9ff]">Solar</b> só produz de dia. <b className="text-[#7dffd0]">Eólica</b> segue o vento (veja o indicador). <b className="text-[#33c8ff]">Hidrelétrica</b> exige rio/lago ao lado e sofre na seca. <b className="text-[#ff8844]">Térmica/Nuclear</b> são constantes, mas caras. <b className="text-[#3aff8f]">Baterias</b> guardam o excedente do dia para a noite.
      </div>
      <div>
        <div className="font-display text-[8px] text-[#ffb000] mb-1">CRISES</div>
        Demanda &gt; geração = apagões: receita cai, reputação despenca. Reputação 0 = o governo cassa sua concessão. Dinheiro abaixo de −R$100k = falência.
      </div>
      <div>
        <div className="font-display text-[8px] text-[#ffb000] mb-1">CONTROLES</div>
        <div className="space-y-1">
          <div><span className="kbd">1-9</span> <span className="kbd">Q</span> <span className="kbd">W</span> selecionar construção</div>
          <div><span className="kbd">CLIQUE</span> construir / inspecionar · <span className="kbd">CLIQUE DIREITO</span> demolir ou cancelar</div>
          <div><span className="kbd">X</span> modo demolir · <span className="kbd">ESPAÇO</span> pausar · <span className="kbd">+ / -</span> velocidade · <span className="kbd">ESC</span> fechar/cancelar</div>
        </div>
      </div>
      <div className="text-[#6f8fa0] text-[14px]">"Gere. Conecte. Expanda. Domine."</div>
    </div>
  );
}

// =============== OVERLAYS DE FIM ===============
function VictoryOverlay({ st, close }: { st: GameState; close: () => void }) {
  const v = VICTORIES.find((x) => x.id === st.flags.victory);
  return (
    <div className="absolute inset-0 z-50 bg-[rgba(3,6,10,0.85)] flex items-center justify-center p-4">
      <div className="panel pop-in max-w-[520px] w-full p-6 text-center" style={{ borderColor: "#7a5a10", boxShadow: "0 0 60px rgba(255,176,0,0.25)" }}>
        <div className="font-display text-[10px] text-[#33ff88] mb-3">VITÓRIA ALCANÇADA</div>
        <div className="font-display text-[16px] text-[#ffb000] title-glow mb-3">{v?.name.toUpperCase()}</div>
        <div className="text-[17px] text-[#9fb8c8] mb-4">{v?.desc}</div>
        <div className="grid grid-cols-2 gap-2 text-[16px] mb-5">
          <div className="border-2 border-[#1d3242] p-2">Dias de operação<br /><b className="text-[#9fdcff]">{dayOf(st)}</b></div>
          <div className="border-2 border-[#1d3242] p-2">Energia entregue<br /><b className="text-[#7dffb5]">{fmtMW(st.stats.deliveredTotal)}</b></div>
          <div className="border-2 border-[#1d3242] p-2">População atendida<br /><b className="text-[#eaffff]">{fmtInt(st.derived.population)}</b></div>
          <div className="border-2 border-[#1d3242] p-2">Mercado dominado<br /><b className="text-[#ffd76a]">{fmtPct(marketShare(st))}</b></div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-green flex-1" onClick={close}>CONTINUAR EXPANDINDO</button>
        </div>
        <div className="text-[13px] text-[#6f8fa0] mt-2">Outras formas de domínio continuam em jogo.</div>
      </div>
    </div>
  );
}

function GameOverOverlay({ st, onRestart, onHome }: { st: GameState; onRestart: () => void; onHome: () => void }) {
  const reason = st.flags.gameOver === "rep"
    ? "Sua reputação chegou a ZERO. O governo cassou a concessão da SOLINERGY e entregou a rede para a concorrência."
    : "Caixa abaixo de −R$ 100.000. Os credores tomaram os transformadores. Fim da linha.";
  return (
    <div className="absolute inset-0 z-50 bg-[rgba(10,3,5,0.88)] flex items-center justify-center p-4">
      <div className="panel pop-in max-w-[520px] w-full p-6 text-center" style={{ borderColor: "#8a1730", boxShadow: "0 0 60px rgba(255,51,85,0.3)" }}>
        <div className="font-display text-[14px] text-[#ff3355] mb-4 pulse-red">COLAPSO DA REDE</div>
        <div className="text-[17px] text-[#ffb0b8] mb-4">{reason}</div>
        <div className="grid grid-cols-2 gap-2 text-[16px] mb-5">
          <div className="border-2 border-[#1d3242] p-2">Sobreviveu<br /><b className="text-[#9fdcff]">{dayOf(st)} dias</b></div>
          <div className="border-2 border-[#1d3242] p-2">Entregue<br /><b className="text-[#7dffb5]">{fmtMW(st.stats.deliveredTotal)}</b></div>
          <div className="border-2 border-[#1d3242] p-2">Receita total<br /><b className="text-[#ffd76a]">{fmtMoney(st.stats.revenueTotal)}</b></div>
          <div className="border-2 border-[#1d3242] p-2">Horas de apagão<br /><b className="text-[#ff8ba0]">{st.stats.blackoutHours}h</b></div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-green flex-1" onClick={onRestart}>NOVO IMPÉRIO</button>
          <button className="btn" onClick={onHome}>TELA INICIAL</button>
        </div>
      </div>
    </div>
  );
}

// =============== TELA INICIAL ===============
function StartScreen({ onNew, onContinue, canContinue }: { onNew: () => void; onContinue: () => void; canContinue: boolean }) {
  return (
    <div className="h-screen relative overflow-hidden flex items-center justify-center" style={{ background: "linear-gradient(180deg, #05080d 0%, #0a1420 55%, #1a0f20 100%)" }}>
      {/* sol retrô */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[30%] w-[420px] h-[420px] rounded-full" style={{ background: "radial-gradient(circle, rgba(255,176,0,0.5) 0%, rgba(255,90,40,0.22) 45%, transparent 70%)", filter: "blur(2px)" }} />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[34%] w-[220px] h-[220px] rounded-full" style={{ background: "linear-gradient(180deg,#ffd166 0%, #ff8844 55%, #ff3355 100%)", clipPath: "polygon(0 0, 100% 0, 100% 48%, 0 48%, 0 56%, 100% 56%, 100% 66%, 0 66%, 0 78%, 100% 78%, 100% 90%, 0 90%)", opacity: 0.85 }} />
      {/* grade no chão */}
      <div className="absolute bottom-0 left-0 right-0 h-[34%] opacity-40" style={{ background: "repeating-linear-gradient(90deg, rgba(51,224,255,0.35) 0 1px, transparent 1px 60px), repeating-linear-gradient(0deg, rgba(51,224,255,0.35) 0 1px, transparent 1px 34px)", transform: "perspective(300px) rotateX(58deg)", transformOrigin: "bottom" }} />
      <div className="absolute inset-0 crt pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-center gap-10 px-6 max-w-[1000px]">
        <div className="text-center lg:text-left">
          <div className="font-display text-[11px] text-[#33e0ff] tracking-widest mb-4" style={{ textShadow: "0 0 12px rgba(51,224,255,0.7)" }}>⚡ ESTRATÉGIA · GERENCIAMENTO · IMPÉRIO</div>
          <h1 className="font-display text-[42px] lg:text-[56px] leading-none text-[#ffb000] title-glow">SOLINERGY</h1>
          <div className="font-display text-[10px] lg:text-[12px] text-[#ff8844] mt-4 tracking-[3px]">GERE. CONECTE. EXPANDA. DOMINE.</div>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
            <button className="btn btn-amber !text-[20px] !px-7 !py-4 font-display !text-[11px]" onClick={onNew}>▶ NOVO IMPÉRIO</button>
            {canContinue && <button className="btn btn-green !px-7 !py-4 font-display !text-[11px]" onClick={onContinue}>CONTINUAR</button>}
          </div>
          <div className="mt-5 text-[15px] text-[#6f8fa0]">Uma vila escura. R$ 60.000 no caixa. Um país inteiro para iluminar.</div>
        </div>

        <div className="panel w-[380px] p-4 text-[16px] leading-snug" style={{ boxShadow: "0 0 40px rgba(20,80,110,0.3)" }}>
          <div className="panel-title mb-2 flex items-center justify-between"><span>BRIEFING DO OPERADOR</span><span className="blink text-[#33ff88]">●</span></div>
          <div className="space-y-1.5 text-[#9fb8c8]">
            <p><span className="text-[#7dffb5]">&gt;</span> Construa <b className="text-[#eaffff]">fazendas solares</b> e <b className="text-[#eaffff]">postes</b> para ligar as vilas à rede.</p>
            <p><span className="text-[#7dffb5]">&gt;</span> Cidades abastecidas <b className="text-[#ffd76a]">crescem</b>: casa → prédio → complexo. Mais consumo, mais lucro.</p>
            <p><span className="text-[#7dffb5]">&gt;</span> Solar dorme à noite. Eólica depende do vento. Planeje <b className="text-[#3aff8f]">baterias</b> e fontes firmes.</p>
            <p><span className="text-[#ff8ba0]">&gt;</span> Demanda sem geração = <b className="text-[#ff3355]">APAGÃO</b>. Reputação no chão = game over.</p>
            <p><span className="text-[#7dffb5]">&gt;</span> Temporais, secas e ondas de calor vão testar sua rede. Reaja rápido.</p>
            <p><span className="text-[#9fdcff]">&gt;</span> Desbloqueie as <b className="text-[#eaffff]">5 regiões</b>, pesquise tecnologias e compre a ELECTRA, a VOLTEX e a NOVA POWER.</p>
          </div>
          <div className="mt-3 pt-2 border-t-2 border-[#1d3242] text-[14px] text-[#6f8fa0]">
            <span className="kbd">ESPAÇO</span> pausa · <span className="kbd">1-9</span> construções · <span className="kbd">CLIQUE DIR.</span> demolir
          </div>
        </div>
      </div>
      <div className="absolute bottom-3 left-0 right-0 text-center font-display text-[7px] text-[#3a5568]">SOLINERGY v1.0 — O IMPÉRIO DA ENERGIA</div>
    </div>
  );
}
