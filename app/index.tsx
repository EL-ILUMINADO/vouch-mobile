import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { storage } from "@/lib/storage";

export default function AuthGate() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const token = await storage.getToken();
      if (!token) {
        router.replace("/(auth)/login");
        return;
      }
      const userId = await storage.getUserId();
      if (!userId) {
        router.replace("/(auth)/login");
        return;
      }
      const onboardingDone = await storage.isOnboardingDone();
      if (!onboardingDone) {
        router.replace("/(onboarding)/photos");
        return;
      }
      router.replace("/(protected)/radar");
    })();
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-zinc-950">
      <ActivityIndicator color="#f43f5e" size="large" />
    </View>
  );
}
