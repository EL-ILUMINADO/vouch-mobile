import { View, Text } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { RadarSweep } from "./RadarSweep";
import { Blip } from "./Blip";
import type { RadarSignal, RadarRequestState } from "@/types/radar";

interface Props {
  size: number;
  range: number;
  signals: RadarSignal[];
  requestStates: Record<string, RadarRequestState>;
  selected: string | null;
  onSelect: (id: string | null) => void;
}

// The radar visualization: three rings, crosshairs, sweep, blips, and centre dot
export function RadarCanvas({ size, range, signals, requestStates, selected, onSelect }: Props) {
  return (
    <View className="flex-1 items-center justify-center">
      <View style={{ width: size, height: size, position: "relative" }}>
        {/* Outer ring */}
        <View
          className="absolute inset-0 rounded-full border border-zinc-800"
          style={{ borderWidth: 1 }}
        />

        {/* Mid ring */}
        <View
          className="absolute rounded-full border border-zinc-800"
          style={{
            width: size * 0.66,
            height: size * 0.66,
            top: size * 0.17,
            left: size * 0.17,
            borderWidth: 1,
          }}
        />

        {/* Inner ring */}
        <View
          className="absolute rounded-full border border-zinc-800"
          style={{
            width: size * 0.33,
            height: size * 0.33,
            top: size * 0.335,
            left: size * 0.335,
            borderWidth: 1,
          }}
        />

        {/* Vertical crosshair */}
        <View
          className="absolute bg-zinc-800"
          style={{ width: 1, height: size, top: 0, left: size / 2 }}
        />

        {/* Horizontal crosshair */}
        <View
          className="absolute bg-zinc-800"
          style={{ height: 1, width: size, left: 0, top: size / 2 }}
        />

        <RadarSweep size={size} />

        {/* Centre dot */}
        <View
          className="absolute bg-rose-500 rounded-full"
          style={{ width: 10, height: 10, top: size / 2 - 5, left: size / 2 - 5 }}
        />

        {signals.map((signal) => (
          <Blip
            key={signal.id}
            signal={signal}
            state={requestStates[signal.id] ?? { type: "none" }}
            isSelected={selected === signal.id}
            radarSize={size}
            radarRange={range}
            onPress={() => onSelect(selected === signal.id ? null : signal.id)}
          />
        ))}

        {signals.length === 0 && (
          <Animated.View
            entering={FadeIn}
            exiting={FadeOut}
            className="absolute inset-0 items-center justify-center"
          >
            <Text className="text-zinc-600 text-sm text-center px-8">
              No verified students in range right now
            </Text>
          </Animated.View>
        )}
      </View>

      <Text className="text-zinc-700 text-xs mt-4">
        {range}km radius · tap a signal to connect
      </Text>
    </View>
  );
}
