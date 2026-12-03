import type { RefObject } from 'react';
import { FilterX, Search } from 'lucide-react';
import type { Role } from '@mlab/schemas';
import { Button, Input, Select } from '../../ui';
import { ROLE_OPTIONS, STATUS_DETAILS, type UserStatus } from './adminUserDetails';
import styles from './AdminUsersPage.module.css';

const all = { value: '', label: 'Tất cả' } as const;
const roleOptions = [all, ...ROLE_OPTIONS];
const statusOptions = [
  all,
  { value: 'active', label: STATUS_DETAILS.active.label },
  { value: 'locked', label: STATUS_DETAILS.locked.label },
  { value: 'deleted', label: STATUS_DETAILS.deleted.label },
] as const;

interface AdminUserFiltersProps {
  q: string;
  searchRef: RefObject<HTMLInputElement | null>;
  cohort: string;
  role: Role | '';
  status: UserStatus | '';
  onSearch: (value: string) => void;
  onCohortChange: (value: string) => void;
  onRoleChange: (value: Role | '') => void;
  onStatusChange: (value: UserStatus | '') => void;
  onClear: () => void;
}

export function AdminUserFilters({
  q,
  searchRef,
  cohort,
  role,
  status,
  onSearch,
  onCohortChange,
  onRoleChange,
  onStatusChange,
  onClear,
}: AdminUserFiltersProps) {
  return (
    <div className={styles.filters} role="group" aria-label="Bộ lọc tài khoản">
      <div className={styles.search}>
        <Input
          ref={searchRef}
          leading={<Search size={16} strokeWidth={1.75} />}
          type="search"
          placeholder="Tìm tên đăng nhập hoặc tên hiển thị..."
          value={q}
          onChange={(event) => onSearch(event.target.value)}
          aria-label="Tìm tài khoản"
        />
      </div>
      <div className={styles.cohort}>
        <Input
          placeholder="Lớp (vd. MTH-01)"
          value={cohort}
          onChange={(event) => onCohortChange(event.target.value)}
          aria-label="Lọc theo lớp"
        />
      </div>
      <Select
        className={styles.role}
        prefix="Vai trò"
        value={role}
        defaultValue=""
        options={roleOptions}
        onValueChange={onRoleChange}
        aria-label="Lọc theo vai trò"
      />
      <Select
        className={styles.status}
        prefix="Trạng thái"
        value={status}
        defaultValue=""
        options={statusOptions}
        onValueChange={onStatusChange}
        aria-label="Lọc theo trạng thái"
      />
      {(q || cohort || role || status) && (
        <Button
          className={styles.clear}
          variant="ghost"
          icon={<FilterX size={14} strokeWidth={1.75} aria-hidden />}
          onClick={onClear}
        >
          Xóa lọc
        </Button>
      )}
    </div>
  );
}
