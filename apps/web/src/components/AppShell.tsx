import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BookOpen,
  Code2,
  Flame,
  KeyRound,
  LogOut,
  Search,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import { TOPIC_LABELS } from '@mlab/schemas';
import { useLogout, useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { ThemeMenuButton } from './ThemeToggle';
import { Button } from './Button';
import { DifficultyBadge, StatusIcon } from './ProblemBadges';
import { toast } from './ToastProvider';

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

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
              <span>MATLAB Lab</span>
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
            <button
              type="button"
              className="search-trigger"
              onClick={() => setPaletteOpen(true)}
              aria-label="Tìm kiếm bài tập (Ctrl K)"
            >
              <Search size={15} strokeWidth={1.75} />
              <span>Tìm kiếm</span>
              <span className="kbd">Ctrl K</span>
            </button>

            {me && (
              <div className="navbar-desktop-stats" style={{ display: 'flex', gap: 6 }}>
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

            <ThemeMenuButton />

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
                        @{me.username} · Cấp {me.level}
                      </div>
                    </DropdownMenu.Label>
                    <DropdownMenu.Separator className="dropdown-separator" />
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

      <nav className="mobile-tabbar" aria-label="Điều hướng di động">
        <NavLink
          to="/problems"
          className={({ isActive }) =>
            `mobile-tabbar-item ${isActive ? 'active' : ''}`
          }
        >
          <BookOpen size={18} strokeWidth={1.75} />
          <span>Luyện tập</span>
        </NavLink>
        {me?.role === 'admin' && (
          <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              `mobile-tabbar-item ${isActive ? 'active' : ''}`
            }
          >
            <ShieldCheck size={18} strokeWidth={1.75} />
            <span>Quản trị</span>
          </NavLink>
        )}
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
                  <span style={{ flex: 1, fontWeight: 500 }}>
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
