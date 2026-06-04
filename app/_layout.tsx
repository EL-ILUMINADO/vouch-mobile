import "../global.css";
import { useEffect, useRef, useState } from "react";
import { Slot, useRouter } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { Text, Animated, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import NetInfo from "@react-native-community/netinfo";
import { api } from "@/lib/api";
import { storage } from "@/lib/storage";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerPushToken() {
  try {
    const authToken = await storage.getToken();
    if (!authToken) return;

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    await api.post("/api/mobile/push/register", { token: tokenData.data });
  } catch {
    // Non-fatal
  }
}

// Map actionUrl patterns to expo-router paths
function resolveDeepLink(actionUrl: string | undefined): string | null {
  if (!actionUrl) return null;
  // /uplink/<id> → chat thread
  const uplinkMatch = actionUrl.match(/^\/uplink\/([a-z0-9-]+)$/);
  if (uplinkMatch) return `/(protected)/chats/${uplinkMatch[1]}`;
  // /discover/<id> → peer profile
  const discoverMatch = actionUrl.match(/^\/discover\/([a-z0-9-]+)$/);
  if (discoverMatch) return `/(protected)/discover/${discoverMatch[1]}`;
  return null;
}

function OfflineBanner() {
  const opacity = useRef(new Animated.Value(0)).current;
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const isOffline = state.isConnected === false;
      setOffline(isOffline);
      Animated.timing(opacity, {
        toValue: isOffline ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
    return unsub;
  }, [opacity]);

  if (!offline) return null;

  return (
    <Animated.View
      style={{ opacity }}
      className="absolute top-0 left-0 right-0 z-50 bg-zinc-800 items-center py-2 px-4"
    >
      <Text className="text-zinc-300 text-xs font-semibold">
        No internet connection
      </Text>
    </Animated.View>
  );
}

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    registerPushToken();
  }, []);

  // Handle notification taps → deep link
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { actionUrl?: string }
        | undefined;
      const path = resolveDeepLink(data?.actionUrl);
      if (path) {
        // Small delay to let the navigator mount
        setTimeout(() => router.push(path as Parameters<typeof router.push>[0]), 300);
      }
    });
    return () => sub.remove();
  }, [router]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#09090b" }}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor="#09090b" />
        <OfflineBanner />
        <Slot />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
