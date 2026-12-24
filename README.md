# react-native-snap-area

Creates an area that makes the sides or specific points snappable by the child on iOS, Android, and Web.

https://github.com/marqroldan/react-native-snap-area/assets/11716376/72ff1afa-7d8f-4f5c-b94d-ffb358fe6125

## Installation

```sh
npm install react-native-snap-area react-native-gesture-handler@^3 react-native-reanimated
```

The next release requires React Native Gesture Handler 3. Apps using Gesture
Handler 2 should remain on `react-native-snap-area@0.1.x`.

## Usage

```tsx
import SnapArea from 'react-native-snap-area';

const snapPoints = [
  [1, 1],
  [1, 1, 1],
  [1, 1],
];

function App() {
  return (
    <SnapArea
      constrainToBounds
      initialPosition={{ x: 1, y: 1 }}
      snapPoints={snapPoints}
    >
      <View style={{ width: 75, height: 150, backgroundColor: 'black' }} />
    </SnapArea>
  );
}
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `snapPoints` | `(1 \| 0)[][]` | — | Implicit grid of snap targets across the container. |
| `snapPointsExplicit` | `{ x: number; y: number }[]` | — | Explicit snap targets in container coordinates. |
| `wrapType` | `'edge' \| 'around'` | `'edge'` | How implicit snap targets distribute inside the container. |
| `initialPosition` | `{ x: number; y: number }` | — | Initial normalized anchor (`0`–`1`) preserved proportionally across resizes. |
| `constrainToBounds` | `boolean` | `false` | Clamps drag motion, rendering, and spring settle within container bounds. |
| `minDistance` | `number` | `6` | Pointer travel in points before dragging activates (preserves child taps). |

## Web Support

Uses the same Gesture Handler 3 `usePanGesture` implementation as native, with `touchAction="none"` and a click-capture guard that suppresses only synthetic release clicks immediately after a drag.

## Contributing

See the [contributing guide](CONTRIBUTING.md) to learn how to contribute to the repository and the development workflow.

## License

MIT

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
