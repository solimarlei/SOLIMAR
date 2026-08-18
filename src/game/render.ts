// ============================================================
// SOLINERGY — renderização procedural (canvas 2D, pixel art)
// ============================================================
import {
  TILE, COLS, ROWS, CANVAS_W, CANVAS_H,
  REGION_RECTS, REGION_INFO, BUILDINGS, WEATHER_INFO,
  daylightFactor, canPlace, fmtMoney,
} from "./core";
import type { GameState, StructKind, Tile } from "./core";

export interface ViewState {
  hover: number; // -1 none
  tool: StructKind | "bulldoze" | null;
  selected: number; // -1 none
}

interface Smoke { x: number; y: number; vx: number; vy: number; life: number; size: number }
const smoke: Smoke[] = [];

const px = (i: number) => (i % COLS) * TILE;
const py = (i: number) => Math.floor(i / COLS) * TILE;

export function drawGame(ctx: CanvasRenderingContext2D, s: GameState, view: ViewState, t: number, dt: number) {
  // screen shake
  s.shake = Math.max(0, s.shake - dt * 14);
  const shx = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
  const shy = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;

  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.translate(shx, shy);

  const h = s.hour % 24;
  const dl = daylightFactor(h);
  const isNight = dl < 0.12;

  drawTerrain(ctx, s, t);
  drawRegionOverlay(ctx, s, t);
  drawWires(ctx, s, t);
  for (let i = 0; i < s.tiles.length; i++) {
    const tile = s.tiles[i];
    if (tile.struct) drawStruct(ctx, s, i, tile, t, dt, isNight);
  }
  drawCityLabels(ctx, s);
  drawSelection(ctx, s, view, t);
  drawGhost(ctx, s, view);
  drawParticles(ctx, s, dt);
  drawPopups(ctx, s, dt);
  drawWeather(ctx, s, t);
  drawDayNight(ctx, h, dl);
  ctx.restore();
}

// ---------------- terreno ----------------
function drawTerrain(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  for (let i = 0; i < s.tiles.length; i++) {
    const tile = s.tiles[i];
    const x = px(i);
    const y = py(i);
    const v = tile.variant;
    // base
    const greens = ["#123524", "#143a27", "#113120", "#153d29"];
    ctx.fillStyle = greens[v];
    ctx.fillRect(x, y, TILE, TILE);
    // textura de grama
    ctx.fillStyle = "rgba(90,200,120,0.10)";
    const gx = (v * 7 + (i % 5) * 3) % 24;
    ctx.fillRect(x + gx, y + ((v * 13 + i * 7) % 24), 4, 2);
    ctx.fillRect(x + ((gx + 14) % 28), y + ((v * 5 + i * 11) % 26), 3, 2);

    switch (tile.terrain) {
      case "river": {
        ctx.fillStyle = "#0b2e4e";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#14548a";
        ctx.fillRect(x + 2, y, TILE - 4, TILE);
        // brilho animado
        const wy = (t * 14 + i * 9) % TILE;
        ctx.fillStyle = "rgba(120,200,255,0.5)";
        ctx.fillRect(x + 6 + ((i * 5) % 14), y + wy, 8, 2);
        ctx.fillRect(x + 10 + ((i * 3) % 10), y + ((wy + 16) % TILE), 6, 2);
        break;
      }
      case "lake": {
        ctx.fillStyle = "#0b2e4e";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#14548a";
        ctx.fillRect(x, y, TILE, TILE);
        const wy = (t * 10 + i * 7) % TILE;
        ctx.fillStyle = "rgba(140,215,255,0.4)";
        ctx.fillRect(x + ((i * 9) % 20), y + wy, 10, 2);
        break;
      }
      case "mountain": {
        ctx.fillStyle = "#2a2f38";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#3d444f";
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 30);
        ctx.lineTo(x + 14 + (v % 3), y + 4);
        ctx.lineTo(x + 30, y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#59626f";
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 12);
        ctx.lineTo(x + 14 + (v % 3), y + 4);
        ctx.lineTo(x + 19, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#e8f2ff";
        ctx.fillRect(x + 12, y + 4, 5, 3);
        break;
      }
      case "forest": {
        ctx.fillStyle = "#0d2c1d";
        ctx.fillRect(x, y, TILE, TILE);
        const spots = 2 + (v % 2);
        for (let k = 0; k < spots; k++) {
          const tx = x + 4 + ((v * 9 + k * 12) % 22);
          const ty = y + 6 + ((v * 5 + k * 9) % 18);
          ctx.fillStyle = "#2e7d44";
          ctx.fillRect(tx, ty, 8, 8);
          ctx.fillRect(tx + 2, ty - 3, 4, 3);
          ctx.fillStyle = "#1c5430";
          ctx.fillRect(tx, ty + 8, 2, 3);
        }
        break;
      }
    }
    // linhas de grade sutis
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(x + TILE - 1, y, 1, TILE);
    ctx.fillRect(x, y + TILE - 1, TILE, 1);
  }
}

