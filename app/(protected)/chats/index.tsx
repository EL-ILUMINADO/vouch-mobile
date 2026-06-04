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
import { formatDistanceToNow } from "date-fns";
import { api } from "@/lib/api";

type Peer = { id: string; name: string; profileImage: string | null };
type LastMessage = {
  id: string;
  content: string;
  senderId: string;
  messageType: string;
  createdAt: string;
  isRead: boolean;
};
type Chat = {
  id: string;
  status: string;
  lastActivityAt: string;
  peer: Peer | null;
  lastMessage: LastMessage | null;
  unreadCount: number;
};

export default function ChatsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get<{ chats: Chat[] }>("/api/mobile/chats");
      setChats(data.chats);
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load(true);
  };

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
          CHATS.
        </Text>
      </View>

      {chats.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 gap-3">
          <Text className="text-3xl">💬</Text>
          <Text className="text-white text-lg font-bold">No chats yet</Text>
          <Text className="text-zinc-500 text-sm text-center">
            Match with someone in Discover to start a conversation.
          </Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(c) => c.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#f43f5e"
            />
          }
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          renderItem={({ item: chat }) => {
            const peer = chat.peer;
            const last = chat.lastMessage;
            const hasUnread = chat.unreadCount > 0;

            return (
              <TouchableOpacity
                onPress={() => router.push(`/(protected)/chats/${chat.id}`)}
                activeOpacity={0.7}
                className="flex-row items-center gap-4 px-5 py-4 border-b border-zinc-900/60"
              >
                {/* Avatar */}
                {peer?.profileImage ? (
                  <Image
                    source={{ uri: peer.profileImage }}
                    style={{ width: 52, height: 52, borderRadius: 26 }}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={{ width: 52, height: 52, borderRadius: 26 }}
                    className="bg-zinc-800 items-center justify-center shrink-0"
                  >
                    <Text className="text-zinc-400 text-xl font-bold">
                      {peer?.name?.[0]?.toUpperCase() ?? "?"}
                    </Text>
                  </View>
                )}

                {/* Content */}
                <View className="flex-1">
                  <View className="flex-row items-center justify-between mb-0.5">
                    <Text
                      className={`text-base font-bold ${hasUnread ? "text-white" : "text-zinc-200"}`}
                    >
                      {peer?.name ?? "Unknown"}
                    </Text>
                    {last && (
                      <Text className="text-zinc-600 text-[10px]">
                        {formatDistanceToNow(new Date(last.createdAt), {
                          addSuffix: false,
                        })}
                      </Text>
                    )}
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text
                      className={`text-sm flex-1 mr-2 ${hasUnread ? "text-zinc-200 font-semibold" : "text-zinc-500"}`}
                      numberOfLines={1}
                    >
                      {last
                        ? last.messageType === "voice"
                          ? "🎙 Voice message"
                          : last.content
                        : "No messages yet"}
                    </Text>
                    {hasUnread && (
                      <View className="bg-rose-500 rounded-full min-w-5 h-5 items-center justify-center px-1">
                        <Text className="text-white text-[10px] font-black">
                          {chat.unreadCount > 9 ? "9+" : chat.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}
