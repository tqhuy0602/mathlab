import * as RadixTabs from '@radix-ui/react-tabs';
import type { ComponentPropsWithRef } from 'react';

function TabsList({
  className,
  variant = 'underline',
  ...props
}: ComponentPropsWithRef<typeof RadixTabs.List> & { variant?: 'underline' | 'segmented' }) {
  return (
    <RadixTabs.List
      {...props}
      className={`ui-tabs-list ${className ?? ''}`}
      data-variant={variant}
    />
  );
}

function TabsTrigger({ className, ...props }: ComponentPropsWithRef<typeof RadixTabs.Trigger>) {
  return <RadixTabs.Trigger {...props} className={`ui-tabs-trigger ${className ?? ''}`} />;
}

function TabsBadge({ className, ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} className={`ui-tabs-badge ${className ?? ''}`} />;
}

export const Tabs = {
  Root: RadixTabs.Root,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: RadixTabs.Content,
  Badge: TabsBadge,
};
