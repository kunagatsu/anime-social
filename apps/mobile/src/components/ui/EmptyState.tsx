import type { ReactNode } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Card>
      <View style={{ gap: 6 }}>
        <AppText style={{ fontWeight: '800' }}>{title}</AppText>
        {description ? <AppText style={{ opacity: 0.75 }}>{description}</AppText> : null}
        {action ? <View style={{ marginTop: 8 }}>{action}</View> : null}
      </View>
    </Card>
  );
}
