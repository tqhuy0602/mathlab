import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { builtinDocs, getAstFeatures, parse } from '@mlab/engine';
import {
  AiTutorRequest,
  AiTutorResponse,
  LEVEL_LABELS,
  TOPIC_LABELS,
  type AiTutorMode,
  type Verdict,
} from '@mlab/schemas';
import { tryModelTutor } from '../ai-tutor-provider.js';
import type { ProblemDef } from '../grading.js';
import type { Database } from '../db/index.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, assertPremium, authenticateRequest } from '../auth/middleware.js';
import type { ProblemStore } from './problems.js';
import type { SlidingWindowLimiter } from '../rate-limit.js';

export interface AiTutorRoutesDeps {
  db: Database;
  store: ProblemStore;
  aiLimiter: SlidingWindowLimiter;
}

const DOC_MAP = new Map(builtinDocs.map((d) => [d.name, d]));

interface StaticIssue {
  line?: number;
  title: string;
  detail: string;
  fix: string;
}

interface OptimizationSuggestion {
  title: string;
  detail: string;
  example?: string;
}

function stripComments(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      let inStr = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === "'") inStr = !inStr;
        if (ch === '%' && !inStr) return line.slice(0, i);
      }
      return line;
    })
    .join('\n');
}

function extractRequiredVars(problem: ProblemDef): string[] {
  const vars: string[] = [];
  for (const c of problem.checks) {
    if ((c.kind === 'value' || c.kind === 'matrix' || c.kind === 'symbolic') && c.varName) {
      if (!vars.includes(c.varName)) vars.push(c.varName);
    }
    if (c.kind === 'input') {
      for (const v of c.varNames) {
        if (!vars.includes(v)) vars.push(v);
      }
    }
  }
  return vars;
}

function extractAssignedVars(code: string): Set<string> {
  const clean = stripComments(code);
  const found = new Set<string>();
  const singleAssign = /(?:^|[;\n,])\s*([a-zA-Z]\w*)\s*=(?!=)/g;
  let m: RegExpExecArray | null;
  while ((m = singleAssign.exec(clean)) !== null) {
    if (m[1]) found.add(m[1]);
  }
  const multiAssign = /\[\s*([^\]]+)\s*\]\s*=(?!=)/g;
  while ((m = multiAssign.exec(clean)) !== null) {
    for (const part of (m[1] ?? '').split(/[,\s]+/)) {
      const name = part.trim();
      if (/^[a-zA-Z]\w*$/.test(name)) found.add(name);
    }
  }
  return found;
}

function extractSolutionBuiltins(problem: ProblemDef): string[] {
  const combined = [problem.solution, ...Object.values(problem.solutionFiles)].join('\n');
  const parsed = parse(combined);
  if (!parsed.ast) return [];
  const features = getAstFeatures(parsed.ast);
  return Array.from(features.calls)
    .filter((name) => DOC_MAP.has(name))
    .slice(0, 8);
}

