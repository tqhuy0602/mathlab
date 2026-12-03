import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Users } from 'lucide-react';
import type { Role } from '@mlab/schemas';
import { api, ApiClientError, type AdminUserData } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { toast } from '../components/ToastProvider';
import { Button, Card, EmptyState, Tabs } from '../ui';
import { AdminAuditLog } from './admin/AdminAuditLog';
import { AdminTableError, AdminTableSkeleton } from './admin/AdminTableState';
import { AdminUserFilters } from './admin/AdminUserFilters';
import {
  CreateUserDialog,
  DeleteUserDialog,
  EditUserDialog,
  TempPasswordDialog,
  type TempCredentials,
} from './admin/AdminUserDialogs';
import { AdminUsersTable } from './admin/AdminUsersTable';
import { CsvImportDialog } from './admin/CsvImportDialog';
import type { UserStatus } from './admin/adminUserDetails';
import styles from './admin/AdminUsersPage.module.css';

interface SelectedUser {
  user: AdminUserData;
  origin: HTMLButtonElement | null;
}

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('users');
  const [q, setQ] = useState('');
  const [cohort, setCohort] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [edit, setEdit] = useState<SelectedUser | null>(null);
  const [deletion, setDeletion] = useState<SelectedUser | null>(null);
  const [tempCred, setTempCred] = useState<TempCredentials | null>(null);
  const createTrigger = useRef<HTMLButtonElement>(null);
  const passwordOrigin = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const {
    data: users,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-users', { q, cohort, roleFilter, statusFilter }],
    queryFn: () =>
      api.adminListUsers({
        q: q || undefined,
        cohort: cohort || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      }),
  });

  const {
    data: auditLogs,
    isLoading: loadingAudit,
    isError: auditError,
    refetch: refetchAudit,
  } = useQuery({
    queryKey: ['admin-audit-log'],
    queryFn: () => api.adminAuditLog(100),
    enabled: activeTab === 'audit',
  });

  const refreshUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
  };

  const showPassword = (credentials: TempCredentials, origin: HTMLButtonElement | null) => {
    passwordOrigin.current = origin;
    setTempCred(credentials);
  };

  const restoreFocus = (event: Event, origin: HTMLButtonElement | null) => {
    event.preventDefault();
    const target =
      origin?.isConnected && origin.getClientRects().length ? origin : createTrigger.current;
    target?.focus();
  };

  const clearFilters = () => {
    setQ('');
    setCohort('');
    setRoleFilter('');
    setStatusFilter('');
    searchRef.current?.focus();
  };

  const handleResetPassword = async (u: AdminUserData, origin: HTMLButtonElement | null) => {
    try {
      const res = await api.adminResetPassword(u.id);
      showPassword({ username: res.user.username, password: res.tempPassword }, origin);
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

  return (
    <AppShell>
      <header className={styles.header}>
        <div>
          <h1>
            Quản lý tài khoản{' '}
            {users && (
              <span className={`font-mono tabular-nums ${styles.count}`}>({users.length})</span>
            )}
          </h1>
          <p>Cấp tài khoản, nhập danh sách lớp bằng CSV và quản lý phiên đăng nhập.</p>
        </div>
        <div className={styles.headerActions}>
          <CsvImportDialog refreshUsers={refreshUsers} />
          <CreateUserDialog
            refreshUsers={refreshUsers}
            onCreated={showPassword}
            triggerRef={createTrigger}
          />
        </div>
      </header>

      <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List variant="underline" className={styles.tabs} aria-label="Quản lý tài khoản">
          <Tabs.Trigger value="users">
            <Users size={16} strokeWidth={1.75} aria-hidden />
            Tài khoản
          </Tabs.Trigger>
          <Tabs.Trigger value="audit">
            <History size={16} strokeWidth={1.75} aria-hidden />
            Nhật ký quản trị
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="users">
          <AdminUserFilters
            q={q}
            searchRef={searchRef}
            cohort={cohort}
            role={roleFilter}
            status={statusFilter}
            onSearch={setQ}
            onCohortChange={setCohort}
            onRoleChange={setRoleFilter}
            onStatusChange={setStatusFilter}
            onClear={clearFilters}
          />
          {isLoading ? (
            <AdminTableSkeleton />
          ) : isError ? (
            <AdminTableError
              title="Không thể tải danh sách tài khoản"
              onRetry={() => void refetch()}
            />
          ) : users?.length ? (
            <AdminUsersTable
              users={users}
              actions={{
                onReset: handleResetPassword,
                onRevoke: handleRevokeSessions,
                onEdit: (user, origin) => setEdit({ user, origin }),
                onLock: handleToggleLock,
                onDelete: (user, origin) => setDeletion({ user, origin }),
              }}
            />
          ) : (
            <Card padding="none">
              <EmptyState
                className={styles.emptyUsers}
                illustration="empty-search"
                title="Không có tài khoản nào khớp bộ lọc"
                description="Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc."
                action={
                  (q || cohort || roleFilter || statusFilter) && (
                    <Button onClick={clearFilters}>Xóa bộ lọc</Button>
                  )
                }
              />
            </Card>
          )}
        </Tabs.Content>

        <Tabs.Content value="audit">
          {loadingAudit ? (
            <AdminTableSkeleton audit />
          ) : auditError ? (
            <AdminTableError
              title="Không thể tải nhật ký quản trị"
              onRetry={() => void refetchAudit()}
            />
          ) : (
            <AdminAuditLog logs={auditLogs} />
          )}
        </Tabs.Content>
      </Tabs.Root>

      <TempPasswordDialog
        credentials={tempCred}
        onClose={() => setTempCred(null)}
        onRestoreFocus={(event) => restoreFocus(event, passwordOrigin.current)}
      />
      {edit && (
        <EditUserDialog
          key={edit.user.id}
          user={edit.user}
          refreshUsers={refreshUsers}
          onClose={() => setEdit((current) => (current === edit ? null : current))}
          onRestoreFocus={(event) => restoreFocus(event, edit.origin)}
        />
      )}
      {deletion && (
        <DeleteUserDialog
          key={deletion.user.id}
          user={deletion.user}
          refreshUsers={refreshUsers}
          onClose={() => setDeletion((current) => (current === deletion ? null : current))}
          onRestoreFocus={(event) => restoreFocus(event, deletion.origin)}
        />
      )}
    </AppShell>
  );
}
