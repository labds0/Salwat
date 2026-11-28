import { memo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

/**
 * الخاتم: نجمة ثمانية من مربعين فوق بعض (الثاني مدوَّر ٤٥°).
 * هي أبسط وحدة في الزخرفة الهندسية الإسلامية، وبتتعمل هنا من View عادي بدون أي مكتبة.
 */
export function Khatam({
  size,
  color,
  filled,
  borderWidth = 1,
  style,
}: {
  size: number;
  color: string;
  filled?: boolean;
  borderWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const side = size / Math.SQRT2;
  const offset = (size - side) / 2;
  const square: ViewStyle = {
    position: 'absolute',
    width: side,
    height: side,
    left: offset,
    top: offset,
    ...(filled ? { backgroundColor: color } : { borderWidth, borderColor: color }),
  };
  return (
    <View style={[{ width: size, height: size }, style]}>
      <View style={square} />
      <View style={[square, { transform: [{ rotate: '45deg' }] }]} />
    </View>
  );
}

/**
 * رقعة نجوم متراصّة بالتبادل. بتتخفّف كل ما نزلنا لتحت،
 * فبتدّي إحساس الإضاءة من فوق من غير تدرّج لوني.
 */
function StarPatternBase({ cell = 44, color }: { cell?: number; color: string }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setBox((current) => (current && current.w === width && current.h === height ? current : { w: width, h: height }));
  }

  const rows = box ? Math.ceil(box.h / (cell * 0.5)) + 1 : 0;
  const cols = box ? Math.ceil(box.w / cell) + 2 : 0;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      {Array.from({ length: rows }, (_, r) => (
        <View
          key={r}
          style={{
            position: 'absolute',
            top: r * cell * 0.5 - cell / 2,
            left: r % 2 === 0 ? -cell / 2 : -cell,
            flexDirection: 'row',
            opacity: Math.max(0.1, 1 - r / (rows * 0.85)),
          }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <Khatam key={c} size={cell * 0.78} color={color} style={{ marginRight: cell * 0.22 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

export const StarPattern = memo(StarPatternBase);