function analyzeStaticIssues(
  code: string,
  files: Record<string, string>,
  problem: ProblemDef,
): StaticIssue[] {
  const issues: StaticIssue[] = [];
  const allCode = [code, ...Object.values(files)].join('\n');
  const cleanLines = stripComments(code).split('\n');

  // 1. Real parser syntax check via @mlab/engine
  const parsed = parse(code);
  const parsedFiles = Object.entries(files).map(([name, source]) => [name, parse(source)] as const);
  for (const err of parsed.errors) {
    issues.push({
      line: err.pos?.line,
      title: `Lỗi cú pháp${err.pos ? ` tại dòng ${err.pos.line}, cột ${err.pos.col}` : ''}`,
      detail: err.message,
      fix: 'Kiểm tra dấu ngoặc `() []`, từ khóa đóng `end` cho `for/while/if/function`, và dấu phẩy/chấm phẩy.',
    });
  }

  for (const [fname, fp] of parsedFiles) {
    for (const err of fp.errors) {
      issues.push({
        line: err.pos?.line,
        title: `Lỗi cú pháp trong file \`${fname}\`${err.pos ? ` (dòng ${err.pos.line})` : ''}`,
        detail: err.message,
        fix: `Kiểm tra khai báo \`function ...\` và cặp \`end\` trong \`${fname}\`.`,
      });
    }
  }

  // 2. Common MATLAB pitfalls
  cleanLines.forEach((line, idx) => {
    const lineNo = idx + 1;
    const trimmed = line.trim();
    if (!trimmed) return;

    if (/\b(?:if|elseif|while)\b[^%]*[^=<>~]=(?!=)/.test(trimmed)) {
      issues.push({
        line: lineNo,
        title: 'Dùng `=` thay vì `==` trong điều kiện',
        detail: `Dòng ${lineNo}: \`${trimmed}\` có phép gán \`=\` trong biểu thức điều kiện.`,
        fix: 'Trong MATLAB, so sánh bằng phải dùng `==`, khác là `~=`.',
      });
    }

    if (/\b[a-zA-Z]\w*\s*\(\s*0\s*(?:,|\))/.test(trimmed)) {
      issues.push({
        line: lineNo,
        title: 'Truy cập chỉ số 0 (MATLAB đánh chỉ số từ 1)',
        detail: `Dòng ${lineNo} truy cập phần tử \`(0)\`, nhưng mảng MATLAB bắt đầu từ chỉ số 1.`,
        fix: 'Đổi chỉ số bắt đầu từ `1` (ví dụ `A(1)` thay vì `A(0)`).',
      });
    }

    if (/!=/.test(trimmed)) {
      issues.push({
        line: lineNo,
        title: 'Toán tử khác `!=` không hợp lệ trong MATLAB',
        detail: `Dòng ${lineNo} dùng \`!=\` theo kiểu C/Python.`,
        fix: 'Thay `!=` bằng `~=` trong MATLAB.',
      });
    }

    if (
      (problem.topic === 'plot2d' ||
        problem.topic === 'plot3d' ||
        /\blinspace\b|\bmeshgrid\b/.test(allCode)) &&
      /[a-zA-Z0-9)\]]\s*[\^*/]\s*[a-zA-Z0-9(\[]/.test(trimmed) &&
      !/\.[*^/]/.test(trimmed) &&
      /\bx\b|\by\b|\bt\b/.test(trimmed) &&
      !/^for\b/.test(trimmed) &&
      !/^\s*[\w]+\s*=\s*-?\d+(\.\d+)?\s*[*/^]\s*-?\d+/.test(trimmed)
    ) {
      if (
        /[a-zA-Z)\]]\s*\^\s*\d/.test(trimmed) ||
        /\b[xyt]\s*[*/]\s*(?:sin|cos|exp|log|sqrt|[xyt])/.test(trimmed)
      ) {
        issues.push({
          line: lineNo,
          title: 'Có thể thiếu phép toán theo phần tử (`.^`, `.*`, `./`)',
          detail: `Dòng ${lineNo}: \`${trimmed}\` dùng toán tử ma trận thay vì toán tử theo từng phần tử trên vector.`,
          fix: 'Với vector/lưới điểm (`linspace`, `meshgrid`), dùng `.^`, `.*`, `./` để tính từng phần tử.',
        });
      }
    }
  });

  // 3. Check required variables
  const requiredVars = extractRequiredVars(problem);
  const assigned = extractAssignedVars(allCode);
  const missingVars = requiredVars.filter((v) => !assigned.has(v));
  if (missingVars.length > 0 && code.trim().length > 0) {
    issues.push({
      title: `Chưa thấy gán biến kết quả: ${missingVars.map((v) => `\`${v}\``).join(', ')}`,
      detail: `Bộ chấm bài sẽ kiểm tra trực tiếp giá trị các biến ${missingVars.map((v) => `\`${v}\``).join(', ')} trong Workspace sau khi chạy.`,
      fix: `Đảm bảo tên biến khớp chính xác (phân biệt chữ hoa/thường): ${missingVars.map((v) => `\`${v}\``).join(', ')}.`,
    });
  }

  // 4. Check required function files
  for (const fnFile of Object.keys(problem.functionFiles)) {
    const content = files[fnFile] ?? '';
    const expectedFn = fnFile.replace(/\.m$/, '');
    if (!content.trim() || !new RegExp(`\\bfunction\\b[^\\n]*\\b${expectedFn}\\b`).test(content)) {
      issues.push({
        title: `File hàm phụ \`${fnFile}\` chưa đúng khai báo`,
        detail: `Cần khai báo hàm có tên trùng với tên file \`${expectedFn}\` trong tab \`${fnFile}\`.`,
        fix: `Mở tab \`${fnFile}\` và khai báo dạng \`function out = ${expectedFn}(...)\`.`,
      });
    }
  }

  // 5. AST requirement checks
  const asts = [parsed.ast, ...parsedFiles.map(([, result]) => result.ast)];
  if (allCode.trim() && asts.every((ast) => ast !== null)) {
    const features = { nodes: new Set<string>(), calls: new Set<string>() };
    for (const ast of asts) {
      const sourceFeatures = getAstFeatures(ast);
      sourceFeatures.nodes.forEach((node) => features.nodes.add(node));
      sourceFeatures.calls.forEach((name) => features.calls.add(name));
    }
    for (const check of problem.checks) {
      if (check.kind !== 'ast') continue;
      const failed = check.names.filter((name) => {
        const present =
          features.calls.has(name) ||
          (check.rule === 'uses' && features.nodes.has(name.toLowerCase()));
        return check.rule === 'notCalls' ? present : !present;
      });
      if (!failed.length) continue;
      const names = failed.map((name) => `\`${name}\``).join(', ');
      if (check.rule === 'notCalls') {
        issues.push({
          title: `Đang gọi hàm không được phép: ${names}`,
          detail: check.label ?? 'Đề bài yêu cầu tự cài đặt thay vì gọi hàm dựng sẵn.',
          fix: `Thực hiện phép tính bằng cấu trúc phù hợp với đề bài thay cho ${names}.`,
        });
      } else {
        issues.push({
          title: `Thiếu cấu trúc hoặc lời gọi bắt buộc: ${names}`,
          detail: check.label ?? 'Tiêu chí yêu cầu sử dụng cấu trúc hoặc hàm này trong lời giải.',
          fix: `Bổ sung ${names} theo yêu cầu đề bài.`,
        });
      }
    }
  }

  return issues;
}

