import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router-dom';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Moon,
  MoreHorizontal,
  Play,
  Send,
  Shuffle,
  Square,
  Sun,
  Zap,
} from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { Badge, BrandMark, Button, Dialog, IconButton } from '../../ui';
import { ThemeMenuOptions } from '../../ui/AvatarMenu';
import styles from './Workspace.module.css';

interface TopBarProps {
  hidden: boolean;
  mobile: boolean;
  tabletSwitch?: ReactNode;
  xp?: number;
  prevSlug: string | null;
  nextSlug: string | null;
  running: boolean;
  submitting: boolean;
  onOpenDrawer: () => void;
  onNavigate: (slug: string) => void;
  onRandom: () => void;
  onRun: () => void;
  onStop: () => void;
  onSubmit: () => void;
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
          size={mobile ? 'sm' : 'md'}
          ref={mobile ? mobileMenuRef : undefined}
        >
          <TriggerIcon size={18} strokeWidth={1.75} aria-hidden />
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
  prevSlug,
  nextSlug,
  running,
  submitting,
  onOpenDrawer,
  onNavigate,
  onRandom,
  onRun,
  onStop,
  onSubmit,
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
        <Link to="/problems" className={styles.logo} aria-label="Về ngân hàng bài">
          <BrandMark aria-hidden />
        </Link>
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
            <Dialog.Trigger asChild>
              <Button size="sm" variant="ghost" icon={<List size={16} strokeWidth={1.75} />}>
                Danh sách
              </Button>
            </Dialog.Trigger>
            <div className={styles.navArrows}>
              <IconButton
                aria-label="Bài trước"
                tooltip="Bài trước (Alt ←)"
                size="sm"
                disabled={!prevSlug}
                onClick={previous}
              >
                <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
              </IconButton>
              <IconButton
                aria-label="Bài tiếp theo"
                tooltip="Bài tiếp theo (Alt →)"
                size="sm"
                disabled={!nextSlug}
                onClick={next}
              >
                <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
              </IconButton>
              <IconButton aria-label="Bài ngẫu nhiên" size="sm" onClick={onRandom}>
                <Shuffle size={16} strokeWidth={1.75} aria-hidden />
              </IconButton>
            </div>
            {tabletSwitch}
          </>
        )}
      </div>

      <div className={styles.runActions}>
        <Button
          size="sm"
          variant={running ? 'danger' : 'secondary'}
          icon={
            running ? <Square size={14} strokeWidth={2} /> : <Play size={14} strokeWidth={1.75} />
          }
          onClick={running ? onStop : onRun}
          title={running ? 'Dừng chạy (Esc)' : 'Chạy trong trình duyệt (Ctrl Enter)'}
        >
          {running ? 'Dừng' : 'Chạy'}
        </Button>
        <Button
          size="sm"
          variant="primary"
          loading={submitting}
          icon={<Send size={14} strokeWidth={1.75} />}
          onClick={onSubmit}
          title="Nộp bài chấm trên máy chủ (Ctrl Shift Enter)"
        >
          Nộp bài
        </Button>
      </div>

      {!mobile && (
        <div className={styles.accountGroup}>
          <Button
            size="sm"
            variant="ghost"
            className={styles.timer}
            icon={<Clock size={14} strokeWidth={1.75} />}
            onClick={() => setTimerRunning((v) => !v)}
            onDoubleClick={() => {
              setTimerRunning(false);
              setElapsedSec(0);
            }}
            title="Bấm để bật hoặc tạm dừng, nhấp đúp để đặt lại"
            aria-label={`Đồng hồ bấm giờ ${minutes}:${seconds}`}
            aria-pressed={timerRunning}
          >
            {minutes}:{seconds}
          </Button>
          {xp !== undefined && (
            <Badge variant="brand" className={styles.xp}>
              <Zap size={14} strokeWidth={1.75} aria-hidden /> {xp} XP
            </Badge>
          )}
          <WorkspaceThemeMenu mobileMenuRef={mobileMenuRef} />
        </div>
      )}
    </header>
  );
}
