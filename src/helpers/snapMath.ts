import type { SnapPointItem } from './snapPointsGenerator';

export type SnapPosition = { x: number; y: number };
export type Bounds = { width: number; height: number };

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

export function resolveSnapTarget(
  x: number,
  y: number,
  velocityX: number,
  velocityY: number,
  maxX: number,
  maxY: number,
  snapPoints?: readonly SnapPointItem[],
  toss = 0.2
): SnapPosition {
  'worklet';
  const targetX = clamp(x + toss * velocityX, 0, maxX);
  const targetY = clamp(y + toss * velocityY, 0, maxY);

  if (snapPoints?.length) {
    let bestPoint: SnapPointItem | undefined;
    let bestDistance = Infinity;

    for (let i = 0; i < snapPoints.length; i++) {
      const point = snapPoints[i];
      if (!point) continue;

      const dx = targetX - point.x;
      const dy = targetY - point.y;
      const distance = dx * dx + dy * dy;

      if (distance < bestDistance) {
        bestDistance = distance;
        bestPoint = point;
      }
    }

    if (bestPoint) {
      return { x: bestPoint.x, y: bestPoint.y };
    }
  }

  const top = targetY;
  const bottom = maxY - targetY;
  const left = targetX;
  const right = maxX - targetX;
  const minDistance = Math.min(top, bottom, left, right);

  if (minDistance === top) return { x: targetX, y: 0 };
  if (minDistance === bottom) return { x: targetX, y: maxY };
  if (minDistance === left) return { x: 0, y: targetY };
  return { x: maxX, y: targetY };
}

export function resolveProportionalPosition(
  currentX: number,
  currentY: number,
  previousMaxX: number,
  previousMaxY: number,
  nextMaxX: number,
  nextMaxY: number,
  initialPosition: SnapPosition
): SnapPosition {
  'worklet';
  const ratioX = previousMaxX > 0 ? currentX / previousMaxX : initialPosition.x;
  const ratioY = previousMaxY > 0 ? currentY / previousMaxY : initialPosition.y;

  return {
    x: clamp(nextMaxX * ratioX, 0, nextMaxX),
    y: clamp(nextMaxY * ratioY, 0, nextMaxY),
  };
}
