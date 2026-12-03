// HỢP ĐỒNG CÔNG KHAI của @mlab/engine. Không đổi chữ ký mà không báo người điều phối.
// Engine phải thuần TypeScript, không phụ thuộc DOM/Node: chạy được cả trong Web Worker và Node.

export const ENGINE_VERSION = '0.1.0';

/** Vị trí trong mã nguồn, dòng/cột đếm từ 1. */
export interface SourcePos {
  line: number;
  col: number;
}

export type EngineErrorKind = 'syntax' | 'runtime' | 'timeout' | 'internal';

export interface EngineError {
  kind: EngineErrorKind;
  /** Câu lỗi tiếng Việt theo mục 13: chuyện gì + vì sao + làm gì. Đã có tiền tố "Dòng N: ". */
  message: string;
  pos?: SourcePos;
  /** Thẻ lỗi để thống kê, vd. 'dot-operator', 'undefined-variable', 'dimension-mismatch'. */
  tag?: string;
}

/** Giá trị MATLAB đã tuần tự hóa (JSON-safe) để gửi qua postMessage / lưu DB. */
export type MValue =
  | { type: 'double'; rows: number; cols: number; data: number[] /* column-major */; imag?: number[] }
  | { type: 'logical'; rows: number; cols: number; data: boolean[] /* column-major */ }
  | { type: 'char'; rows: number; cols: number; text: string /* rows nối bằng '\n' nếu >1 hàng */ }
  | { type: 'cell'; rows: number; cols: number; items: MValue[] /* column-major */ }
  | { type: 'struct'; fields: Record<string, MValue> }
  | { type: 'function_handle'; text: string }
  | { type: 'sym'; text: string /* biểu thức dạng chuỗi chuẩn hóa */ };

export interface WorkspaceVar {
  name: string;
  /** "1x5", "3x3" */
  size: string;
  /** 'double' | 'logical' | 'char' | 'cell' | 'struct' | 'function_handle' | 'sym' */
  className: string;
  /** Giá trị rút gọn để hiển thị, vd. "[1 2 3 4 5]" hoặc "<100x100 double>" */
  preview: string;
  value: MValue;
}

// ---------- Figure model (độc lập canvas; packages/engine-render hoặc web sẽ vẽ) ----------
export interface LineSeries {
  kind: 'line';
  x: number[];
  y: number[];
  z?: number[]; // plot3
  color: string; // '#ff0000'
  lineStyle: '-' | '--' | ':' | '-.' | 'none';
  marker: 'none' | 'o' | '+' | '*' | '.' | 'x' | 's' | 'd' | '^' | 'v' | '>' | '<' | 'p' | 'h';
  lineWidth: number;
  displayName?: string;
}
export interface SurfaceSeries {
  kind: 'surface';
  style: 'surf' | 'mesh' | 'contour' | 'contour3' | 'surfc' | 'meshc';
  x: number[][];
  y: number[][];
  z: number[][];
}
export interface BarSeries {
  kind: 'bar';
  x: number[];
  y: number[];
  color: string;
}
export type Series = LineSeries | SurfaceSeries | BarSeries;

export interface Axes {
  /** vị trí subplot: hàng, cột, chỉ số (1-based) */
  subplot: { rows: number; cols: number; index: number };
  series: Series[];
  title?: string;
  xlabel?: string;
  ylabel?: string;
  zlabel?: string;
  legend?: string[];
  grid: boolean;
  hold: boolean;
  is3d: boolean;
  xlim?: [number, number];
  ylim?: [number, number];
  zlim?: [number, number];
  axisEqual?: boolean;
}
export interface Figure {
  id: number;
  axes: Axes[];
}

// ---------- AST tối thiểu được xuất ra cho checks (kiểu 'ast') và editor ----------
export interface AstNode {
  type: string; // 'Program' | 'For' | 'While' | 'If' | 'Switch' | 'Assign' | 'Call' | 'Ident' | 'Number' | 'Function' | ...
  pos: SourcePos;
  /** Với Call/Ident: tên. Với Function: tên hàm. */
  name?: string;
  children: AstNode[];
}

// ---------- Chạy ----------
export interface RunOptions {
  /** Hàng đợi giá trị trả về cho input(), theo thứ tự. Mỗi phần tử là chuỗi người dùng gõ (sẽ được eval như MATLAB). */
  inputs?: string[];
  /** File hàm phụ: { 'ucln.m': '...' } */
  files?: Record<string, string>;
  /** Giới hạn số bước thực thi (chống vòng lặp vô hạn). Mặc định 5_000_000. */
  maxSteps?: number;
  /** Giới hạn thời gian (ms). Mặc định 5000. Vượt => error.kind = 'timeout'. */
  timeoutMs?: number;
  /** Seed cho rand/randi/randn để chấm tất định. */
  seed?: number;
}

export interface RunResult {
  ok: boolean;
  /** Toàn bộ text Command Window, đúng định dạng MATLAB ("S =\n\n        2450\n\n"). */
  output: string;
  workspace: WorkspaceVar[];
  figures: Figure[];
  error?: EngineError;
  durationMs: number;
  steps: number;
}

/**
 * Phiên tương tác: giữ workspace giữa các lần chạy (cho Command Window gõ lệnh sau khi chạy).
 */
export interface Session {
  run(code: string, opts?: RunOptions): RunResult;
  /** Gọi hàm do người dùng định nghĩa (trong files hoặc cuối script) với tham số đã tuần tự hóa. */
  callFunction(name: string, args: MValue[], nargout?: number, opts?: RunOptions): { ok: boolean; outputs: MValue[]; error?: EngineError };
  getWorkspace(): WorkspaceVar[];
  reset(): void;
}
