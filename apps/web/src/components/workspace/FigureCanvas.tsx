import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, Maximize2, X } from 'lucide-react';
import type { Axes, Figure, LineSeries, SurfaceSeries } from '@mlab/engine';
import { IconButton } from '../Button';
import { useThemeStore } from '../../stores/themeStore';

interface Palette {
  bg: string;
  plotBg: string;
  axis: string;
  grid: string;
  text: string;
  subtext: string;
}

function getPalette(isDark: boolean): Palette {
  return isDark
    ? {
        bg: '#151922',
        plotBg: '#0e1116',
        axis: '#647084',
        grid: '#262d3a',
        text: '#e7eaf0',
        subtext: '#a3acba',
      }
    : {
        bg: '#ffffff',
        plotBg: '#fafbfc',
        axis: '#586374',
        grid: '#e1e5eb',
        text: '#141a23',
        subtext: '#586374',
      };
}

function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    return [min - 1, min, min + 1];
  }
  const span = max - min;
  const rawStep = span / Math.max(1, count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const step =
    norm <= 1.5 ? mag : norm <= 3 ? 2 * mag : norm <= 7 ? 5 * mag : 10 * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    ticks.push(Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(6)));
  }
  return ticks.length >= 2 ? ticks : [min, max];
}

function formatTick(v: number): string {
  if (Math.abs(v) >= 1e4 || (Math.abs(v) > 0 && Math.abs(v) < 1e-3)) {
    return v.toExponential(1);
  }
  return Number(v.toFixed(3)).toString();
}