function analyzeOptimizations(code: string, problem: ProblemDef): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];
  const cleanLines = stripComments(code).split('\n');
  const parsed = parse(code);
  const features = parsed.ast ? getAstFeatures(parsed.ast) : null;

  // 1. Missing semicolons inside loops or assignments
  const missingSemiLines: number[] = [];
  let inLoopDepth = 0;
  cleanLines.forEach((raw, idx) => {
    const line = raw.trim();
    if (/^(for|while)\b/.test(line)) {
      inLoopDepth++;
      return;
    }
    if (/^end\b/.test(line)) {
      inLoopDepth = Math.max(0, inLoopDepth - 1);
      return;
    }
    if (
      inLoopDepth > 0 &&
      /^[a-zA-Z]\w*(?:\([^)]*\))?\s*=(?!=)/.test(line) &&
      !line.endsWith(';') &&
      !line.endsWith('...')
    ) {
      missingSemiLines.push(idx + 1);
    }
  });
  if (missingSemiLines.length > 0) {
    suggestions.push({
      title: 'Thêm dấu `;` cho các phép gán trong vòng lặp',
      detail: `Dòng ${missingSemiLines.slice(0, 4).join(', ')} không có dấu chấm phẩy \`;\`, khiến MATLAB in kết quả ở mọi vòng lặp làm chậm tốc độ và rối Command Window.`,
      example: 's = s + k;   % thêm ; để tắt in trung gian',
    });
  }

  // 2. Array growing inside loop without preallocation
  const growsArray = /([a-zA-Z]\w*)\s*\(\s*[a-zA-Z]\w*\s*\)\s*=/.test(stripComments(code));
  const hasPrealloc = /\b(zeros|ones|nan|NaN)\s*\(/.test(stripComments(code));
  if (features?.nodes.has('for') && growsArray && !hasPrealloc) {
    suggestions.push({
      title: 'Cấp phát trước kích thước mảng (Preallocation)',
      detail:
        'Gán phần tử `v(i) = ...` trong vòng lặp `for` mà chưa khởi tạo kích thước sẽ khiến mảng phải cấp phát lại bộ nhớ liên tục.',
      example: 'v = zeros(1, n);\nfor i = 1:n\n    v(i) = ...;\nend',
    });
  }

  // 3. Vectorization opportunity (only if problem doesn't require for/while)
  const requiresLoop = problem.checks.some(
    (c) =>
      c.kind === 'ast' && c.rule === 'uses' && c.names.some((n) => n === 'for' || n === 'while'),
  );
  if (features?.nodes.has('for') && !requiresLoop) {
    suggestions.push({
      title: 'Vector hóa thay cho vòng lặp `for`',
      detail:
        'Bài này không bắt buộc vòng lặp `for`. Trong MATLAB, thao tác trực tiếp trên vector (`.^`, `.*`, `sum`, `prod`, `cumsum`) ngắn gọn và chạy nhanh hơn nhiều so với vòng lặp tường minh.',
      example: 'k = 1:n;\nS = sum(1 ./ (k.^2));',
    });
  }

  // 4. Using length/size redundantly or clear all
  if (/\bclear\s+all\b|\bclc\b/.test(stripComments(code))) {
    suggestions.push({
      title: 'Tránh `clear all` / `clc` trong script nộp bài',
      detail:
        '`clear all` xóa cả hàm/cache và không cần thiết trong môi trường chấm tự động (mỗi lượt chạy đã khởi tạo workspace sạch).',
    });
  }

  // 5. Numeric stability / readability
  if (problem.topic === 'plot2d' || problem.topic === 'plot3d') {
    if (!/\b(xlabel|ylabel|title|grid)\b/.test(stripComments(code))) {
      suggestions.push({
        title: 'Hoàn thiện chú thích đồ thị chuẩn kỹ thuật',
        detail:
          'Bổ sung `xlabel`, `ylabel`, `title`, `grid on` (và `legend` nếu có từ 2 đường trở lên) giúp đồ thị rõ ràng và đạt đủ tiêu chí chấm hình.',
        example: "xlabel('x'); ylabel('y'); title('Do thi ham so'); grid on;",
      });
    }
  }

  if (suggestions.length === 0) {
    suggestions.push({
      title: 'Cấu trúc code hiện tại đã gọn gàng',
      detail:
        'Code không có lỗi hiệu năng rõ rệt (như thiếu preallocation hay in thừa trong vòng lặp). Bạn có thể kiểm tra thêm trường hợp biên (n = 0, số âm, ma trận suy biến) và đặt tên biến rõ nghĩa.',
    });
  }

  return suggestions;
}

