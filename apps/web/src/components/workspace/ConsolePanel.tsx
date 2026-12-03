import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  BarChart2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Database,
  Keyboard,
  Plus,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type { Figure, RunResult, WorkspaceVar } from '@mlab/engine';
import type { Submission } from '@mlab/schemas';
import { Button, IconButton } from '../Button';
import { EmptyState } from '../Feedback';
import { FigureCard } from './FigureCanvas';
import { CheckList, VerdictBanner } from './GradingView';

export type ConsoleTabId = 'grade' | 'command' | 'figure' | 'workspace' | 'input';

export interface ConsolePanelProps {
  activeTab: ConsoleTabId;
  onTabChange: (tab: ConsoleTabId) => void;
  runResult: RunResult | null;
  commandTranscript: string;
  onExecuteCommand: (cmd: string) => void;
  running: boolean;
  submission: Submission | null;
  submitting: boolean;
  figures: Figure[];
  workspace: WorkspaceVar[];
  showInputTab: boolean;
  inputs: string[];
  onInputsChange: (next: string[]) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  nextSlug: string | null;
  onGoNext?: () => void;
  onOpenSolution?: () => void;
}

function formatMValueFull(v: WorkspaceVar): string {
  const val = v.value;
  if (val.type === 'double') {
    const lines: string[] = [];
    for (let r = 0; r < val.rows; r++) {
      const cells: string[] = [];
      for (let c = 0; c < val.cols; c++) {
        const idx = c * val.rows + r;
        const num = val.data[idx] ?? 0;
        const im = val.imag?.[idx];
        cells.push(im ? `${num}+${im}i` : String(num));
      }
      lines.push(cells.join('\t'));
    }
    return lines.join('\n');
  }
  if (val.type === 'logical') {
    const lines: string[] = [];
    for (let r = 0; r < val.rows; r++) {
      const cells: string[] = [];
      for (let c = 0; c < val.cols; c++) {
        cells.push(val.data[c * val.rows + r] ? '1' : '0');
      }
      lines.push(cells.join('\t'));
    }
    return lines.join('\n');
  }
  if (val.type === 'char') return val.text;
  if (val.type === 'sym' || val.type === 'function_handle') return val.text;
  return JSON.stringify(val, null, 2);
}

