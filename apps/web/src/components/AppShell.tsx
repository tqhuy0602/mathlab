import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  Code2,
  Crown,
  Flame,
  Search,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import { TOPIC_LABELS } from '@mlab/schemas';
import type { ThemePreference } from '@mlab/ui';
import { SESSIONS_QUERY_KEY, useLogout, useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { useThemeStore } from '../stores/themeStore';
import {
  AvatarMenu,
  Badge,
  BrandMark,
  Button,
  Dialog,
  DifficultyBadge,
  EmptyState,
  Field,
  Input,
  Kbd,
  Skeleton,
  StatusIcon,
  Tooltip,
} from '../ui';
import { ThemeMenuButton } from './ThemeToggle';
import { toast } from './ToastProvider';

const practice = { to: '/problems', label: 'Luyện tập', icon: BookOpen };
const exam = { to: '/exam', label: 'Thi thử', icon: Award };
const analytics = { to: '/analytics', label: 'Phân tích', icon: BarChart3 };
const premium = { to: '/premium', label: 'Premium', icon: Crown, isPremiumLink: true };
const profile = { to: '/me', label: 'Hồ sơ', icon: User };
const admin = { to: '/admin/users', label: 'Quản trị', icon: ShieldCheck };

function NavigationLinks({
  isAdmin,
  isPremium,
  mobile = false,
  premiumUpgradeTo,
}: {
  isAdmin: boolean;
  isPremium: boolean;
  mobile?: boolean;
  premiumUpgradeTo?: string;
}) {
  const links: Array<{
    to: string;
    label: string;
    icon: typeof BookOpen;
    isPremiumLink?: boolean;
  }> = mobile
    ? [practice, exam, analytics, premium, profile]
    : [{ ...practice, icon: Code2 }, exam, analytics, premium];
  if (isAdmin && !mobile) links.push(admin);
  return (
    <nav
      className={mobile ? 'mobile-tabbar' : 'top-nav-links'}
      aria-label={mobile ? 'Điều hướng di động' : 'Điều hướng chính'}
    >
      {links.map(({ to, label, icon: Icon, isPremiumLink }) => (
        <NavLink
          key={to}
          to={isPremiumLink && !isPremium ? (premiumUpgradeTo ?? to) : to}
          className={
            mobile
              ? `mobile-tabbar-link${isPremiumLink ? ' mobile-tabbar-premium' : ''}`
              : `top-nav-link${isPremiumLink ? (isPremium ? ' top-nav-premium-active' : ' top-nav-premium') : ''}`
          }
        >
          <Icon size={mobile ? 18 : 16} strokeWidth={1.75} aria-hidden />
          <span>{
            isPremiumLink && !mobile
              ? isPremium
                ? 'PRO'
                : premiumUpgradeTo ? 'Nâng cấp Premium' : label
              : label
          }</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell({
  children,
  mainClassName,
  shellClassName,
  premiumUpgradeTo,
}: {
  children: ReactNode;
  mainClassName?: string;
  shellClassName?: string;
  premiumUpgradeTo?: string;
}) {
  const { data: me } = useMe();
  const isAdmin = me?.role === 'admin';
  const isPremium = Boolean(me?.isPremium);
  const logout = useLogout();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const setWorkspaceOverride = useThemeStore((s) => s.setWorkspaceOverride);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const paletteReturnFocus = useRef<HTMLElement | null>(null);
  const avatarTrigger = useRef<HTMLButtonElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  const {
    data: searchResults,
    isPending: searchPending,
    isError: searchFailed,
    refetch: retrySearch,
  } = useQuery({
    queryKey: ['problems', 'palette', paletteQuery],
    queryFn: () => api.listProblems({ q: paletteQuery || undefined }),
    enabled: paletteOpen,
    staleTime: 30_000,
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      if (event.defaultPrevented || changePwOpen) return;
      event.preventDefault();
      if (event.repeat) return;
      if (!paletteOpen) {
        const active = document.activeElement;
        paletteReturnFocus.current =
          active instanceof HTMLElement && active !== document.body
            ? active
            : searchTrigger.current;
      }
      setPaletteOpen(!paletteOpen);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [changePwOpen, paletteOpen]);

  const handleThemeChange = (next: ThemePreference) => {
    setWorkspaceOverride(null);
    setPreference(next);
  };

  const handleLogout = () => {
    logout.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 8) {
      setPwError('Mật khẩu mới cần ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Xác nhận mật khẩu không khớp.');
      return;
    }
    setPwSubmitting(true);
    try {
      await api.changePassword({ oldPassword, newPassword });
      void queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY });
      toast({
        title: 'Đã đổi mật khẩu',
        description: 'Mọi phiên đăng nhập khác đã được đăng xuất.',
        variant: 'ok',
      });
      setChangePwOpen(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof ApiClientError ? err.message : 'Không thể đổi mật khẩu. Vui lòng thử lại.',
      );
    } finally {
      setPwSubmitting(false);
    }
  };

  return (
    <div className={shellClassName ? `app-shell ${shellClassName}` : 'app-shell'}>
      <a href="#main-content" className="skip-link">
        Chuyển tới nội dung chính
      </a>
      <header className="top-nav">
        <div className="top-nav-inner">
          <div className="top-nav-left">
            <Link to="/problems" className="top-nav-brand">
              <BrandMark aria-hidden />
              <span>MATLAB Lab</span>
            </Link>
            <NavigationLinks isAdmin={isAdmin} isPremium={isPremium} premiumUpgradeTo={premiumUpgradeTo} />
          </div>

          <div className="top-nav-right">
            <Tooltip
              content={
                <>
                  <span>Tìm kiếm bài tập</span> <Kbd>Ctrl K</Kbd>
                </>
              }
            >
              <button
                ref={searchTrigger}
                type="button"
                className="top-nav-search"
                aria-label="Tìm kiếm bài tập"
                aria-keyshortcuts="Control+k Meta+k"
                aria-haspopup="dialog"
                aria-expanded={paletteOpen}
                onClick={() => {
                  paletteReturnFocus.current = searchTrigger.current;
                  setPaletteOpen(true);
                }}
              >
                <Search size={16} strokeWidth={1.75} aria-hidden />
                <span>Tìm kiếm</span>
                <Kbd className="top-nav-shortcut" aria-hidden>
                  Ctrl K
                </Kbd>
              </button>
            </Tooltip>

            {me && (
              <div className="top-nav-stats">
                <span className="top-nav-stat" title="Chuỗi ngày luyện tập">
                  <Flame className="top-nav-flame" size={14} strokeWidth={1.75} aria-hidden />
                  <span className="sr-only">Chuỗi ngày luyện tập: </span>
                  {me.streak}
                </span>
                <span
                  className="top-nav-stat top-nav-xp"
                  title={`Cấp ${me.level} (${me.xp}/${me.nextLevelXp} XP)`}
                >
                  <Zap size={14} strokeWidth={1.75} aria-hidden />
                  {me.xp} XP
                </span>
              </div>
            )}
            <span className="top-nav-theme">
              <ThemeMenuButton />
            </span>
            {me && (
              <AvatarMenu
                username={me.username}
                displayName={me.displayName}
                level={me.level}
                xp={me.xp}
                streak={me.streak}
                preference={preference}
                onThemeChange={handleThemeChange}
                onProfile={() => navigate('/me')}
                onChangePassword={() => setChangePwOpen(true)}
                onAdmin={isAdmin ? () => navigate('/admin/users') : undefined}
                onLogout={handleLogout}
                triggerRef={avatarTrigger}
              />
            )}
          </div>
        </div>
      </header>

      <main
        className={mainClassName ? `main-container ${mainClassName}` : 'main-container'}
        id="main-content"
        tabIndex={-1}
      >
        {children}
      </main>

      <footer className="app-footer">
        <div>MATLAB Lab — Dự án học tập phi lợi nhuận, không liên kết với MathWorks.</div>
      </footer>

      <NavigationLinks isAdmin={isAdmin} isPremium={isPremium} mobile />

      <Dialog.Root open={paletteOpen} onOpenChange={setPaletteOpen}>
        <Dialog.Content
          title="Tìm kiếm nhanh"
          className="command-palette"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchInput.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = paletteReturnFocus.current;
            if (target?.isConnected) target.focus();
          }}
        >
          <Input
            ref={searchInput}
            type="search"
            aria-label="Tìm kiếm bài tập"
            placeholder="Nhập tên bài, số bài hoặc chủ đề..."
            leading={<Search size={16} strokeWidth={1.75} />}
            surface="card"
            value={paletteQuery}
            onChange={(event) => setPaletteQuery(event.target.value)}
          />
          <div className="command-palette-results" aria-busy={searchPending}>
            {searchPending && (
              <div className="command-palette-loading" role="status">
                <span className="sr-only">Đang tải bài tập...</span>
                <Skeleton height={36} />
                <Skeleton height={36} />
                <Skeleton height={36} />
              </div>
            )}
            {searchFailed && (
              <EmptyState
                compact
                icon={<AlertCircle strokeWidth={1.5} />}
                title="Không thể tải kết quả tìm kiếm"
                action={<Button onClick={() => void retrySearch()}>Thử lại</Button>}
              />
            )}
            {!searchFailed && searchResults?.items.length === 0 && (
              <EmptyState
                compact
                illustration="empty-search"
                title="Không tìm thấy bài nào khớp."
                description="Thử nhập số bài hoặc từ khóa ngắn hơn."
              />
            )}
            {!searchFailed &&
              searchResults?.items.slice(0, 12).map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  className="command-palette-result"
                  onClick={() => {
                    setPaletteOpen(false);
                    navigate(`/problems/${item.slug}`);
                  }}
                >
                  <StatusIcon status={item.status} />
                  <span className="command-palette-result-title">
                    <span className="font-mono tabular-nums command-palette-number">
                      {item.number}.
                    </span>{' '}
                    {item.title}
                  </span>
                  <Badge className="command-palette-topic">{TOPIC_LABELS[item.topic]}</Badge>
                  <DifficultyBadge level={item.level} />
                </button>
              ))}
          </div>
        </Dialog.Content>
      </Dialog.Root>

      <Dialog.Root
        open={changePwOpen}
        onOpenChange={(open) => {
          if (pwSubmitting) return;
          setChangePwOpen(open);
          if (!open) {
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPwError(null);
          }
        }}
      >
        <Dialog.Content
          title="Đổi mật khẩu"
          description="Sau khi đổi mật khẩu, mọi phiên đăng nhập trên thiết bị khác sẽ bị thu hồi."
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            passwordInput.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            avatarTrigger.current?.focus();
          }}
        >
          <form onSubmit={handleChangePassword} className="auth-fields">
            {pwError && (
              <div className="ui-alert" data-variant="bad" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>{pwError}</span>
              </div>
            )}
            <Field htmlFor="cp-old" label="Mật khẩu hiện tại">
              <Input
                ref={passwordInput}
                id="cp-old"
                type="password"
                autoComplete="current-password"
                surface="card"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </Field>
            <Field htmlFor="cp-new" label="Mật khẩu mới (ít nhất 8 ký tự)">
              <Input
                id="cp-new"
                type="password"
                autoComplete="new-password"
                surface="card"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                maxLength={256}
                required
              />
            </Field>
            <Field htmlFor="cp-confirm" label="Nhập lại mật khẩu mới">
              <Input
                id="cp-confirm"
                type="password"
                autoComplete="new-password"
                surface="card"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                maxLength={256}
                required
              />
            </Field>
            <Dialog.Footer>
              <Dialog.Close asChild>
                <Button variant="ghost">Hủy</Button>
              </Dialog.Close>
              <Button type="submit" variant="primary" loading={pwSubmitting}>
                Cập nhật mật khẩu
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