function drawRegionOverlay(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  REGION_RECTS.forEach((r, ri) => {
    const x = r.x * TILE;
    const y = r.y * TILE;
    const w = r.w * TILE;
    const hgt = r.h * TILE;
    const reg = s.regions[ri];
    // borda da região
    ctx.strokeStyle = reg.unlocked ? "rgba(51,224,255,0.22)" : "rgba(255,176,0,0.4)";
    ctx.lineWidth = 2;
    ctx.setLineDash(reg.unlocked ? [] : [8, 6]);
    ctx.strokeRect(x + 1, y + 1, w - 2, hgt - 2);
    ctx.setLineDash([]);
    // nome
    ctx.font = '8px "Press Start 2P"';
    ctx.fillStyle = reg.unlocked ? "rgba(51,224,255,0.55)" : "rgba(255,176,0,0.8)";
    ctx.fillText(REGION_INFO[ri].name.toUpperCase(), x + 6, y + 12);
    if (!reg.unlocked) {
      ctx.fillStyle = "rgba(4,8,12,0.62)";
      ctx.fillRect(x + 2, y + 2, w - 4, hgt - 4);
      // hachura
      ctx.strokeStyle = "rgba(255,176,0,0.10)";
      ctx.lineWidth = 1;
      for (let d = -hgt; d < w; d += 14) {
        ctx.beginPath();
        ctx.moveTo(x + d, y + hgt);
        ctx.lineTo(x + d + hgt, y);
        ctx.stroke();
      }
      // cadeado
      const cx = x + w / 2;
      const cy = y + hgt / 2 - 14;
      ctx.fillStyle = "#ffb000";
      ctx.fillRect(cx - 7, cy, 14, 11);
      ctx.strokeStyle = "#ffb000";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#0a1118";
      ctx.fillRect(cx - 2, cy + 3, 4, 5);
      const blink = Math.sin(t * 3) > -0.3;
      if (blink) {
        ctx.font = '16px "VT323"';
        ctx.fillStyle = "#ffd76a";
        const txt = `EXPANDIR — ${fmtMoney(reg.cost)}`;
        const tw = ctx.measureText(txt).width;
        ctx.fillText(txt, cx - tw / 2, cy + 30);
        ctx.font = '13px "VT323"';
        ctx.fillStyle = "rgba(255,215,106,0.7)";
        const txt2 = `reputação ${reg.repReq}+`;
        const tw2 = ctx.measureText(txt2).width;
        ctx.fillText(txt2, cx - tw2 / 2, cy + 44);
      }
    }
  });
}

