import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

interface Props {
  size: number;
}

// Rotating sweep line — conic gradient approximated with a wedge shape
export function RadarSweep({ size }: Props) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 3000, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        },
        sweepStyle,
      ]}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: size / 2,
          width: size / 2,
          height: size / 2,
          borderTopRightRadius: size / 2,
          opacity: 0.25,
          backgroundColor: "#f43f5e",
          transformOrigin: "bottom left",
        }}
      />
    </Animated.View>
  );
}
