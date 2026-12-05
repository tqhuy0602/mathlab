import { useEffect, useRef } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  hoverTooltip,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  toggleComment,
} from '@codemirror/commands';
import { bracketMatching, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { autocompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete';
import { forceLinting, linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { tags } from '@lezer/highlight';
import { builtinDocs, parse, type BuiltinDoc, type EngineError } from '@mlab/engine';
import { formatMatlabCode, matlabLanguage } from './matlabLanguage';
import styles from './MatlabEditor.module.css';

const FALLBACK_DOCS: BuiltinDoc[] = [
  { name: 'disp', signature: 'disp(X)', description: 'In giá trị ra Command Window', example: "disp('Xin chào')", group: 'io' },
  { name: 'fprintf', signature: 'fprintf(fmt, ...)', description: 'In chuỗi có định dạng', example: "fprintf('S = %d\\n', S)", group: 'io' },
  { name: 'linspace', signature: 'linspace(a, b, n)', description: 'Tạo n điểm cách đều từ a đến b', example: 'x = linspace(0, 2*pi, 100)', group: 'matrix' },
  { name: 'zeros', signature: 'zeros(m, n)', description: 'Tạo ma trận toàn số 0', example: 'A = zeros(3, 4)', group: 'matrix' },
  { name: 'ones', signature: 'ones(m, n)', description: 'Tạo ma trận toàn số 1', example: 'A = ones(2, 3)', group: 'matrix' },
  { name: 'eye', signature: 'eye(n)', description: 'Tạo ma trận đơn vị cấp n', example: 'I = eye(3)', group: 'matrix' },
  { name: 'sum', signature: 'sum(A)', description: 'Tính tổng các phần tử', example: 's = sum(1:10)', group: 'matrix' },
  { name: 'plot', signature: 'plot(x, y, spec)', description: 'Vẽ đồ thị đường 2D', example: "plot(x, sin(x), 'r--')", group: 'plot2d' },
  { name: 'xlabel', signature: 'xlabel(text)', description: 'Đặt nhãn trục hoành Ox', example: "xlabel('x')", group: 'plot2d' },
  { name: 'ylabel', signature: 'ylabel(text)', description: 'Đặt nhãn trục tung Oy', example: "ylabel('y')", group: 'plot2d' },
  { name: 'title', signature: 'title(text)', description: 'Đặt tiêu đề đồ thị', example: "title('Đồ thị hàm sin')", group: 'plot2d' },
  { name: 'legend', signature: 'legend(s1, s2, ...)', description: 'Thêm chú giải cho các đường vẽ', example: "legend('sin(x)', 'cos(x)')", group: 'plot2d' },
  { name: 'grid', signature: 'grid on | off', description: 'Bật/tắt lưới tọa độ', example: 'grid on', group: 'plot2d' },
  { name: 'hold', signature: 'hold on | off', description: 'Giữ đồ thị hiện tại để vẽ chồng', example: 'hold on', group: 'plot2d' },
  { name: 'meshgrid', signature: '[X, Y] = meshgrid(x, y)', description: 'Tạo lưới tọa độ 2D cho vẽ 3D', example: '[X, Y] = meshgrid(-2:0.2:2)', group: 'plot3d' },
  { name: 'surf', signature: 'surf(X, Y, Z)', description: 'Vẽ mặt cong 3D', example: 'surf(X, Y, Z)', group: 'plot3d' },
  { name: 'integral', signature: 'integral(f, a, b)', description: 'Tính tích phân xác định bằng số', example: 'integral(@(x) x.^2, 0, 1)', group: 'numeric' },
  { name: 'syms', signature: 'syms x y', description: 'Khai báo biến symbolic', example: 'syms x', group: 'symbolic' },
  { name: 'diff', signature: 'diff(expr, x)', description: 'Tính đạo hàm symbolic hoặc sai phân', example: 'diff(x^3, x)', group: 'symbolic' },
  { name: 'int', signature: 'int(expr, x, a, b)', description: 'Tính nguyên hàm hoặc tích phân symbolic', example: 'int(sin(x), x, 0, pi)', group: 'symbolic' },
  { name: 'solve', signature: 'solve(eq, x)', description: 'Giải phương trình symbolic', example: 'solve(x^2 - 4 == 0, x)', group: 'symbolic' },
];

const ALL_DOCS: BuiltinDoc[] = builtinDocs.length > 0 ? builtinDocs : FALLBACK_DOCS;
const DOC_BY_NAME = new Map<string, BuiltinDoc>(ALL_DOCS.map((d) => [d.name, d]));

const KEYWORD_COMPLETIONS: Completion[] = [
  'function', 'for', 'while', 'if', 'elseif', 'else', 'end', 'switch', 'case',
  'otherwise', 'break', 'continue', 'return', 'syms',
].map((kw) => ({ label: kw, type: 'keyword' }));

const BUILTIN_COMPLETIONS: Completion[] = ALL_DOCS.map((doc) => ({
  label: doc.name,
  type: 'function',
  detail: doc.signature,
  info: () => {
    const el = document.createElement('div');
    el.className = styles.completionDoc ?? '';
    const desc = document.createElement('div');
    desc.textContent = doc.description;
    const ex = document.createElement('code');
    ex.textContent = doc.example;
    ex.className = styles.docExample ?? '';
    el.appendChild(desc);
    if (doc.example) el.appendChild(ex);
    return el;
  },
}));

function matlabCompletions(context: CompletionContext) {
  const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return {
    from: word.from,
    options: [...BUILTIN_COMPLETIONS, ...KEYWORD_COMPLETIONS],
  };
}

const matlabHover = hoverTooltip((view, pos) => {
  const line = view.state.doc.lineAt(pos);
  const offset = pos - line.from;
  let start = offset;
  let end = offset;
  while (start > 0 && /[A-Za-z0-9_]/.test(line.text[start - 1] ?? '')) start--;
  while (end < line.text.length && /[A-Za-z0-9_]/.test(line.text[end] ?? '')) end++;
  const word = line.text.slice(start, end);
  if (!word) return null;
  const doc = DOC_BY_NAME.get(word);
  if (!doc) return null;

  return {
    pos: line.from + start,
    end: line.from + end,
    above: true,
    create() {
      const dom = document.createElement('div');
      dom.className = styles.hoverDoc ?? '';

      const sig = document.createElement('div');
      sig.className = styles.docSignature ?? '';
      sig.textContent = doc.signature;

      const desc = document.createElement('div');
      desc.className = styles.docDescription ?? '';
      desc.textContent = doc.description;

      dom.appendChild(sig);
      dom.appendChild(desc);

      if (doc.example) {
        const ex = document.createElement('pre');
        ex.className = styles.docExample ?? '';
        ex.textContent = doc.example;
        dom.appendChild(ex);
      }

      return { dom };
    },
  };
});

function matlabDiagnostics(view: EditorView, runtimeError?: EngineError): Diagnostic[] {
  const code = view.state.doc.toString();
  if (!code.trim()) return [];
  try {
    const { errors } = parse(code);
    const problems = errors.length > 0 ? errors : runtimeError ? [runtimeError] : [];
    return problems.map((error) => {
      const lineNumber = Math.min(view.state.doc.lines, Math.max(1, error.pos?.line ?? 1));
      const line = view.state.doc.line(lineNumber);
      const from = Math.min(line.to, line.from + Math.max(1, error.pos?.col ?? 1) - 1);
      return {
        from,
        to: Math.min(line.to, from + 1),
        severity: 'error',
        message: error.message,
      };
    });
  } catch {
    return [];
  }
}

const matlabHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--code-keyword)', fontWeight: '500' },
  { tag: tags.string, color: 'var(--code-string)' },
  { tag: tags.comment, color: 'var(--code-comment)', fontStyle: 'italic' },
  { tag: tags.number, color: 'var(--code-number)' },
  { tag: tags.standard(tags.variableName), color: 'var(--code-builtin)' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--code-operator)' },
  { tag: tags.meta, color: 'var(--text-3)' },
]);