// ---------------- fios ----------------
function conducts(kind: StructKind): boolean {
  return kind === "pole" || kind === "battery" || BUILDINGS[kind].gen > 0;
}
function drawWires(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  ctx.lineWidth = 1.5;
  for (let i = 0; i < s.tiles.length; i++) {
    const tile = s.tiles[i];
    if (!tile.struct || !conducts(tile.struct.kind)) continue;
    const x1 = px(i) + TILE / 2;
    const y1 = py(i) + TILE / 2;
    const right = i % COLS < COLS - 1 ? i + 1 : -1;
    const down = i + COLS < s.tiles.length ? i + COLS : -1;
    for (const n of [right, down]) {
      if (n < 0) continue;
      const nt = s.tiles[n];
      if (!nt.struct || !conducts(nt.struct.kind)) continue;
      const x2 = px(n) + TILE / 2;
      const y2 = py(n) + TILE / 2;
      const powered = s.powered[i] === 1 && s.powered[n] === 1;
      ctx.strokeStyle = powered ? "rgba(125,255,181,0.85)" : "rgba(140,160,175,0.5)";
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 4);
      ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 5, x2, y2 - 4);
      ctx.stroke();
      if (powered) {
        // pulso de energia
        const f = (t * 1.4 + i * 0.13) % 1;
        const mx = x1 + (x2 - x1) * f;
        const my = y1 - 4 + (y2 - y1) * f + Math.sin(f * Math.PI) * 5;
        ctx.fillStyle = "#c2ffdd";
        ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
    }
  }
}

