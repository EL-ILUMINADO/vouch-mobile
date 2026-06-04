import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { SUPPORTED_UNIVERSITIES } from "@/lib/constants";

type Like = {
  id: string;
  likerId: string;
  status: string;
  createdAt: string;
  name: string;
  profileImage: string | null;
  department: string;
  university: string;
  level: string;
  hideLevel: boolean;
  interests: string[];
};

export default function LikesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [likes, setLikes] = useState<Like[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get<{ likes: Like[] }>("/api/mobile/likes");
      setLikes(data.likes);
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      <View className="px-5 pt-5 pb-3">
        <Text className="text-white text-2xl font-black italic tracking-tight">
          LIKES.
        </Text>
        <Text className="text-zinc-500 text-xs mt-1">
          {likes.length} {likes.length === 1 ? "person" : "people"} liked you
        </Text>
      </View>

      {likes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 gap-3">
          <Text className="text-3xl">⭐</Text>
          <Text className="text-white text-lg font-bold">No likes yet</Text>
          <Text className="text-zinc-500 text-sm text-center">
            {"When someone likes your profile it'll appear here."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={likes}
          keyExtractor={(l) => l.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(true); }}
              tintColor="#f43f5e"
            />
          }
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          numColumns={2}
          columnWrapperStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item: like }) => {
            const uniName =
              SUPPORTED_UNIVERSITIES.find((u) => u.id === like.university)
                ?.shortName ?? like.university;

            return (
              <TouchableOpacity
                onPress={() =>
                  router.push(`/(protected)/discover/${like.likerId}`)
                }
                activeOpacity={0.8}
                className="flex-1 mb-3 rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800"
              >
                {like.profileImage ? (
                  <Image
                    source={{ uri: like.profileImage }}
                    style={{ width: "100%", aspectRatio: 3 / 4 }}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={{ aspectRatio: 3 / 4 }}
                    className="bg-zinc-800 items-center justify-center"
                  >
                    <Text className="text-zinc-400 text-4xl font-bold">
                      {like.name?.[0]?.toUpperCase() ?? "?"}
                    </Text>
                  </View>
                )}
                <View className="p-3">
                  <Text
                    className="text-white text-sm font-bold"
                    numberOfLines={1}
                  >
                    {like.name}
                  </Text>
                  <Text className="text-zinc-500 text-xs mt-0.5">
                    {like.department}
                    {like.level && !like.hideLevel ? ` · ${like.level}` : ""}
                  </Text>
                  <Text className="text-zinc-600 text-[10px] mt-0.5">
                    {uniName}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}
