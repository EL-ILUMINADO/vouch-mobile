import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  AppState,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatDistanceToNow } from "date-fns";
import { api } from "@/lib/api";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
};

const TYPE_EMOJI: Record<string, string> = {
  match: "💞",
  like_received: "❤️",
  radar_request: "📡",
  radar_accepted: "✅",
  message_reaction: "😄",
  irl_vouch: "🤝",
  admin: "🔔",
};

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get<{ notifications: Notification[] }>("/api/mobile/notifications");
      setNotifications(data.notifications);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/api/mobile/notifications");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 10s when foregrounded
    intervalRef.current = setInterval(fetchNotifications, 10_000);

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        fetchNotifications();
        intervalRef.current = setInterval(fetchNotifications, 10_000);
      } else {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
    };
  }, []);

  // Mark all read when screen opens
  useEffect(() => {
    if (!loading && notifications.some((n) => !n.isRead)) {
      markAllRead();
    }
  }, [loading]);

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-zinc-900">
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 items-center justify-center mr-2">
          <Text className="text-zinc-400 text-lg">←</Text>
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold flex-1">Notifications</Text>
        {unread > 0 && (
          <View className="bg-rose-500 rounded-full w-5 h-5 items-center justify-center">
            <Text className="text-white text-[10px] font-black">{unread > 9 ? "9+" : unread}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#f43f5e" />
        </View>
      ) : notifications.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Text className="text-3xl">🔔</Text>
          <Text className="text-zinc-400 text-sm text-center">
            {"No notifications yet. When people ping, match, or react — it'll show here."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          renderItem={({ item: n }) => (
            <TouchableOpacity
              className={`flex-row items-start gap-4 px-5 py-4 border-b border-zinc-900/60 ${
                !n.isRead ? "bg-zinc-900/30" : ""
              }`}
              activeOpacity={0.7}
            >
              {/* Icon */}
              <View className="w-10 h-10 rounded-full bg-zinc-900 items-center justify-center shrink-0 mt-0.5">
                <Text className="text-lg">{TYPE_EMOJI[n.type] ?? "🔔"}</Text>
              </View>

              {/* Content */}
              <View className="flex-1">
                <View className="flex-row items-start justify-between gap-2">
                  <Text className={`text-sm font-semibold flex-1 ${!n.isRead ? "text-white" : "text-zinc-300"}`}>
                    {n.title}
                  </Text>
                  {!n.isRead && (
                    <View className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                  )}
                </View>
                <Text className="text-zinc-400 text-xs mt-0.5 leading-relaxed">{n.body}</Text>
                <Text className="text-zinc-600 text-[10px] mt-1">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
