import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router-dom';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Crown,
  List,
  Loader2,
  Moon,
  MoreHorizontal,
  Play,
  Shuffle,
  Sparkles,
  Square,
  Sun,
  Zap,
} from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { BrandMark, Dialog, IconButton, Tooltip } from '../../ui';
import { ThemeMenuOptions } from '../../ui/AvatarMenu';
import styles from './Workspace.module.css';

interface TopBarProps {
  hidden: boolean;
  mobile: boolean;
  tabletSwitch?: ReactNode;
  xp?: number;
  isPremium?: boolean;
  aiActive?: boolean;
  prevSlug: string | null;
  nextSlug: string | null;
  running: boolean;
  submitting: boolean;
  submitDisabled?: boolean;
  onOpenDrawer: () => void;
  onNavigate: (slug: string) => void;
  onRandom: () => void;
  onRun: () => void;
  onStop: () => void;
  onSubmit: () => void;
  onToggleAi?: () => void;
  mobileMenuRef: Ref<HTMLButtonElement>;
}

function WorkspaceThemeMenu({
  navigation,
  mobileMenuRef,
}: {
  navigation?: ReactNode;
  mobileMenuRef: Ref<HTMLButtonElement>;
}) {
  const { preference, resolved, workspaceOverride, setPreference, setWorkspaceOverride } =
    useThemeStore();
  const label = workspaceOverride
    ? 'Giao diện: Tối (mặc định không gian làm bài)'
    : 'Chuyển giao diện sáng tối';
  const ThemeIcon = (workspaceOverride ?? resolved) === 'dark' ? Moon : Sun;
  const mobile = navigation !== undefined;
  const TriggerIcon = mobile ? MoreHorizontal : ThemeIcon;

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton
          aria-label={mobile ? 'Menu điều hướng bài tập' : label}
          size="sm"
          ref={mobile ? mobileMenuRef : undefined}
        >
          <TriggerIcon size={17} strokeWidth={1.75} aria-hidden />
        </IconButton>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="ui-menu" align={mobile ? 'start' : 'end'} sideOffset={6}>
          {navigation}
          {mobile && <Menu.Separator className="ui-menu-separator" />}
          <Menu.Label className="ui-menu-label">Giao diện</Menu.Label>
          {workspaceOverride && (
            <Menu.Label className={styles.themeNotice}>
              Không gian làm bài mặc định Tối. Chọn bên dưới để đổi.
            </Menu.Label>
          )}
          <ThemeMenuOptions
            preference={workspaceOverride ?? preference}
            onThemeChange={(value) => {
              setWorkspaceOverride(null);
              setPreference(value);
            }}
          />
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function TopBar({
  hidden,
  mobile,
  tabletSwitch,
  xp,
  isPremium = false,
  aiActive = false,
  prevSlug,
  nextSlug,
  running,
  submitting,
  submitDisabled = false,
  onOpenDrawer,
  onNavigate,
  onRandom,
  onRun,
  onStop,
  onSubmit,
  onToggleAi,
  mobileMenuRef,
}: TopBarProps) {
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  if (hidden) return null;

  const previous = () => prevSlug && onNavigate(prevSlug);
  const next = () => nextSlug && onNavigate(nextSlug);
  const minutes = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const seconds = String(elapsedSec % 60).padStart(2, '0');

  return (
    <header className={styles.topBar}>
      <div className={styles.navGroup}>
        <Tooltip content="Về ngân hàng bài">
          <Link to="/problems" className={styles.logo} aria-label="Về ngân hàng bài">
            <BrandMark aria-hidden />
          </Link>
        </Tooltip>

        {mobile ? (
          <WorkspaceThemeMenu
            mobileMenuRef={mobileMenuRef}
            navigation={
              <>
                <Menu.Item className="ui-menu-item" onSelect={onOpenDrawer}>
                  <List size={16} strokeWidth={1.75} aria-hidden />
                  Danh sách bài
                </Menu.Item>
                <Menu.Item className="ui-menu-item" disabled={!prevSlug} onSelect={previous}>
                  <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
                  Bài trước
                </Menu.Item>
                <Menu.Item className="ui-menu-item" disabled={!nextSlug} onSelect={next}>
                  <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
                  Bài tiếp theo
                </Menu.Item>
                <Menu.Item className="ui-menu-item" onSelect={onRandom}>
                  <Shuffle size={16} strokeWidth={1.75} aria-hidden />
                  Bài ngẫu nhiên
                </Menu.Item>
              </>
            }
          />
        ) : (
          <>
            <span className={styles.navDivider} aria-hidden />
            <Dialog.Trigger asChild>
              <button type="button" className={styles.listBtn}>
                <List size={15} strokeWidth={1.9} aria-hidden />
                <span>Danh sách bài</span>
              </button>
            </Dialog.Trigger>
            <div className={styles.navArrows}>
              <Tooltip content="Bài trước (Alt ←)">
                <button
                  type="button"
                  className={styles.navIconBtn}
                  aria-label="Bài trước"
                  disabled={!prevSlug}
                  onClick={previous}
                >
                  <ChevronLeft size={16} strokeWidth={1.9} aria-hidden />
                </button>
              </Tooltip>
              <Tooltip content="Bài tiếp theo (Alt →)">
                <button
                  type="button"
                  className={styles.navIconBtn}
                  aria-label="Bài tiếp theo"
                  disabled={!nextSlug}
                  onClick={next}
                >
                  <ChevronRight size={16} strokeWidth={1.9} aria-hidden />
                </button>
              </Tooltip>
              <Tooltip content="Bài ngẫu nhiên">
                <button
                  type="button"
                  className={styles.navIconBtn}
                  aria-label="Bài ngẫu nhiên"
                  onClick={onRandom}
                >
                  <Shuffle size={15} strokeWidth={1.9} aria-hidden />
                </button>
              </Tooltip>
            </div>
            {tabletSwitch}
          </>
        )}
      </div>

      <div className={styles.runCluster}>
        <div className={styles.actionPill}>
          <Tooltip content={running ? 'Dừng chạy (Esc)' : 'Chạy trong trình duyệt (Ctrl Enter)'}>
            <button
              type="button"
              className={styles.runBtn}
              data-running={running}
              onClick={running ? onStop : onRun}
            >
              {running ? (
                <Square size={13} fill="currentColor" strokeWidth={2} aria-hidden />
              ) : (
                <Play size={14} fill="currentColor" strokeWidth={1.75} aria-hidden />
              )}
              <span>{running ? 'Dừng' : 'Chạy'}</span>
            </button>
          </Tooltip>
          <span className={styles.actionSep} aria-hidden />
          <Tooltip content="Nộp bài chấm trên máy chủ (Ctrl Shift Enter)">
            <button
              type="button"
              className={styles.submitBtn}
              disabled={submitting || submitDisabled}
              onClick={onSubmit}
            >
              {submitting ? (
                <Loader2 size={15} className="spin" strokeWidth={2} aria-hidden />
              ) : (
                <CloudUpload size={15} strokeWidth={2} aria-hidden />
              )}
              <span>{submitting ? 'Đang chấm...' : 'Nộp bài'}</span>
            </button>
          </Tooltip>
        </div>

        {onToggleAi && (
          <Tooltip content="Mở trợ lý AI Tutor MATLAB">
            <button
              type="button"
              className={styles.aiQuickBtn}
              aria-label="Mở AI Tutor"
              aria-pressed={aiActive}
              onClick={onToggleAi}
            >
              <Sparkles size={15} strokeWidth={2} aria-hidden />
            </button>
          </Tooltip>
        )}
      </div>

      {!mobile && (
        <div className={styles.accountGroup}>
          <Tooltip content="Bấm để bật/tạm dừng, nhấp đúp để đặt lại">
            <button
              type="button"
              className={styles.timerBtn}
              onClick={() => setTimerRunning((v) => !v)}
              onDoubleClick={() => {
                setTimerRunning(false);
                setElapsedSec(0);
              }}
              aria-label={`Đồng hồ bấm giờ ${minutes}:${seconds}`}
              aria-pressed={timerRunning}
            >
              <Clock size={13} strokeWidth={1.9} aria-hidden />
              <span>
                {minutes}:{seconds}
              </span>
            </button>
          </Tooltip>
          {xp !== undefined && (
            <span className={styles.xpPill} title="Tổng điểm kinh nghiệm">
              <Zap size={13} strokeWidth={2} aria-hidden />
              {xp} XP
            </span>
          )}
          <WorkspaceThemeMenu mobileMenuRef={mobileMenuRef} />
          <Link to="/premium" className={styles.premiumTopLink}>
            <Crown size={13} strokeWidth={2.1} aria-hidden />
            <span>{isPremium ? 'PRO' : 'Premium'}</span>
          </Link>
        </div>
      )}
    </header>
  );
}
