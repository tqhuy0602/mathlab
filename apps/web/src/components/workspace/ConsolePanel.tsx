import { focusDialogContent } from '../../features/workspace/dialogFocus';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Database,
  Keyboard,
  Loader2,
  Plus,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { Figure, RunResult, WorkspaceVar } from '@mlab/engine';
import type { Submission } from '@mlab/schemas';
import {
  Button,
  Card,
  DataTable,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  Skeleton,
  Tabs,
} from '../../ui';
import layout from '../../features/workspace/Workspace.module.css';
import { FigureCard } from './FigureCanvas';
import { CheckList, VerdictBanner } from './GradingView';
import styles from './ConsolePanel.module.css';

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
  collapsible?: boolean;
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

function GradePanel({
  submitting,
  submission,
  nextSlug,
  onGoNext,
  onOpenSolution,
}: Pick<
  ConsolePanelProps,
  'submitting' | 'submission' | 'nextSlug' | 'onGoNext' | 'onOpenSolution'
>) {
  if (submitting) {
    return (
      <Card className={styles.grading}>
        <div role="status" aria-busy="true" className={styles.processing}>
          <Loader2 className="spin" size={16} strokeWidth={1.75} aria-hidden />
          Đang chấm bài trên máy chủ...
        </div>
        <div className={styles.skeletons}>
          <Skeleton height={20} />
          <Skeleton height={20} />
          <Skeleton height={20} />
        </div>
      </Card>
    );
  }
  if (!submission?.result) {
    return (
      <div className={styles.quietEmpty}>
        <p>Nhấn <strong>Nộp bài</strong> để chấm bài với bộ test tự động.</p>
      </div>
    );
  }
  return (
    <div key={submission.id}>
      <VerdictBanner result={submission.result} xpAwarded={submission.xpAwarded} animate />
      <CheckList checks={submission.result.checks} animate />
      {submission.result.verdict === 'accepted' && (
        <div className={styles.gradeActions}>
          {nextSlug && onGoNext && (
            <Button variant="primary" size="sm" onClick={onGoNext}>
              Bài tiếp theo
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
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
  );
}

function WorkspaceVariables({
  variables,
  inspect,
}: {
  variables: WorkspaceVar[];
  inspect: (variable: WorkspaceVar, trigger: HTMLButtonElement | null) => void;
}) {
  if (!variables.length) {
    return (
      <EmptyState
        compact
        illustration="matrix-brackets"
        className={styles.empty}
        title="Workspace đang trống"
        description="Chạy mã để xem danh sách các biến được tạo ra."
      />
    );
  }

  const mobileCards = variables.map((variable) => (
    <Card
      as="button"
      type="button"
      clickable
      padding="sm"
      key={variable.name}
      className={styles.variableCard}
      onClick={(event) => inspect(variable, event.currentTarget)}
    >
      <strong>{variable.name}</strong>
      <span className={styles.variableType}>
        {variable.size} · {variable.className}
      </span>
      <span className={styles.variablePreview}>{variable.preview}</span>
    </Card>
  ));

  return (
    <DataTable
      aria-label="Biến trong Workspace"
      mobileCards={mobileCards}
      className={styles.variables}
    >
      <thead>
        <tr>
          <th scope="col">Tên biến</th>
          <th scope="col">Kích thước</th>
          <th scope="col">Kiểu</th>
          <th scope="col">Giá trị</th>
        </tr>
      </thead>
      <tbody>
        {variables.map((variable) => (
          <tr
            key={variable.name}
            onClick={(event) => inspect(variable, event.currentTarget.querySelector('button'))}
          >
            <td>
              <button type="button" className={styles.variableButton}>
                {variable.name}
              </button>
            </td>
            <td>{variable.size}</td>
            <td>{variable.className}</td>
            <td>{variable.preview}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

function ConsoleInputs({
  inputs,
  onInputsChange,
}: Pick<ConsolePanelProps, 'inputs' | 'onInputsChange'>) {
  return (
    <div className={styles.inputList}>
      <p>
        Nhập từng giá trị tương ứng với mỗi lần chương trình gọi <code>input()</code>.
      </p>
      {inputs.map((value, index) => (
        <div key={index} className={styles.inputRow}>
          <span className={layout.numeric} aria-hidden>
            #{index + 1}
          </span>
          <Input
            className={layout.numeric}
            size="sm"
            aria-label={`Giá trị đầu vào ${index + 1}`}
            value={value}
            placeholder="Ví dụ: 10 hoặc [1 2 3]"
            onChange={(event) => {
              const copy = [...inputs];
              copy[index] = event.target.value;
              onInputsChange(copy);
            }}
          />
          <IconButton
            aria-label={`Xóa giá trị đầu vào ${index + 1}`}
            size="sm"
            onClick={() => onInputsChange(inputs.filter((_, i) => i !== index))}
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden />
          </IconButton>
        </div>
      ))}
      <Button
        size="sm"
        variant="secondary"
        icon={<Plus size={14} strokeWidth={1.75} />}
        onClick={() => onInputsChange([...inputs, ''])}
      >
        Thêm giá trị đầu vào
      </Button>
    </div>
  );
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
  collapsible = true,
  collapsed,
  onToggleCollapsed,
  nextSlug,
  onGoNext,
  onOpenSolution,
}: ConsolePanelProps) {
  const [promptValue, setPromptValue] = useState('');
  const [inspectVar, setInspectVar] = useState<WorkspaceVar | null>(null);
  const inspectTrigger = useRef<HTMLButtonElement | null>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const visibleTab = activeTab === 'input' && !showInputTab ? 'command' : activeTab;
  const runError = runResult?.error;

  useEffect(() => {
    // Keep auto-selected tabs in view even when the strip is narrower than the tab labels.
    const list = tabList.current;
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !selected) return;
    const strip = list.getBoundingClientRect();
    const tab = selected.getBoundingClientRect();
    if (tab.left < strip.left) list.scrollLeft += tab.left - strip.left;
    if (tab.right > strip.right) list.scrollLeft += tab.right - strip.right;
  }, [visibleTab]);

  const handlePromptSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const command = promptValue.trim();
    if (!command || running) return;
    setPromptValue('');
    onExecuteCommand(command);
  };

  return (
    <Tabs.Root
      value={visibleTab}
      onValueChange={(value) => onTabChange(value as ConsoleTabId)}
      className={layout.pane}
    >
      <div className={styles.header}>
        <Tabs.List className={styles.tabs} aria-label="Bảng kết quả" ref={tabList}>
          <Tabs.Trigger value="grade" className={styles.tabBtn}>
            <CheckSquare size={14} strokeWidth={2} className={styles.iconGrade} aria-hidden />
            <span>Kết quả chấm</span>
          </Tabs.Trigger>
          <Tabs.Trigger value="command" className={styles.tabBtn}>
            <Terminal size={14} strokeWidth={2} className={styles.iconCmd} aria-hidden />
            <span>Command Window</span>
          </Tabs.Trigger>
          <Tabs.Trigger value="figure" className={styles.tabBtn}>
            <BarChart2 size={14} strokeWidth={2} className={styles.iconFig} aria-hidden />
            <span>Figure</span>
            {figures.length > 0 && <Tabs.Badge>{figures.length}</Tabs.Badge>}
          </Tabs.Trigger>
          <Tabs.Trigger value="workspace" className={styles.tabBtn}>
            <Database size={14} strokeWidth={2} className={styles.iconWs} aria-hidden />
            <span>Workspace</span>
            {workspace.length > 0 && <Tabs.Badge>{workspace.length}</Tabs.Badge>}
          </Tabs.Trigger>
          {showInputTab && (
            <Tabs.Trigger value="input" className={styles.tabBtn}>
              <Keyboard size={14} strokeWidth={2} className={styles.iconInput} aria-hidden />
              <span>Input</span>
            </Tabs.Trigger>
          )}
        </Tabs.List>
        {collapsible && (
          <IconButton
            aria-label={collapsed ? 'Mở bảng kết quả' : 'Thu gọn bảng kết quả'}
            tooltip={collapsed ? 'Mở bảng kết quả (Ctrl J)' : 'Thu gọn bảng kết quả (Ctrl J)'}
            aria-expanded={!collapsed}
            size="sm"
            onClick={onToggleCollapsed}
          >
            {collapsed ? (
              <ChevronUp size={16} strokeWidth={1.75} aria-hidden />
            ) : (
              <ChevronDown size={16} strokeWidth={1.75} aria-hidden />
            )}
          </IconButton>
        )}
      </div>

      {(!collapsible || !collapsed) && (
        <>
          <Tabs.Content value="grade" className={styles.scroll}>
            <GradePanel
              submitting={submitting}
              submission={submission}
              nextSlug={nextSlug}
              onGoNext={onGoNext}
              onOpenSolution={onOpenSolution}
            />
          </Tabs.Content>

          <Tabs.Content value="command" className={styles.command}>
            <div
              className={styles.transcript}
              tabIndex={0}
              role="region"
              aria-label="Kết quả lệnh MATLAB"
            >
              {!running && runError && (
                <div className={styles.commandError} role="alert">
                  <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                  <span>
                    {runError.pos
                      ? `Dòng ${runError.pos.line}, cột ${runError.pos.col} · ${runError.message.replace(/^Dòng \d+:\s*/i, '')}`
                      : runError.message}
                  </span>
                </div>
              )}
              {commandTranscript && <pre>{commandTranscript}</pre>}
              {running ? (
                <p className={styles.processing} role="status">
                  <span aria-hidden /> Đang chạy...
                </p>
              ) : (
                !runResult &&
                !commandTranscript && (
                  <p className={styles.promptHint}>
                    % Nhấn Chạy (Ctrl Enter) để chạy main.m, hoặc gõ lệnh trực tiếp bên dưới.
                  </p>
                )
              )}
            </div>
            <form onSubmit={handlePromptSubmit} className={styles.prompt}>
              <span aria-hidden>&gt;&gt;</span>
              <input
                type="text"
                placeholder="Gõ lệnh MATLAB và nhấn Enter..."
                value={promptValue}
                onChange={(event) => setPromptValue(event.target.value)}
                disabled={running}
                aria-label="Nhập lệnh Command Window"
                autoComplete="off"
                spellCheck={false}
              />
            </form>
          </Tabs.Content>

          <Tabs.Content value="figure" className={styles.scroll}>
            {figures.length > 0 ? (
              <div className={styles.figures}>
                {figures.map((figure) => (
                  <FigureCard key={figure.id} figure={figure} />
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                illustration="sine-waveform"
                className={styles.emptyFigure}
                title="Chưa có đồ thị nào"
                description="Các lệnh plot, bar, surf, mesh, contour sẽ hiển thị tại đây sau khi Chạy."
              />
            )}
          </Tabs.Content>

          <Tabs.Content value="workspace" className={styles.scroll}>
            <WorkspaceVariables
              variables={workspace}
              inspect={(variable, trigger) => {
                inspectTrigger.current = trigger;
                setInspectVar(variable);
              }}
            />
          </Tabs.Content>

          {showInputTab && (
            <Tabs.Content value="input" className={styles.scroll}>
              <ConsoleInputs inputs={inputs} onInputsChange={onInputsChange} />
            </Tabs.Content>
          )}
        </>
      )}

      <Dialog.Root
        open={inspectVar !== null}
        onOpenChange={(open) => {
          if (!open) setInspectVar(null);
        }}
      >
        <Dialog.Content
          onOpenAutoFocus={focusDialogContent}
          title={
            inspectVar ? <span className={layout.numeric}>{inspectVar.name}</span> : 'Giá trị biến'
          }
          description={inspectVar ? `${inspectVar.size} · ${inspectVar.className}` : undefined}
          onCloseAutoFocus={(event) => {
            if (inspectTrigger.current?.isConnected) {
              event.preventDefault();
              inspectTrigger.current.focus();
            }
          }}
        >
          {inspectVar && (
            <pre className={styles.inspectValue} tabIndex={0}>
              {formatMValueFull(inspectVar)}
            </pre>
          )}
        </Dialog.Content>
      </Dialog.Root>
    </Tabs.Root>
  );
}
