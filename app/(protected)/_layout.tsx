import { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Radar, Heart, MessageCircle, Star, User } from "lucide-react-native";
import { storage } from "@/lib/storage";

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

  useEffect(() => {
    storage.getToken().then((token) => {
      if (!token) router.replace("/(auth)/login");
    });
  }, []);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <CustomTabBar {...(props as any)} insets={insets} />
      )}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />
      ))}
    </Tabs>
  );
}

function CustomTabBar({
  state,
  navigation,
  insets,
}: {
  state: { index: number; routes: Array<{ name: string; key: string }> };
  navigation: { emit: (e: object) => { defaultPrevented: boolean }; navigate: (name: string) => void };
  insets: { bottom: number };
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
            <tab.Icon size={22} color={color} />
            <Text
              className={`text-[10px] font-medium ${
                isActive ? "text-rose-500" : "text-zinc-500"
              }`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
