import { useCallback } from "react";
import { View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { CardFace } from "./CardFace";
import { SCREEN_W, CARD_W, CARD_H, SWIPE_THRESHOLD, calcMatch } from "./types";
import type { DiscoverPeer } from "./types";

interface Props {
  peer: DiscoverPeer;
  myInterests: string[];
  isTop: boolean;
  onSwipe: (dir: "left" | "right") => void;
}

// Gesture-driven card that flies off screen when swiped past the threshold.
// Non-top cards render as a static preview behind the active card.
export function SwipeCard({ peer, myInterests, isTop, onSwipe }: Props) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isAnimating = useSharedValue(false);
  const matchPct = calcMatch(myInterests, peer.interests);

  const flyOff = useCallback(
    (dir: "left" | "right") => {
      const toX = dir === "right" ? SCREEN_W * 1.5 : -SCREEN_W * 1.5;
      translateX.value = withTiming(toX, { duration: 280 });
      translateY.value = withTiming(-80, { duration: 280 });
      setTimeout(() => {
        runOnJS(onSwipe)(dir);
        translateX.value = 0;
        translateY.value = 0;
        isAnimating.value = false;
      }, 300);
    },
    [onSwipe, translateX, translateY, isAnimating],
  );

  const gesture = Gesture.Pan()
    .onUpdate((e) => {
      if (!isTop || isAnimating.value) return;
      translateX.value = e.translationX;
      translateY.value = e.translationY * 0.3;
    })
    .onEnd((e) => {
      if (!isTop || isAnimating.value) return;
      if (Math.abs(e.translationX) > SWIPE_THRESHOLD) {
        isAnimating.value = true;
        runOnJS(flyOff)(e.translationX > 0 ? "right" : "left");
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_W / 2, 0, SCREEN_W / 2],
      [-18, 0, 18],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
      ],
    };
  });

  const likeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [10, SWIPE_THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));

  const passOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-SWIPE_THRESHOLD, -10], [1, 0], Extrapolation.CLAMP),
  }));

  if (!isTop) {
    return (
      <View
        style={{
          position: "absolute",
          width: CARD_W,
          height: CARD_H,
          transform: [{ scale: 0.95 }, { translateY: 14 }],
          zIndex: 0,
        }}
      >
        <CardFace peer={peer} myInterests={myInterests} />
      </View>
    );
  }

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[{ position: "absolute", width: CARD_W, height: CARD_H, zIndex: 1 }, cardStyle]}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 24,
              right: 20,
              zIndex: 10,
              backgroundColor: "#22c55e",
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 8,
              transform: [{ rotate: "12deg" }],
              borderWidth: 2,
              borderColor: "#fff",
            },
            likeOpacity,
          ]}
        >
          <Text style={{ color: "#fff", fontWeight: "900", fontSize: 13 }}>LIKE ♥</Text>
        </Animated.View>

        <Animated.View
          style={[
            {
              position: "absolute",
              top: 24,
              left: 20,
              zIndex: 10,
              backgroundColor: "#f43f5e",
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 8,
              transform: [{ rotate: "-12deg" }],
              borderWidth: 2,
              borderColor: "#fff",
            },
            passOpacity,
          ]}
        >
          <Text style={{ color: "#fff", fontWeight: "900", fontSize: 13 }}>PASS</Text>
        </Animated.View>

        <CardFace peer={peer} myInterests={myInterests} matchPct={matchPct} />
      </Animated.View>
    </GestureDetector>
  );
}