function createBaseTheme(fontSize: number) {
  return EditorView.theme({
    '&': {
      height: '100%',
      backgroundColor: 'var(--code-bg)',
      color: 'var(--text-1)',
      fontSize: `${fontSize}px`,
      fontFamily: 'var(--font-mono)',
    },
    '&.cm-focused': {
      outline: 'none',
    },
    '&:has(.cm-content:focus-visible)': {
      outline: '2px solid var(--focus-ring)',
      outlineOffset: '-2px',
    },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
    },
    '.cm-content': {
      fontFamily: 'var(--font-mono)',
      lineHeight: '1.55',
      padding: 'var(--space-2) 0',
      caretColor: 'var(--brand)',
    },
    '.cm-gutters': {
      backgroundColor: 'var(--code-gutter)',
      color: 'var(--text-2)',
      borderRight: '1px solid var(--border)',
      fontFamily: 'var(--font-mono)',
    },
    '.cm-line': {
      padding: '0 var(--space-2)',
    },
    '.cm-gutterElement': {
      padding: '0 var(--space-2) 0 var(--space-1)',
    },
    '.cm-matchingBracket': {
      backgroundColor: 'var(--link-soft)',
      outline: '1px solid var(--link)',
    },
    '.cm-nonmatchingBracket': {
      backgroundColor: 'var(--bad-soft)',
    },
    '.cm-activeLine': {
      backgroundColor: 'var(--code-active-line)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'var(--code-active-line)',
      color: 'var(--text-1)',
    },
    '.cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'var(--code-selection)',
    },
    '.cm-cursor': {
      borderLeftColor: 'var(--brand)',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--surface-1)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)',
      boxShadow: 'var(--shadow-1)',
    },
    '.cm-tooltip-autocomplete > ul': {
      fontFamily: 'var(--font-mono)',
      maxWidth: 'min(440px, calc(100vw - 24px))',
    },
    '.cm-lintRange-error': {
      backgroundImage: 'none',
      textDecoration: 'underline wavy var(--bad)',
      textUnderlineOffset: '2px',
    },
    '.cm-lintPoint-error::after, .cm-diagnostic-error': {
      borderColor: 'var(--bad)',
    },
    '.cm-lint-marker-error': {
      content: 'normal',
      backgroundColor: 'var(--bad)',
      borderRadius: 'var(--radius-pill)',
      width: '6px',
      height: '6px',
      margin: '7px 2px',
    },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: 'var(--link-soft)',
      color: 'var(--text-1)',
    },
  });
}

