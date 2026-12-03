import { focusDialogContent } from './dialogFocus';
import { useRef } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  FileCode2,
  Keyboard,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { MatlabEditor, type MatlabEditorProps } from '../../components/workspace/MatlabEditor';
import { Button, Dialog, IconButton, Tabs } from '../../ui';
import styles from './EditorPane.module.css';
import layout from './Workspace.module.css';

const mobileSymbols = [';', '(', ')', '[', ']', '.', '*', '^', "'", ':', '=', '%'];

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
  ...editor
}: EditorPaneProps) {
  const insertSymbolRef = useRef<((text: string) => void) | null>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  return (
    <Tabs.Root value={file} onValueChange={onFileChange} className={layout.pane}>
      <div className={styles.header}>
        <Tabs.List aria-label="Tệp mã nguồn" className={styles.files}>
          {filenames.map((name) => (
            <Tabs.Trigger value={name} key={name} className={styles.fileTab}>
              <FileCode2 size={14} strokeWidth={1.75} aria-hidden />
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className={styles.toolbar} role="group" aria-label="Công cụ soạn thảo">
          <IconButton
            aria-label="Định dạng mã"
            tooltip="Định dạng mã (Ctrl Shift F)"
            size="sm"
            onClick={onFormat}
          >
            <Sparkles size={16} strokeWidth={1.75} aria-hidden />
          </IconButton>
          <Dialog.Root open={resetConfirm} onOpenChange={onResetConfirmChange}>
            <Dialog.Trigger asChild>
              <IconButton aria-label="Khôi phục mã ban đầu" size="sm">
                <RotateCcw size={16} strokeWidth={1.75} aria-hidden />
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
              <Minimize2 size={16} strokeWidth={1.75} aria-hidden />
            ) : (
              <Maximize2 size={16} strokeWidth={1.75} aria-hidden />
            )}
          </IconButton>

          <Menu.Root>
            <Menu.Trigger asChild>
              <IconButton aria-label="Tùy chọn trình soạn thảo" size="sm" ref={menuRef}>
                <MoreHorizontal size={16} strokeWidth={1.75} aria-hidden />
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
    </Tabs.Root>
  );
}