const MATLAB_OPERATOR_HELP: Record<string, string> = {
  '.*': 'Nhân từng phần tử tương ứng của hai mảng có kích thước tương thích.',
  '*': 'Nhân ma trận theo hàng và cột. Với hai ma trận, số cột của toán hạng trái phải bằng số hàng của toán hạng phải. Nhân với một số vô hướng sẽ nhân từng phần tử.',
  './': 'Chia từng phần tử bên trái cho phần tử tương ứng bên phải.',
  '/': 'Chia phải ma trận. Với ma trận, `A / B` tìm `X` cho hệ `X * B = A`. Chia cho một số vô hướng sẽ chia từng phần tử.',
  '.^': 'Nâng lũy thừa từng phần tử, chẳng hạn `A.^2` bình phương từng phần tử của `A`.',
  '^': 'Tính lũy thừa ma trận. Chẳng hạn `A^2` với ma trận vuông tính `A * A`.',
  "'": "Sau một mảng, dấu `'` lấy chuyển vị liên hợp (đổi hàng thành cột và liên hợp số phức). Cặp dấu nháy đơn bao quanh một vector ký tự.",
  ".'": 'Lấy chuyển vị, đổi hàng thành cột và giữ nguyên giá trị phức của từng phần tử.',
  ';': 'Ở cuối lệnh, dấu `;` ẩn kết quả trong Command Window. Bên trong `[...]`, nó phân tách các hàng của ma trận.',
  end: 'Đóng khối `for`, `while`, `if` hoặc `function`. Trong chỉ số, `end` chỉ vị trí cuối cùng theo chiều đang xét.',
  '==': 'So sánh hai giá trị có bằng nhau hay không và trả về giá trị logic. Dấu `=` dùng để gán.',
  '~=': 'So sánh hai giá trị có khác nhau hay không và trả về giá trị logic.',
  '&&': 'VÀ logic với các điều kiện vô hướng. MATLAB chỉ xét vế phải khi vế trái đúng.',
  '||': 'HOẶC logic với các điều kiện vô hướng. MATLAB chỉ xét vế phải khi vế trái sai.',
  ':': 'Tạo dãy theo dạng `đầu:cuối` (bước 1) hoặc `đầu:bước:cuối`. Trong chỉ số như `A(:, 2)`, dấu `:` chọn tất cả các phần tử theo chiều đó.',
};

const RANGE_VALUE = String.raw`(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]\w*)`;
const MATLAB_FRAGMENT = new RegExp([
  String.raw`(?<![\p{L}\p{N}_.])(?<range>${RANGE_VALUE}(?:\s*:\s*${RANGE_VALUE}){1,2})(?![\p{L}\p{N}_])`,
  String.raw`(?<anonymous>@\s*\(\s*(?:[A-Za-z]\w*(?:\s*,\s*[A-Za-z]\w*)*)?\s*\))`,
  String.raw`(?<![\p{L}\p{N}_])(?<index>[A-Za-z]\w*\s*\(\s*(?:[A-Za-z]\w*|\d+|:)\s*\))`,
  String.raw`(?<operator>\.\*|\./|\.\^|\.'|==|~=|&&|\|\||[*\/^';:]|(?<![\p{L}\p{N}_])end(?![\p{L}\p{N}_]))`,
].join('|'), 'gu');

function explainRange(range: string): string {
  const parts = range.split(':').map((part) => part.trim());
  const first = parts[0]!;
  const step = parts.length === 3 ? parts[1]! : '1';
  const limit = parts.at(-1)!;
  const description = `Bắt đầu ${first}, bước ${step}, kết thúc ở cận ${limit}`;
  const [a, b, c] = [Number(first), Number(step), Number(limit)];
  if (![a, b, c].every(Number.isFinite)) {
    return `${description}. Dãy dừng trước khi bước tiếp theo vượt qua cận.`;
  }
  if (b === 0) return `${description}. Bước bằng 0 cho dãy rỗng.`;
  const intervals = (c - a) / b;
  if (intervals < 0) return `${description} → dãy rỗng (0 phần tử).`;
  const count = Math.floor(intervals + Number.EPSILON * Math.abs(intervals)) + 1;
  if (!Number.isSafeInteger(count)) return `${description}. Số phần tử được tính bằng \`floor((${c} - (${a})) / (${b})) + 1\`.`;
  const term = (index: number) => Number((a + index * b).toPrecision(15));
  const preview = count <= 4
    ? Array.from({ length: count }, (_, index) => term(index)).join(', ')
    : `${term(0)}, ${term(1)}, …, ${term(count - 1)}`;
  return `${description} → ${preview} (${count} phần tử).`;
}