function handleMatlabEnter(view: EditorView): boolean {
  const { state } = view;
  const sel = state.selection.main;
  if (!sel.empty) return false;

  const line = state.doc.lineAt(sel.head);
  const before = line.text.slice(0, sel.head - line.from);
  const after = line.text.slice(sel.head - line.from);
  const indentMatch = before.match(/^(\s*)/);
  const baseIndent = indentMatch ? (indentMatch[1] ?? '') : '';

  const blockStartRe = /^\s*(?:for|while|if|switch|function|try)\b/;
  if (blockStartRe.test(before) && after.trim() === '') {
    // Check if end is needed by simple balance heuristic across document
    const fullText = state.doc.toString();
    const opens = (fullText.match(/^\s*(?:for|while|if|switch|function|try)\b/gm) ?? []).length;
    const closes = (fullText.match(/^\s*end\b/gm) ?? []).length;
    const innerIndent = `${baseIndent}    `;
    if (opens > closes) {
      const insert = `\n${innerIndent}\n${baseIndent}end`;
      const cursorPos = sel.head + 1 + innerIndent.length;
      view.dispatch({
        changes: { from: sel.head, to: sel.head, insert },
        selection: { anchor: cursorPos },
      });
      return true;
    }
    const insert = `\n${innerIndent}`;
    view.dispatch({
      changes: { from: sel.head, to: sel.head, insert },
      selection: { anchor: sel.head + insert.length },
    });
    return true;
  }

  return false;
}

