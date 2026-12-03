import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Monitor, Moon, Sun, Check } from 'lucide-react';
import type { ThemePreference } from '@mlab/ui';
import { useThemeStore } from '../stores/themeStore';

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
];

export function ThemeMenuButton() {
  const preference = useThemeStore((s) => s.preference);
  const resolved = useThemeStore((s) => s.resolved);
  const workspaceOverride = useThemeStore((s) => s.workspaceOverride);
  const setPreference = useThemeStore((s) => s.setPreference);
  const setWorkspaceOverride = useThemeStore((s) => s.setWorkspaceOverride);

  const active = workspaceOverride ?? resolved;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="icon-btn"
          aria-label="Chuyển giao diện sáng tối"
          title="Chuyển giao diện"
        >
          {active === 'dark' ? (
            <Moon size={17} strokeWidth={1.75} />
          ) : (
            <Sun size={17} strokeWidth={1.75} />
          )}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="dropdown-content" align="end" sideOffset={6}>
          <DropdownMenu.Label className="dropdown-label">Giao diện</DropdownMenu.Label>
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = workspaceOverride === null && preference === opt.value;
            return (
              <DropdownMenu.Item
                key={opt.value}
                className="dropdown-item"
                onSelect={() => {
                  setWorkspaceOverride(null);
                  setPreference(opt.value);
                }}
              >
                <Icon size={15} strokeWidth={1.75} />
                <span style={{ flex: 1 }}>{opt.label}</span>
                {selected && <Check size={14} strokeWidth={2} />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
