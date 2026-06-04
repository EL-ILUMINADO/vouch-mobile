import { useCallback, useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { SwipeCard } from "@/components/discover/SwipeCard";
import { MatchOverlay } from "@/components/discover/MatchOverlay";
import { ActionBar } from "@/components/discover/ActionBar";
import { CARD_W, CARD_H, DAILY_LIMIT } from "@/components/discover/types";
import type { DiscoverPeer } from "@/components/discover/types";

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [stack, setStack] = useState<DiscoverPeer[]>([]);
  const [history, setHistory] = useState<DiscoverPeer[]>([]);
  const [myInterests, setMyInterests] = useState<string[]>([]);
  const [likesUsed, setLikesUsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [matchData, setMatchData] = useState<{
    peer: DiscoverPeer;
    conversationId: string;
  } | null>(null);

  useEffect(() => {
    api
      .get("/api/mobile/discover/feed")
      .then(({ data }) => {
        setStack(data.peers);
        setMyInterests(data.myInterests);
        setLikesUsed(data.likesUsed);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSwipe = useCallback(
    (dir: "left" | "right") => {
      const peer = stack[0];
      if (!peer) return;

      if (dir === "right") {
        api
          .post("/api/mobile/discover/like", { likedUserId: peer.id })
          .then(({ data }) => {
            if (data.limitReached) return;
            setLikesUsed((prev) => Math.min(prev + 1, DAILY_LIMIT));
            if (data.matched && data.conversationId) {
              setMatchData({ peer, conversationId: data.conversationId });
            }
          })
          .catch(() => {});
      }

      setStack((prev) => prev.slice(1));
      setHistory((prev) => [peer, ...prev].slice(0, 10));
    },
    [stack],
  );

  const handleUndo = () => {
    if (!history.length) return;
    const [prev, ...rest] = history;
    setHistory(rest);
    setStack((s) => [prev, ...s]);
  };

  const handlePing = async () => {
    const peer = stack[0];
    if (!peer) return;
    try {
      const { data } = await api.post("/api/mobile/discover/ping", {
        otherUserId: peer.id,
      });
      if (data.conversationId) {
        router.push(`/(protected)/chats/${data.conversationId}`);
      }
    } catch {}
  };

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" size="large" />
      </View>
    );
  }

  const current = stack[0];
  const next = stack[1];
  const likesLeft = Math.max(0, DAILY_LIMIT - likesUsed);

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {matchData && (
        <MatchOverlay
          peer={matchData.peer}
          conversationId={matchData.conversationId}
          onChat={() => {
            router.push(`/(protected)/chats/${matchData.conversationId}`);
            setMatchData(null);
          }}
          onDismiss={() => setMatchData(null)}
        />
      )}

      <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
        <Text className="text-white text-2xl font-black italic tracking-tight">
          DISCOVER.
        </Text>
        <View className="bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5">
          <Text className="text-zinc-300 text-xs font-semibold">{likesLeft} likes left</Text>
        </View>
      </View>

      <View className="flex-1 items-center justify-center" style={{ marginBottom: 8 }}>
        {!current ? (
          <Animated.View entering={FadeIn} className="items-center px-8">
            <Text className="text-5xl mb-4">✨</Text>
            <Text className="text-white text-lg font-bold mb-2">{"You've seen everyone"}</Text>
            <Text className="text-zinc-500 text-sm text-center">
              Adjust your filters or check back later for new people.
            </Text>
          </Animated.View>
        ) : (
          <View style={{ width: CARD_W, height: CARD_H, position: "relative" }}>
            {next && (
              <SwipeCard
                peer={next}
                myInterests={myInterests}
                isTop={false}
                onSwipe={handleSwipe}
              />
            )}
            <SwipeCard
              key={current.id}
              peer={current}
              myInterests={myInterests}
              isTop
              onSwipe={handleSwipe}
            />
          </View>
        )}
      </View>

      {stack.length > 0 && (
        <Text className="text-center text-[10px] font-bold text-zinc-700 uppercase tracking-widest mb-2">
          {stack.length} {stack.length === 1 ? "person" : "people"} left
        </Text>
      )}

      <ActionBar
        onUndo={handleUndo}
        onPass={() => handleSwipe("left")}
        onPing={handlePing}
        onLike={() => handleSwipe("right")}
        canUndo={history.length > 0}
        canAct={!!current}
        likesLeft={likesLeft}
        paddingBottom={insets.bottom + 8}
      />
    </View>
  );
}
