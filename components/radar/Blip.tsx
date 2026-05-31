import { useEffect } from "react";
import { View, Pressable } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from "react-native-reanimated";
import type { RadarSignal, RadarRequestState } from "@/types/radar";

interface Props {
  signal: RadarSignal;
  state: RadarRequestState;
  isSelected: boolean;
  radarSize: number;
  radarRange: number;
  onPress: () => void;
}

// A single pulsing blip positioned in polar coordinates on the radar canvas
export function Blip({ signal, state, isSelected, radarSize, radarRange, onPress }: Props) {
  const pulse = useSharedValue(0);
  const hasIncoming = state.type === "received";

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 0.5, 1], [0.4, 0, 0]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 2.2]) }],
  }));

  // 0° points up (12 o'clock) using the -90° offset
  const radians = ((signal.angle - 90) * Math.PI) / 180;
  const radius = (signal.distance / radarRange) * (radarSize / 2 - 16);
  const x = radarSize / 2 + radius * Math.cos(radians);
  const y = radarSize / 2 + radius * Math.sin(radians);

  const dotColor = isSelected ? "#ffffff" : hasIncoming ? "#fbbf24" : "#f43f5e";
  const ringColor = hasIncoming ? "#fbbf24" : "#f43f5e";

  return (
    <Pressable
      onPress={onPress}
      style={{ position: "absolute", left: x - 11, top: y - 11, zIndex: 20 }}
      hitSlop={8}
    >
      <View style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: ringColor,
            },
            pulseStyle,
          ]}
        />
        <View
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: dotColor,
            borderWidth: 2,
            borderColor: isSelected ? "#f43f5e" : "#09090b",
            transform: [{ scale: isSelected ? 1.3 : 1 }],
          }}
        />
      </View>
    </Pressable>
  );
}
