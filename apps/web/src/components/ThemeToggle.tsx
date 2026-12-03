import * as Menu from '@radix-ui/react-dropdown-menu';
import { Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '@mlab/ui';
import { useThemeStore } from '../stores/themeStore';
import { ThemeMenuOptions } from '../ui/AvatarMenu';
import { IconButton } from '../ui/Button';

export function ThemeMenuButton() {
  const preference = useThemeStore((s) => s.preference);
  const resolved = useThemeStore((s) => s.resolved);
  const workspaceOverride = useThemeStore((s) => s.workspaceOverride);
  const setPreference = useThemeStore((s) => s.setPreference);
  const setWorkspaceOverride = useThemeStore((s) => s.setWorkspaceOverride);
  const Icon = (workspaceOverride ?? resolved) === 'dark' ? Moon : Sun;

  const handleThemeChange = (next: ThemePreference) => {
    setWorkspaceOverride(null);
    setPreference(next);
  };

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton aria-label="Chuyển giao diện sáng tối" tooltip="Chuyển giao diện">
          <Icon size={17} strokeWidth={1.75} aria-hidden />
        </IconButton>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="ui-menu" align="end" sideOffset={6}>
          <Menu.Label className="ui-menu-label">Giao diện</Menu.Label>
          <ThemeMenuOptions
            preference={workspaceOverride === null ? preference : undefined}
            onThemeChange={handleThemeChange}
          />
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
