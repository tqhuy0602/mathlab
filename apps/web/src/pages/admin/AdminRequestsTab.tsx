import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Crown, KeyRound, X } from 'lucide-react';
import type {
  AdminPasswordResetRequest,
  AdminPremiumRequest,
  AdminRegistrationRequest,
  RequestReviewStatus,
} from '@mlab/schemas';
import { Badge, Button, Card, DataTable, Dialog, EmptyState, Field, Input } from '../../ui';
import { formatDate } from './adminUserDetails';
import styles from './AdminUsersPage.module.css';

const REVIEW_STATUS_DETAILS: Record<
  RequestReviewStatus,
  { label: string; variant: 'warn' | 'ok' | 'bad' }
> = {
  pending: { label: 'Chờ duyệt', variant: 'warn' },
  approved: { label: 'Đã duyệt', variant: 'ok' },
  rejected: { label: 'Đã từ chối', variant: 'bad' },
};

function ReviewStatusBadge({ status }: { status: RequestReviewStatus }) {
  const { label, variant } = REVIEW_STATUS_DETAILS[status];
  return <Badge variant={variant}>{label}</Badge>;
}

function RejectReasonDialog({
  open,
  title,
  description,
  placeholder,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  placeholder: string;
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onConfirm(reason.trim());
    setReason('');
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setReason('');
          onClose();
        }
      }}
    >
      <Dialog.Content title={title} description={description}>
        <form onSubmit={handleSubmit} className={styles.rejectForm}>
          <Field htmlFor="reject-reason" label="Lý do từ chối (tùy chọn)">
            <Input
              id="reject-reason"
              type="text"
              surface="card"
              placeholder={placeholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              autoFocus
            />
          </Field>
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost" disabled={loading}>
                Hủy
              </Button>
            </Dialog.Close>
            <Button type="submit" variant="danger" loading={loading}>
              Xác nhận từ chối
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function AdminRegistrationsTab({
  requests,
  busyId,
  onApprove,
  onReject,
}: {
  requests: AdminRegistrationRequest[] | undefined;
  busyId: string | null;
  onApprove: (req: AdminRegistrationRequest, origin: HTMLButtonElement | null) => Promise<void>;
  onReject: (req: AdminRegistrationRequest, reason?: string) => Promise<void>;
}) {
  const [rejectTarget, setRejectTarget] = useState<AdminRegistrationRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<RequestReviewStatus | 'all'>('all');

  const filtered = (requests ?? []).filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter,
  );

  const pendingCount = (requests ?? []).filter((r) => r.status === 'pending').length;

  return (
    <>
      <div className={styles.requestFilters}>
        {(['all', 'pending', 'approved', 'rejected'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={styles.filterPill}
            data-active={statusFilter === key}
            onClick={() => setStatusFilter(key)}
          >
            {key === 'all' && `Tất cả (${requests?.length ?? 0})`}
            {key === 'pending' && `Chờ xác nhận (${pendingCount})`}
            {key === 'approved' && 'Đã duyệt'}
            {key === 'rejected' && 'Đã từ chối'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card padding="none">
          <EmptyState
            className={styles.emptyAudit}
            illustration="empty-submissions"
            title="Chưa có yêu cầu đăng ký nào"
            description="Khi người dùng điền form đăng ký và xác nhận chuyển tiền, yêu cầu sẽ xuất hiện tại đây để bạn duyệt và cấp mật khẩu."
          />
        </Card>
      ) : (
        <DataTable
          label="Danh sách yêu cầu đăng ký"
          className={styles.requestsTable}
          mobileCards={filtered.map((req) => (
            <Card key={req.id} as="article" padding="none" className={styles.mobileCard}>
              <div className={styles.auditHeading}>
                <span className="font-mono">{req.referenceCode}</span>
                <ReviewStatusBadge status={req.status} />
              </div>
              <p>
                <strong>{req.fullName}</strong> · <code className="font-mono">@{req.username}</code>
              </p>
              <p>{req.school}</p>
              <p className={styles.timestamp}>
                Nội dung CK: <code className="font-mono">MLAB {req.username}</code>
                {req.transferNote ? ` · ${req.transferNote}` : ''}
              </p>
              <p className={styles.timestamp}>
                Xác nhận CK lúc {formatDate(req.paymentConfirmedAt)}
              </p>
              {req.status === 'pending' ? (
                <div className={styles.requestActions}>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={busyId === req.id}
                    icon={<Check size={14} strokeWidth={2.2} aria-hidden />}
                    onClick={(e) => void onApprove(req, e.currentTarget)}
                  >
                    Xác nhận &amp; Cấp MK
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === req.id}
                    icon={<X size={14} strokeWidth={2} aria-hidden />}
                    onClick={() => setRejectTarget(req)}
                  >
                    Từ chối
                  </Button>
                </div>
              ) : (
                req.rejectReason && <p className={styles.rejectReason}>Lý do: {req.rejectReason}</p>
              )}
            </Card>
          ))}
        >
          <thead>
            <tr>
              <th scope="col">Mã / Nội dung CK</th>
              <th scope="col">Người đăng ký</th>
              <th scope="col">Trường / Đơn vị</th>
              <th scope="col">Ghi chú &amp; Thời gian</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((req) => (
              <tr key={req.id}>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <span className="font-mono">{req.referenceCode}</span>
                    <span className={`${styles.timestamp} font-mono`}>MLAB {req.username}</span>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <strong>{req.fullName}</strong>
                    <span className={`${styles.timestamp} font-mono`}>@{req.username}</span>
                  </div>
                </td>
                <td>{req.school}</td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <span className={styles.confirmedTag}>
                      <CheckCircle2 size={13} strokeWidth={2} aria-hidden />
                      Đã bấm xác nhận CK
                    </span>
                    {req.transferNote && <span className={styles.timestamp}>{req.transferNote}</span>}
                    <time dateTime={req.createdAt} className={`${styles.timestamp} font-mono`}>
                      {formatDate(req.createdAt)}
                    </time>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <ReviewStatusBadge status={req.status} />
                    {req.reviewedByUsername && (
                      <span className={styles.timestamp}>bởi @{req.reviewedByUsername}</span>
                    )}
                    {req.rejectReason && (
                      <span className={styles.rejectReason}>{req.rejectReason}</span>
                    )}
                  </div>
                </td>
                <td>
                  {req.status === 'pending' ? (
                    <div className={styles.requestActions}>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busyId === req.id}
                        icon={<Check size={14} strokeWidth={2.2} aria-hidden />}
                        onClick={(e) => void onApprove(req, e.currentTarget)}
                      >
                        Xác nhận &amp; Cấp MK
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === req.id}
                        icon={<X size={14} strokeWidth={2} aria-hidden />}
                        onClick={() => setRejectTarget(req)}
                      >
                        Từ chối
                      </Button>
                    </div>
                  ) : (
                    <span className={styles.timestamp}>
                      {req.reviewedAt ? formatDate(req.reviewedAt) : '—'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <RejectReasonDialog
        open={Boolean(rejectTarget)}
        title={`Từ chối đăng ký @${rejectTarget?.username ?? ''}`}
        description="Người dùng sẽ thấy lý do từ chối khi tra cứu trạng thái đăng ký."
        placeholder="VD: Chưa nhận được giao dịch chuyển khoản..."
        loading={busyId !== null && busyId === rejectTarget?.id}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          await onReject(rejectTarget, reason || undefined);
          setRejectTarget(null);
        }}
      />
    </>
  );
}

export function AdminPasswordResetsTab({
  requests,
  busyId,
  onApprove,
  onReject,
}: {
  requests: AdminPasswordResetRequest[] | undefined;
  busyId: string | null;
  onApprove: (req: AdminPasswordResetRequest, origin: HTMLButtonElement | null) => Promise<void>;
  onReject: (req: AdminPasswordResetRequest, reason?: string) => Promise<void>;
}) {
  const [rejectTarget, setRejectTarget] = useState<AdminPasswordResetRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<RequestReviewStatus | 'all'>('all');

  const filtered = (requests ?? []).filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter,
  );
  const pendingCount = (requests ?? []).filter((r) => r.status === 'pending').length;

  return (
    <>
      <div className={styles.requestFilters}>
        {(['all', 'pending', 'approved', 'rejected'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={styles.filterPill}
            data-active={statusFilter === key}
            onClick={() => setStatusFilter(key)}
          >
            {key === 'all' && `Tất cả (${requests?.length ?? 0})`}
            {key === 'pending' && `Chờ xử lý (${pendingCount})`}
            {key === 'approved' && 'Đã cấp lại'}
            {key === 'rejected' && 'Đã từ chối'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card padding="none">
          <EmptyState
            className={styles.emptyAudit}
            illustration="empty-submissions"
            title="Chưa có yêu cầu quên mật khẩu nào"
            description="Khi người dùng gửi yêu cầu quên mật khẩu từ trang đăng nhập, bạn có thể duyệt cấp lại mật khẩu tạm tại đây."
          />
        </Card>
      ) : (
        <DataTable
          label="Danh sách yêu cầu quên mật khẩu"
          className={styles.requestsTable}
          mobileCards={filtered.map((req) => (
            <Card key={req.id} as="article" padding="none" className={styles.mobileCard}>
              <div className={styles.auditHeading}>
                <span className="font-mono">{req.referenceCode}</span>
                <ReviewStatusBadge status={req.status} />
              </div>
              <p>
                <strong className="font-mono">@{req.username}</strong>
                {req.userDisplayName ? ` · ${req.userDisplayName}` : ''}
              </p>
              {(req.fullName || req.note) && (
                <p className={styles.timestamp}>
                  {[req.fullName, req.note].filter(Boolean).join(' · ')}
                </p>
              )}
              <p className={styles.timestamp}>Gửi lúc {formatDate(req.createdAt)}</p>
              {req.status === 'pending' ? (
                <div className={styles.requestActions}>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={busyId === req.id}
                    icon={<KeyRound size={14} strokeWidth={2} aria-hidden />}
                    onClick={(e) => void onApprove(req, e.currentTarget)}
                  >
                    Cấp lại mật khẩu
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === req.id}
                    icon={<X size={14} strokeWidth={2} aria-hidden />}
                    onClick={() => setRejectTarget(req)}
                  >
                    Từ chối
                  </Button>
                </div>
              ) : (
                req.rejectReason && <p className={styles.rejectReason}>Lý do: {req.rejectReason}</p>
              )}
            </Card>
          ))}
        >
          <thead>
            <tr>
              <th scope="col">Mã yêu cầu</th>
              <th scope="col">Tài khoản</th>
              <th scope="col">Thông tin đối chiếu</th>
              <th scope="col">Thời gian gửi</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((req) => (
              <tr key={req.id}>
                <td className="font-mono">{req.referenceCode}</td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <strong className="font-mono">@{req.username}</strong>
                    <span className={styles.timestamp}>
                      {[req.userDisplayName, req.userCohort].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <span>{req.fullName || '—'}</span>
                    {req.note && <span className={styles.timestamp}>{req.note}</span>}
                  </div>
                </td>
                <td>
                  <time dateTime={req.createdAt} className={`${styles.timestamp} font-mono`}>
                    {formatDate(req.createdAt)}
                  </time>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <ReviewStatusBadge status={req.status} />
                    {req.reviewedByUsername && (
                      <span className={styles.timestamp}>bởi @{req.reviewedByUsername}</span>
                    )}
                    {req.rejectReason && (
                      <span className={styles.rejectReason}>{req.rejectReason}</span>
                    )}
                  </div>
                </td>
                <td>
                  {req.status === 'pending' ? (
                    <div className={styles.requestActions}>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busyId === req.id}
                        icon={<KeyRound size={14} strokeWidth={2} aria-hidden />}
                        onClick={(e) => void onApprove(req, e.currentTarget)}
                      >
                        Cấp lại mật khẩu
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === req.id}
                        icon={<X size={14} strokeWidth={2} aria-hidden />}
                        onClick={() => setRejectTarget(req)}
                      >
                        Từ chối
                      </Button>
                    </div>
                  ) : (
                    <span className={styles.timestamp}>
                      {req.reviewedAt ? formatDate(req.reviewedAt) : '—'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <RejectReasonDialog
        open={Boolean(rejectTarget)}
        title={`Từ chối cấp lại mật khẩu @${rejectTarget?.username ?? ''}`}
        description="Người dùng sẽ thấy lý do từ chối khi kiểm tra trạng thái yêu cầu."
        placeholder="VD: Không xác minh được danh tính tài khoản..."
        loading={busyId !== null && busyId === rejectTarget?.id}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          await onReject(rejectTarget, reason || undefined);
          setRejectTarget(null);
        }}
      />
    </>
  );
}

export function AdminPremiumRequestsTab({
  requests,
  busyId,
  onApprove,
  onReject,
}: {
  requests: AdminPremiumRequest[] | undefined;
  busyId: string | null;
  onApprove: (req: AdminPremiumRequest) => Promise<void>;
  onReject: (req: AdminPremiumRequest, reason?: string) => Promise<void>;
}) {
  const [rejectTarget, setRejectTarget] = useState<AdminPremiumRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<RequestReviewStatus | 'all'>('all');

  const filtered = (requests ?? []).filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter,
  );
  const pendingCount = (requests ?? []).filter((r) => r.status === 'pending').length;

  return (
    <>
      <div className={styles.requestFilters}>
        {(['all', 'pending', 'approved', 'rejected'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={styles.filterPill}
            data-active={statusFilter === key}
            onClick={() => setStatusFilter(key)}
          >
            {key === 'all' && `Tất cả (${requests?.length ?? 0})`}
            {key === 'pending' && `Chờ xác nhận (${pendingCount})`}
            {key === 'approved' && 'Đã kích hoạt'}
            {key === 'rejected' && 'Đã từ chối'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card padding="none">
          <EmptyState
            className={styles.emptyAudit}
            illustration="empty-submissions"
            title="Chưa có yêu cầu mua Premium nào"
            description="Khi người dùng chuyển khoản 50.000đ qua mã QR để mua gói Premium 1 tháng, yêu cầu sẽ hiển thị tại đây để bạn xác nhận."
          />
        </Card>
      ) : (
        <DataTable
          label="Danh sách yêu cầu mua Premium"
          className={styles.requestsTable}
          mobileCards={filtered.map((req) => (
            <Card key={req.id} as="article" padding="none" className={styles.mobileCard}>
              <div className={styles.auditHeading}>
                <span className="font-mono">{req.referenceCode}</span>
                <ReviewStatusBadge status={req.status} />
              </div>
              <p>
                <strong className="font-mono">@{req.username}</strong>
                {req.userDisplayName ? ` · ${req.userDisplayName}` : ''}
              </p>
              <p>
                <strong>50.000đ</strong> · {req.durationMonths} tháng · Nội dung CK:{' '}
                <code className="font-mono">MLAB PRO {req.username}</code>
              </p>
              {req.transferNote && <p className={styles.timestamp}>{req.transferNote}</p>}
              <p className={styles.timestamp}>Xác nhận CK lúc {formatDate(req.paymentConfirmedAt)}</p>
              {req.status === 'pending' ? (
                <div className={styles.requestActions}>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={busyId === req.id}
                    icon={<Crown size={14} strokeWidth={2} aria-hidden />}
                    onClick={() => void onApprove(req)}
                  >
                    Xác nhận 50k &amp; Bật 1 tháng
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === req.id}
                    icon={<X size={14} strokeWidth={2} aria-hidden />}
                    onClick={() => setRejectTarget(req)}
                  >
                    Từ chối
                  </Button>
                </div>
              ) : req.activatedUntil ? (
                <p className={styles.timestamp}>
                  Hiệu lực đến: <span className="font-mono">{formatDate(req.activatedUntil)}</span>
                </p>
              ) : (
                req.rejectReason && <p className={styles.rejectReason}>Lý do: {req.rejectReason}</p>
              )}
            </Card>
          ))}
        >
          <thead>
            <tr>
              <th scope="col">Mã / Nội dung CK</th>
              <th scope="col">Tài khoản</th>
              <th scope="col">Gói mua</th>
              <th scope="col">Ghi chú &amp; Thời gian</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((req) => (
              <tr key={req.id}>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <span className="font-mono">{req.referenceCode}</span>
                    <span className={`${styles.timestamp} font-mono`}>MLAB PRO {req.username}</span>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <strong className="font-mono">@{req.username}</strong>
                    <span className={styles.timestamp}>
                      {[req.userDisplayName, req.userCohort].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <strong>50.000đ</strong>
                    <span className={styles.timestamp}>{req.durationMonths} tháng (tự tắt)</span>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <span className={styles.confirmedTag}>
                      <CheckCircle2 size={13} strokeWidth={2} aria-hidden />
                      Đã bấm xác nhận CK
                    </span>
                    {req.transferNote && <span className={styles.timestamp}>{req.transferNote}</span>}
                    <time dateTime={req.createdAt} className={`${styles.timestamp} font-mono`}>
                      {formatDate(req.createdAt)}
                    </time>
                  </div>
                </td>
                <td>
                  <div className={styles.reqCellPrimary}>
                    <ReviewStatusBadge status={req.status} />
                    {req.activatedUntil && (
                      <span className={`${styles.timestamp} font-mono`}>
                        Đến {formatDate(req.activatedUntil)}
                      </span>
                    )}
                    {req.reviewedByUsername && (
                      <span className={styles.timestamp}>bởi @{req.reviewedByUsername}</span>
                    )}
                    {req.rejectReason && (
                      <span className={styles.rejectReason}>{req.rejectReason}</span>
                    )}
                  </div>
                </td>
                <td>
                  {req.status === 'pending' ? (
                    <div className={styles.requestActions}>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busyId === req.id}
                        icon={<Crown size={14} strokeWidth={2} aria-hidden />}
                        onClick={() => void onApprove(req)}
                      >
                        Xác nhận 50k &amp; Bật 1 tháng
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === req.id}
                        icon={<X size={14} strokeWidth={2} aria-hidden />}
                        onClick={() => setRejectTarget(req)}
                      >
                        Từ chối
                      </Button>
                    </div>
                  ) : (
                    <span className={styles.timestamp}>
                      {req.reviewedAt ? formatDate(req.reviewedAt) : '—'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <RejectReasonDialog
        open={Boolean(rejectTarget)}
        title={`Từ chối mua Premium @${rejectTarget?.username ?? ''}`}
        description="Người dùng sẽ thấy lý do từ chối trên trang Premium."
        placeholder="VD: Chưa nhận được giao dịch chuyển khoản 50.000đ..."
        loading={busyId !== null && busyId === rejectTarget?.id}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          await onReject(rejectTarget, reason || undefined);
          setRejectTarget(null);
        }}
      />
    </>
  );
}