export interface MatlabEditorProps {
  value: string;
  onChange: (next: string) => void;
  fontSize?: number;
  readOnly?: boolean;
  runtimeError?: EngineError;
  onCursorChange?: (pos: { line: number; col: number }) => void;
  onRun?: () => void;
  onSubmit?: () => void;
  insertSymbolRef?: React.MutableRefObject<((text: string) => void) | null>;
}

export function MatlabEditor({
  value,
  onChange,
  fontSize = 13.5,
  readOnly = false,
  runtimeError,
  onCursorChange,
  onRun,
  onSubmit,
  insertSymbolRef,
}: MatlabEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompRef = useRef(new Compartment());
  const readOnlyCompRef = useRef(new Compartment());
  const runtimeErrorRef = useRef(runtimeError);

  const callbacksRef = useRef({ onChange, onCursorChange, onRun, onSubmit });
  callbacksRef.current = { onChange, onCursorChange, onRun, onSubmit };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const customKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          callbacksRef.current.onRun?.();
          return true;
        },
      },
      {
        key: 'Mod-Shift-Enter',
        run: () => {
          callbacksRef.current.onSubmit?.();
          return true;
        },
      },
      {
        key: 'Mod-/',
        run: toggleComment,
      },
      {
        key: 'Mod-Shift-f',
        run: (v) => {
          if (v.state.readOnly) return false;
          const formatted = formatMatlabCode(v.state.doc.toString());
          v.dispatch({
            changes: { from: 0, to: v.state.doc.length, insert: formatted },
          });
          return true;
        },
      },
      {
        key: 'Enter',
        run: handleMatlabEnter,
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        EditorView.contentAttributes.of({ 'aria-label': 'Trình soạn thảo MATLAB' }),
        EditorState.phrases.of({
          Completions: 'Gợi ý hoàn thành mã',
          Diagnostics: 'Lỗi trong mã',
          close: 'Đóng',
          'No diagnostics': 'Không phát hiện lỗi',
        }),
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        matlabLanguage,
        syntaxHighlighting(matlabHighlightStyle),
        autocompletion({ override: [matlabCompletions] }),
        matlabHover,
        lintGutter(),
        linter((view) => matlabDiagnostics(view, runtimeErrorRef.current), { delay: 450 }),
        customKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        themeCompRef.current.of(createBaseTheme(fontSize)),
        readOnlyCompRef.current.of(EditorState.readOnly.of(readOnly)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            callbacksRef.current.onChange(update.state.doc.toString());
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            callbacksRef.current.onCursorChange?.({
              line: line.number,
              col: head - line.from + 1,
            });
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    if (insertSymbolRef) {
      insertSymbolRef.current = (text: string) => {
        const sel = view.state.selection.main;
        view.dispatch({
          changes: { from: sel.from, to: sel.to, insert: text },
          selection: { anchor: sel.from + text.length },
        });
        view.focus();
      };
    }

    return () => {
      if (insertSymbolRef) insertSymbolRef.current = null;
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external value changes (e.g. switching file tab, resetting starter, loading draft)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompRef.current.reconfigure(createBaseTheme(fontSize)),
    });
  }, [fontSize]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyCompRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
    });
  }, [readOnly]);

  useEffect(() => {
    runtimeErrorRef.current = runtimeError;
    if (viewRef.current) forceLinting(viewRef.current);
  }, [runtimeError]);

  return <div ref={hostRef} className={styles.host} />;
}