// ---------------- estruturas ----------------
function drawStruct(ctx: CanvasRenderingContext2D, s: GameState, i: number, tile: Tile, t: number, dt: number, isNight: boolean) {
  const st = tile.struct!;
  const x = px(i);
  const y = py(i);
  const kind = st.kind;

  if (BUILDINGS[kind].zone) {
    drawZone(ctx, s, i, x, y, st, t, isNight);
    return;
  }
  switch (kind) {
    case "pole": {
      ctx.fillStyle = "#5a4632";
      ctx.fillRect(x + 14, y + 6, 3, 22);
      ctx.fillStyle = "#8a6a4a";
      ctx.fillRect(x + 8, y + 8, 15, 3);
      ctx.fillRect(x + 10, y + 14, 11, 2);
      if (s.powered[i] === 1) {
        ctx.fillStyle = Math.sin(t * 8 + i) > 0 ? "#7dffb5" : "#3affa0";
        ctx.fillRect(x + 14, y + 3, 3, 3);
      }
      break;
    }
    case "solar": {
      ctx.fillStyle = "#1a2430";
      ctx.fillRect(x + 2, y + 4, 28, 24);
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = "#1e4f8f";
          ctx.fillRect(x + 4 + c * 7, y + 6 + r * 7, 6, 6);
          ctx.fillStyle = "#2f6fc0";
          ctx.fillRect(x + 4 + c * 7, y + 6 + r * 7, 6, 2);
        }
      const gx = (t * 26) % 40;
      if (gx < 28 && daylightFactor(s.hour % 24) > 0.05) {
        ctx.fillStyle = "rgba(200,230,255,0.55)";
        ctx.fillRect(x + 2 + gx, y + 5, 3, 22);
      }
      break;
    }
    case "wind": {
      const cx = x + 16;
      const hubY = y + 9;
      ctx.fillStyle = "#c8d4de";
      ctx.fillRect(cx - 1.5, hubY, 3, 20);
      const ang = t * (1.2 + s.wind / 45) + i;
      ctx.strokeStyle = "#e8f2ff";
      ctx.lineWidth = 2;
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, hubY);
        ctx.lineTo(cx + Math.cos(a) * 9, hubY + Math.sin(a) * 9);
        ctx.stroke();
      }
      ctx.fillStyle = "#ff6a3c";
      ctx.fillRect(cx - 2, hubY - 2, 4, 4);
      break;
    }
    case "thermal": {
      ctx.fillStyle = "#4a3020";
      ctx.fillRect(x + 3, y + 12, 26, 16);
      ctx.fillStyle = "#6a4630";
      ctx.fillRect(x + 3, y + 12, 26, 4);
      ctx.fillStyle = "#8a5a3a";
      ctx.fillRect(x + 6, y + 4, 6, 12);
      ctx.fillStyle = "#ff8844";
      const flick = Math.sin(t * 10 + i) > 0;
      if (flick) ctx.fillRect(x + 7, y + 18, 4, 4);
      ctx.fillRect(x + 14, y + 18, 3, 3);
      if (Math.random() < 0.25) smoke.push({ x: x + 9, y: y + 3, vx: 4 + Math.random() * 4, vy: -10 - Math.random() * 8, life: 1.4, size: 3 });
      break;
    }
    case "hydro": {
      ctx.fillStyle = "#5a6a78";
      ctx.fillRect(x + 2, y + 6, 28, 18);
      ctx.fillStyle = "#78889a";
      ctx.fillRect(x + 2, y + 6, 28, 5);
      ctx.fillStyle = "#3d4a56";
      ctx.fillRect(x + 5, y + 13, 5, 8);
      ctx.fillRect(x + 13, y + 13, 5, 8);
      ctx.fillRect(x + 21, y + 13, 5, 8);
      // espuma
      ctx.fillStyle = "#9fdcff";
      const fy = 26 + Math.sin(t * 6 + i) * 1.5;
      ctx.fillRect(x + 4, y + fy, 6, 2);
      ctx.fillRect(x + 14, y + fy + 1, 7, 2);
      ctx.fillRect(x + 23, y + fy, 5, 2);
      ctx.fillStyle = "#33c8ff";
      ctx.fillRect(x + 24, y + 2, 4, 4);
      break;
    }
    case "geothermal": {
      ctx.fillStyle = "#3a2420";
      ctx.fillRect(x + 4, y + 10, 24, 18);
      ctx.fillStyle = "#5a3830";
      ctx.fillRect(x + 4, y + 10, 24, 5);
      ctx.fillStyle = "#ff5a3c";
      const g = Math.sin(t * 5 + i) * 0.5 + 0.5;
      ctx.globalAlpha = 0.4 + g * 0.6;
      ctx.fillRect(x + 9, y + 18, 14, 6);
      ctx.globalAlpha = 1;
      if (Math.random() < 0.12) smoke.push({ x: x + 16 + (Math.random() - 0.5) * 10, y: y + 9, vx: 2, vy: -14, life: 1.1, size: 2.5 });
      break;
    }
    case "nuclear": {
      ctx.fillStyle = "#3d4a52";
      ctx.fillRect(x + 2, y + 12, 18, 16);
      ctx.fillStyle = "#5a6a72";
      ctx.beginPath();
      ctx.arc(x + 11, y + 12, 9, Math.PI, 0);
      ctx.fill();
      // torre de resfriamento
      ctx.fillStyle = "#4a5a64";
      ctx.fillRect(x + 20, y + 6, 9, 22);
      ctx.fillRect(x + 18, y + 4, 13, 4);
      const pulse = Math.sin(t * 3 + i) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(143,255,221,${0.25 + pulse * 0.4})`;
      ctx.fillRect(x + 9, y + 16, 5, 5);
      if (Math.random() < 0.18) smoke.push({ x: x + 24, y: y + 3, vx: 3, vy: -12, life: 1.6, size: 3.5 });
      break;
    }
    case "battery": {
      ctx.fillStyle = "#12301f";
      ctx.fillRect(x + 5, y + 7, 22, 20);
      ctx.strokeStyle = "#2f7a4f";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 7, 22, 20);
      ctx.fillStyle = "#2f7a4f";
      ctx.fillRect(x + 10, y + 4, 12, 3);
      const pct = s.derived.batPct;
      const bh = Math.round(16 * pct);
      ctx.fillStyle = pct > 0.5 ? "#3aff8f" : pct > 0.2 ? "#ffd166" : "#ff5a3c";
      ctx.fillRect(x + 8, y + 24 - bh, 16, bh);
      ctx.fillStyle = "#0a1118";
      ctx.fillRect(x + 14, y + 12, 4, 8);
      ctx.fillRect(x + 11, y + 14, 10, 3);
      break;
    }
  }
  // fumaça (comum)
  ctx.fillStyle = "rgba(180,190,200,0.35)";
  for (const p of smoke) {
    ctx.globalAlpha = Math.max(0, p.life) * 0.4;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (let k = smoke.length - 1; k >= 0; k--) {
    const p = smoke[k];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    p.size += dt * 2;
    if (p.life <= 0) smoke.splice(k, 1);
  }
}

function drawZone(ctx: CanvasRenderingContext2D, s: GameState, i: number, x: number, y: number, st: Tile["struct"] & {}, t: number, isNight: boolean) {
  const ratio = st.ratio;
  const poweredFull = s.powered[i] === 2;
  const rationed = s.powered[i] === 3;
  let lit = poweredFull;
  if (rationed) lit = (i * 7 + Math.floor(s.hour * 2)) % 3 !== 0;
  const dark = ratio <= 0.02 && st.wasPowered;
  const kind = st.kind;
  const wallBase = kind === "commer" ? "#2a5a6a" : kind === "indus" ? "#5a4a2a" : "#6a4a32";
  const wallLight = kind === "commer" ? "#3a7a8f" : kind === "indus" ? "#7a6238" : "#8a6242";
  const roof = kind === "commer" ? "#66d9ff" : kind === "indus" ? "#c8a24a" : "#ffd166";
  const lv = st.level;

  const win = (wx: number, wy: number, ww: number, wh: number) => {
    if (lit) {
      ctx.fillStyle = isNight ? "#ffdd66" : "#ffe9ad";
      if (isNight && Math.sin(t * 2 + i + wx) > 0.92) ctx.fillStyle = "#c9a24a";
    } else if (dark) ctx.fillStyle = "#1a0d10";
    else ctx.fillStyle = "rgba(10,16,24,0.75)";
    ctx.fillRect(wx, wy, ww, wh);
  };

  if (kind === "indus") {
    ctx.fillStyle = wallBase;
    ctx.fillRect(x + 3, y + 12, 26, 16);
    ctx.fillStyle = wallLight;
    ctx.fillRect(x + 3, y + 12, 26, 4);
    // serraria
    ctx.fillStyle = roof;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x + 3 + k * 9, y + 12);
      ctx.lineTo(x + 7 + k * 9, y + 6);
      ctx.lineTo(x + 12 + k * 9, y + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#4a3a20";
    ctx.fillRect(x + 24, y + 4, 4, 10);
    if (lit && Math.random() < 0.15) smoke.push({ x: x + 25, y: y + 3, vx: 3, vy: -9, life: 1, size: 2.5 });
    win(x + 6, y + 19, 6, 5);
    win(x + 16, y + 19, 6, 5);
  } else {
    const heights = [10, 13, 16, 20, 24, 27];
    const bh = heights[Math.min(lv, 6) - 1];
    const bw = lv >= 5 ? 22 : lv >= 3 ? 20 : 16;
    const bx = x + (32 - bw) / 2;
    const by = y + 29 - bh;
    ctx.fillStyle = wallBase;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = wallLight;
    ctx.fillRect(bx, by, bw, 3);
    // telhado
    ctx.fillStyle = roof;
    if (lv <= 3) {
      ctx.beginPath();
      ctx.moveTo(bx - 2, by);
      ctx.lineTo(bx + bw / 2, by - 6);
      ctx.lineTo(bx + bw + 2, by);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(bx - 1, by - 2, bw + 2, 3);
      if (lv >= 5) {
        ctx.fillStyle = "#22384a";
        ctx.fillRect(bx + 3, by - 6, 4, 4);
        ctx.fillStyle = dark ? "#3a1020" : "#ff3355";
        ctx.fillRect(bx + 4, by - 8, 2, 2);
      }
    }
    // janelas
    const rows = Math.max(1, Math.floor(bh / 7));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < (bw >= 20 ? 3 : 2); c++) {
        win(bx + 3 + c * ((bw - 6) / (bw >= 20 ? 3 : 2)), by + 4 + r * 7, 3, 3);
      }
    if (lv >= 6) {
      // segunda torre
      ctx.fillStyle = wallBase;
      ctx.fillRect(bx + bw + 1, by + 8, 6, bh - 8);
      win(bx + bw + 2, by + 12, 3, 3);
      win(bx + bw + 2, by + 19, 3, 3);
    }
  }

  // indicador de status
  if (dark) {
    if (Math.sin(t * 6) > 0) {
      ctx.fillStyle = "#ff3355";
      ctx.font = '12px "VT323"';
      ctx.fillText("!", x + 14, y + 8);
    }
  } else if (poweredFull && isNight) {
    ctx.fillStyle = "rgba(255,221,102,0.18)";
    ctx.beginPath();
    ctx.arc(x + 16, y + 20, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // barra de crescimento
  const maxLv = kind !== "indus" && lv < 6;
  if (maxLv && st.growth > 1) {
    const need = [0, 80, 200, 400, 750, 1300][lv];
    const p = Math.min(1, st.growth / need);
    ctx.fillStyle = "rgba(6,17,26,0.9)";
    ctx.fillRect(x + 6, y + 1, 20, 3);
    ctx.fillStyle = "#ffb000";
    ctx.fillRect(x + 6, y + 1, Math.round(20 * p), 3);
  }
}

function drawCityLabels(ctx: CanvasRenderingContext2D, s: GameState) {
  ctx.font = '13px "VT323"';
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i];
    if (t.struct && t.struct.city) {
      const x = px(i);
      const y = py(i);
      ctx.fillStyle = "rgba(4,8,12,0.75)";
      const name = t.struct.name;
      const w = ctx.measureText(name).width;
      ctx.fillRect(x + 16 - w / 2 - 2, y + 28, w + 4, 11);
      ctx.fillStyle = t.locked ? "rgba(255,215,106,0.8)" : "#9fdcff";
      ctx.fillText(name, x + 16 - w / 2, y + 37);
    }
  }
}

// ---------------- seleção / fantasma ----------------
function drawSelection(ctx: CanvasRenderingContext2D, s: GameState, view: ViewState, t: number) {
  if (view.selected >= 0) {
    const i = view.selected;
    const x = px(i);
    const y = py(i);
    const a = 0.5 + Math.sin(t * 5) * 0.3;
    ctx.strokeStyle = `rgba(51,224,255,${a})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
  }
  if (view.hover >= 0 && !view.tool) {
    const i = view.hover;
    ctx.strokeStyle = "rgba(207,232,224,0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px(i) + 1, py(i) + 1, TILE - 2, TILE - 2);
  }
  void s;
}

