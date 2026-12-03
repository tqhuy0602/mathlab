import { ArrowRight } from 'lucide-react';
import { Badge, Card, DataTable, EmptyState } from '../../ui';
import type { AuditLogEntryData } from '../../lib/api';
import { formatDate } from './adminUserDetails';
import styles from './AdminUsersPage.module.css';

function AuditTime({ log }: { log: AuditLogEntryData }) {
  return (
    <time dateTime={log.createdAt} className={`font-mono ${styles.timestamp}`}>
      {formatDate(log.createdAt)}
    </time>
  );
}

function AuditCard({ log }: { log: AuditLogEntryData }) {
  return (
    <Card as="article" padding="none" className={styles.mobileCard}>
      <div className={styles.auditHeading}>
        <Badge className={`font-mono ${styles.auditAction}`}>{log.action}</Badge>
        <AuditTime log={log} />
      </div>
      <p className={`font-mono ${styles.auditUsers}`}>
        <span className="sr-only">Người thực hiện: </span>
        <span>{log.actorUsername ?? '—'}</span>
        <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">Đối tượng: </span>
        <span>{log.targetUsername ?? '—'}</span>
      </p>
    </Card>
  );
}

export function AdminAuditLog({ logs }: { logs: AuditLogEntryData[] | undefined }) {
  if (!logs?.length) {
    return (
      <Card padding="none">
        <EmptyState
          className={styles.emptyAudit}
          illustration="empty-submissions"
          title="Chưa có nhật ký quản trị"
          description="Các thao tác cấp, khóa hoặc chỉnh sửa tài khoản sẽ được ghi lại tại đây."
        />
      </Card>
    );
  }

  return (
    <DataTable
      label="Nhật ký quản trị"
      className={styles.auditTable}
      mobileCards={logs.map((log) => (
        <AuditCard key={log.id} log={log} />
      ))}
    >
      <thead>
        <tr>
          <th scope="col">Thời gian</th>
          <th scope="col">Người thực hiện</th>
          <th scope="col">Hành động</th>
          <th scope="col">Đối tượng</th>
        </tr>
      </thead>
      <tbody>
        {logs.map((log) => (
          <tr key={log.id}>
            <td>
              <AuditTime log={log} />
            </td>
            <td className="font-mono">{log.actorUsername ?? '—'}</td>
            <td>
              <Badge className={`font-mono ${styles.auditAction}`}>{log.action}</Badge>
            </td>
            <td className="font-mono">{log.targetUsername ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