export function ConsolePanel({
  activeTab,
  onTabChange,
  runResult,
  commandTranscript,
  onExecuteCommand,
  running,
  submission,
  submitting,
  figures,
  workspace,
  showInputTab,
  inputs,
  onInputsChange,
  collapsed,
  onToggleCollapsed,
  nextSlug,
  onGoNext,
  onOpenSolution,
}: ConsolePanelProps) {
  const [promptValue, setPromptValue] = useState('');
  const [inspectVar, setInspectVar] = useState<WorkspaceVar | null>(null);

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = promptValue.trim();
    if (!cmd || running) return;
    setPromptValue('');
    onExecuteCommand(cmd);
  };

  return (
    <Tabs.Root
      value={activeTab}
      onValueChange={(v) => onTabChange(v as ConsoleTabId)}
      className="pane-surface"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)',
          backgroundColor: 'var(--surface-1)',
          flexShrink: 0,
        }}
      >
        <Tabs.List className="tabs-list" style={{ borderBottom: 'none', flex: 1 }}>
          <Tabs.Trigger value="grade" className="tabs-trigger">
            <CheckSquare size={14} strokeWidth={1.75} />
            Kết quả chấm
          </Tabs.Trigger>
          <Tabs.Trigger value="command" className="tabs-trigger">
            <Terminal size={14} strokeWidth={1.75} />
            Command Window
          </Tabs.Trigger>
          <Tabs.Trigger value="figure" className="tabs-trigger">
            <BarChart2 size={14} strokeWidth={1.75} />
            Figure
            {figures.length > 0 && <span className="tabs-badge">{figures.length}</span>}
          </Tabs.Trigger>
          <Tabs.Trigger value="workspace" className="tabs-trigger">
            <Database size={14} strokeWidth={1.75} />
            Workspace
            {workspace.length > 0 && (
              <span className="tabs-badge">{workspace.length}</span>
            )}
          </Tabs.Trigger>
          {showInputTab && (
            <Tabs.Trigger value="input" className="tabs-trigger">
              <Keyboard size={14} strokeWidth={1.75} />
              Input
            </Tabs.Trigger>
          )}
        </Tabs.List>

        <div style={{ paddingRight: 8 }}>
          <IconButton
            aria-label={collapsed ? 'Mở console' : 'Thu gọn console'}
            tooltip={collapsed ? 'Mở console (Ctrl J)' : 'Thu gọn console (Ctrl J)'}
            size="sm"
            onClick={onToggleCollapsed}
          >
            {collapsed ? (
              <ChevronUp size={16} strokeWidth={1.75} />
            ) : (
              <ChevronDown size={16} strokeWidth={1.75} />
            )}
          </IconButton>
        </div>
      </div>

      {!collapsed && (
        <div className="pane-scroll" style={{ padding: '12px 14px' }}>
          <Tabs.Content value="grade">
            {submitting ? (
              <div style={{ fontSize: 13, color: 'var(--text-2)', padding: 12 }}>
                Đang chấm bài trên máy chủ...
              </div>
            ) : submission?.result ? (
              <div>
                <VerdictBanner
                  result={submission.result}
                  xpAwarded={submission.xpAwarded}
                />
                <CheckList checks={submission.result.checks} />
                {submission.result.verdict === 'accepted' && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginTop: 12,
                    }}
                  >
                    {nextSlug && onGoNext && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={onGoNext}
                        icon={<ArrowRight size={14} strokeWidth={1.75} />}
                      >
                        Bài tiếp theo
                      </Button>
                    )}
                    {onOpenSolution && (
                      <Button variant="secondary" size="sm" onClick={onOpenSolution}>
                        So với lời giải mẫu
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                icon={<CheckSquare size={26} strokeWidth={1.5} />}
                title="Chưa có kết quả chấm"
                description="Nhấn Nộp bài (Ctrl Shift Enter) để chấm với bộ test trên máy chủ."
              />
            )}
          </Tabs.Content>

          <Tabs.Content value="command">
            {runResult?.error && (
              <div className="alert alert-bad" style={{ marginBottom: 10 }}>
                <span className="font-mono" style={{ fontSize: 12.5 }}>
                  {runResult.error.message}
                </span>
              </div>
            )}
            <pre className="console-output">
              {commandTranscript ||
                (running
                  ? 'Đang chạy...'
                  : 'Nhấn Chạy (Ctrl Enter) để thực thi trong trình duyệt.')}
            </pre>
            <form onSubmit={handlePromptSubmit} className="console-prompt-row">
              <span style={{ color: 'var(--link)', fontWeight: 600 }}>&gt;&gt;</span>
              <input
                type="text"
                className="console-prompt-input"
                placeholder="Gõ lệnh MATLAB và nhấn Enter..."
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                disabled={running}
                aria-label="Nhập lệnh Command Window"
              />
            </form>
          </Tabs.Content>

          <Tabs.Content value="figure">
            {figures.length > 0 ? (
              <div>
                {figures.map((fig) => (
                  <FigureCard key={fig.id} figure={fig} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<BarChart2 size={26} strokeWidth={1.5} />}
                title="Chưa có đồ thị nào"
                description="Các lệnh plot, bar, surf, mesh, contour sẽ hiển thị tại đây sau khi Chạy."
              />
            )}
          </Tabs.Content>

          <Tabs.Content value="workspace">
            {workspace.length > 0 ? (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tên biến</th>
                      <th>Kích thước</th>
                      <th>Kiểu</th>
                      <th>Giá trị</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspace.map((v) => (
                      <tr
                        key={v.name}
                        onClick={() => setInspectVar(v)}
                        style={{ cursor: 'pointer' }}
                        title="Nhấn để xem đầy đủ giá trị"
                      >
                        <td className="font-mono" style={{ fontWeight: 600 }}>
                          {v.name}
                        </td>
                        <td className="font-mono tabular-nums">{v.size}</td>
                        <td className="font-mono" style={{ color: 'var(--text-2)' }}>
                          {v.className}
                        </td>
                        <td className="font-mono" style={{ color: 'var(--text-2)' }}>
                          {v.preview}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={<Database size={26} strokeWidth={1.5} />}
                title="Workspace đang trống"
                description="Chạy mã để xem danh sách các biến được tạo ra."
              />
            )}
          </Tabs.Content>

          {showInputTab && (
            <Tabs.Content value="input">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                  Nhập từng giá trị tương ứng cho mỗi lần chương trình gọi{' '}
                  <code className="font-mono">input()</code>.
                </div>
                {inputs.map((val, idx) => (
                  <div
                    key={idx}
                    style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <span
                      className="font-mono tabular-nums"
                      style={{ fontSize: 12, color: 'var(--text-2)', width: 24 }}
                    >
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      className="input font-mono"
                      value={val}
                      placeholder="Ví dụ: 10 hoặc [1 2 3]"
                      onChange={(e) => {
                        const copy = [...inputs];
                        copy[idx] = e.target.value;
                        onInputsChange(copy);
                      }}
                    />
                    <IconButton
                      aria-label={`Xóa giá trị input ${idx + 1}`}
                      size="sm"
                      onClick={() =>
                        onInputsChange(inputs.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </IconButton>
                  </div>
                ))}
                <div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus size={14} strokeWidth={1.75} />}
                    onClick={() => onInputsChange([...inputs, ''])}
                  >
                    Thêm giá trị input
                  </Button>
                </div>
              </div>
            </Tabs.Content>
          )}
        </div>
      )}

      {/* Workspace variable inspector modal */}
      <Dialog.Root
        open={inspectVar !== null}
        onOpenChange={(open) => {
          if (!open) setInspectVar(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content" aria-describedby={undefined}>
            <div className="dialog-header">
              <Dialog.Title className="dialog-title font-mono">
                {inspectVar?.name}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-2)' }}>
                  ({inspectVar?.size} {inspectVar?.className})
                </span>
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            {inspectVar && (
              <pre
                className="console-output"
                style={{
                  maxHeight: 360,
                  overflow: 'auto',
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                }}
              >
                {formatMValueFull(inspectVar)}
              </pre>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Tabs.Root>
  );
}
