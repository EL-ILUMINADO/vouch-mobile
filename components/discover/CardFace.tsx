import { View, Text, ScrollView } from "react-native";
import { Image } from "expo-image";
import type { DiscoverPeer } from "./types";

interface Props {
  peer: DiscoverPeer;
  myInterests: string[];
  matchPct?: number;
}

// The visible face of a card: photo, name, bio, prompt, and shared interest chips
export function CardFace({ peer, myInterests, matchPct }: Props) {
  const imageUri = peer.profileImage ?? peer.images?.[0] ?? null;
  const sharedInterests = peer.interests.filter((i) => myInterests.includes(i));

  return (
    <View className="flex-1 bg-zinc-900 rounded-[28px] overflow-hidden">
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: "100%", height: "55%" }}
          contentFit="cover"
        />
      ) : (
        <View className="bg-zinc-800 items-center justify-center" style={{ height: "55%" }}>
          <Text className="text-zinc-600 text-5xl">◉</Text>
        </View>
      )}

      <View className="flex-1 px-4 pt-3 pb-4">
        <View className="flex-row items-start justify-between mb-1">
          <View className="flex-1">
            <Text className="text-white text-xl font-bold" numberOfLines={1}>
              {peer.name}
            </Text>
            <Text className="text-zinc-400 text-sm">
              {peer.department}
              {!peer.hideLevel ? ` · ${peer.level}` : ""}
            </Text>
          </View>
          {matchPct !== undefined && matchPct > 0 && (
            <View className="bg-rose-500/20 border border-rose-500/40 rounded-full px-2.5 py-1 ml-2">
              <Text className="text-rose-400 text-xs font-bold">{matchPct}% match</Text>
            </View>
          )}
        </View>

        {peer.bio_headline ? (
          <Text className="text-zinc-300 text-sm mt-1 mb-2" numberOfLines={2}>
            {peer.bio_headline}
          </Text>
        ) : null}

        {peer.prompt_question && peer.prompt_answer ? (
          <View className="bg-zinc-800 rounded-xl px-3 py-2 mb-2">
            <Text className="text-zinc-500 text-[10px] font-medium mb-0.5">
              {peer.prompt_question}
            </Text>
            <Text className="text-zinc-200 text-xs" numberOfLines={2}>
              {peer.prompt_answer}
            </Text>
          </View>
        ) : null}

        {sharedInterests.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-1.5">
              {sharedInterests.slice(0, 5).map((interest) => (
                <View
                  key={interest}
                  className="bg-rose-500/15 border border-rose-500/30 rounded-lg"
                  style={{ paddingHorizontal: 10, paddingVertical: 4 }}
                >
                  <Text className="text-rose-400 text-[10px] font-medium">{interest}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}
