import { runtime } from '../errors';
import { contourLines, lineAppearance, normalizePlotColor, palette } from '../plot';
import type { Axes, LineSeries, MValue, Series, SurfaceSeries } from '../types';
import { capacity, num, number, real, scalar, string, type Numeric } from '../values';
import { registrar, type BuiltinContext } from './registry';

const two = registrar('plot2d');
const three = registrar('plot3d');
const vector = (a: Numeric) => a.rows === 1 || a.cols === 1;
const sequence = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const colorOffset = (ctx: BuiltinContext) => {
  const axes = ctx.plots.axes();
  return axes.hold ? axes.series.length : 0;
};

function rgb(v: MValue, ctx: BuiltinContext): string {
  if (v.type === 'char') {
    const color = normalizePlotColor(v.text);
    if (!color) runtime('màu cần là tên màu MATLAB hoặc mã RGB dạng #rrggbb.', ctx.pos);
    return color;
  }
  const values = real(v, ctx.pos).data;
  if (values.length !== 3 || values.some(v => !(v >= 0 && v <= 1))) runtime('màu RGB cần ba số trong khoảng 0 đến 1.', ctx.pos);
  return '#' + values.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
}

const lineProperties = new Set(['color', 'linewidth', 'displayname', 'marker', 'linestyle', 'markerfacecolor', 'markeredgecolor', 'markersize']);
function lines(args: MValue[], xyz: boolean, ctx: BuiltinContext): LineSeries[] {
  const output: LineSeries[] = [], offset = colorOffset(ctx);
  const withIndex = (n: number) => num(sequence(n), n, 1);
  let start = 0;
  while (start < args.length && args[start]?.type !== 'char') {
    const matrices: Numeric[] = [real(args[start++], ctx.pos)];
    while (matrices.length < (xyz ? 3 : 2) && start < args.length && args[start]?.type !== 'char') matrices.push(real(args[start++], ctx.pos));
    if (xyz && matrices.length !== 3) runtime('plot3 cần dữ liệu X, Y và Z.', ctx.pos);
    if (matrices.length === 1) matrices.unshift(withIndex(vector(matrices[0]!) ? matrices[0]!.data.length : matrices[0]!.rows));
    let spec: string | undefined;
    const f = args[start];
    if (f?.type === 'char' && !lineProperties.has(f.text.toLowerCase())) { spec = f.text; start++; }
    const matrix = matrices.find(v => !vector(v));
    const transposed = matrix && matrices.some(v => vector(v) && v.data.length !== matrix.rows && v.data.length === matrix.cols);
    const rows = matrix ? transposed ? matrix.cols : matrix.rows : matrices[0]!.data.length;
    const cols = matrix ? transposed ? matrix.rows : matrix.cols : 1;
    if (matrices.some(v => vector(v) ? v.data.length !== rows : v.rows !== matrix?.rows || v.cols !== matrix.cols)) {
      runtime('tọa độ đường vẽ cần cùng số điểm hoặc kích thước tương thích.', ctx.pos, 'dimension-mismatch');
    }
    const samples = (v: Numeric, i: number) => vector(v) ? v.data :
      transposed ? Array.from({ length: rows }, (_, j) => v.data[j * v.rows + i]!) : v.data.slice(i * rows, (i + 1) * rows);
    for (let i = 0; i < cols; i++) {
      ctx.tick();
      const appearance = lineAppearance(spec, palette[(offset + output.length) % palette.length]!, ctx.pos);
      output.push({ kind: 'line', x: samples(matrices[0]!, i), y: samples(matrices[1]!, i),
        ...(xyz && { z: samples(matrices[2]!, i) }), ...appearance });
    }
  }
  if ((args.length - start) % 2) runtime('thuộc tính đường vẽ cần theo cặp tên và giá trị.', ctx.pos);
  for (let i = start; i < args.length; i += 2) {
    const property = string(args[i], ctx.pos).toLowerCase(), value = args[i + 1]!;
    if (property === 'color') {
      const hex = rgb(value, ctx);
      output.forEach(line => { line.color = hex; });
    } else if (property === 'linewidth') {
      const width = number(value, ctx.pos);
      if (!(width > 0 && Number.isFinite(width))) runtime('LineWidth cần là số dương hữu hạn.', ctx.pos);
      output.forEach(line => { line.lineWidth = width; });
    } else if (property === 'displayname') {
      output.forEach(line => { line.displayName = string(value, ctx.pos); });
    } else if (property === 'linestyle' || property === 'marker') {
      const valueText = string(value, ctx.pos);
      const permitted = property === 'linestyle' ? ['-', '--', ':', '-.', 'none'] :
        ['none', 'o', '+', '*', '.', 'x', 's', 'd', '^', 'v', '>', '<', 'p', 'h'];
      if (!permitted.includes(valueText)) runtime('giá trị LineStyle hoặc Marker chưa hợp lệ.', ctx.pos, 'wrong-linestyle');
      for (const line of output) {
        if (property === 'linestyle') line.lineStyle = valueText as LineSeries['lineStyle'];
        else line.marker = valueText as LineSeries['marker'];
      }
    } else runtime(`thuộc tính đường vẽ ${property} chưa được hỗ trợ.`, ctx.pos);
  }
  return output;
}

