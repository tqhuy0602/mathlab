import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Crown, History, KeyRound, UserCheck, Users } from 'lucide-react';
import type {
  AdminPasswordResetRequest,
  AdminPremiumRequest,
  AdminRegistrationRequest,
  Role,
} from '@mlab/schemas';
import { api, ApiClientError, type AdminUserData } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { toast } from '../components/ToastProvider';
import { Badge, Button, Card, EmptyState, Tabs } from '../ui';
import { AdminAuditLog } from './admin/AdminAuditLog';
import {
  AdminPasswordResetsTab,
  AdminPremiumRequestsTab,
  AdminRegistrationsTab,
} from './admin/AdminRequestsTab';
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
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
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

  const {
    data: registrations,
    isLoading: loadingRegistrations,
    isError: registrationsError,
    refetch: refetchRegistrations,
  } = useQuery({
    queryKey: ['admin-registrations'],
    queryFn: () => api.adminListRegistrations(),
    refetchInterval: 15000,
  });

  const {
    data: passwordResets,
    isLoading: loadingPasswordResets,
    isError: passwordResetsError,
    refetch: refetchPasswordResets,
  } = useQuery({
    queryKey: ['admin-password-resets'],
    queryFn: () => api.adminListPasswordResets(),
    refetchInterval: 15000,
  });

  const {
    data: premiumRequests,
    isLoading: loadingPremiumRequests,
    isError: premiumRequestsError,
    refetch: refetchPremiumRequests,
  } = useQuery({
    queryKey: ['admin-premium-requests'],
    queryFn: () => api.adminListPremiumRequests(),
    refetchInterval: 15000,
  });

  const pendingRegCount = (registrations ?? []).filter((r) => r.status === 'pending').length;
  const pendingResetCount = (passwordResets ?? []).filter((r) => r.status === 'pending').length;
  const pendingPremiumCount = (premiumRequests ?? []).filter((r) => r.status === 'pending').length;

  const refreshUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-audit-log'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-password-resets'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-premium-requests'] });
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

  const handleTogglePremium = async (u: AdminUserData) => {
    const nextPlan = u.plan === 'premium' ? 'free' : 'premium';
    try {
      await api.adminUpdateUser(u.id, { plan: nextPlan });
      toast({
        title:
          nextPlan === 'premium'
            ? `Đã cấp gói Premium cho @${u.username}`
            : `Đã hủy gói Premium của @${u.username}`,
        variant: 'ok',
      });
      await refreshUsers();
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      toast({
        title: 'Không thể cập nhật gói Premium',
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

  const handleApproveRegistration = async (
    req: AdminRegistrationRequest,
    origin: HTMLButtonElement | null,
  ) => {
    setBusyRequestId(req.id);
    try {
      const res = await api.adminApproveRegistration(req.id);
      showPassword({ username: res.user.username, password: res.tempPassword }, origin);
      toast({
        title: `Đã duyệt đăng ký @${res.user.username}`,
        description: 'Mật khẩu đã được tạo và tự động trả về cho người đăng ký.',
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể duyệt đăng ký',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRejectRegistration = async (req: AdminRegistrationRequest, reason?: string) => {
    setBusyRequestId(req.id);
    try {
      await api.adminRejectRegistration(req.id, reason);
      toast({
        title: `Đã từ chối đăng ký @${req.username}`,
        variant: 'default',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể từ chối đăng ký',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleApprovePasswordReset = async (
    req: AdminPasswordResetRequest,
    origin: HTMLButtonElement | null,
  ) => {
    setBusyRequestId(req.id);
    try {
      const res = await api.adminApprovePasswordReset(req.id);
      showPassword({ username: res.user.username, password: res.tempPassword }, origin);
      toast({
        title: `Đã cấp lại mật khẩu cho @${res.user.username}`,
        description: 'Mật khẩu tạm mới đã được trả về cho người dùng.',
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể cấp lại mật khẩu',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRejectPasswordReset = async (req: AdminPasswordResetRequest, reason?: string) => {
    setBusyRequestId(req.id);
    try {
      await api.adminRejectPasswordReset(req.id, reason);
      toast({
        title: `Đã từ chối yêu cầu cấp lại mật khẩu @${req.username}`,
        variant: 'default',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Thao tác thất bại',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleApprovePremiumRequest = async (req: AdminPremiumRequest) => {
    setBusyRequestId(req.id);
    try {
      const res = await api.adminApprovePremiumRequest(req.id);
      const untilLabel = new Intl.DateTimeFormat('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(res.premiumUntil));
      toast({
        title: `Đã kích hoạt Premium 1 tháng cho @${res.user.username}`,
        description: `Hiệu lực đến ${untilLabel} (tự động tắt khi hết hạn).`,
        variant: 'ok',
      });
      await refreshUsers();
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      toast({
        title: 'Không thể duyệt mua Premium',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRejectPremiumRequest = async (req: AdminPremiumRequest, reason?: string) => {
    setBusyRequestId(req.id);
    try {
      await api.adminRejectPremiumRequest(req.id, reason);
      toast({
        title: `Đã từ chối yêu cầu mua Premium @${req.username}`,
        variant: 'default',
      });
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Thao tác thất bại',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setBusyRequestId(null);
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
          <Tabs.Trigger value="registrations">
            <UserCheck size={16} strokeWidth={1.75} aria-hidden />
            Đăng ký mới
            {pendingRegCount > 0 && <Badge variant="warn">{pendingRegCount}</Badge>}
          </Tabs.Trigger>
          <Tabs.Trigger value="password-resets">
            <KeyRound size={16} strokeWidth={1.75} aria-hidden />
            Quên mật khẩu
            {pendingResetCount > 0 && <Badge variant="warn">{pendingResetCount}</Badge>}
          </Tabs.Trigger>
          <Tabs.Trigger value="premium-requests">
            <Crown size={16} strokeWidth={1.75} aria-hidden />
            Mua Premium
            {pendingPremiumCount > 0 && <Badge variant="warn">{pendingPremiumCount}</Badge>}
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
                onTogglePremium: handleTogglePremium,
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

        <Tabs.Content value="registrations">
          {loadingRegistrations ? (
            <AdminTableSkeleton />
          ) : registrationsError ? (
            <AdminTableError
              title="Không thể tải danh sách yêu cầu đăng ký"
              onRetry={() => void refetchRegistrations()}
            />
          ) : (
            <AdminRegistrationsTab
              requests={registrations}
              busyId={busyRequestId}
              onApprove={handleApproveRegistration}
              onReject={handleRejectRegistration}
            />
          )}
        </Tabs.Content>

        <Tabs.Content value="password-resets">
          {loadingPasswordResets ? (
            <AdminTableSkeleton />
          ) : passwordResetsError ? (
            <AdminTableError
              title="Không thể tải danh sách yêu cầu quên mật khẩu"
              onRetry={() => void refetchPasswordResets()}
            />
          ) : (
            <AdminPasswordResetsTab
              requests={passwordResets}
              busyId={busyRequestId}
              onApprove={handleApprovePasswordReset}
              onReject={handleRejectPasswordReset}
            />
          )}
        </Tabs.Content>

        <Tabs.Content value="premium-requests">
          {loadingPremiumRequests ? (
            <AdminTableSkeleton />
          ) : premiumRequestsError ? (
            <AdminTableError
              title="Không thể tải danh sách yêu cầu mua Premium"
              onRetry={() => void refetchPremiumRequests()}
            />
          ) : (
            <AdminPremiumRequestsTab
              requests={premiumRequests}
              busyId={busyRequestId}
              onApprove={handleApprovePremiumRequest}
              onReject={handleRejectPremiumRequest}
            />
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
