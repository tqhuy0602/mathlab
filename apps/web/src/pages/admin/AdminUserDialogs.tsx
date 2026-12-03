import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { AlertCircle, Check, Copy, UserPlus } from 'lucide-react';
import type { Role } from '@mlab/schemas';
import { api, ApiClientError, type AdminUserData } from '../../lib/api';
import { toast } from '../../components/ToastProvider';
import { Button, Dialog, Field, Input, Select } from '../../ui';
import { ROLE_OPTIONS } from './adminUserDetails';
import styles from './AdminDialogs.module.css';

export type RefreshUsers = () => Promise<void>;

export interface TempCredentials {
  username: string;
  password: string;
}

export function AdminFormError({ children }: { children: string }) {
  return (
    <div className={styles.formError} role="alert">
      <AlertCircle size={16} strokeWidth={1.75} aria-hidden />
      <span>{children}</span>
    </div>
  );
}

function RoleField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Role;
  onChange: (role: Role) => void;
}) {
  return (
    <Field htmlFor={id} label="Vai trò">
      <Select
        id={id}
        className={styles.role}
        value={value}
        options={ROLE_OPTIONS}
        onValueChange={onChange}
      />
    </Field>
  );
}

export function CreateUserDialog({
  refreshUsers,
  onCreated,
  triggerRef,
}: {
  refreshUsers: RefreshUsers;
  onCreated: (credentials: TempCredentials, origin: HTMLButtonElement | null) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [cohort, setCohort] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [expiresDate, setExpiresDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const opensPassword = useRef(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (creating) return;
    setError(null);
    setCreating(true);
    try {
      const expiresAt = expiresDate
        ? new Date(`${expiresDate}T23:59:59.000Z`).toISOString()
        : undefined;
      const res = await api.adminCreateUser({
        username: username.trim(),
        displayName: displayName.trim() || undefined,
        cohort: cohort.trim() || undefined,
        role,
        expiresAt,
      });
      opensPassword.current = true;
      setOpen(false);
      setUsername('');
      setDisplayName('');
      setCohort('');
      setRole('student');
      setExpiresDate('');
      onCreated({ username: res.user.username, password: res.tempPassword }, triggerRef.current);
      await refreshUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể tạo tài khoản.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          opensPassword.current = false;
          setError(null);
        }
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          ref={triggerRef}
          variant="primary"
          icon={<UserPlus size={16} strokeWidth={1.75} aria-hidden />}
        >
          Cấp tài khoản
        </Button>
      </Dialog.Trigger>
      <Dialog.Content
        title="Cấp tài khoản mới"
        description="Hệ thống sẽ sinh mật khẩu tạm 10 ký tự hiển thị một lần duy nhất. Người dùng bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên."
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          usernameRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (opensPassword.current) event.preventDefault();
        }}
      >
        <form onSubmit={handleCreate} className={styles.form}>
          {error && <AdminFormError>{error}</AdminFormError>}
          <Field htmlFor="cu-user" label="Tên đăng nhập *">
            <Input
              ref={usernameRef}
              id="cu-user"
              className="font-mono"
              surface="card"
              placeholder="25125101"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </Field>
          <Field htmlFor="cu-name" label="Tên hiển thị">
            <Input
              id="cu-name"
              surface="card"
              placeholder="Nguyễn Văn A"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </Field>
          <div className={styles.fieldPair}>
            <Field htmlFor="cu-cohort" label="Lớp">
              <Input
                id="cu-cohort"
                surface="card"
                placeholder="MTH-01"
                value={cohort}
                onChange={(event) => setCohort(event.target.value)}
              />
            </Field>
            <RoleField id="cu-role" value={role} onChange={setRole} />
          </div>
          <Field htmlFor="cu-exp" label="Ngày hết hạn (tùy chọn)">
            <Input
              id="cu-exp"
              type="date"
              surface="card"
              value={expiresDate}
              onChange={(event) => setExpiresDate(event.target.value)}
            />
          </Field>
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost">Hủy</Button>
            </Dialog.Close>
            <Button type="submit" variant="primary" loading={creating}>
              Tạo tài khoản
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function PasswordDisplay({
  password,
  copyRef,
}: {
  password: string;
  copyRef: RefObject<HTMLButtonElement | null>;
}) {
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
      toast({ title: 'Đã sao chép mật khẩu tạm', variant: 'ok' });
    } catch {
      toast({ title: 'Không thể sao chép tự động, vui lòng bôi đen để sao chép', variant: 'warn' });
    }
  };

  return (
    <div className={styles.passwordBox}>
      <code>{password}</code>
      <Button
        ref={copyRef}
        size="sm"
        icon={
          copied ? (
            <Check className={styles.copySuccess} size={14} aria-hidden />
          ) : (
            <Copy size={14} strokeWidth={1.75} aria-hidden />
          )
        }
        onClick={() => void handleCopy()}
      >
        {copied ? 'Đã sao chép' : 'Sao chép'}
      </Button>
    </div>
  );
}

