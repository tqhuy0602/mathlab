import { runtime } from './errors';
import type { Axes, Figure, LineSeries, Series, SourcePos, SurfaceSeries } from './types';
import type { Tick } from './values';

export const palette = ['#0072bd', '#d95319', '#edb120', '#7e2f8e', '#77ac30', '#4dbeee', '#a2142f'];

const newAxes = (subplot: Axes['subplot']): Axes => ({
  subplot, series: [], grid: false, hold: false, is3d: false,
});

type OpenFigure = Figure & { currentAxes?: Axes };

export class PlotState {
  private readonly figures = new Map<number, OpenFigure>();
  private activeFigure?: number;

  figure(id?: number): number {
    if (id === undefined) {
      id = 1;
      while (this.figures.has(id)) id++;
    }
    if (!this.figures.has(id)) this.figures.set(id, { id, axes: [] });
    this.activeFigure = id;
    return id;
  }

  private current(): OpenFigure {
    return this.figures.get(this.activeFigure ?? this.figure())!;
  }

  axes(): Axes {
    return this.current().currentAxes ?? this.subplot(1, 1, 1);
  }

  subplot(rows: number, cols: number, index: number): Axes {
    const fig = this.current();
    const existing = fig.axes.find(a => a.subplot.rows === rows && a.subplot.cols === cols && a.subplot.index === index);
    if (existing) return fig.currentAxes = existing;
    fig.axes = fig.axes.filter(a => a.subplot.rows === rows && a.subplot.cols === cols);
    const axes = newAxes({ rows, cols, index });
    fig.axes.push(axes);
    return fig.currentAxes = axes;
  }

  draw(series: Series[], is3d: boolean): void {
    const axes = this.axes();
    if (!axes.hold) Object.assign(axes, newAxes(axes.subplot), {
      title: undefined, xlabel: undefined, ylabel: undefined, zlabel: undefined,
      legend: undefined, xlim: undefined, ylim: undefined, zlim: undefined, axisEqual: undefined,
    });
    for (const item of series) axes.series.push(item);
    axes.is3d ||= is3d;
  }

  close(id = this.activeFigure): void {
    if (id === undefined) return;
    this.figures.delete(id);
    if (id === this.activeFigure) {
      this.activeFigure = [...this.figures.keys()].at(-1);
    }
  }

  clear(id?: number): void {
    if (id !== undefined) this.figure(id);
    const fig = this.current();
    fig.axes = [];
    delete fig.currentAxes;
  }

  reset(): void {
    this.figures.clear();
    this.activeFigure = undefined;
  }

  snapshot(): Figure[] {
    return [...this.figures.values()].map(fig => ({
      id: fig.id,
      axes: fig.axes.map(axes => ({ ...axes, series: axes.series.slice() })),
    }));
  }
}

const colors: Record<string, string> = {
  r: '#ff0000', g: '#00ff00', b: '#0000ff', c: '#00ffff', m: '#ff00ff', y: '#ffff00', k: '#000000', w: '#ffffff',
};
const colorNames: Record<string, string> = {
  red: 'r', green: 'g', blue: 'b', cyan: 'c', magenta: 'm', yellow: 'y', black: 'k', white: 'w',
};

export function normalizePlotColor(text: string): string | undefined {
  const lower = text.toLowerCase();
  const name = Object.hasOwn(colorNames, lower) ? colorNames[lower]! : lower;
  if (Object.hasOwn(colors, name)) return colors[name];
  if (/^#[a-f\d]{6}$/.test(lower)) return lower;
  if (/^#[a-f\d]{3}$/.test(lower)) return '#' + [...lower.slice(1)].map(c => c + c).join('');
  return undefined;
}

export function lineAppearance(spec: string | undefined, fallback: string, pos: SourcePos):
Pick<LineSeries, 'color' | 'marker' | 'lineStyle' | 'lineWidth'> {
  let style = spec ?? '';
  const line = style.match(/--|-\.|:|-/)?.[0] as LineSeries['lineStyle'] | undefined;
  if (line) style = style.replace(line, '');
  const marker = style.match(/[o+*.xsd^v><ph]/)?.[0] as LineSeries['marker'] | undefined;
  if (marker) style = style.replace(marker, '');
  if (style && !Object.hasOwn(colors, style)) runtime('kiểm tra chuỗi màu, nét và dấu điểm của đường vẽ.', pos, 'wrong-linestyle');
  return { color: colors[style] ?? fallback, lineStyle: line ?? (marker ? 'none' : '-'), marker: marker ?? 'none', lineWidth: 0.5 };
}

/** Nội suy các đoạn đồng mức bằng marching squares trên từng ô lưới. */
export function contourLines(surface: SurfaceSeries, levels: number[], tick: Tick): LineSeries[] {
  const { x, y, z } = surface;
  return levels.map((level, index) => {
    const series: LineSeries = {
      kind: 'line', x: [], y: [], color: palette[index % palette.length]!,
      marker: 'none', lineStyle: '-', lineWidth: 0.5, ...(surface.style === 'contour3' && { z: [] }),
    };
    const segment = (a: number[], b: number[]) => {
      series.x.push(a[0]!, b[0]!, NaN);
      series.y.push(a[1]!, b[1]!, NaN);
      series.z?.push(level, level, NaN);
    };
    for (let row = 0; row + 1 < z.length; row++) {
      tick(Math.ceil((z[row]!.length - 1) / 64));
      for (let col = 0; col + 1 < z[row]!.length; col++) {
        const coords = [[row, col], [row, col + 1], [row + 1, col + 1], [row + 1, col]] as const;
        const values = coords.map(([r, c]) => z[r]![c]!);
        if (values.some(v => !Number.isFinite(v))) continue;
        const hits: number[][] = [];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          const l = values[i]!, r = values[j]!;
          if ((l < level) === (r < level)) continue;
          const t = (level - l) / (r - l);
          const [a, b] = coords[i]!, [c, d] = coords[j]!;
          hits.push([x[a]![b]! + t * (x[c]![d]! - x[a]![b]!), y[a]![b]! + t * (y[c]![d]! - y[a]![b]!)]);
        }
        if (hits.length === 2) segment(hits[0]!, hits[1]!);
        if (hits.length === 4) {
          const middleHigh = values.reduce((sum, v) => sum + v, 0) / 4 >= level;
          const offset = middleHigh === (values[0]! >= level) ? 0 : 1;
          segment(hits[offset]!, hits[(offset + 1) % 4]!);
          segment(hits[(offset + 2) % 4]!, hits[(offset + 3) % 4]!);
        }
      }
    }
    return series;
  }).filter(series => series.x.length);
}
