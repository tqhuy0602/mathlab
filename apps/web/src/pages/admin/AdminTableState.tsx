import { AlertTriangle } from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '../../ui';
import styles from './AdminUsersPage.module.css';

export function AdminTableSkeleton({ audit = false }: { audit?: boolean }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">
        {audit ? 'Đang tải nhật ký quản trị...' : 'Đang tải danh sách tài khoản...'}
      </span>
      <Card padding="none" className={styles.tableSkeleton}>
        <div className={styles.skeletonHead} aria-hidden />
        {Array.from({ length: audit ? 5 : 6 }, (_, row) => (
          <div key={row} className={styles.skeletonRow} data-audit={audit}>
            {Array.from({ length: audit ? 4 : 7 }, (_, column) => (
              <Skeleton key={column} width={column % 2 === 0 ? '78%' : '64%'} />
            ))}
          </div>
        ))}
      </Card>
      <div className={styles.cardSkeletons}>
        {Array.from({ length: 4 }, (_, row) => (
          <Card key={row} padding="none" className={styles.mobileCard}>
            <div className={styles.auditHeading}>
              <Skeleton width="34%" height={20} />
              <Skeleton width="28%" height={20} />
            </div>
            <Skeleton width="65%" />
            {!audit && <Skeleton width="52%" />}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminTableError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <Card padding="none">
      <EmptyState
        className={styles.fetchError}
        icon={<AlertTriangle size={28} strokeWidth={1.5} />}
        title={title}
        description="Vui lòng kiểm tra kết nối máy chủ và thử lại."
        action={<Button onClick={onRetry}>Thử lại</Button>}
      />
    </Card>
  );
}