export function TempPasswordDialog({
  credentials,
  onClose,
  onRestoreFocus,
}: {
  credentials: TempCredentials | null;
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
}) {
  const copyRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog.Root
      open={credentials !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content
        title="Mật khẩu tạm (hiển thị một lần)"
        description={
          <>
            Hãy sao chép và gửi cho tài khoản{' '}
            <strong className="font-mono">@{credentials?.username}</strong>. Mật khẩu tạm có hiệu
            lực 7 ngày và sẽ không xem lại được sau khi đóng hộp thoại này.
          </>
        }
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          copyRef.current?.focus();
        }}
        onCloseAutoFocus={onRestoreFocus}
      >
        {credentials && <PasswordDisplay password={credentials.password} copyRef={copyRef} />}
        <Dialog.Footer>
          <Dialog.Close asChild>
            <Button variant="primary">Đã lưu lại, đóng</Button>
          </Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

interface UserDialogProps {
  user: AdminUserData;
  onClose: () => void;
  onRestoreFocus: (event: Event) => void;
  refreshUsers: RefreshUsers;
}

export function EditUserDialog({ user, onClose, onRestoreFocus, refreshUsers }: UserDialogProps) {
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [cohort, setCohort] = useState(user.cohort ?? '');
  const [role, setRole] = useState(user.role);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.adminUpdateUser(user.id, {
        displayName: displayName.trim() || null,
        cohort: cohort.trim() || null,
        role,
      });
      toast({ title: `Đã cập nhật @${user.username}`, variant: 'ok' });
      onClose();
      await refreshUsers();
    } catch (err) {
      toast({
        title: 'Không thể lưu thay đổi',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content
        title={`Sửa tài khoản @${user.username}`}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          nameRef.current?.focus();
        }}
        onCloseAutoFocus={onRestoreFocus}
      >
        <form className={styles.form} onSubmit={handleSave}>
          <Field htmlFor="eu-name" label="Tên hiển thị">
            <Input
              ref={nameRef}
              id="eu-name"
              surface="card"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </Field>
          <Field htmlFor="eu-cohort" label="Lớp">
            <Input
              id="eu-cohort"
              surface="card"
              value={cohort}
              onChange={(event) => setCohort(event.target.value)}
            />
          </Field>
          <RoleField id="eu-role" value={role} onChange={setRole} />
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost">Hủy</Button>
            </Dialog.Close>
            <Button type="submit" variant="primary" loading={saving}>
              Lưu thay đổi
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function DeleteUserDialog({ user, onClose, onRestoreFocus, refreshUsers }: UserDialogProps) {
  const [confirmation, setConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  const confirmationRef = useRef<HTMLInputElement>(null);
  const matches = confirmation.trim().toLowerCase() === user.username;

  const handleDelete = async (event: FormEvent) => {
    event.preventDefault();
    if (deleting || !matches) return;
    setDeleting(true);
    try {
      await api.adminDeleteUser(user.id);
      toast({ title: `Đã xóa tài khoản @${user.username}`, variant: 'ok' });
      onClose();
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

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content
        title="Xóa tài khoản?"
        description={
          <>
            Nhập lại tên đăng nhập <strong className="font-mono">{user.username}</strong> để xác
            nhận xóa mềm tài khoản này.
          </>
        }
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          confirmationRef.current?.focus();
        }}
        onCloseAutoFocus={onRestoreFocus}
      >
        <form className={styles.form} onSubmit={handleDelete}>
          <Input
            ref={confirmationRef}
            aria-label="Nhập lại tên đăng nhập"
            className="font-mono"
            surface="card"
            placeholder={user.username}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost">Hủy</Button>
            </Dialog.Close>
            <Button type="submit" variant="danger" loading={deleting} disabled={!matches}>
              Xóa tài khoản
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
