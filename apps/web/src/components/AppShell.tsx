import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Award,
  BookOpen,
  Check,
  Code2,
  Flame,
  Home,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
  User,
  X,
  Zap,
} from 'lucide-react';
import { TOPIC_LABELS } from '@mlab/schemas';
import type { ThemePreference } from '@mlab/ui';
import { useLogout, useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { useThemeStore } from '../stores/themeStore';
import { ThemeMenuButton } from './ThemeToggle';
import { Button, IconButton } from './Button';
import { DifficultyBadge, StatusIcon } from './ProblemBadges';
import { toast } from './ToastProvider';

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Giao diện Sáng', icon: Sun },
  { value: 'dark', label: 'Giao diện Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();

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

  const { data: searchResults } = useQuery({
    queryKey: ['problems', 'palette', paletteQuery],
    queryFn: () => api.listProblems({ q: paletteQuery || undefined }),
    enabled: paletteOpen,
    staleTime: 30_000,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const initials = (me?.displayName || me?.username || 'U')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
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
        err instanceof ApiClientError
          ? err.message
          : 'Không thể đổi mật khẩu. Vui lòng thử lại.',
      );
    } finally {
      setPwSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <Link to="/problems" className="brand-link">
              <span className="brand-mark" aria-hidden="true">
                <Terminal size={16} strokeWidth={2} />
              </span>
              <span className="brand-text">MATLAB Lab</span>
            </Link>

            <nav className="nav-links" aria-label="Điều hướng chính">
              <NavLink
                to="/problems"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'nav-link-active' : ''}`
                }
              >
                <Code2 size={16} strokeWidth={1.75} />
                Luyện tập
              </NavLink>
              <NavLink
                to="/exam"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'nav-link-active' : ''}`
                }
              >
                <Award size={16} strokeWidth={1.75} />
                Thi thử
              </NavLink>
              {me?.role === 'admin' && (
                <NavLink
                  to="/admin/users"
                  className={({ isActive }) =>
                    `nav-link ${isActive ? 'nav-link-active' : ''}`
                  }
                >
                  <ShieldCheck size={16} strokeWidth={1.75} />
                  Quản trị
                </NavLink>
              )}
            </nav>
          </div>

          <div className="navbar-right">
            {/* Desktop search button */}
            <button
              type="button"
              className="search-trigger navbar-desktop-only"
              onClick={() => setPaletteOpen(true)}
              aria-label="Tìm kiếm bài tập (Ctrl K)"
            >
              <Search size={15} strokeWidth={1.75} />
              <span>Tìm kiếm</span>
              <span className="kbd">Ctrl K</span>
            </button>

            {/* Mobile search icon button */}
            <span className="navbar-mobile-only">
              <IconButton
                aria-label="Tìm kiếm bài tập"
                onClick={() => setPaletteOpen(true)}
              >
                <Search size={18} strokeWidth={1.75} />
              </IconButton>
            </span>

            {me && (
              <div className="navbar-desktop-stats">
                <span className="stat-pill" title="Chuỗi ngày luyện tập">
                  <Flame size={14} strokeWidth={1.75} style={{ color: 'var(--warn)' }} />
                  {me.streak}
                </span>
                <span
                  className="stat-pill stat-pill-brand"
                  title={`Cấp ${me.level} (${me.xp}/${me.nextLevelXp} XP)`}
                >
                  <Zap size={14} strokeWidth={1.75} />
                  {me.xp} XP
                </span>
              </div>
            )}

            <span className="navbar-desktop-only">
              <ThemeMenuButton />
            </span>

            {me && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="avatar-btn"
                    aria-label="Menu tài khoản"
                  >
                    {initials}
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="dropdown-content"
                    align="end"
                    sideOffset={6}
                  >
                    <DropdownMenu.Label className="dropdown-label">
                      <div style={{ color: 'var(--text-1)', fontSize: 13 }}>
                        {me.displayName || me.username}
                      </div>
                      <div style={{ fontWeight: 400 }}>
                        @{me.username} · Cấp {me.level} · {me.xp} XP
                      </div>
                    </DropdownMenu.Label>
                    <DropdownMenu.Separator className="dropdown-separator" />
                    <DropdownMenu.Item
                      className="dropdown-item"
                      onSelect={() => navigate('/me')}
                    >
                      <User size={15} strokeWidth={1.75} />
                      Hồ sơ của tôi
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className="dropdown-item"
                      onSelect={() => setChangePwOpen(true)}
                    >
                      <KeyRound size={15} strokeWidth={1.75} />
                      Đổi mật khẩu
                    </DropdownMenu.Item>
                    {me.role === 'admin' && (
                      <DropdownMenu.Item
                        className="dropdown-item"
                        onSelect={() => navigate('/admin/users')}
                      >
                        <ShieldCheck size={15} strokeWidth={1.75} />
                        Quản lý tài khoản
                      </DropdownMenu.Item>
                    )}
                    <DropdownMenu.Separator className="dropdown-separator" />
                    <DropdownMenu.Label className="dropdown-label">
                      Giao diện
                    </DropdownMenu.Label>
                    {THEME_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const selected = preference === opt.value;
                      return (
                        <DropdownMenu.Item
                          key={opt.value}
                          className="dropdown-item"
                          onSelect={() => {
                            setWorkspaceOverride(null);
                            setPreference(opt.value);
                          }}
                        >
                          <Icon size={15} strokeWidth={1.75} />
                          <span style={{ flex: 1 }}>{opt.label}</span>
                          {selected && <Check size={14} strokeWidth={2} />}
                        </DropdownMenu.Item>
                      );
                    })}
                    <DropdownMenu.Separator className="dropdown-separator" />
                    <DropdownMenu.Item
                      className="dropdown-item dropdown-item-danger"
                      onSelect={handleLogout}
                    >
                      <LogOut size={15} strokeWidth={1.75} />
                      Đăng xuất
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
          </div>
        </div>
      </header>

      <main className="main-container">{children}</main>

      <footer className="app-footer">
        MATLAB Lab — Dự án học tập phi lợi nhuận, không liên kết với MathWorks.
      </footer>

      {/* Mobile bottom tab bar: 4 items per SPEC section 3 */}
      <nav className="mobile-tabbar" aria-label="Điều hướng di động">
        <Link
          to="/problems"
          className={`mobile-tabbar-item ${location.pathname === '/' ? 'active' : ''}`}
        >
          <Home size={18} strokeWidth={1.75} />
          <span>Trang chủ</span>
        </Link>
        <NavLink
          to="/problems"
          className={({ isActive }) =>
            `mobile-tabbar-item ${isActive ? 'active' : ''}`
          }
        >
          <BookOpen size={18} strokeWidth={1.75} />
          <span>Luyện tập</span>
        </NavLink>
        <NavLink
          to="/exam"
          className={({ isActive }) =>
            `mobile-tabbar-item ${isActive ? 'active' : ''}`
          }
        >
          <Award size={18} strokeWidth={1.75} />
          <span>Thi thử</span>
        </NavLink>
        <NavLink
          to="/me"
          className={({ isActive }) =>
            `mobile-tabbar-item ${isActive ? 'active' : ''}`
          }
        >
          <User size={18} strokeWidth={1.75} />
          <span>Hồ sơ</span>
        </NavLink>
      </nav>

      {/* Command Palette (Ctrl+K) */}
      <Dialog.Root open={paletteOpen} onOpenChange={setPaletteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content" aria-describedby={undefined}>
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Tìm kiếm nhanh</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <div className="input-wrap" style={{ marginBottom: 12 }}>
              <span className="input-leading">
                <Search size={15} strokeWidth={1.75} />
              </span>
              <input
                type="text"
                className="input input-with-leading"
                placeholder="Nhập tên bài, số bài hoặc chủ đề..."
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                autoFocus
              />
            </div>
            <div
              style={{
                maxHeight: 320,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {(searchResults?.items ?? []).slice(0, 12).map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  className="dropdown-item"
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                  }}
                  onClick={() => {
                    setPaletteOpen(false);
                    navigate(`/problems/${item.slug}`);
                  }}
                >
                  <StatusIcon status={item.status} />
                  <span style={{ flex: 1, fontWeight: 500, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.number}. {item.title}
                  </span>
                  <span className="badge badge-neutral">{TOPIC_LABELS[item.topic]}</span>
                  <DifficultyBadge level={item.level} />
                </button>
              ))}
              {searchResults && searchResults.items.length === 0 && (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    fontSize: 13,
                    color: 'var(--text-2)',
                  }}
                >
                  Không tìm thấy bài nào khớp.
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Change Password Dialog */}
      <Dialog.Root open={changePwOpen} onOpenChange={setChangePwOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Đổi mật khẩu</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Sau khi đổi mật khẩu, mọi phiên đăng nhập trên thiết bị khác sẽ bị thu hồi.
            </Dialog.Description>
            <form onSubmit={handleChangePassword} className="auth-form">
              {pwError && <div className="alert alert-bad">{pwError}</div>}
              <div className="field">
                <label className="field-label" htmlFor="cp-old">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="cp-old"
                  type="password"
                  className="input"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cp-new">
                  Mật khẩu mới (ít nhất 8 ký tự)
                </label>
                <input
                  id="cp-new"
                  type="password"
                  className="input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cp-confirm">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  id="cp-confirm"
                  type="password"
                  className="input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="dialog-footer">
                <Dialog.Close asChild>
                  <Button variant="ghost">Hủy</Button>
                </Dialog.Close>
                <Button type="submit" variant="primary" loading={pwSubmitting}>
                  Cập nhật mật khẩu
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
