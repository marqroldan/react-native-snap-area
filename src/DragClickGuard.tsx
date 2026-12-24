import React from 'react';
import type { SharedValue } from 'react-native-reanimated';

export type DragClickGuardProps = React.PropsWithChildren<{
  suppressPress: SharedValue<boolean>;
}>;

export function DragClickGuard({ children }: DragClickGuardProps) {
  return <>{children}</>;
}
