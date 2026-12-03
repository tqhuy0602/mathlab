import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface SplitPaneProps {
  direction: 'horizontal' | 'vertical';
  storageKey: string;
  defaultRatio: number;
  minRatio?: number;
  maxRatio?: number;
  first: ReactNode;
  second: ReactNode;
  secondCollapsed?: boolean;
}

function readStoredRatio(key: string, fallback: number, min: number, max: number): number {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = Number(window.localStorage.getItem(key));
    if (Number.isFinite(raw) && raw >= min && raw <= max) return raw;
  } catch {
    // ignore
  }
  return fallback;
}

export function SplitPane({
  direction,
  storageKey,
  defaultRatio,
  minRatio = 0.2,
  maxRatio = 0.8,
  first,
  second,
  secondCollapsed = false,
}: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number>(() =>
    readStoredRatio(storageKey, defaultRatio, minRatio, maxRatio),
  );
  const [dragging, setDragging] = useState(false);

  const persist = useCallback(
    (value: number) => {
      try {
        window.localStorage.setItem(storageKey, value.toFixed(4));
      } catch {
        // ignore
      }
    },
    [storageKey],
  );

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const raw =
        direction === 'horizontal'
          ? (e.clientX - rect.left) / rect.width
          : (e.clientY - rect.top) / rect.height;
      const next = Math.min(maxRatio, Math.max(minRatio, raw));
      setRatio(next);
      persist(next);
    };

    const handleUp = () => {
      setDragging(false);
    };

    document.body.style.userSelect = 'none';
    document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);

    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [dragging, direction, minRatio, maxRatio, persist]);

  const resetRatio = () => {
    setRatio(defaultRatio);
    persist(defaultRatio);
  };

  if (secondCollapsed) {
    return (
      <div
        ref={containerRef}
        className={`split-pane split-pane-${direction}`}
      >
        <div className="split-pane-first" style={{ flex: 1 }}>
          {first}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`split-pane split-pane-${direction}`}
    >
      <div
        className="split-pane-first"
        style={{ flexBasis: `${(ratio * 100).toFixed(2)}%`, flexShrink: 0, flexGrow: 0 }}
      >
        {first}
      </div>
      <div
        role="separator"
        aria-orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
        tabIndex={0}
        title="Kéo để thay đổi kích thước (nhấp đúp để về mặc định)"
        className={`split-divider split-divider-${direction} ${
          dragging ? 'split-divider-dragging' : ''
        }`}
        onMouseDown={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDoubleClick={resetRatio}
        onKeyDown={(e) => {
          const step = 0.04;
          if (
            (direction === 'horizontal' && e.key === 'ArrowLeft') ||
            (direction === 'vertical' && e.key === 'ArrowUp')
          ) {
            e.preventDefault();
            const next = Math.max(minRatio, ratio - step);
            setRatio(next);
            persist(next);
          } else if (
            (direction === 'horizontal' && e.key === 'ArrowRight') ||
            (direction === 'vertical' && e.key === 'ArrowDown')
          ) {
            e.preventDefault();
            const next = Math.min(maxRatio, ratio + step);
            setRatio(next);
            persist(next);
          }
        }}
      />
      <div className="split-pane-second" style={{ flex: 1 }}>
        {second}
      </div>
    </div>
  );
}
