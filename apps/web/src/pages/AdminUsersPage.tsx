import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Check,
  Copy,
  Download,
  Edit3,
  History,
  KeyRound,
  Lock,
  LogOut,
  MoreHorizontal,
  Search,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Role } from '@mlab/schemas';
import {
  api,
  ApiClientError,
  type AdminUserData,
  type ImportPreviewRowData,
} from '../lib/api';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { EmptyState, Skeleton } from '../components/Feedback';
import { toast } from '../components/ToastProvider';

const ROLE_LABELS: Record<Role, string> = {
  student: 'Sinh viên',
  ta: 'Trợ giảng',
  admin: 'Quản trị',
};

const STATUS_LABELS: Record<AdminUserData['status'], string> = {
  active: 'Hoạt động',
  locked: 'Đã khóa',
  deleted: 'Đã xóa',
};

function formatDate(iso: string | null): string {
  if (!iso) return 'Chưa lần nào';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'users' | 'audit'>('users');

  // Filters
  const [q, setQ] = useState('');
  const [cohort, setCohort] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'locked' | 'deleted' | ''>('');

  // Create user dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newCohort, setNewCohort] = useState('');
  const [newRole, setNewRole] = useState<Role>('student');
  const [newExpiresDate, setNewExpiresDate] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // One-time temp password dialog (after create or reset)
  const [tempCred, setTempCred] = useState<{ username: string; password: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  // Edit user dialog
  const [editUser, setEditUser] = useState<AdminUserData | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editCohort, setEditCohort] = useState('');
  const [editRole, setEditRole] = useState<Role>('student');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirm dialog (requires typing username)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserData | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Import CSV dialog
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('username,display_name,cohort,role\n');
  const [previewRows, setPreviewRows] = useState<ImportPreviewRowData[] | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [committedCsv, setCommittedCsv] = useState<string | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users', { q, cohort, roleFilter, statusFilter }],
    queryFn: () =>
      api.adminListUsers({
        q: q || undefined,
        cohort: cohort || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      }),
  });

  const { data: auditLogs, isLoading: loadingAudit } = useQuery({
    queryKey: ['admin-audit-log'],
    queryFn: () => api.adminAuditLog(100),
    enabled: activeTab === 'audit',
  });

  const refreshUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const expiresAt = newExpiresDate
        ? new Date(`${newExpiresDate}T23:59:59.000Z`).toISOString()
        : undefined;
      const res = await api.adminCreateUser({
        username: newUsername.trim(),
        displayName: newDisplayName.trim() || undefined,
        cohort: newCohort.trim() || undefined,
        role: newRole,
        expiresAt,
      });
      setCreateOpen(false);
      setNewUsername('');
      setNewDisplayName('');
      setNewCohort('');
      setNewRole('student');
      setNewExpiresDate('');
      setCopied(false);
      setTempCred({ username: res.user.username, password: res.tempPassword });
      await refreshUsers();
    } catch (err) {
      setCreateError(
        err instanceof ApiClientError ? err.message : 'Không thể tạo tài khoản.',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!tempCred) return;
    try {
      await navigator.clipboard.writeText(tempCred.password);
      setCopied(true);
      toast({ title: 'Đã sao chép mật khẩu tạm', variant: 'ok' });
    } catch {
      toast({ title: 'Không thể sao chép tự động, vui lòng bôi đen để sao chép', variant: 'warn' });
    }
  };

  const handleResetPassword = async (u: AdminUserData) => {
    try {
      const res = await api.adminResetPassword(u.id);
      setCopied(false);
      setTempCred({ username: res.user.username, password: res.tempPassword });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể cấp lại mật khẩu',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    }
  };

  const handleRevokeSessions = async (u: AdminUserData) => {
    try {
      const res = await api.adminRevokeSessions(u.id);
      toast({
        title: `Đã đăng xuất mọi phiên của @${u.username}`,
        description: `Thu hồi ${res.revokedCount} phiên.`,
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Thao tác thất bại',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    }
  };

  const handleToggleLock = async (u: AdminUserData) => {
    const nextStatus = u.status === 'locked' ? 'active' : 'locked';
    try {
      await api.adminUpdateUser(u.id, { status: nextStatus });
      toast({
        title:
          nextStatus === 'locked'
            ? `Đã khóa tài khoản @${u.username}`
            : `Đã mở khóa tài khoản @${u.username}`,
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể cập nhật trạng thái',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    }
  };

  const openEditDialog = (u: AdminUserData) => {
    setEditUser(u);
    setEditDisplayName(u.displayName ?? '');
    setEditCohort(u.cohort ?? '');
    setEditRole(u.role);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSavingEdit(true);
    try {
      await api.adminUpdateUser(editUser.id, {
        displayName: editDisplayName.trim() || null,
        cohort: editCohort.trim() || null,
        role: editRole,
      });
      toast({ title: `Đã cập nhật @${editUser.username}`, variant: 'ok' });
      setEditUser(null);
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể lưu thay đổi',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget || deleteConfirmText.trim().toLowerCase() !== deleteTarget.username) {
      return;
    }
    setDeleting(true);
    try {
      await api.adminDeleteUser(deleteTarget.id);
      toast({ title: `Đã xóa tài khoản @${deleteTarget.username}`, variant: 'ok' });
      setDeleteTarget(null);
      setDeleteConfirmText('');
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể xóa tài khoản',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handlePreviewCsv = async () => {
    setImportError(null);
    setCommittedCsv(null);
    setPreviewing(true);
    try {
      const rows = await api.adminImportPreview(csvText);
      setPreviewRows(rows);
    } catch (err) {
      setImportError(
        err instanceof ApiClientError ? err.message : 'Không thể phân tích CSV.',
      );
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommitCsv = async () => {
    setImportError(null);
    setCommitting(true);
    try {
      const outCsv = await api.adminImportCommit(csvText);
      setCommittedCsv(outCsv);
      downloadTextFile('users-temp-passwords.csv', outCsv);
      toast({
        title: 'Đã nhập danh sách tài khoản',
        description: 'File CSV mật khẩu tạm đã được tải về.',
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      setImportError(
        err instanceof ApiClientError ? err.message : 'Không thể nhập tài khoản.',
      );
    } finally {
      setCommitting(false);
    }
  };

  const validImportCount = previewRows
    ? previewRows.filter((r) => r.error === null).length
    : 0;

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Quản lý tài khoản{' '}
            {users && (
              <span
                className="font-mono tabular-nums"
                style={{ fontSize: 18, color: 'var(--text-2)', fontWeight: 500 }}
              >
                ({users.length})
              </span>
            )}
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--text-2)' }}>
            Cấp tài khoản, nhập danh sách lớp bằng CSV và quản lý phiên đăng nhập.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            variant="secondary"
            icon={<Upload size={15} strokeWidth={1.75} />}
            onClick={() => {
              setImportOpen(true);
              setPreviewRows(null);
              setImportError(null);
              setCommittedCsv(null);
            }}
          >
            Nhập CSV
          </Button>
          <Button
            variant="primary"
            icon={<UserPlus size={15} strokeWidth={1.75} />}
            onClick={() => {
              setCreateOpen(true);
              setCreateError(null);
            }}
          >
            Cấp tài khoản
          </Button>
        </div>
      </div>

      <Tabs.Root
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'users' | 'audit')}
      >
        <Tabs.List className="tabs-list" style={{ marginBottom: 16, borderRadius: 'var(--radius-sm)' }}>
          <Tabs.Trigger value="users" className="tabs-trigger">
            <Users size={15} strokeWidth={1.75} />
            Tài khoản
          </Tabs.Trigger>
          <Tabs.Trigger value="audit" className="tabs-trigger">
            <History size={15} strokeWidth={1.75} />
            Nhật ký quản trị
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="users">
          {/* Filter bar */}
          <div className="filter-bar">
            <div className="input-wrap filter-search">
              <span className="input-leading">
                <Search size={15} strokeWidth={1.75} />
              </span>
              <input
                type="search"
                className="input input-with-leading"
                placeholder="Tìm tên đăng nhập hoặc tên hiển thị..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Tìm tài khoản"
              />
            </div>
            <input
              type="text"
              className="input filter-select"
              placeholder="Lớp (vd. MTH-01)"
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
              aria-label="Lọc theo lớp"
            />
            <select
              className="select filter-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as Role | '')}
              aria-label="Lọc theo vai trò"
            >
              <option value="">Vai trò: Tất cả</option>
              <option value="student">Sinh viên</option>
              <option value="ta">Trợ giảng</option>
              <option value="admin">Quản trị</option>
            </select>
            <select
              className="select filter-select"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'active' | 'locked' | 'deleted' | '',
                )
              }
              aria-label="Lọc theo trạng thái"
            >
              <option value="">Trạng thái: Tất cả</option>
              <option value="active">Hoạt động</option>
              <option value="locked">Đã khóa</option>
              <option value="deleted">Đã xóa</option>
            </select>
          </div>

          {isLoading ? (
            <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} height={24} />
              ))}
            </div>
          ) : !users || users.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<Users size={28} strokeWidth={1.5} />}
                title="Không có tài khoản nào khớp bộ lọc"
              />
            </div>
          ) : (
            <div className="panel data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên đăng nhập</th>
                    <th>Tên hiển thị</th>
                    <th>Lớp</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th>Đăng nhập gần nhất</th>
                    <th style={{ width: 52 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const statusCls =
                      u.status === 'active'
                        ? 'badge-ok'
                        : u.status === 'locked'
                          ? 'badge-warn'
                          : 'badge-bad';
                    return (
                      <tr key={u.id}>
                        <td className="font-mono" style={{ fontWeight: 600 }}>
                          {u.username}
                          {u.mustChangePassword && (
                            <span
                              className="badge badge-brand"
                              style={{ marginLeft: 6 }}
                              title="Đang dùng mật khẩu tạm"
                            >
                              MK tạm
                            </span>
                          )}
                        </td>
                        <td>{u.displayName || '—'}</td>
                        <td>{u.cohort || '—'}</td>
                        <td>
                          <span className="badge badge-neutral">
                            {ROLE_LABELS[u.role]}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${statusCls}`}>
                            {STATUS_LABELS[u.status]}
                          </span>
                        </td>
                        <td className="font-mono tabular-nums" style={{ color: 'var(--text-2)', fontSize: 12 }}>
                          {formatDate(u.lastLoginAt)}
                        </td>
                        <td>
                          {u.status !== 'deleted' && (
                            <DropdownMenu.Root>
                              <DropdownMenu.Trigger asChild>
                                <button
                                  type="button"
                                  className="icon-btn icon-btn-sm"
                                  aria-label={`Thao tác với ${u.username}`}
                                >
                                  <MoreHorizontal size={16} strokeWidth={1.75} />
                                </button>
                              </DropdownMenu.Trigger>
                              <DropdownMenu.Portal>
                                <DropdownMenu.Content
                                  className="dropdown-content"
                                  align="end"
                                  sideOffset={6}
                                >
                                  <DropdownMenu.Item
                                    className="dropdown-item"
                                    onSelect={() => handleResetPassword(u)}
                                  >
                                    <KeyRound size={15} strokeWidth={1.75} />
                                    Cấp lại mật khẩu tạm
                                  </DropdownMenu.Item>
                                  <DropdownMenu.Item
                                    className="dropdown-item"
                                    onSelect={() => handleRevokeSessions(u)}
                                  >
                                    <LogOut size={15} strokeWidth={1.75} />
                                    Đăng xuất mọi phiên
                                  </DropdownMenu.Item>
                                  <DropdownMenu.Item
                                    className="dropdown-item"
                                    onSelect={() => openEditDialog(u)}
                                  >
                                    <Edit3 size={15} strokeWidth={1.75} />
                                    Sửa thông tin / vai trò
                                  </DropdownMenu.Item>
                                  <DropdownMenu.Item
                                    className="dropdown-item"
                                    onSelect={() => handleToggleLock(u)}
                                  >
                                    {u.status === 'locked' ? (
                                      <>
                                        <Unlock size={15} strokeWidth={1.75} />
                                        Mở khóa tài khoản
                                      </>
                                    ) : (
                                      <>
                                        <Lock size={15} strokeWidth={1.75} />
                                        Khóa tài khoản
                                      </>
                                    )}
                                  </DropdownMenu.Item>
                                  <DropdownMenu.Separator className="dropdown-separator" />
                                  <DropdownMenu.Item
                                    className="dropdown-item dropdown-item-danger"
                                    onSelect={() => {
                                      setDeleteTarget(u);
                                      setDeleteConfirmText('');
                                    }}
                                  >
                                    <Trash2 size={15} strokeWidth={1.75} />
                                    Xóa tài khoản
                                  </DropdownMenu.Item>
                                </DropdownMenu.Content>
                              </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="audit">
          {loadingAudit ? (
            <div className="panel" style={{ padding: 14 }}>
              <Skeleton height={160} />
            </div>
          ) : !auditLogs || auditLogs.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<History size={28} strokeWidth={1.5} />}
                title="Chưa có nhật ký quản trị"
              />
            </div>
          ) : (
            <div className="panel data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Hành động</th>
                    <th>Đối tượng</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="font-mono tabular-nums" style={{ fontSize: 12, color: 'var(--text-2)' }}>
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="font-mono">{log.actorUsername ?? '—'}</td>
                      <td>
                        <span className="badge badge-neutral font-mono">{log.action}</span>
                      </td>
                      <td className="font-mono">{log.targetUsername ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tabs.Content>
      </Tabs.Root>

      {/* Create User Dialog */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Cấp tài khoản mới</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Hệ thống sẽ sinh mật khẩu tạm 10 ký tự hiển thị một lần duy nhất. Người dùng bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.
            </Dialog.Description>
            <form onSubmit={handleCreateUser} className="auth-form">
              {createError && <div className="alert alert-bad">{createError}</div>}
              <div className="field">
                <label className="field-label" htmlFor="cu-user">
                  Tên đăng nhập *
                </label>
                <input
                  id="cu-user"
                  type="text"
                  className="input font-mono"
                  placeholder="25125101"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cu-name">
                  Tên hiển thị
                </label>
                <input
                  id="cu-name"
                  type="text"
                  className="input"
                  placeholder="Nguyễn Văn A"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="field-label" htmlFor="cu-cohort">
                    Lớp
                  </label>
                  <input
                    id="cu-cohort"
                    type="text"
                    className="input"
                    placeholder="MTH-01"
                    value={newCohort}
                    onChange={(e) => setNewCohort(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="cu-role">
                    Vai trò
                  </label>
                  <select
                    id="cu-role"
                    className="select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as Role)}
                  >
                    <option value="student">Sinh viên</option>
                    <option value="ta">Trợ giảng</option>
                    <option value="admin">Quản trị</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cu-exp">
                  Ngày hết hạn (tùy chọn)
                </label>
                <input
                  id="cu-exp"
                  type="date"
                  className="input"
                  value={newExpiresDate}
                  onChange={(e) => setNewExpiresDate(e.target.value)}
                />
              </div>
              <div className="dialog-footer">
                <Dialog.Close asChild>
                  <Button variant="ghost">Hủy</Button>
                </Dialog.Close>
                <Button type="submit" variant="primary" loading={creating}>
                  Tạo tài khoản
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* One-time Temp Password Dialog */}
      <Dialog.Root
        open={tempCred !== null}
        onOpenChange={(open) => {
          if (!open) setTempCred(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Mật khẩu tạm (hiển thị một lần)</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Hãy sao chép và gửi cho tài khoản{' '}
              <strong className="font-mono">@{tempCred?.username}</strong>. Mật khẩu tạm có hiệu lực 7 ngày và sẽ không xem lại được sau khi đóng hộp thoại này.
            </Dialog.Description>
            {tempCred && (
              <div className="temp-password-box">
                <span>{tempCred.password}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={
                    copied ? (
                      <Check size={14} strokeWidth={2} />
                    ) : (
                      <Copy size={14} strokeWidth={1.75} />
                    )
                  }
                  onClick={() => void handleCopyPassword()}
                >
                  {copied ? 'Đã sao chép' : 'Sao chép'}
                </Button>
              </div>
            )}
            <div className="dialog-footer">
              <Dialog.Close asChild>
                <Button variant="primary">Đã lưu lại, đóng</Button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Edit User Dialog */}
      <Dialog.Root
        open={editUser !== null}
        onOpenChange={(open) => {
          if (!open) setEditUser(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">
                Sửa tài khoản @{editUser?.username}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleSaveEdit} className="auth-form">
              <div className="field">
                <label className="field-label" htmlFor="eu-name">
                  Tên hiển thị
                </label>
                <input
                  id="eu-name"
                  type="text"
                  className="input"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="eu-cohort">
                  Lớp
                </label>
                <input
                  id="eu-cohort"
                  type="text"
                  className="input"
                  value={editCohort}
                  onChange={(e) => setEditCohort(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="eu-role">
                  Vai trò
                </label>
                <select
                  id="eu-role"
                  className="select"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as Role)}
                >
                  <option value="student">Sinh viên</option>
                  <option value="ta">Trợ giảng</option>
                  <option value="admin">Quản trị</option>
                </select>
              </div>
              <div className="dialog-footer">
                <Dialog.Close asChild>
                  <Button variant="ghost">Hủy</Button>
                </Dialog.Close>
                <Button type="submit" variant="primary" loading={savingEdit}>
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Delete User Confirmation */}
      <Dialog.Root
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Xóa tài khoản?</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Nhập lại tên đăng nhập{' '}
              <strong className="font-mono">{deleteTarget?.username}</strong> để xác nhận xóa mềm tài khoản này.
            </Dialog.Description>
            <form onSubmit={handleDeleteUser} className="auth-form">
              <input
                type="text"
                className="input font-mono"
                placeholder={deleteTarget?.username}
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                autoFocus
              />
              <div className="dialog-footer">
                <Dialog.Close asChild>
                  <Button variant="ghost">Hủy</Button>
                </Dialog.Close>
                <Button
                  type="submit"
                  variant="danger"
                  loading={deleting}
                  disabled={
                    deleteConfirmText.trim().toLowerCase() !== deleteTarget?.username
                  }
                >
                  Xóa tài khoản
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Import CSV Dialog */}
      <Dialog.Root open={importOpen} onOpenChange={setImportOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content dialog-content-lg">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Nhập danh sách tài khoản (CSV)</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Định dạng cột: <code className="font-mono">username,display_name,cohort,role</code> (role mặc định là student).
            </Dialog.Description>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {importError && <div className="alert alert-bad">{importError}</div>}

              <div>
                <input
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const text = await file.text();
                      setCsvText(text);
                      setPreviewRows(null);
                      setCommittedCsv(null);
                    }
                  }}
                />
              </div>

              <textarea
                className="textarea font-mono"
                rows={6}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setPreviewRows(null);
                  setCommittedCsv(null);
                }}
              />

              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  variant="secondary"
                  loading={previewing}
                  onClick={() => void handlePreviewCsv()}
                >
                  Xem trước & kiểm tra
                </Button>
                {previewRows && validImportCount > 0 && !committedCsv && (
                  <Button
                    variant="primary"
                    loading={committing}
                    onClick={() => void handleCommitCsv()}
                  >
                    Tạo {validImportCount} tài khoản hợp lệ
                  </Button>
                )}
                {committedCsv && (
                  <Button
                    variant="primary"
                    icon={<Download size={15} strokeWidth={1.75} />}
                    onClick={() =>
                      downloadTextFile('users-temp-passwords.csv', committedCsv)
                    }
                  >
                    Tải lại CSV mật khẩu tạm
                  </Button>
                )}
              </div>

              {previewRows && (
                <div
                  className="data-table-wrap panel"
                  style={{ maxHeight: 260, overflowY: 'auto' }}
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Dòng</th>
                        <th>Tên ĐN</th>
                        <th>Tên hiển thị</th>
                        <th>Lớp</th>
                        <th>Vai trò</th>
                        <th>Kiểm tra</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row) => (
                        <tr key={`${row.line}-${row.username}`}>
                          <td className="font-mono tabular-nums">{row.line}</td>
                          <td className="font-mono">{row.username || '—'}</td>
                          <td>{row.displayName || '—'}</td>
                          <td>{row.cohort || '—'}</td>
                          <td>{ROLE_LABELS[row.role]}</td>
                          <td>
                            {row.error ? (
                              <span style={{ color: 'var(--bad)', fontSize: 12 }}>
                                {row.error}
                              </span>
                            ) : (
                              <span className="badge badge-ok">Hợp lệ</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="dialog-footer">
              <Dialog.Close asChild>
                <Button variant="ghost">Đóng</Button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AppShell>
  );
}