two.add('figure', 'id', 'Mở figure mới hoặc chọn figure theo số hiệu', '1', ([id], ctx) => {
  const n = id && figureId(id, ctx);
  const active = ctx.plots.figure(n);
  if (ctx.nargout) return scalar(active);
}, 0, 1);
function figureId(value: MValue, ctx: BuiltinContext): number {
  const id = number(value, ctx.pos);
  if (!Number.isSafeInteger(id) || id < 1) runtime('số hiệu figure cần là số nguyên dương.', ctx.pos);
  return id;
}
two.add('close', 'id', 'Đóng figure hiện tại, figure theo số hiệu hoặc tất cả figure', "'all'", ([id], ctx) => {
  if (id?.type === 'char' && id.text === 'all') ctx.plots.reset();
  else ctx.plots.close(id && figureId(id, ctx));
}, 0, 1);
two.add('clf', 'id', 'Xóa mọi axes trong figure được chọn', '1', ([id], ctx) => {
  ctx.plots.clear(id?.type === 'char' && id.text === 'reset' ? undefined : id && figureId(id, ctx));
}, 0, 1);

two.add('plot', 'X, Y, LineSpec', 'Vẽ một hoặc nhiều đường hai chiều', "0:3, [0 1 4 9], 'r--o'", (args, ctx) => {
  ctx.plots.draw(lines(args, false, ctx), false);
}, 1);
three.add('plot3', 'X, Y, Z, LineSpec', 'Vẽ đường trong không gian ba chiều', '0:3, 1:4, 2:5', (args, ctx) => {
  ctx.plots.draw(lines(args, true, ctx), true);
}, 3);

for (const key of ['hold', 'grid'] as const) {
  two.add(key, 'mode', key === 'hold' ? 'Giữ đường cũ khi vẽ thêm trên cùng axes' : 'Bật, tắt hoặc đảo trạng thái lưới',
    "'on'", ([mode], ctx) => {
      const a = ctx.plots.axes(), state = mode ? string(mode, ctx.pos).toLowerCase() : (a[key] ? 'off' : 'on');
      if (state !== 'on' && state !== 'off') runtime(`dùng on hoặc off cho ${key}.`, ctx.pos);
      a[key] = state === 'on';
    }, 0, 1);
}
for (const [key, desc] of [['xlabel', 'trục x'], ['ylabel', 'trục y'], ['zlabel', 'trục z'], ['title', 'biểu đồ']] as const) {
  (key === 'zlabel' ? three : two).add(key, 'text', `Đặt tiêu đề cho ${desc}`, "'Thời gian (s)'", ([v], ctx) => {
    const text = v?.type === 'cell' ? v.items.map(t => string(t, ctx.pos)).join('\n') : string(v, ctx.pos);
    ctx.plots.axes()[key] = text;
  }, 1, 1);
}
two.add('legend', 'labels', 'Hiển thị, đặt hoặc tắt chú giải đường vẽ', "'Dữ liệu'", (args, ctx) => {
  const axes = ctx.plots.axes();
  const automatic = () => axes.series.map((s, i) => s.kind === 'line' && s.displayName ? s.displayName : `data${i + 1}`);
  const first = args[0];
  if (!first || first.type === 'char' && ['show', 'on'].includes(first.text)) axes.legend = automatic();
  else if (args.length === 1 && first.type === 'char' && ['off', 'hide'].includes(first.text)) delete axes.legend;
  else {
    const names = first.type === 'cell' ? first.items : args;
    const propertyIndex = names.findIndex(v => v.type === 'char' && v.text.toLowerCase() === 'location');
    axes.legend = (propertyIndex < 0 ? names : names.slice(0, propertyIndex)).map(v => string(v, ctx.pos));
  }
});
two.add('subplot', 'm, n, p', 'Chọn ô thứ p trong lưới m hàng và n cột', '2, 2, 1', (args, ctx) => {
  let dims = args.map(v => number(v, ctx.pos));
  if (dims.length === 1) dims = String(dims[0]).split('').map(Number);
  const [rows, cols, index] = dims;
  if (dims.length !== 3 || !dims.every(x => Number.isSafeInteger(x) && x > 0) || index! > rows! * cols!) {
    runtime('chỉ số subplot cần là số nguyên trong lưới hàng và cột.', ctx.pos);
  }
  ctx.plots.subplot(rows!, cols!, index!);
}, 1, 3);

