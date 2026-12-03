import { ENGINE_VERSION } from '@mlab/engine';
import styles from './Workspace.module.css';

const draftLabels = {
  saved: 'Đã lưu nháp',
  saving: 'Đang lưu nháp...',
  dirty: 'Chưa lưu nháp',
};

export function StatusBar({
  draft,
  cursor,
  durationMs,
}: {
  draft: keyof typeof draftLabels;
  cursor: { line: number; col: number };
  durationMs?: number;
}) {
  const position = `Dòng ${cursor.line}, Cột ${cursor.col}`;
  return (
    <footer className={styles.statusBar}>
      <div className={styles.statusGroup}>
        <span className={styles.draftStatus} data-draft={draft} role="status">
          {draftLabels[draft]}
        </span>
        <span className={styles.statusSeparator} aria-hidden>·</span>
        <span className={styles.cursorFull}>{position}</span>
        <span className={styles.cursorCompact} title={position} aria-label={position}>
          D{cursor.line}:C{cursor.col}
        </span>
      </div>
      <div className={styles.statusGroup}>
        <span>Engine {ENGINE_VERSION}</span>
        {durationMs !== undefined && (
          <>
            <span className={styles.statusSeparator} aria-hidden>·</span>
            <span className={styles.runDuration}>Chạy {Math.round(durationMs)} ms</span>
          </>
        )}
      </div>
    </footer>
  );
}
