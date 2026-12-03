import type { AdminUserData } from '../../lib/api';

export const ROLE_LABELS = {
  student: 'Sinh viên',
  ta: 'Trợ giảng',
  admin: 'Quản trị',
} as const;

export const ROLE_OPTIONS = [
  { value: 'student', label: ROLE_LABELS.student },
  { value: 'ta', label: ROLE_LABELS.ta },
  { value: 'admin', label: ROLE_LABELS.admin },
] as const;

export const STATUS_DETAILS = {
  active: { label: 'Hoạt động', variant: 'ok' },
  locked: { label: 'Đã khóa', variant: 'warn' },
  deleted: { label: 'Đã xóa', variant: 'bad' },
} as const;

export type UserStatus = AdminUserData['status'];

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(iso: string | null): string {
  if (!iso) return 'Chưa lần nào';
  try {
    return dateFormatter.format(new Date(iso));
  } catch {
    return iso;
  }
}
