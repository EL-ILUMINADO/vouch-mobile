import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, Dimensions, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { Bell } from "lucide-react-native";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { RadarCanvas } from "@/components/radar/RadarCanvas";
import { SignalPanel } from "@/components/radar/SignalPanel";
import { GatedScreen } from "@/components/radar/GatedScreen";
import type { RadarRequestState, RadarResponse } from "@/types/radar";

const { width: SCREEN_W } = Dimensions.get("window");
const RADAR_SIZE = Math.min(SCREEN_W - 40, 340);
const RADAR_RANGE = 1.5;

export default function RadarScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const statesRef = useRef<Record<string, RadarRequestState>>({});

  const selectedSignal = data?.signals.find((s) => s.id === selected) ?? null;
  const selectedState: RadarRequestState = selected
    ? (statesRef.current[selected] ?? { type: "none" })
    : { type: "none" };

  const fetchRadar = useCallback(async () => {
    try {
      const { data: res } = await api.get<RadarResponse>("/api/mobile/radar");
      statesRef.current = res.requestStates;
      setData(res);
    } catch {
      // silently retry on next focus
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRadar();
  }, [fetchRadar]);

  const handlePing = async () => {
    if (!selected) return;
    try {
      const { data: res } = await api.post("/api/mobile/radar/ping", {
        targetUserId: selected,
      });
      if (res.matched && res.conversationId) {
        router.push(`/(protected)/chats/${res.conversationId}`);
        return;
      }
      statesRef.current[selected] = { type: "sent" };
      setData((prev) => prev && { ...prev, remainingPings: prev.remainingPings - 1 });
      setSelected(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      if (msg) alert(msg);
    }
  };

  const handleRespond = async (action: "accepted" | "declined") => {
    if (!selected) return;
    const state = statesRef.current[selected];
    if (state?.type !== "received") return;
    try {
      const { data: res } = await api.post("/api/mobile/radar/respond", {
        requestId: state.requestId,
        action,
      });
      if (action === "accepted" && res.conversationId) {
        router.push(`/(protected)/chats/${res.conversationId}`);
        return;
      }
      statesRef.current[selected] = { type: "none" };
      setSelected(null);
    } catch {}
  };

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" size="large" />
      </View>
    );
  }

  if (data?.isGated) {
    return (
      <GatedScreen
        verificationStatus={data.verificationStatus}
        paddingTop={insets.top}
      />
    );
  }

  if (data?.pingsDepleted) {
    return (
      <View
        className="flex-1 bg-zinc-950 items-center justify-center px-8"
        style={{ paddingTop: insets.top }}
      >
        <Text className="text-4xl mb-4">🔋</Text>
        <Text className="text-white text-xl font-bold mb-2">Radar cooling down</Text>
        <Text className="text-zinc-400 text-sm text-center">
          {"You've used all 10 pings this week. Head to Discover to keep connecting."}
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/(protected)/discover")}
          className="mt-6 bg-rose-500 rounded-2xl px-8 py-4"
        >
          <Text className="text-white font-bold">Go to Discover</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const signals = data?.signals ?? [];
  const remainingPings = data?.remainingPings ?? 0;
  const isPendingReview = data?.isPending === true;

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {isPendingReview && (
        <View className="mx-4 mt-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl px-4 py-3 flex-row items-center gap-3">
          <Text className="text-base">⏳</Text>
          <View className="flex-1">
            <Text className="text-amber-400 text-xs font-bold">Under review</Text>
            <Text className="text-amber-300/70 text-[11px] mt-0.5">
              Your selfie is being reviewed. Full access unlocks in 6–24 hours.
            </Text>
          </View>
        </View>
      )}

      <View className="flex-row items-center justify-between px-5 pt-4 pb-3">
        <View>
          <Text className="text-white text-2xl font-bold tracking-tight">Radar</Text>
          <Text className="text-zinc-500 text-xs mt-0.5">
            {signals.length === 0
              ? "No signals in range"
              : `${signals.length} signal${signals.length !== 1 ? "s" : ""} nearby`}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5">
            <Text className="text-rose-400 text-sm font-semibold">
              {remainingPings} ping{remainingPings !== 1 ? "s" : ""}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(protected)/notifications")}
            className="w-9 h-9 bg-zinc-900 border border-zinc-800 rounded-full items-center justify-center"
          >
            <Bell size={16} color="#a1a1aa" />
          </TouchableOpacity>
        </View>
      </View>

      <RadarCanvas
        size={RADAR_SIZE}
        range={RADAR_RANGE}
        signals={signals}
        requestStates={statesRef.current}
        selected={selected}
        onSelect={setSelected}
      />

      {selectedSignal && (
        <>
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(150)}
            onTouchEnd={() => setSelected(null)}
            className="absolute inset-0 bg-black/40"
            style={{ zIndex: 30 }}
          />
          <SignalPanel
            signal={selectedSignal}
            state={selectedState}
            remainingPings={remainingPings}
            onPing={handlePing}
            onRespond={handleRespond}
            onClose={() => setSelected(null)}
            onOpenChat={(id) => router.push(`/(protected)/chats/${id}`)}
          />
        </>
      )}
    </View>
  );
}
