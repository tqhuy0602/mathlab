import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';

export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<Value extends string> extends Omit<
  ComponentPropsWithRef<'button'>,
  'value' | 'defaultValue' | 'onChange' | 'children' | 'type'
> {
  options: readonly SelectOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  defaultValue?: Value;
  prefix?: string;
  placeholder?: string;
}

export function Select<Value extends string>({
  options,
  value,
  onValueChange,
  defaultValue,
  prefix,
  placeholder = 'Chọn',
  className,
  ...props
}: SelectProps<Value>) {
  const selected = options.find((option) => option.value === value);

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          {...props}
          type="button"
          className={`ui-select ui-input ${className ?? ''}`}
          data-filtered={!!selected && defaultValue !== undefined && value !== defaultValue}
        >
          {prefix && (
            <span className="ui-select-prefix">{prefix.endsWith(':') ? prefix : `${prefix}:`}</span>
          )}
          <span className="ui-select-value">{selected?.label ?? placeholder}</span>
          <ChevronDown size={14} strokeWidth={2} className="ui-select-chevron" aria-hidden />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="ui-menu ui-select-menu" align="start" sideOffset={6}>
          <Menu.RadioGroup
            value={value}
            onValueChange={(next) => {
              const option = options.find((item) => item.value === next);
              if (option) onValueChange(option.value);
            }}
          >
            {options.map((option) => (
              <Menu.RadioItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="ui-menu-item"
              >
                {option.label}
                <Menu.ItemIndicator className="ui-menu-indicator">
                  <Check size={14} strokeWidth={2} aria-hidden />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
