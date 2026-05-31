import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Share,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";

type Code = { id: string; code: string; isUsed: boolean; isPublic: boolean };

export default function CodesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [codes, setCodes] = useState<Code[]>([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ codes: Code[]; availableCount: number }>("/api/mobile/profile/codes")
      .then((r) => {
        setCodes(r.data.codes);
        setAvailableCount(r.data.availableCount);
      })
      .finally(() => setLoading(false));
  }, []);

  const shareCode = async (code: string) => {
    try {
      await Share.share({
        message: `Join me on Vouch — a campus-only social app. Use my code to register: ${code}\n\nDownload Vouch and enter the code when signing up.`,
      });
    } catch {
      // user cancelled
    }
  };

  const togglePublic = async (codeId: string, current: boolean) => {
    setToggling(codeId);
    try {
      await api.patch("/api/mobile/profile/codes", { codeId, isPublic: !current });
      setCodes((prev) =>
        prev.map((c) => (c.id === codeId ? { ...c, isPublic: !current } : c))
      );
    } catch {
      Alert.alert("Error", "Could not update visibility.");
    } finally {
      setToggling(null);
    }
  };

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-zinc-900">
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 items-center justify-center mr-2">
          <Text className="text-zinc-400 text-lg">←</Text>
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold flex-1">My Vouch Codes</Text>
        {!loading && (
          <View className="bg-zinc-800 rounded-full px-3 py-1">
            <Text className="text-zinc-300 text-xs font-bold">{availableCount} active</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#f43f5e" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
        >
          {codes.length === 0 ? (
            <View className="items-center py-16 gap-2">
              <Text className="text-zinc-400 text-sm font-medium">No codes yet.</Text>
              <Text className="text-zinc-600 text-xs text-center">
                Codes are generated when someone uses your invitation.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {codes.map((c) => (
                <View
                  key={c.id}
                  className={`bg-zinc-900 border rounded-2xl px-5 py-4 ${
                    c.isUsed ? "border-zinc-800 opacity-50" : "border-rose-500/20"
                  }`}
                >
                  <View className="flex-row items-center justify-between mb-3">
                    <Text
                      className={`font-mono text-xl font-black tracking-widest ${
                        c.isUsed ? "text-zinc-500 line-through" : "text-white"
                      }`}
                    >
                      {c.code}
                    </Text>
                    <View
                      className={`px-2.5 py-1 rounded-full ${
                        c.isUsed ? "bg-zinc-800" : "bg-emerald-500/15"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-black uppercase tracking-widest ${
                          c.isUsed ? "text-zinc-500" : "text-emerald-400"
                        }`}
                      >
                        {c.isUsed ? "Used" : "Active"}
                      </Text>
                    </View>
                  </View>

                  {!c.isUsed && (
                    <View className="flex-row items-center gap-2">
                      <TouchableOpacity
                        onPress={() => shareCode(c.code)}
                        className="flex-1 bg-rose-500 rounded-xl py-2.5 items-center"
                      >
                        <Text className="text-white text-xs font-bold">Share</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => togglePublic(c.id, c.isPublic)}
                        disabled={toggling === c.id}
                        className={`flex-1 rounded-xl py-2.5 items-center border ${
                          c.isPublic
                            ? "bg-zinc-800 border-zinc-700"
                            : "bg-zinc-900 border-zinc-700"
                        }`}
                      >
                        {toggling === c.id ? (
                          <ActivityIndicator size="small" color="#a1a1aa" />
                        ) : (
                          <Text className="text-zinc-300 text-xs font-semibold">
                            {c.isPublic ? "Public ✓" : "Make public"}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          <Text className="text-zinc-600 text-xs text-center leading-relaxed mt-6 px-4">
            You are permanently responsible for the behaviour of anyone you vouch onto the platform.
          </Text>
        </ScrollView>
      )}
    </View>
  );
}
