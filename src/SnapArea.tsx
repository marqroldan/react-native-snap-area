import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { DragClickGuard } from './DragClickGuard';
import {
  clamp,
  resolveProportionalPosition,
  resolveSnapTarget,
} from './helpers/snapMath';
import type { Bounds, SnapPosition } from './helpers/snapMath';
import { snapPointsGenerator } from './helpers/snapPointsGenerator';
import type {
  SnapPointItem,
  SnapPointsImplicit,
  WrapTypes,
} from './helpers/snapPointsGenerator';

export type SnapAreaProps = React.PropsWithChildren<{
  constrainToBounds?: boolean;
  initialPosition?: SnapPosition;
  minDistance?: number;
  snapPoints?: SnapPointsImplicit;
  snapPointsExplicit?: SnapPointItem[];
  wrapType?: WrapTypes;
}>;

const isWeb = Platform.OS === 'web';
const EMPTY_BOUNDS: Bounds = { width: 0, height: 0 };

const styles = StyleSheet.create({
  area: { width: '100%', height: '100%' },
  child: { position: 'absolute' },
});

export function SnapArea({
  children,
  constrainToBounds = false,
  initialPosition,
  minDistance = 6,
  snapPoints,
  snapPointsExplicit,
  wrapType,
}: SnapAreaProps) {
  const transX = useSharedValue(0);
  const transY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const suppressPress = useSharedValue(false);
  const positioned = useSharedValue(!initialPosition);
  const previousRange = useSharedValue<Bounds>(EMPTY_BOUNDS);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const [parent, setParent] = useState<Bounds>(EMPTY_BOUNDS);
  const [child, setChild] = useState<Bounds>(EMPTY_BOUNDS);

  const maxX = Math.max(0, parent.width - child.width);
  const maxY = Math.max(0, parent.height - child.height);
  const ready =
    parent.width > 0 &&
    parent.height > 0 &&
    child.width > 0 &&
    child.height > 0;

  const resolvedPoints = useMemo<SnapPointItem[]>(() => {
    const candidates =
      snapPointsExplicit ??
      (snapPoints?.length
        ? snapPointsGenerator(maxX, maxY, snapPoints, wrapType)
        : []);

    return candidates
      .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
      .map((point) => ({
        x: clamp(point.x, 0, maxX),
        y: clamp(point.y, 0, maxY),
      }));
  }, [maxX, maxY, snapPoints, snapPointsExplicit, wrapType]);

  useLayoutEffect(() => {
    if (!ready) return;

    cancelAnimation(transX);
    cancelAnimation(transY);

    if (initialPosition) {
      const next = resolveProportionalPosition(
        transX.value,
        transY.value,
        previousRange.value.width,
        previousRange.value.height,
        maxX,
        maxY,
        initialPosition
      );
      transX.value = next.x;
      transY.value = next.y;
      previousRange.value = { width: maxX, height: maxY };
      positioned.value = true;
      return;
    }

    const target = resolveSnapTarget(
      transX.value,
      transY.value,
      0,
      0,
      maxX,
      maxY,
      resolvedPoints
    );
    transX.value = withSpring(target.x, {
      velocity: 0,
      overshootClamping: constrainToBounds,
    });
    transY.value = withSpring(target.y, {
      velocity: 0,
      overshootClamping: constrainToBounds,
    });
    previousRange.value = { width: maxX, height: maxY };
    positioned.value = true;
  }, [
    constrainToBounds,
    initialPosition,
    maxX,
    maxY,
    positioned,
    previousRange,
    ready,
    resolvedPoints,
    transX,
    transY,
  ]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) {
        clearTimeout(resetTimer.current);
      }
      suppressPress.value = false;
      cancelAnimation(transX);
      cancelAnimation(transY);
    };
  }, [suppressPress, transX, transY]);

  const panGesture = usePanGesture({
    minDistance,
    runOnJS: isWeb,
    onBegin: () => {
      if (isWeb && resetTimer.current) {
        clearTimeout(resetTimer.current);
      }
      cancelAnimation(transX);
      cancelAnimation(transY);
      startX.value = transX.value;
      startY.value = transY.value;
    },
    onActivate: () => {
      if (isWeb) {
        suppressPress.value = true;
      }
    },
    onUpdate: (event) => {
      const nextX = startX.value + event.translationX;
      const nextY = startY.value + event.translationY;
      transX.value = constrainToBounds ? clamp(nextX, 0, maxX) : nextX;
      transY.value = constrainToBounds ? clamp(nextY, 0, maxY) : nextY;
    },
    onDeactivate: (event) => {
      if (event.canceled) {
        transX.value = clamp(startX.value, 0, maxX);
        transY.value = clamp(startY.value, 0, maxY);
        return;
      }

      const target = resolveSnapTarget(
        transX.value,
        transY.value,
        event.velocityX,
        event.velocityY,
        maxX,
        maxY,
        resolvedPoints
      );
      transX.value = withSpring(target.x, {
        velocity: event.velocityX,
        overshootClamping: constrainToBounds,
      });
      transY.value = withSpring(target.y, {
        velocity: event.velocityY,
        overshootClamping: constrainToBounds,
      });
    },
    onFinalize: () => {
      if (!isWeb) return;
      if (resetTimer.current) {
        clearTimeout(resetTimer.current);
      }
      // RN Web dispatches a synthetic click after pointer release on drag end.
      resetTimer.current = setTimeout(() => {
        suppressPress.value = false;
      }, 0);
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: positioned.value ? 1 : 0,
    transform: [
      {
        translateX: constrainToBounds
          ? clamp(transX.value, 0, maxX)
          : transX.value,
      },
      {
        translateY: constrainToBounds
          ? clamp(transY.value, 0, maxY)
          : transY.value,
      },
    ],
  }));

  const onLayoutParent = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setParent({ width, height });
  };

  const onLayoutChild = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setChild({ width, height });
  };

  return (
    <View
      style={styles.area}
      onLayout={onLayoutParent}
      pointerEvents="box-none"
    >
      <GestureDetector gesture={panGesture} touchAction="none">
        <Animated.View
          collapsable={false}
          style={[styles.child, animatedStyle]}
        >
          <DragClickGuard suppressPress={suppressPress}>
            <View onLayout={onLayoutChild}>
              {React.Children.only(children)}
            </View>
          </DragClickGuard>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