function drawGhost(ctx: CanvasRenderingContext2D, s: GameState, view: ViewState) {
  if (view.hover < 0 || !view.tool) return;
  const i = view.hover;
  const x = px(i);
  const y = py(i);
  if (view.tool === "bulldoze") {
    const t = s.tiles[i];
    const ok = t.struct && !t.struct.city && !t.locked;
    ctx.fillStyle = ok ? "rgba(255,51,85,0.3)" : "rgba(120,120,120,0.2)";
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = ok ? "#ff3355" : "#666";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + 24, y + 24);
    ctx.moveTo(x + 24, y + 8);
    ctx.lineTo(x + 8, y + 24);
    ctx.stroke();
    return;
  }
  const chk = canPlace(s, i, view.tool);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = chk.ok ? "rgba(51,255,136,0.25)" : "rgba(255,51,85,0.3)";
  ctx.fillRect(x, y, TILE, TILE);
  // mini-sprite da construção
  ctx.fillStyle = BUILDINGS[view.tool].color;
  if (view.tool === "pole") {
    ctx.fillRect(x + 14, y + 6, 3, 22);
    ctx.fillRect(x + 8, y + 8, 15, 3);
  } else if (BUILDINGS[view.tool].gen > 0) {
    ctx.fillRect(x + 6, y + 10, 20, 16);
    ctx.fillRect(x + 12, y + 4, 8, 6);
  } else {
    ctx.fillRect(x + 8, y + 12, 16, 14);
    ctx.fillRect(x + 12, y + 6, 8, 6);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = chk.ok ? "#33ff88" : "#ff3355";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
  if (!chk.ok && chk.reason) {
    ctx.font = '14px "VT323"';
    const w = ctx.measureText(chk.reason).width;
    const tx = Math.min(x, COLS * TILE - w - 8);
    ctx.fillStyle = "rgba(4,8,12,0.9)";
    ctx.fillRect(tx - 3, y - 16, w + 6, 15);
    ctx.fillStyle = "#ff8ba0";
    ctx.fillText(chk.reason, tx, y - 4);
  } else {
    ctx.font = '14px "VT323"';
    const txt = fmtMoney(chk.cost);
    ctx.fillStyle = "rgba(4,8,12,0.9)";
    const w = ctx.measureText(txt).width;
    ctx.fillRect(x + TILE - w - 5, y - 15, w + 6, 14);
    ctx.fillStyle = "#7dffb5";
    ctx.fillText(txt, x + TILE - w - 2, y - 4);
  }
}

