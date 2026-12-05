import { useRef } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  Braces,
  Code2,
  FileCode2,
  Keyboard,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RotateCcw,
} from 'lucide-react';
import { ENGINE_VERSION } from '@mlab/engine';
import { MatlabEditor, type MatlabEditorProps } from '../../components/workspace/MatlabEditor';
import { Button, Dialog, IconButton, Tabs } from '../../ui';
import { focusDialogContent } from './dialogFocus';
import styles from './EditorPane.module.css';
import layout from './Workspace.module.css';

const mobileSymbols = [';', '(', ')', '[', ']', '.', '*', '^', "'", ':', '=', '%'];

const draftLabels = {
  saved: 'Đã lưu',
  saving: 'Đang lưu...',
  dirty: 'Chưa lưu',
};

interface EditorPaneProps extends Pick<
  MatlabEditorProps,
  'value' | 'onChange' | 'onCursorChange' | 'onRun' | 'onSubmit' | 'runtimeError'
> {
  filenames: string[];
  file: string;
  onFileChange: (file: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onFormat: () => void;
  resetConfirm: boolean;
  onResetConfirmChange: (open: boolean) => void;
  onReset: () => void;
  onOpenShortcuts: (trigger: HTMLButtonElement | null) => void;
  draft: keyof typeof draftLabels;
  cursor: { line: number; col: number };
  durationMs?: number;
}

export function EditorPane({
  filenames,
  file,
  onFileChange,
  fontSize,
  onFontSizeChange,
  focusMode,
  onToggleFocusMode,
  onFormat,
  resetConfirm,
  onResetConfirmChange,
  onReset,
  onOpenShortcuts,
  draft,
  cursor,
  durationMs,
  ...editor
}: EditorPaneProps) {
  const insertSymbolRef = useRef<((text: string) => void) | null>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  return (
    <Tabs.Root value={file} onValueChange={onFileChange} className={layout.pane}>
      <div className={styles.cardHeader}>
        <div className={styles.codeLabel}>
          <Code2 size={15} strokeWidth={2.2} className={styles.codeIcon} aria-hidden />
          <span>Code</span>
        </div>
        <span className={styles.headSep} aria-hidden />
        <Tabs.List aria-label="Tệp mã nguồn" className={styles.files}>
          {filenames.map((name) => (
            <Tabs.Trigger value={name} key={name} className={styles.fileTab}>
              <FileCode2 size={13} strokeWidth={1.85} aria-hidden />
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>

      <div className={styles.subToolbar}>
        <div className={styles.langGroup}>
          <span className={styles.langPill}>MATLAB</span>
          <span className={styles.autoTag}>
            <span className={styles.autoDot} aria-hidden />
            Tự động lưu
          </span>
        </div>

        <div className={styles.toolbar} role="group" aria-label="Công cụ soạn thảo">
          <IconButton
            aria-label="Định dạng mã"
            tooltip="Định dạng mã (Ctrl Shift F)"
            size="sm"
            onClick={onFormat}
          >
            <Braces size={15} strokeWidth={1.85} aria-hidden />
          </IconButton>

          <Dialog.Root open={resetConfirm} onOpenChange={onResetConfirmChange}>
            <Dialog.Trigger asChild>
              <IconButton aria-label="Khôi phục mã ban đầu" tooltip="Khôi phục mã ban đầu" size="sm">
                <RotateCcw size={15} strokeWidth={1.85} aria-hidden />
              </IconButton>
            </Dialog.Trigger>
            <Dialog.Content
              onOpenAutoFocus={focusDialogContent}
              title="Khôi phục mã ban đầu?"
              description="Mã bạn đang viết sẽ bị thay bằng khung mã ban đầu của bài tập này."
            >
              <Dialog.Footer>
                <Dialog.Close asChild>
                  <Button variant="ghost">Hủy</Button>
                </Dialog.Close>
                <Button variant="danger" onClick={onReset}>
                  Khôi phục
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>

          <IconButton
            aria-label={focusMode ? 'Thoát chế độ tập trung' : 'Chế độ tập trung'}
            tooltip={focusMode ? 'Thoát chế độ tập trung (F11)' : 'Chế độ tập trung (F11)'}
            aria-pressed={focusMode}
            size="sm"
            onClick={onToggleFocusMode}
          >
            {focusMode ? (
              <Minimize2 size={15} strokeWidth={1.85} aria-hidden />
            ) : (
              <Maximize2 size={15} strokeWidth={1.85} aria-hidden />
            )}
          </IconButton>

          <Menu.Root>
            <Menu.Trigger asChild>
              <IconButton aria-label="Tùy chọn trình soạn thảo" size="sm" ref={menuRef}>
                <MoreHorizontal size={15} strokeWidth={1.85} aria-hidden />
              </IconButton>
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content className="ui-menu" align="end" sideOffset={6}>
                <Menu.Label className="ui-menu-label">Cỡ chữ ({fontSize} px)</Menu.Label>
                <Menu.Item className="ui-menu-item" onSelect={() => onFontSizeChange(fontSize + 1)}>
                  Tăng cỡ chữ
                </Menu.Item>
                <Menu.Item className="ui-menu-item" onSelect={() => onFontSizeChange(fontSize - 1)}>
                  Giảm cỡ chữ
                </Menu.Item>
                <Menu.Separator className="ui-menu-separator" />
                <Menu.Item
                  className="ui-menu-item"
                  onSelect={() => onOpenShortcuts(menuRef.current)}
                >
                  <Keyboard size={14} strokeWidth={1.75} aria-hidden />
                  Phím tắt (?)
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>

      <Tabs.Content value={file} className={styles.editor} tabIndex={-1}>
        <MatlabEditor {...editor} fontSize={fontSize} insertSymbolRef={insertSymbolRef} />
        <div className={styles.symbols} role="group" aria-label="Phím ký hiệu MATLAB">
          {mobileSymbols.map((symbol) => (
            <button
              key={symbol}
              type="button"
              className={styles.symbol}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => insertSymbolRef.current?.(symbol)}
            >
              {symbol}
            </button>
          ))}
        </div>
      </Tabs.Content>

      <div className={styles.editorFooter}>
        <div className={styles.footerLeft}>
          <span className={styles.draftBadge} data-draft={draft} role="status">
            <span className={styles.draftDot} aria-hidden />
            {draftLabels[draft]}
          </span>
          {durationMs !== undefined && (
            <span className={styles.footerMeta}>· Chạy {Math.round(durationMs)} ms</span>
          )}
        </div>
        <div className={styles.footerRight}>
          <span className={styles.engineTag}>Engine {ENGINE_VERSION}</span>
          <span className={styles.engineTag} aria-hidden>
            ·
          </span>
          <span className={styles.cursorPos}>
            Ln {cursor.line}, Col {cursor.col}
          </span>
        </div>
      </div>
    </Tabs.Root>
  );
}
