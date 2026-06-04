import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { SUPPORTED_UNIVERSITIES } from "@/lib/constants";

type UserProfile = {
  id: string;
  name: string;
  department: string;
  level: string;
  hideLevel: boolean;
  university: string;
  profileImage: string | null;
  images: string[] | null;
  bio_headline: string | null;
  intent: string | null;
  social_energy: string | null;
  energy_vibe: string | null;
  interests: string[];
  verificationStatus: string;
  prompt_question: string | null;
  prompt_answer: string | null;
};

const STATUS_CONFIG: Record<string, { label: string; dot: string; text: string }> = {
  verified: { label: "Verified", dot: "bg-emerald-400", text: "text-emerald-400" },
  pending_review: { label: "Under Review", dot: "bg-amber-400", text: "text-amber-400" },
  rejected: { label: "Verification Failed", dot: "bg-rose-500", text: "text-rose-400" },
  unverified: { label: "Not Verified", dot: "bg-zinc-500", text: "text-zinc-400" },
};

export default function PeerProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    api
      .get<{ user: UserProfile }>(`/api/mobile/profile/${userId}`)
      .then((r) => setUser(r.data.user))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [userId]);

  const uniName =
    SUPPORTED_UNIVERSITIES.find((u) => u.id === user?.university)?.shortName ??
    user?.university;

  const statusCfg =
    STATUS_CONFIG[user?.verificationStatus ?? "unverified"] ??
    STATUS_CONFIG.unverified;

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" />
      </View>
    );
  }

  if (error || !user) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center px-8 gap-4">
        <Text className="text-zinc-400 text-sm text-center">
          Could not load profile.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-zinc-800 rounded-2xl px-6 py-3"
        >
          <Text className="text-white font-semibold">Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-zinc-950">
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {/* Hero */}
        <View className="relative">
          <View className="h-32 bg-zinc-900" />
          <View className="absolute bottom-0 left-6 translate-y-12">
            {user.profileImage ? (
              <Image
                source={{ uri: user.profileImage }}
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  borderWidth: 3,
                  borderColor: "#09090b",
                }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  borderWidth: 3,
                  borderColor: "#09090b",
                }}
                className="bg-zinc-800 items-center justify-center"
              >
                <Text className="text-zinc-400 text-3xl font-bold">
                  {user.name?.[0]?.toUpperCase() ?? "?"}
                </Text>
              </View>
            )}
          </View>

          {/* Back button */}
          <TouchableOpacity
            onPress={() => router.back()}
            className="absolute bg-black/40 rounded-full w-9 h-9 items-center justify-center"
            style={{ top: insets.top + 12, left: 16 }}
          >
            <Text className="text-white text-base">←</Text>
          </TouchableOpacity>
        </View>

        <View className="px-6 pt-16 pb-2">
          <View className="flex-row items-start justify-between mb-1">
            <Text className="text-white text-2xl font-bold flex-1 mr-3">
              {user.name}
            </Text>
            <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800">
              <View className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
              <Text className={`text-xs font-bold ${statusCfg.text}`}>
                {statusCfg.label}
              </Text>
            </View>
          </View>

          <Text className="text-zinc-400 text-sm mb-0.5">
            {user.department}
            {user.level && !user.hideLevel ? ` · ${user.level}` : ""}
          </Text>
          <Text className="text-zinc-500 text-xs mb-5">{uniName}</Text>

          {user.bio_headline ? (
            <Text className="text-zinc-200 text-sm leading-relaxed mb-5">
              {user.bio_headline}
            </Text>
          ) : null}

          {user.prompt_question && user.prompt_answer ? (
            <View className="bg-zinc-900 rounded-2xl px-4 py-3 mb-5">
              <Text className="text-zinc-500 text-xs mb-1">
                {user.prompt_question}
              </Text>
              <Text className="text-white text-sm font-semibold">
                {user.prompt_answer}
              </Text>
            </View>
          ) : null}

          {(user.intent || user.social_energy || user.energy_vibe) ? (
            <View className="flex-row flex-wrap gap-2 mb-5">
              {[user.intent, user.social_energy, user.energy_vibe]
                .filter(Boolean)
                .map((tag) => (
                  <View
                    key={tag}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg"
                    style={{ paddingHorizontal: 12, paddingVertical: 6 }}
                  >
                    <Text className="text-zinc-300 text-xs font-medium">
                      {tag}
                    </Text>
                  </View>
                ))}
            </View>
          ) : null}

          {user.interests && user.interests.length > 0 ? (
            <View className="mb-5">
              <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">
                Interests
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {user.interests.slice(0, 12).map((interest) => (
                  <View
                    key={interest}
                    className="bg-zinc-900 border border-zinc-800 rounded-lg"
                    style={{ paddingHorizontal: 10, paddingVertical: 5 }}
                  >
                    <Text className="text-zinc-300 text-xs">{interest}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {user.images && user.images.length > 1 ? (
            <View className="mb-5">
              <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">
                Photos
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {user.images.map((uri, i) => (
                    <Image
                      key={i}
                      source={{ uri }}
                      style={{ width: 90, height: 120, borderRadius: 12 }}
                      contentFit="cover"
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
