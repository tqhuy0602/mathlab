import { useRef, type Ref } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  Check,
  ChevronRight,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import type { ThemePreference } from '@mlab/ui';

const themeOptions = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
] as const;

interface ThemeOptionsProps {
  preference?: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
}

export function ThemeMenuOptions({ preference, onThemeChange }: ThemeOptionsProps) {
  return (
    <Menu.RadioGroup value={preference} aria-label="Giao diện">
      {themeOptions.map(({ value, label, icon: Icon }) => (
        <Menu.RadioItem
          key={value}
          value={value}
          className="ui-menu-item"
          onSelect={() => onThemeChange(value)}
        >
          <Icon size={16} strokeWidth={1.75} aria-hidden />
          {label}
          <Menu.ItemIndicator className="ui-menu-indicator">
            <Check size={14} strokeWidth={2} aria-hidden />
          </Menu.ItemIndicator>
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
}

export interface AvatarMenuProps extends ThemeOptionsProps {
  username: string;
  displayName?: string | null;
  level: number;
  xp: number;
  streak?: number;
  onProfile: () => void;
  onChangePassword: () => void;
  onAdmin?: () => void;
  onLogout: () => void;
  triggerRef?: Ref<HTMLButtonElement>;
}

export function AvatarMenu({
  username,
  displayName,
  level,
  xp,
  streak,
  preference,
  onThemeChange,
  onProfile,
  onChangePassword,
  onAdmin,
  onLogout,
  triggerRef,
}: AvatarMenuProps) {
  const name = displayName?.trim() || username;
  const initials = Array.from(name).slice(0, 2).join('').toLocaleUpperCase('vi');
  const opensDialog = useRef(false);

  return (
    <Menu.Root>
      <Menu.Trigger className="ui-avatar" aria-label="Menu tài khoản" ref={triggerRef}>
        {initials}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="ui-menu ui-avatar-menu"
          align="end"
          sideOffset={6}
          onCloseAutoFocus={(event) => {
            if (opensDialog.current) {
              event.preventDefault();
              opensDialog.current = false;
            }
          }}
        >
          <Menu.Label className="ui-avatar-header">
            <div className="ui-avatar-name">{name}</div>
            <div className="ui-avatar-meta tabular-nums">
              @{username} · Cấp {level} · {xp} XP
            </div>
            {streak !== undefined && (
              <div className="ui-avatar-streak ui-avatar-meta tabular-nums">
                Chuỗi luyện tập: {streak} ngày
              </div>
            )}
          </Menu.Label>
          <Menu.Separator className="ui-menu-separator" />
          <Menu.Item className="ui-menu-item" onSelect={onProfile}>
            <User size={16} strokeWidth={1.75} aria-hidden />
            Hồ sơ của tôi
          </Menu.Item>
          <Menu.Item
            className="ui-menu-item"
            onSelect={() => {
              opensDialog.current = true;
              onChangePassword();
            }}
          >
            <KeyRound size={16} strokeWidth={1.75} aria-hidden />
            Đổi mật khẩu
          </Menu.Item>
          {onAdmin && (
            <Menu.Item className="ui-menu-item" onSelect={onAdmin}>
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden />
              Quản lý tài khoản
            </Menu.Item>
          )}
          <Menu.Separator className="ui-menu-separator" />
          <Menu.Sub>
            <Menu.SubTrigger className="ui-menu-item">
              <Monitor size={16} strokeWidth={1.75} aria-hidden />
              Giao diện
              <ChevronRight className="ui-menu-indicator" size={14} strokeWidth={2} aria-hidden />
            </Menu.SubTrigger>
            <Menu.Portal>
              <Menu.SubContent className="ui-menu" sideOffset={6}>
                <ThemeMenuOptions preference={preference} onThemeChange={onThemeChange} />
              </Menu.SubContent>
            </Menu.Portal>
          </Menu.Sub>
          <Menu.Separator className="ui-menu-separator" />
          <Menu.Item className="ui-menu-item ui-menu-danger" onSelect={onLogout}>
            <LogOut size={16} strokeWidth={1.75} aria-hidden />
            Đăng xuất
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
