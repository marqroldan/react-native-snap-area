import React from 'react';
import type { SharedValue } from 'react-native-reanimated';

type ClickCaptureEvent = {
  preventDefault: () => void;
  stopPropagation: () => void;
};

export type DragClickGuardProps = React.PropsWithChildren<{
  suppressPress: SharedValue<boolean>;
}>;

const wrapperStyle = { display: 'flex', touchAction: 'none' };

export function DragClickGuard({
  children,
  suppressPress,
}: DragClickGuardProps) {
  const onClickCapture = (event: ClickCaptureEvent) => {
    if (!suppressPress.value) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return React.createElement(
    'div',
    { style: wrapperStyle, onClickCapture },
    children
  );
}