function limits(v: number[], ctx: BuiltinContext): [number, number] {
  if (v.length !== 2 || !(v[0]! < v[1]!)) runtime('giới hạn trục cần hai cận theo thứ tự tăng.', ctx.pos);
  return [v[0]!, v[1]!];
}
function automaticLimit(axes: Axes, key: 'x' | 'y' | 'z'): [number, number] {
  let low = Infinity, high = -Infinity;
  const read = (array: number[]) => {
    for (const v of array) if (Number.isFinite(v)) { low = Math.min(low, v); high = Math.max(high, v); }
  };
  for (const series of axes.series) {
    if (series.kind === 'surface') for (const row of series[key]) read(row);
    else if (series.kind === 'line' || key !== 'z') read(key === 'x' ? series.x : key === 'y' ? series.y : (series as LineSeries).z ?? []);
  }
  return low < high ? [low, high] : low === Infinity ? [0, 1] : [low - 0.5, high + 0.5];
}
for (const key of ['x', 'y', 'z'] as const) {
  const field = `${key}lim` as const;
  (key === 'z' ? three : two).add(field, 'bounds', `Đọc hoặc đặt giới hạn trục ${key}`, '[0 10]', ([v], ctx) => {
    const axes = ctx.plots.axes();
    if (!v) return num(axes[field] ?? automaticLimit(axes, key));
    if (v.type === 'char') {
      if (v.text === 'auto') delete axes[field];
      else if (v.text === 'manual') axes[field] ??= automaticLimit(axes, key);
      else runtime('chọn auto, manual hoặc một cặp giới hạn.', ctx.pos);
    } else axes[field] = limits(real(v, ctx.pos).data, ctx);
  }, 0, 1);
}
two.add('axis', 'bounds', 'Đặt giới hạn các trục hoặc giữ tỉ lệ đơn vị bằng nhau', "'equal'", ([v], ctx) => {
  const a = ctx.plots.axes();
  if (!v) return num([...a.xlim ?? automaticLimit(a, 'x'), ...a.ylim ?? automaticLimit(a, 'y'), ...(a.is3d ? a.zlim ?? automaticLimit(a, 'z') : [])]);
  if (v.type === 'char') {
    switch (v.text) {
      case 'equal': case 'image': case 'square': a.axisEqual = true; break;
      case 'normal': a.axisEqual = false; break;
      case 'auto': delete a.xlim; delete a.ylim; delete a.zlim; break;
      case 'tight': case 'manual':
        a.xlim = automaticLimit(a, 'x'); a.ylim = automaticLimit(a, 'y');
        if (a.is3d) a.zlim = automaticLimit(a, 'z');
        break;
      default: runtime('chọn equal, normal, auto, tight, manual hoặc các cặp giới hạn.', ctx.pos);
    }
  } else {
    const data = real(v, ctx.pos).data;
    if (![4, 6].includes(data.length)) runtime('axis cần hai hoặc ba cặp giới hạn.', ctx.pos);
    a.xlim = limits(data.slice(0, 2), ctx); a.ylim = limits(data.slice(2, 4), ctx);
    if (data.length === 6) a.zlim = limits(data.slice(4, 6), ctx);
  }
}, 0, 1);

three.add('meshgrid', 'x, y', 'Tạo hai ma trận tọa độ của lưới chữ nhật', '1:3, 1:2', ([a, b], ctx) => {
  const x = real(a, ctx.pos), y = b ? real(b, ctx.pos) : x;
  if (!vector(x) && x.data.length || !vector(y) && y.data.length) runtime('meshgrid cần các vector tọa độ.', ctx.pos, 'dimension-mismatch');
  const rows = y.data.length, cols = x.data.length;
  const size = capacity(rows, cols, ctx.pos);
  const X = Array<number>(size), Y = Array<number>(size);
  if (rows) for (let col = 0; col < cols; col++) {
    ctx.tick();
    const index = col * rows;
    X.fill(x.data[col]!, index, index + rows);
    if (ctx.nargout > 1) for (let row = 0; row < rows; row++) Y[index + row] = y.data[row]!;
  }
  return ctx.nargout > 1 ? [num(X, rows, cols), num(Y, rows, cols)] : num(X, rows, cols);
}, 1, 2);

