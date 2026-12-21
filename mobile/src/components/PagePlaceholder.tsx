import type { ReactNode } from 'react';
import { ScrollView, Text } from 'react-native';

interface PagePlaceholderProps {
  title: string;
  description: string;
  /** Issue that builds the real screen. */
  issue: string;
  children?: ReactNode;
}

/** Stand-in for a screen that isn't built yet; names the issue that builds it. */
export function PagePlaceholder({ title, description, issue, children }: PagePlaceholderProps) {
  return (
    <ScrollView
      className="flex-1 bg-slate-50 dark:bg-slate-950"
      contentContainerClassName="gap-2 p-4"
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text className="text-2xl font-semibold text-slate-900 dark:text-slate-50">{title}</Text>
      <Text className="text-base text-slate-600 dark:text-slate-300">{description}</Text>
      {children}
      <Text className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Coming soon ({issue}).
      </Text>
    </ScrollView>
  );
}
