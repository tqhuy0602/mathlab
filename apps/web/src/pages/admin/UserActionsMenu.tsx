import { useRef } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Crown, Edit3, KeyRound, Lock, LogOut, MoreHorizontal, Trash2, Unlock } from 'lucide-react';
import type { AdminUserData } from '../../lib/api';
import { IconButton } from '../../ui';
import styles from './AdminUsersPage.module.css';

export interface UserActions {
  onReset: (user: AdminUserData, trigger: HTMLButtonElement | null) => void;
  onRevoke: (user: AdminUserData) => void;
  onEdit: (user: AdminUserData, trigger: HTMLButtonElement | null) => void;
  onTogglePremium: (user: AdminUserData) => void;
  onLock: (user: AdminUserData) => void;
  onDelete: (user: AdminUserData, trigger: HTMLButtonElement | null) => void;
}

export function UserActionsMenu({
  user,
  actions: { onReset, onRevoke, onEdit, onTogglePremium, onLock, onDelete },
}: {
  user: AdminUserData;
  actions: UserActions;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const opensDialog = useRef(false);
  if (user.status === 'deleted') return null;

  const locked = user.status === 'locked';
  const LockIcon = locked ? Unlock : Lock;

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton ref={triggerRef} size="sm" aria-label={`Thao tác với ${user.username}`}>
          <MoreHorizontal size={16} strokeWidth={1.75} aria-hidden />
        </IconButton>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className={`ui-menu ${styles.actionMenu}`}
          align="end"
          sideOffset={6}
          onCloseAutoFocus={(event) => {
            if (opensDialog.current) event.preventDefault();
            opensDialog.current = false;
          }}
        >
          <Menu.Item className="ui-menu-item" onSelect={() => onReset(user, triggerRef.current)}>
            <KeyRound size={16} strokeWidth={1.75} aria-hidden />
            Cấp lại mật khẩu tạm
          </Menu.Item>
          <Menu.Item className="ui-menu-item" onSelect={() => onRevoke(user)}>
            <LogOut size={16} strokeWidth={1.75} aria-hidden />
            Đăng xuất mọi phiên
          </Menu.Item>
          <Menu.Item
            className="ui-menu-item"
            onSelect={() => {
              opensDialog.current = true;
              onEdit(user, triggerRef.current);
            }}
          >
            <Edit3 size={16} strokeWidth={1.75} aria-hidden />
            Sửa thông tin / vai trò
          </Menu.Item>
          <Menu.Item className="ui-menu-item" onSelect={() => onTogglePremium(user)}>
            <Crown size={16} strokeWidth={1.75} aria-hidden />
            {user.plan === 'premium' ? 'Hủy gói Premium' : 'Cấp gói Premium'}
          </Menu.Item>
          <Menu.Item className="ui-menu-item" onSelect={() => onLock(user)}>
            <LockIcon size={16} strokeWidth={1.75} aria-hidden />
            {locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
          </Menu.Item>
          <Menu.Separator className="ui-menu-separator" />
          <Menu.Item
            className="ui-menu-item ui-menu-danger"
            onSelect={() => {
              opensDialog.current = true;
              onDelete(user, triggerRef.current);
            }}
          >
            <Trash2 size={16} strokeWidth={1.75} aria-hidden />
            Xóa tài khoản
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