for (const [name, desc] of [
  ['surf', 'Vẽ mặt ba chiều có tô màu'], ['mesh', 'Vẽ mặt ba chiều bằng lưới'],
  ['contour', 'Vẽ đường đồng mức hai chiều'], ['contour3', 'Vẽ đường đồng mức theo độ cao'],
  ['surfc', 'Vẽ mặt tô màu cùng các đường đồng mức'], ['meshc', 'Vẽ lưới cùng các đường đồng mức'],
] as const) {
  three.add(name, 'X, Y, Z, levels', desc, '[1 2; 3 4]', (args, ctx) => {
    if (args.length === 2 && !['contour', 'contour3'].includes(name)) runtime('dùng Z hoặc cả ba tọa độ X, Y, Z để vẽ mặt.', ctx.pos);
    const hasGrid = args.length >= 3;
    const z = real(args[hasGrid ? 2 : 0], ctx.pos);
    if (z.rows < 2 || z.cols < 2) runtime('cần dữ liệu Z có ít nhất hai hàng và hai cột.', ctx.pos);
    const x = hasGrid ? real(args[0], ctx.pos) : num(sequence(z.cols));
    const y = hasGrid ? real(args[1], ctx.pos) : num(sequence(z.rows));
    const asGrid = (v: Numeric, axis: 'x' | 'y') => {
      if (v.rows !== z.rows || v.cols !== z.cols) {
        if (!vector(v) || v.data.length !== (axis === 'x' ? z.cols : z.rows)) {
          runtime('tọa độ X và Y cần khớp kích thước lưới Z. Kiểm tra meshgrid.', ctx.pos, 'meshgrid-missing');
        }
        return Array.from({ length: z.rows }, (_, r) => Array.from({ length: z.cols }, (_, c) => v.data[axis === 'x' ? c : r]!));
      }
      return Array.from({ length: z.rows }, (_, r) => {
        ctx.tick();
        return Array.from({ length: z.cols }, (_, c) => v.data[c * z.rows + r]!);
      });
    };
    const surface: SurfaceSeries = { kind: 'surface', style: name, x: asGrid(x, 'x'), y: asGrid(y, 'y'), z: asGrid(z, 'x') };
    const series: Series[] = [surface];
    if (name.startsWith('contour') || name.endsWith('c')) {
      const option = args[hasGrid ? 3 : 1];
      const data = option ? real(option, ctx.pos).data : [10];
      let levels = data.length === 2 && data[0] === data[1] ? [data[0]!] : data;
      if (data.length === 1) {
        const n = data[0]!;
        if (!Number.isSafeInteger(n) || n < 1 || n > 256) runtime('số đường đồng mức cần từ 1 đến 256.', ctx.pos);
        let lo = Infinity, hi = -Infinity;
        for (const v of z.data) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
        levels = lo < hi ? sequence(n).map(i => lo + (hi - lo) * i / (n + 1)) : [];
      }
      if (levels.length > 256 || !levels.every(Number.isFinite)) runtime('chọn tối đa 256 mức hữu hạn.', ctx.pos);
      for (const line of contourLines(surface, levels, ctx.tick)) series.push(line);
    }
    ctx.plots.draw(series, name !== 'contour');
  }, 1, name === 'contour' || name === 'contour3' ? 4 : 3);
}

two.add('bar', 'X, Y', 'Vẽ biểu đồ cột từ vector hoặc các cột dữ liệu', '[1 4 2]', ([a, b, spec], ctx) => {
  const colorArg = spec ?? (b?.type === 'char' ? b : undefined);
  const y = real(b && b.type !== 'char' ? b : a, ctx.pos);
  const rows = vector(y) ? y.data.length : y.rows;
  const x = b && b.type !== 'char' ? real(a, ctx.pos).data : sequence(rows);
  if (x.length !== rows) runtime('bar cần một vị trí x cho mỗi hàng dữ liệu.', ctx.pos, 'dimension-mismatch');
  const offset = colorOffset(ctx);
  const series: Series[] = Array.from({ length: vector(y) ? 1 : y.cols }, (_, i) => ({
    kind: 'bar', x, y: y.data.slice(i * rows, (i + 1) * rows), color: colorArg ? rgb(colorArg, ctx) : palette[(offset + i) % palette.length]!,
  }));
  ctx.plots.draw(series, false);
}, 1, 3);

export const graphicsBuiltins = { ...two.entries, ...three.entries };
