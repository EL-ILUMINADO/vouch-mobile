import { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import type { RadarSignal, RadarRequestState } from "@/types/radar";

interface Props {
  signal: RadarSignal;
  state: RadarRequestState;
  remainingPings: number;
  onPing: () => Promise<void>;
  onRespond: (action: "accepted" | "declined") => Promise<void>;
  onClose: () => void;
  onOpenChat: (conversationId: string) => void;
}

function msAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return "a while ago";
  const ms = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// Slide-up bottom sheet showing signal details and ping/respond actions
export function SignalPanel({
  signal,
  state,
  remainingPings,
  onPing,
  onRespond,
  onClose,
  onOpenChat,
}: Props) {
  const [loading, setLoading] = useState(false);

  const handlePing = async () => {
    setLoading(true);
    await onPing();
    setLoading(false);
  };

  const handleRespond = async (action: "accepted" | "declined") => {
    setLoading(true);
    await onRespond(action);
    setLoading(false);
  };

  const distLabel =
    signal.distance < 0.1
      ? `${Math.round(signal.distance * 1000)}m away`
      : `${signal.distance.toFixed(2)}km away`;

  return (
    <Animated.View
      entering={SlideInDown.springify().damping(18)}
      exiting={SlideOutDown.duration(200)}
      className="absolute bottom-0 left-0 right-0 bg-zinc-900 rounded-t-3xl px-6 pt-5 pb-8 border-t border-zinc-800"
      style={{ zIndex: 40 }}
    >
      <View className="w-10 h-1 bg-zinc-700 rounded-full self-center mb-5" />

      <View className="flex-row items-start justify-between mb-1">
        <Text className="text-white text-xl font-bold">{signal.name}</Text>
        <TouchableOpacity onPress={onClose} hitSlop={10}>
          <Text className="text-zinc-500 text-sm">✕</Text>
        </TouchableOpacity>
      </View>

      <Text className="text-zinc-400 text-sm mb-0.5">
        {signal.department}
        {!signal.hideLevel ? ` · ${signal.level}` : ""}
      </Text>

      <View className="flex-row items-center gap-3 mt-2 mb-5">
        <View className="bg-zinc-800 rounded-full px-3 py-1">
          <Text className="text-zinc-300 text-xs">{distLabel}</Text>
        </View>
        <View className="bg-zinc-800 rounded-full px-3 py-1">
          <Text className="text-zinc-300 text-xs">Active {msAgo(signal.lastActiveAt)}</Text>
        </View>
      </View>

      {state.type === "none" && (
        <TouchableOpacity
          onPress={handlePing}
          disabled={loading || remainingPings === 0}
          className="bg-rose-500 rounded-2xl py-4 items-center active:bg-rose-600 disabled:opacity-50"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">
              {remainingPings === 0 ? "No pings left" : `Ping · ${remainingPings} left`}
            </Text>
          )}
        </TouchableOpacity>
      )}

      {state.type === "sent" && (
        <View className="bg-zinc-800 rounded-2xl py-4 items-center">
          <Text className="text-zinc-300 font-medium">Request sent · waiting</Text>
        </View>
      )}

      {state.type === "received" && (
        <View className="flex-row gap-3">
          <TouchableOpacity
            onPress={() => handleRespond("declined")}
            disabled={loading}
            className="flex-1 border border-zinc-700 rounded-2xl py-4 items-center"
          >
            <Text className="text-zinc-300 font-medium">Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleRespond("accepted")}
            disabled={loading}
            className="flex-1 bg-rose-500 rounded-2xl py-4 items-center active:bg-rose-600"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-bold">Accept</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {state.type === "connected" && (
        <TouchableOpacity
          onPress={() => onOpenChat(state.conversationId)}
          className="bg-zinc-700 rounded-2xl py-4 items-center active:bg-zinc-600"
        >
          <Text className="text-white font-bold">Open chat</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}