function getQuestionFragments(question: string) {
  const fragments = new Map<string, { source: string; detail: string; isRange: boolean }>();
  for (const match of question.matchAll(MATLAB_FRAGMENT)) {
    const { range, anonymous, index, operator } = match.groups!;
    const source = match[0];
    const key = source.replace(/\s+/g, '');
    if (fragments.has(key)) continue;

    let detail: string;
    if (range) {
      detail = explainRange(range);
    } else if (anonymous) {
      const parameters = anonymous.slice(anonymous.indexOf('(') + 1, -1).trim();
      detail = `Tạo hàm ẩn danh với ${parameters ? `tham số \`${parameters}\`` : 'không có tham số'}. Biểu thức ngay sau dấu ngoặc là giá trị hàm trả về.`;
    } else if (index) {
      const [name, subscript] = key.slice(0, -1).split('(') as [string, string];
      if (DOC_MAP.has(name.toLowerCase()) && subscript !== 'end' && subscript !== ':') continue;
      if (subscript === 'end') {
        detail = `Lấy phần tử cuối cùng của \`${name}\`. Với ma trận và một chỉ số, MATLAB đếm theo từng cột.`;
      } else if (subscript === ':') {
        detail = `Lấy tất cả phần tử của \`${name}\` theo thứ tự từng cột và trả về một vector cột.`;
      } else {
        detail = `Nếu \`${name}\` là mảng, lấy phần tử tại chỉ số \`${subscript}\`. MATLAB đếm từ 1 và duyệt theo cột khi dùng một chỉ số cho ma trận.`;
      }
    } else {
      detail = MATLAB_OPERATOR_HELP[operator!]!;
    }
    fragments.set(key, { source, detail, isRange: Boolean(range) });
    if (fragments.size === 6) break;
  }
  return fragments;
}

const MATLAB_IDENTIFIER = /(?<![\p{L}\p{N}_])[A-Za-z]\w*(?![\p{L}\p{N}_])/gu;