function setLineDash(ctx: CanvasRenderingContext2D, style: LineSeries['lineStyle']) {
  if (style === '--') ctx.setLineDash([7, 5]);
  else if (style === ':') ctx.setLineDash([2, 4]);
  else if (style === '-.') ctx.setLineDash([8, 4, 2, 4]);
  else ctx.setLineDash([]);
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  marker: LineSeries['marker'],
  x: number,
  y: number,
  color: string,
) {
  if (marker === 'none') return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([]);
  const r = 3.5;

  if (marker === 'o') {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (marker === '.') {
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (marker === 's') {
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
  } else if (marker === '+') {
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
  } else if (marker === 'x' || marker === '*') {
    ctx.beginPath();
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
    ctx.stroke();
    if (marker === '*') {
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.lineTo(x - r, y + r);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function draw3DAxes(
  ctx: CanvasRenderingContext2D,
  ax: Axes,
  rect: { x: number; y: number; w: number; h: number },
  palette: Palette,
) {
  let xMin = Infinity, xMax = -Infinity;
  let yMin = Infinity, yMax = -Infinity;
  let zMin = Infinity, zMax = -Infinity;

  for (const s of ax.series) {
    if (s.kind === 'surface') {
      for (let i = 0; i < s.z.length; i++) {
        const rowX = s.x[i] ?? [];
        const rowY = s.y[i] ?? [];
        const rowZ = s.z[i] ?? [];
        for (let j = 0; j < rowZ.length; j++) {
          const xv = rowX[j], yv = rowY[j], zv = rowZ[j];
          if (xv !== undefined && Number.isFinite(xv)) {
            if (xv < xMin) xMin = xv;
            if (xv > xMax) xMax = xv;
          }
          if (yv !== undefined && Number.isFinite(yv)) {
            if (yv < yMin) yMin = yv;
            if (yv > yMax) yMax = yv;
          }
          if (zv !== undefined && Number.isFinite(zv)) {
            if (zv < zMin) zMin = zv;
            if (zv > zMax) zMax = zv;
          }
        }
      }
    } else if (s.kind === 'line') {
      for (let i = 0; i < s.x.length; i++) {
        const xv = s.x[i]!, yv = s.y[i]!, zv = s.z?.[i] ?? 0;
        if (Number.isFinite(xv)) { xMin = Math.min(xMin, xv); xMax = Math.max(xMax, xv); }
        if (Number.isFinite(yv)) { yMin = Math.min(yMin, yv); yMax = Math.max(yMax, yv); }
        if (Number.isFinite(zv)) { zMin = Math.min(zMin, zv); zMax = Math.max(zMax, zv); }
      }
    }
  }

  if (!Number.isFinite(xMin)) { xMin = -1; xMax = 1; }
  if (!Number.isFinite(yMin)) { yMin = -1; yMax = 1; }
  if (!Number.isFinite(zMin)) { zMin = -1; zMax = 1; }
  if (ax.xlim) [xMin, xMax] = ax.xlim;
  if (ax.ylim) [yMin, yMax] = ax.ylim;
  if (ax.zlim) [zMin, zMax] = ax.zlim;
  if (xMin === xMax) { xMin -= 1; xMax += 1; }
  if (yMin === yMax) { yMin -= 1; yMax += 1; }
  if (zMin === zMax) { zMin -= 1; zMax += 1; }

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 + 12;
  const scale = Math.min(rect.w, rect.h) * 0.32;

  const project = (x: number, y: number, z: number): [number, number] => {
    const nx = ((x - xMin) / (xMax - xMin)) * 2 - 1;
    const ny = ((y - yMin) / (yMax - yMin)) * 2 - 1;
    const nz = ((z - zMin) / (zMax - zMin)) * 2 - 1;
    const px = cx + (nx * 0.85 - ny * 0.65) * scale;
    const py = cy + (nx * 0.35 + ny * 0.4 - nz * 0.85) * scale;
    return [px, py];
  };

  // Draw bounding box floor + axes
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  const corners = [
    project(xMin, yMin, zMin),
    project(xMax, yMin, zMin),
    project(xMax, yMax, zMin),
    project(xMin, yMax, zMin),
  ];
  ctx.beginPath();
  ctx.moveTo(corners[0]![0], corners[0]![1]);
  for (let i = 1; i <= 4; i++) {
    const c = corners[i % 4]!;
    ctx.lineTo(c[0], c[1]);
  }
  ctx.stroke();

  const zTop = project(xMin, yMin, zMax);
  ctx.strokeStyle = palette.axis;
  ctx.beginPath();
  ctx.moveTo(corners[0]![0], corners[0]![1]);
  ctx.lineTo(zTop[0], zTop[1]);
  ctx.stroke();

  // Draw series
  for (const s of ax.series) {
    if (s.kind === 'surface') {
      drawSurface(ctx, s, project, zMin, zMax);
    } else if (s.kind === 'line') {
      ctx.strokeStyle = s.color || '#3b82f6';
      ctx.lineWidth = s.lineWidth || 1.8;
      setLineDash(ctx, s.lineStyle);
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < s.x.length; i++) {
        const [px, py] = project(s.x[i]!, s.y[i]!, s.z?.[i] ?? 0);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Labels
  ctx.fillStyle = palette.text;
  ctx.font = '12px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  if (ax.title) {
    ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
    ctx.fillText(ax.title, rect.x + rect.w / 2, rect.y + 18);
  }
  ctx.font = '11px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = palette.subtext;
  if (ax.xlabel) {
    const p = project((xMin + xMax) / 2, yMin, zMin);
    ctx.fillText(ax.xlabel, p[0], p[1] + 16);
  }
  if (ax.ylabel) {
    const p = project(xMax, (yMin + yMax) / 2, zMin);
    ctx.fillText(ax.ylabel, p[0] + 14, p[1] + 10);
  }
  if (ax.zlabel) {
    ctx.fillText(ax.zlabel, zTop[0] - 12, zTop[1] - 6);
  }
  ctx.restore();
}

function zToColor(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const hue = 220 - clamped * 195; // blue -> cyan -> yellow -> orange
  return `hsl(${hue.toFixed(0)}, 75%, 52%)`;
}

function drawSurface(
  ctx: CanvasRenderingContext2D,
  s: SurfaceSeries,
  project: (x: number, y: number, z: number) => [number, number],
  zMin: number,
  zMax: number,
) {
  const rows = s.z.length;
  const cols = s.z[0]?.length ?? 0;
  if (rows < 2 || cols < 2) return;

  // Downsample for performance on huge grids
  const rStep = Math.max(1, Math.ceil(rows / 32));
  const cStep = Math.max(1, Math.ceil(cols / 32));

  for (let i = 0; i < rows - rStep; i += rStep) {
    const i2 = Math.min(rows - 1, i + rStep);
    for (let j = 0; j < cols - cStep; j += cStep) {
      const j2 = Math.min(cols - 1, j + cStep);
      const z00 = s.z[i]?.[j];
      const z10 = s.z[i2]?.[j];
      const z11 = s.z[i2]?.[j2];
      const z01 = s.z[i]?.[j2];
      if (
        z00 === undefined || z10 === undefined ||
        z11 === undefined || z01 === undefined ||
        !Number.isFinite(z00) || !Number.isFinite(z10) ||
        !Number.isFinite(z11) || !Number.isFinite(z01)
      ) {
        continue;
      }

      const p00 = project(s.x[i]![j]!, s.y[i]![j]!, z00);
      const p10 = project(s.x[i2]![j]!, s.y[i2]![j]!, z10);
      const p11 = project(s.x[i2]![j2]!, s.y[i2]![j2]!, z11);
      const p01 = project(s.x[i]![j2]!, s.y[i]![j2]!, z01);

      const avgZ = (z00 + z10 + z11 + z01) / 4;
      const t = (avgZ - zMin) / (zMax - zMin || 1);

      ctx.beginPath();
      ctx.moveTo(p00[0], p00[1]);
      ctx.lineTo(p10[0], p10[1]);
      ctx.lineTo(p11[0], p11[1]);
      ctx.lineTo(p01[0], p01[1]);
      ctx.closePath();

      if (s.style === 'surf' || s.style === 'surfc') {
        ctx.fillStyle = zToColor(t);
        ctx.globalAlpha = 0.78;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      } else {
        ctx.strokeStyle = zToColor(t);
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
  }
}

function draw2DAxes(
  ctx: CanvasRenderingContext2D,
  ax: Axes,
  rect: { x: number; y: number; w: number; h: number },
  palette: Palette,
) {
  const pad = { top: ax.title ? 34 : 18, right: 20, bottom: ax.xlabel ? 44 : 30, left: ax.ylabel ? 58 : 46 };
  const px = rect.x + pad.left;
  const py = rect.y + pad.top;
  const pw = Math.max(40, rect.w - pad.left - pad.right);
  const ph = Math.max(40, rect.h - pad.top - pad.bottom);

  let xMin = Infinity, xMax = -Infinity;
  let yMin = Infinity, yMax = -Infinity;

  for (const s of ax.series) {
    if (s.kind === 'line' || s.kind === 'bar') {
      for (const xv of s.x) {
        if (Number.isFinite(xv)) {
          if (xv < xMin) xMin = xv;
          if (xv > xMax) xMax = xv;
        }
      }
      for (const yv of s.y) {
        if (Number.isFinite(yv)) {
          if (yv < yMin) yMin = yv;
          if (yv > yMax) yMax = yv;
        }
      }
      if (s.kind === 'bar') {
        yMin = Math.min(yMin, 0);
      }
    }
  }

  if (!Number.isFinite(xMin)) { xMin = 0; xMax = 1; }
  if (!Number.isFinite(yMin)) { yMin = 0; yMax = 1; }
  if (ax.xlim) [xMin, xMax] = ax.xlim;
  if (ax.ylim) [yMin, yMax] = ax.ylim;
  if (xMin === xMax) { xMin -= 1; xMax += 1; }
  if (yMin === yMax) { yMin -= 1; yMax += 1; }

  const mapX = (x: number) => px + ((x - xMin) / (xMax - xMin)) * pw;
  const mapY = (y: number) => py + ph - ((y - yMin) / (yMax - yMin)) * ph;

  // Background
  ctx.fillStyle = palette.plotBg;
  ctx.fillRect(px, py, pw, ph);

  const xTicks = niceTicks(xMin, xMax, 6);
  const yTicks = niceTicks(yMin, yMax, 5);

  // Grid & ticks
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.subtext;

  for (const xt of xTicks) {
    const gx = mapX(xt);
    if (ax.grid) {
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx, py + ph);
      ctx.stroke();
    }
    ctx.strokeStyle = palette.axis;
    ctx.beginPath();
    ctx.moveTo(gx, py + ph);
    ctx.lineTo(gx, py + ph + 4);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(formatTick(xt), gx, py + ph + 6);
  }

  for (const yt of yTicks) {
    const gy = mapY(yt);
    if (ax.grid) {
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = palette.axis;
    ctx.beginPath();
    ctx.moveTo(px - 4, gy);
    ctx.lineTo(px, gy);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatTick(yt), px - 7, gy);
  }

  // Clipped data area
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  for (const s of ax.series) {
    if (s.kind === 'bar') {
      const n = s.x.length;
      const barW = Math.max(4, Math.min(36, (pw / Math.max(n, 1)) * 0.65));
      const y0 = mapY(0);
      ctx.fillStyle = s.color || '#3b82f6';
      for (let i = 0; i < n; i++) {
        const bx = mapX(s.x[i]!) - barW / 2;
        const by = mapY(s.y[i]!);
        ctx.fillRect(bx, Math.min(by, y0), barW, Math.abs(y0 - by));
      }
    } else if (s.kind === 'line') {
      const color = s.color || '#3b82f6';
      if (s.lineStyle !== 'none') {
        ctx.strokeStyle = color;
        ctx.lineWidth = s.lineWidth || 1.8;
        setLineDash(ctx, s.lineStyle);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < s.x.length; i++) {
          const xv = s.x[i]!;
          const yv = s.y[i]!;
          if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
            started = false;
            continue;
          }
          const cx = mapX(xv);
          const cy = mapY(yv);
          if (!started) {
            ctx.moveTo(cx, cy);
            started = true;
          } else {
            ctx.lineTo(cx, cy);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (s.marker !== 'none') {
        const step = Math.max(1, Math.floor(s.x.length / 80));
        for (let i = 0; i < s.x.length; i += step) {
          const xv = s.x[i]!;
          const yv = s.y[i]!;
          if (Number.isFinite(xv) && Number.isFinite(yv)) {
            drawMarker(ctx, s.marker, mapX(xv), mapY(yv), color);
          }
        }
      }
    }
  }
  ctx.restore();

  // Axes frame
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);

  // Title & axis labels
  ctx.fillStyle = palette.text;
  if (ax.title) {
    ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ax.title, px + pw / 2, rect.y + 8);
  }
  if (ax.xlabel) {
    ctx.font = '12px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(ax.xlabel, px + pw / 2, rect.y + rect.h - 4);
  }
  if (ax.ylabel) {
    ctx.save();
    ctx.font = '12px "Be Vietnam Pro", sans-serif';
    ctx.translate(rect.x + 14, py + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ax.ylabel, 0, 0);
    ctx.restore();
  }

  // Legend
  if (ax.legend && ax.legend.length > 0) {
    const entries = ax.legend.map((label, idx) => {
      const ser = ax.series[idx];
      const color =
        ser && (ser.kind === 'line' || ser.kind === 'bar')
          ? ser.color
          : '#3b82f6';
      return { label, color };
    });
    ctx.font = '11.5px "Be Vietnam Pro", sans-serif';
    const maxW = Math.max(...entries.map((e) => ctx.measureText(e.label).width));
    const boxW = maxW + 34;
    const boxH = entries.length * 18 + 10;
    const bx = px + pw - boxW - 8;
    const by = py + 8;

    ctx.fillStyle = palette.bg;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = palette.axis;
    ctx.strokeRect(bx, by, boxW, boxH);

    entries.forEach((e, i) => {
      const ey = by + 13 + i * 18;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 8, ey);
      ctx.lineTo(bx + 22, ey);
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.label, bx + 28, ey);
    });
  }
}

function renderFigureToCanvas(
  canvas: HTMLCanvasElement,
  figure: Figure,
  width: number,
  height: number,
  isDark: boolean,
) {
  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  const palette = getPalette(isDark);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  if (!figure.axes.length) return;

  for (const ax of figure.axes) {
    const rows = Math.max(1, ax.subplot.rows || 1);
    const cols = Math.max(1, ax.subplot.cols || 1);
    const idx = Math.max(1, ax.subplot.index || 1) - 1;
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const cellW = width / cols;
    const cellH = height / rows;
    const rect = { x: c * cellW, y: r * cellH, w: cellW, h: cellH };

    const is3d =
      ax.is3d ||
      ax.series.some((s) => s.kind === 'surface' || (s.kind === 'line' && Boolean(s.z)));

    if (is3d) {
      draw3DAxes(ctx, ax, rect, palette);
    } else {
      draw2DAxes(ctx, ax, rect, palette);
    }
  }
}

export function FigureCard({ figure }: { figure: Figure }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const resolved = useThemeStore((s) => s.resolved);
  const workspaceOverride = useThemeStore((s) => s.workspaceOverride);
  const isDark = (workspaceOverride ?? resolved) === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFigureToCanvas(canvas, figure, 560, 340, isDark);
  }, [figure, isDark]);

  useEffect(() => {
    if (!zoomOpen) return;
    const id = requestAnimationFrame(() => {
      const canvas = modalCanvasRef.current;
      if (canvas) {
        renderFigureToCanvas(canvas, figure, 700, 440, isDark);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [zoomOpen, figure, isDark]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `figure-${figure.id}.png`;
    a.click();
  };

  return (
    <div className="figure-card">
      <div className="figure-card-header">
        <span>Figure {figure.id}</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <IconButton
            aria-label="Tải hình PNG"
            size="sm"
            onClick={handleDownload}
          >
            <Download size={15} strokeWidth={1.75} />
          </IconButton>
          <IconButton
            aria-label="Phóng to hình"
            size="sm"
            onClick={() => setZoomOpen(true)}
          >
            <Maximize2 size={15} strokeWidth={1.75} />
          </IconButton>
        </div>
      </div>
      <div style={{ padding: 8, overflowX: 'auto' }}>
        <canvas ref={canvasRef} className="figure-canvas" />
      </div>

      <Dialog.Root open={zoomOpen} onOpenChange={setZoomOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content
            className="dialog-content dialog-content-lg"
            aria-describedby={undefined}
          >
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">
                Figure {figure.id}
              </Dialog.Title>
              <div style={{ display: 'flex', gap: 6 }}>
                <IconButton aria-label="Tải hình PNG" onClick={handleDownload}>
                  <Download size={16} strokeWidth={1.75} />
                </IconButton>
                <Dialog.Close asChild>
                  <button type="button" className="icon-btn" aria-label="Đóng">
                    <X size={17} strokeWidth={1.75} />
                  </button>
                </Dialog.Close>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <canvas ref={modalCanvasRef} className="figure-canvas" />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