// ---------------- partículas & popups ----------------
function drawParticles(ctx: CanvasRenderingContext2D, s: GameState, dt: number) {
  for (let k = s.particles.length - 1; k >= 0; k--) {
    const p = s.particles[k];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
    p.life -= dt;
    if (p.life <= 0) {
      s.particles.splice(k, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx: CanvasRenderingContext2D, s: GameState, dt: number) {
  ctx.font = '15px "VT323"';
  for (let k = s.popups.length - 1; k >= 0; k--) {
    const p = s.popups[k];
    p.y -= 22 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      s.popups.splice(k, 1);
      continue;
    }
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = "rgba(4,8,12,0.8)";
    const w = ctx.measureText(p.text).width;
    ctx.fillRect(p.x - w / 2 - 2, p.y - 11, w + 4, 13);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x - w / 2, p.y);
  }
  ctx.globalAlpha = 1;
}

// ---------------- clima & ciclo dia/noite ----------------
function drawWeather(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  const w = s.weather.kind;
  const W = COLS * TILE;
  const H = ROWS * TILE;
  if (w === "rain" || w === "storm") {
    ctx.strokeStyle = w === "storm" ? "rgba(160,180,255,0.5)" : "rgba(120,170,255,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const n = w === "storm" ? 110 : 70;
    for (let k = 0; k < n; k++) {
      const rx = ((k * 97.3 + t * 260) % (W + 60)) - 30;
      const ry = (k * 61.7 + t * 420) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 8);
    }
    ctx.stroke();
    if (w === "storm" && Math.sin(t * 11.3) > 0.986) {
      ctx.fillStyle = "rgba(230,240,255,0.28)";
      ctx.fillRect(0, 0, W, H);
    }
  }
  if (w === "heat") {
    ctx.fillStyle = "rgba(255,110,40,0.10)";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,200,120,0.12)";
    ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      const yy = ((k * 97 + t * 22) % H);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 0; x < W; x += 24) ctx.lineTo(x, yy + Math.sin(x * 0.05 + t * 4 + k) * 2);
      ctx.stroke();
    }
  }
  if (w === "drought") {
    ctx.fillStyle = "rgba(224,162,60,0.12)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(224,180,90,0.35)";
    for (let k = 0; k < 24; k++) {
      const rx = (k * 131 + t * 30) % W;
      const ry = (k * 77) % H;
      ctx.fillRect(rx, ry, 3, 2);
    }
  }
  if (w === "windy") {
    ctx.strokeStyle = "rgba(180,255,220,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k < 26; k++) {
      const ry = (k * 53.1) % H;
      const rx = ((k * 173 + t * 340) % (W + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 26, ry - 2);
    }
    ctx.stroke();
  }
  void WEATHER_INFO;
}

function drawDayNight(ctx: CanvasRenderingContext2D, h: number, dl: number) {
  const W = COLS * TILE;
  const H = ROWS * TILE;
  const night = Math.max(0, 1 - dl * 1.6);
  if (night > 0.02) {
    ctx.fillStyle = `rgba(8,10,42,${0.42 * night})`;
    ctx.fillRect(0, 0, W, H);
  }
  // crepúsculo
  const dusk = Math.exp(-Math.pow(h - 6.2, 2) / 1.4) + Math.exp(-Math.pow(h - 19.4, 2) / 1.4);
  if (dusk > 0.05) {
    ctx.fillStyle = `rgba(255,120,50,${0.14 * dusk})`;
    ctx.fillRect(0, 0, W, H);
  }
}
