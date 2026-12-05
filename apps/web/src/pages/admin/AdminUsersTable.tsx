import { Badge, Card, DataTable } from '../../ui';
import type { AdminUserData } from '../../lib/api';
import { formatDate, ROLE_LABELS, STATUS_DETAILS } from './adminUserDetails';
import { UserActionsMenu, type UserActions } from './UserActionsMenu';
import styles from './AdminUsersPage.module.css';

function UserName({ user }: { user: AdminUserData }) {
  return (
    <div className={styles.username}>
      <span className="font-mono">{user.username}</span>
      {user.plan === 'premium' && (
        <Badge variant="warn" title="Tài khoản gói Premium">
          PRO
        </Badge>
      )}
      {user.mustChangePassword && (
        <Badge variant="brand" title="Đang dùng mật khẩu tạm">
          MK tạm
        </Badge>
      )}
    </div>
  );
}

function UserStatusBadge({ status }: { status: AdminUserData['status'] }) {
  const { label, variant } = STATUS_DETAILS[status];
  return <Badge variant={variant}>{label}</Badge>;
}

function AdminUserCard({ user, actions }: { user: AdminUserData; actions: UserActions }) {
  return (
    <Card as="article" padding="none" className={styles.mobileCard}>
      <div className={styles.cardHeading}>
        <UserName user={user} />
        <UserStatusBadge status={user.status} />
        <UserActionsMenu user={user} actions={actions} />
      </div>
      <p>
        {user.displayName || '—'} · {user.cohort || 'Chưa phân lớp'} · {ROLE_LABELS[user.role]}
      </p>
      <p className={styles.timestamp}>
        Đăng nhập:{' '}
        <span className={user.lastLoginAt ? 'font-mono' : undefined}>
          {formatDate(user.lastLoginAt)}
        </span>
      </p>
    </Card>
  );
}

export function AdminUsersTable({
  users,
  actions,
}: {
  users: AdminUserData[];
  actions: UserActions;
}) {
  return (
    <DataTable
      label="Danh sách tài khoản"
      className={styles.usersTable}
      mobileCards={users.map((user) => (
        <AdminUserCard key={user.id} user={user} actions={actions} />
      ))}
    >
      <thead>
        <tr>
          <th scope="col">Tên đăng nhập</th>
          <th scope="col">Tên hiển thị</th>
          <th scope="col">Lớp</th>
          <th scope="col">Vai trò</th>
          <th scope="col">Trạng thái</th>
          <th scope="col">Đăng nhập gần nhất</th>
          <th scope="col">Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.id}>
            <td>
              <UserName user={user} />
            </td>
            <td>{user.displayName || '—'}</td>
            <td>{user.cohort || '—'}</td>
            <td>
              <Badge>{ROLE_LABELS[user.role]}</Badge>
            </td>
            <td>
              <UserStatusBadge status={user.status} />
            </td>
            <td className={user.lastLoginAt ? `${styles.timestamp} font-mono` : styles.timestamp}>
              {formatDate(user.lastLoginAt)}
            </td>
            <td>
              <UserActionsMenu user={user} actions={actions} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