function tutorCodeBlock(language: 'matlab' | 'text', code: string): string {
  const fence = '`'.repeat(Math.max(3, ...Array.from(code.matchAll(/`+/g), (match) => match[0].length + 1)));
  return `${fence}${language}\n${code}\n${fence}`;
}

export function buildBuiltinTutorResponse(
  problem: ProblemDef,
  req: {
    mode: AiTutorMode;
    code: string;
    files: Record<string, string>;
    message?: string;
    lastError?: string;
    lastVerdict?: Verdict | null;
    failedChecks?: string[];
  },
): { title: string; contentMd: string; tips: string[]; suggestedCode?: string } {
  const requiredVars = extractRequiredVars(problem);
  const keyBuiltins = extractSolutionBuiltins(problem);
  const builtinSummary = keyBuiltins
    .map((name) => {
      const doc = DOC_MAP.get(name);
      return doc ? `- \`${doc.signature}\`: ${doc.description}` : `- \`${name}\``;
    })
    .join('\n');

  const criteriaList = problem.checks
    .map((c) => `- ${c.label ?? c.id} (${c.weight} điểm)`)
    .join('\n');

  if (req.mode === 'explain') {
    const topicStrategies: Record<ProblemDef['topic'], string> = {
      basic:
        'Xác định đúng công thức toán học, thứ tự ưu tiên phép toán và lưu kết quả vào đúng tên biến yêu cầu.',
      matrix:
        'Biểu diễn dữ liệu dưới dạng vector/ma trận, chú ý phân biệt phép nhân ma trận (`*`) với phép nhân từng phần tử (`.*`), và dùng đúng hàm đại số tuyến tính (`det`, `inv`, `rref`, `rank`, `\\`).',
      loop: 'Khởi tạo biến tích lũy trước vòng lặp, xác định rõ điều kiện dừng và bước nhảy, tránh sai lệch ±1 ở cận đầu/cuối.',
      func: 'Khai báo đúng chữ ký `function [out] = ten_ham(in)` trong đúng file `.m`, không ghi đè tham số đầu vào bằng giá trị cố định bên trong hàm.',
      plot2d:
        'Tạo lưới hoành độ đủ mịn bằng `linspace`, tính tung độ bằng phép toán phần tử (`.^`, `.*`, `./`), sau đó gọi `plot`, `hold on`, `grid on`, `xlabel`, `ylabel`, `title`.',
      plot3d:
        'Tạo lưới 2D bằng `[X, Y] = meshgrid(x, y)`, tính `Z` bằng phép toán phần tử (`.^`, `.*`, `./`), rồi vẽ bằng `surf`/`mesh`/`contour`.',
      symbolic:
        'Khai báo biến ký hiệu bằng `syms`, xây dựng biểu thức giải tích rồi dùng `diff`, `int`, `solve`, `subs`, `simplify` tương ứng.',
    };

    const contentMd = [
      `### Phân tích bài toán #${problem.number}: ${problem.title}`,
      `- **Chủ đề**: ${TOPIC_LABELS[problem.topic]} · **Độ khó**: ${LEVEL_LABELS[problem.level]}`,
      requiredVars.length > 0
        ? `- **Biến đầu ra cần tạo**: ${requiredVars.map((v) => `\`${v}\``).join(', ')}`
        : Object.keys(problem.functionFiles).length > 0
          ? `- **File hàm cần cài đặt**: ${Object.keys(problem.functionFiles)
              .map((f) => `\`${f}\``)
              .join(', ')}`
          : '- **Đầu ra**: Kiểm tra trực tiếp trên Command Window / đồ thị.',
      '',
      '### Ý tưởng & Thuật toán',
      problem.hints[0] || topicStrategies[problem.topic],
      '',
      `**Chiến lược cho dạng ${TOPIC_LABELS[problem.topic]}**: ${topicStrategies[problem.topic]}`,
      '',
      builtinSummary ? `### Hàm MATLAB trọng tâm\n${builtinSummary}` : '',
      '',
      `### Các tiêu chí sẽ được chấm\n${criteriaList}`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      title: 'Giải thích thuật toán',
      contentMd,
      tips: [
        'Luôn chạy thử bằng nút Chạy (Ctrl+Enter) và xem tab Workspace để đối chiếu tên biến.',
        'Đọc kỹ mục Kết quả mong đợi để kiểm tra kiểu dữ liệu (số, vector hàng/cột hay ma trận).',
      ],
    };
  }

  if (req.mode === 'hint') {
    const issues = analyzeStaticIssues(req.code, req.files, problem);
    const codeIsStarter =
      (!req.code.trim() || req.code.trim() === problem.starter.trim()) &&
      Object.entries(req.files).every(
        ([name, code]) => !code.trim() || code.trim() === problem.functionFiles[name]?.trim(),
      );

    const sections: string[] = ['### Gợi ý hướng giải từng bước'];

    if (codeIsStarter) {
      sections.push(
        'Bạn chưa viết code mới so với khung ban đầu. Hãy bắt đầu theo 3 bước sau:',
        `1. **Bước 1 (Ý tưởng)**: ${problem.hints[0]}`,
        `2. **Bước 2 (Công cụ MATLAB)**: ${problem.hints[1]}`,
        `3. **Bước 3 (Kiểm chứng)**: Chạy thử code để kiểm tra ${requiredVars.length > 0 ? `giá trị biến ${requiredVars.map((v) => `\`${v}\``).join(', ')}` : 'kết quả đầu ra'} khớp với đề bài.`,
      );
    } else {
      sections.push('Dựa trên đoạn code bạn đang viết:');
      if (issues.length > 0) {
        sections.push(
          ...issues.slice(0, 3).map((it, idx) => `${idx + 1}. **${it.title}**: ${it.fix}`),
        );
      } else {
        sections.push(
          'Cú pháp và tên biến cơ bản đã ổn! Hãy đối chiếu thêm logic với gợi ý chuyên sâu:',
          `- ${problem.hints[0]}`,
          `- ${problem.hints[1]}`,
        );
      }
      if (req.failedChecks && req.failedChecks.length > 0) {
        sections.push(
          '',
          '**Tiêu chí chưa đạt gần nhất**:',
          ...req.failedChecks.slice(0, 4).map((c) => `- ${c}`),
        );
      }
    }

    return {
      title: 'Gợi ý hướng giải (không trừ XP)',
      contentMd: sections.join('\n'),
      tips: [
        'Sử dụng AI Tutor không làm giảm điểm XP khi bạn giải đúng bài.',
        'Nếu vẫn kẹt ở cú pháp, hãy chuyển sang chế độ "Phân tích lỗi".',
      ],
    };
  }

  if (req.mode === 'debug') {
    const issues = analyzeStaticIssues(req.code, req.files, problem);
    const sections: string[] = ['### Chẩn đoán lỗi MATLAB'];

    if (req.lastError) {
      sections.push(`**Lỗi runtime / biên dịch gần nhất**:\n\`\`\`text\n${req.lastError}\n\`\`\``);
    }

    if (req.failedChecks && req.failedChecks.length > 0) {
      sections.push('**Các tiêu chí chấm chưa qua**:', ...req.failedChecks.map((fc) => `- ${fc}`));
    }

    if (issues.length > 0) {
      sections.push(
        '',
        '**Các vấn đề AI phát hiện trong code của bạn**:',
        ...issues.map(
          (it, idx) =>
            `${idx + 1}. **${it.title}**\n   - *Nguyên nhân*: ${it.detail}\n   - *Cách sửa*: ${it.fix}`,
        ),
      );
    } else if (!req.lastError && (!req.failedChecks || req.failedChecks.length === 0)) {
      sections.push(
        'Không phát hiện lỗi cú pháp tĩnh trong code hiện tại.',
        'Hãy nhấn **Chạy** hoặc **Nộp bài** trước, sau đó bấm **Phân tích lỗi** để AI đọc trực tiếp thông báo lỗi và tiêu chí sai của bạn.',
      );
    } else {
      sections.push(
        '',
        '**Hướng kiểm tra tiếp theo**:',
        `- Đối chiếu công thức tính toán với hướng dẫn: ${problem.hints[0]}`,
        '- In các biến trung gian bằng `disp(...)` để kiểm tra giá trị ở từng bước.',
        '- Kiểm tra lại dấu ngoặc, thứ tự phép toán, và độ chính xác (số thực / đơn vị góc độ vs radian).',
      );
    }

    return {
      title: 'Phân tích lỗi & cách khắc phục',
      contentMd: sections.join('\n'),
      tips: [
        'Nhớ phân biệt `sin` (radian) và `sind` (độ), cũng như `log` (ln tự nhiên) và `log10`.',
        'Trong vòng lặp, kiểm tra kỹ giá trị khởi tạo (0 cho phép cộng, 1 cho phép nhân).',
      ],
    };
  }

  if (req.mode === 'optimize') {
    const sources = Object.entries({ ...req.files, 'main.m': req.code }).filter(([, source]) =>
      stripComments(source).trim(),
    );
    const sections: string[] = ['### Đề xuất tối ưu MATLAB Code'];
    if (sources.length === 0) {
      sections.push(
        'Trình soạn thảo đang trống. Hãy viết bản nháp giải pháp của bạn trước để AI đánh giá hiệu năng, vector hóa và phong cách code MATLAB.',
      );
    } else {
      for (const [name, source] of sources) {
        sections.push(`\n**\`${name}\`**\n`);
        for (const [idx, opt] of analyzeOptimizations(source, problem).entries()) {
          sections.push(`${idx + 1}. **${opt.title}**\n   ${opt.detail}`);
          if (opt.example) {
            sections.push(`\`\`\`matlab\n${opt.example}\n\`\`\``);
          }
        }
      }
      if (builtinSummary) {
        sections.push('', '### Hàm dựng sẵn giúp code ngắn và nhanh hơn', builtinSummary);
      }
    }

    return {
      title: 'Tối ưu MATLAB Code',
      contentMd: sections.join('\n'),
      tips: [
        'Ưu tiên vector hóa (`.^`, `.*`, `sum`, `mean`) thay cho vòng lặp nếu đề không yêu cầu `for`/`while`.',
        'Luôn thêm `;` cuối lệnh gán trong vòng lặp và cấp phát mảng trước bằng `zeros(...)`.',
      ],
    };
  }

  // mode === 'chat'
  const q = (req.message ?? '').trim();
  const normalized = q.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/\s+/g, ' ');
  const asksWhy = /\b(?:vi sao|tai sao)\b/.test(normalized);
  const asksDifference = /\b(?:khac nhau|khac gi|so sanh|vs)\b/.test(normalized);
  const asksDebug = /\b(?:loi|sai|bug|error|khong chay|fix)\b/.test(normalized);
  const asksHow = /\b(?:lam sao|cach nao|nhu the nao)\b/.test(normalized);
  const asksDefinition = /\b(?:la gi|nghia la)\b/.test(normalized);
  const identifiers = new Set(q.match(MATLAB_IDENTIFIER) ?? []);
  const docNames = new Set(Array.from(identifiers, (name) => name.toLowerCase()));
  const matchedDocs = builtinDocs
    .filter((d) => docNames.has(d.name.toLowerCase()))
    .slice(0, 4);
  const fragments = getQuestionFragments(q);
  const sections: string[] = [`### Trả lời cho câu hỏi của bạn`];

  if (fragments.size > 0) {
    sections.push(
      asksDifference ? '**So sánh cú pháp MATLAB**' : '**Cú pháp MATLAB trong câu hỏi**',
      ...Array.from(fragments.values(), ({ source, detail }) => `- \`${source}\` — ${detail}`),
    );
  }

  if (matchedDocs.length > 0) {
    sections.push(
      asksDifference ? '**Đối chiếu các hàm MATLAB**' : asksDefinition ? '**Ý nghĩa của hàm MATLAB**' : '**Tra cứu hàm MATLAB liên quan**',
      ...matchedDocs.map(
        (d) => `- \`${d.signature}\` — ${d.description}\n  Ví dụ: \`${d.example}\``,
      ),
    );
  }

  const lines = [...new Set([req.code, ...Object.values(req.files)].flatMap((code) => code.split(/\r?\n/)))];
  const matches = lines.flatMap((line, index) => {
    const source = stripComments(line);
    const snippets = Array.from(source.matchAll(MATLAB_FRAGMENT), (match) => match[0].replace(/\s+/g, ''));
    const fragment = snippets.find((snippet) => fragments.has(snippet));
    const names = (source.match(MATLAB_IDENTIFIER) ?? []).filter((name) => identifiers.has(name));
    return fragment || names.length ? [{ line, index, fragment, names }] : [];
  }).sort((a, b) => Number(Boolean(b.fragment)) - Number(Boolean(a.fragment))).slice(0, 3);

  if (matches.length > 0) {
    const firstMatch = matches[0]!;
    const excerpt = matches.sort((a, b) => a.index - b.index).map(({ line }) => line).join('\n');
    sections.push('**Dòng liên quan trong code của bạn**', tutorCodeBlock('matlab', excerpt));
    const forLoop = /^\s*for\s+([A-Za-z]\w*)\s*=/.exec(firstMatch.line);
    const fragment = firstMatch.fragment ? fragments.get(firstMatch.fragment) : undefined;
    if (forLoop && fragment?.isRange) {
      sections.push(`Ở dòng \`for\` dùng dãy \`${fragment.source}\`, biến \`${forLoop[1]}\` lần lượt nhận từng giá trị trong dãy, mỗi giá trị ứng với một lượt lặp.`);
    } else if (fragment) {
      sections.push(`Áp dụng quy tắc của \`${fragment.source}\` vào dòng trên để xác định kết quả của biểu thức.`);
    } else {
      const names = [...new Set(firstMatch.names)].map((name) => `\`${name}\``).join(', ');
      sections.push(asksWhy
        ? `Để hiểu vì sao code dùng ${names}, hãy theo dõi giá trị ở dòng gán và xem dòng nào đọc giá trị đó.`
        : `Đoạn code trên là nơi bạn có thể kiểm tra giá trị hoặc cách gọi ${names}.`);
    }
  }

  if (asksDebug) {
    const issues = analyzeStaticIssues(req.code, req.files, problem);
    if (req.lastError) {
      sections.push('**Lỗi runtime / biên dịch gần nhất**', tutorCodeBlock('text', req.lastError));
    }
    if (issues.length > 0) {
      sections.push(
        '**Phát hiện nhanh trong code hiện tại**:',
        ...issues.slice(0, 3).map((it) => `- **${it.title}**: ${it.fix}`),
      );
    } else {
      sections.push(
        `Không thấy lỗi cú pháp tĩnh. Bạn hãy kiểm tra kỹ công thức bài **${problem.title}**: ${problem.hints[0]}`,
      );
    }
  } else if (/\b(?:toi uu|nhanh|vector|ngan)\b/.test(normalized)) {
    const opts = analyzeOptimizations(req.code, problem);
    sections.push(
      '**Gợi ý tối ưu**:',
      ...opts.slice(0, 2).map((o) => `- **${o.title}**: ${o.detail}`),
    );
  } else if ((asksHow && !asksDifference) || (fragments.size === 0 && matchedDocs.length === 0)) {
    sections.push(
      `Với bài **#${problem.number} (${problem.title})** thuộc chương **${TOPIC_LABELS[problem.topic]}**:`,
      `- **Hướng tiếp cận chính**: ${problem.hints[0]}`,
      `- **Hàm/cấu trúc gợi ý**: ${problem.hints[1]}`,
    );
    if (requiredVars.length > 0) {
      sections.push(
        `- **Đừng quên biến kết quả**: ${requiredVars.map((v) => `\`${v}\``).join(', ')}`,
      );
    }
  }

  return {
    title: 'AI Tutor MATLAB',
    contentMd: sections.join('\n\n'),
    tips: [
      'Bạn có thể hỏi tên bất kỳ hàm MATLAB nào (vd: `meshgrid`, `fzero`, `integral`, `rref`) để xem cú pháp ngay.',
    ],
  };
}

export async function registerAiTutorRoutes(
  app: FastifyInstance,
  deps: AiTutorRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, store, aiLimiter } = deps;

  r.post(
    '/api/ai-tutor',
    {
      schema: {
        body: AiTutorRequest,
        response: { 200: AiTutorResponse },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const body = request.body;
      const problem = store.bySlug.get(body.slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      if (body.mode === 'chat' && !body.message) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Hãy nhập câu hỏi cho AI Tutor.');
      }

      const limit = aiLimiter.checkAndConsume(user.id);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn gửi quá nhiều câu hỏi cho AI Tutor. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const fallback = buildBuiltinTutorResponse(problem, body);
      const llm = await tryModelTutor(problem, body, request.log);

      if (llm) {
        return {
          mode: body.mode,
          provider: llm.provider,
          title: fallback.title,
          contentMd: llm.contentMd,
          tips: fallback.tips,
        };
      }

      return {
        mode: body.mode,
        provider: 'builtin' as const,
        title: fallback.title,
        contentMd: fallback.contentMd,
        tips: fallback.tips,
        suggestedCode: fallback.suggestedCode,
      };
    },
  );
}
