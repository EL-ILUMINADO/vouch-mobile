import { useEffect, useRef, useState } from "react";
import { Tabs, useRouter } from "expo-router";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Radar, Heart, MessageCircle, Star, User } from "lucide-react-native";
import { storage } from "@/lib/storage";
import { api } from "@/lib/api";

type TabConfig = { name: string; label: string; Icon: React.ElementType };

const TABS: TabConfig[] = [
  { name: "radar/index", label: "Radar", Icon: Radar },
  { name: "discover/index", label: "Discover", Icon: Heart },
  { name: "chats/index", label: "Chats", Icon: MessageCircle },
  { name: "likes/index", label: "Likes", Icon: Star },
  { name: "profile/index", label: "Profile", Icon: User },
];

export default function ProtectedLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [unreadCount, setUnreadCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    storage.getToken().then((token) => {
      if (!token) router.replace("/(auth)/login");
    });
  }, []);

  useEffect(() => {
    const fetchUnread = () => {
      api
        .get<{ unreadCount: number }>("/api/mobile/chats/unread")
        .then(({ data }) => setUnreadCount(data.unreadCount))
        .catch(() => {});
    };

    fetchUnread();
    intervalRef.current = setInterval(fetchUnread, 30_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <CustomTabBar {...(props as unknown as Parameters<typeof CustomTabBar>[0])} insets={insets} unreadCount={unreadCount} />
      )}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />
      ))}
      <Tabs.Screen name="chats/[id]" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="discover/[userId]" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="profile/edit" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="notifications/index" options={{ href: null, headerShown: false }} />
    </Tabs>
  );
}

function CustomTabBar({
  state,
  navigation,
  insets,
  unreadCount,
}: {
  state: { index: number; routes: { name: string; key: string }[] };
  navigation: { emit: (e: object) => { defaultPrevented: boolean }; navigate: (name: string) => void };
  insets: { bottom: number };
  unreadCount: number;
}) {
  return (
    <View
      style={{ paddingBottom: insets.bottom }}
      className="flex-row bg-zinc-950 border-t border-zinc-900 px-2"
    >
      {state.routes.map((route: { name: string; key: string }, index: number) => {
        const tab = TABS.find((t) => t.name === route.name);
        if (!tab) return null;
        const isActive = state.index === index;
        const color = isActive ? "#f43f5e" : "#71717a";
        const isChats = tab.name === "chats/index";

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!isActive && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            className="flex-1 items-center py-3 gap-0.5"
            activeOpacity={0.7}
          >
            <View>
              <tab.Icon size={22} color={color} />
              {isChats && unreadCount > 0 && (
                <View
                  className="absolute bg-rose-500 rounded-full items-center justify-center"
                  style={{ width: 14, height: 14, top: -4, right: -6 }}
                >
                  <Text className="text-white font-black" style={{ fontSize: 8 }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </View>
            <Text
              className={`text-[10px] font-medium ${isActive ? "text-rose-500" : "text-zinc-500"}`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
