import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogOut, Ticket, Pencil } from "lucide-react-native";
import { storage } from "@/lib/storage";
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

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  verified: {
    label: "Verified",
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
  },
  pending_review: {
    label: "Under Review",
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    dot: "bg-amber-400",
  },
  rejected: {
    label: "Verification Failed",
    bg: "bg-rose-500/10",
    text: "text-rose-400",
    dot: "bg-rose-500",
  },
  unverified: {
    label: "Not Verified",
    bg: "bg-zinc-800",
    text: "text-zinc-400",
    dot: "bg-zinc-500",
  },
};

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    api
      .get<{ user: UserProfile }>("/api/mobile/profile/me")
      .then((r) => setUser(r.data.user))
      .catch(() => setFetchError(true))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await storage.clearAll();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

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

  if (fetchError || !user) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center px-8 gap-4">
        <Text className="text-zinc-400 text-sm text-center">
          Could not load profile. Your session may have expired.
        </Text>
        <TouchableOpacity
          onPress={async () => {
            await storage.clearAll();
            router.replace("/(auth)/login");
          }}
          className="bg-rose-500 rounded-2xl px-6 py-3"
        >
          <Text className="text-white font-semibold">Log in again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-zinc-950"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    >
      {/* Hero — cover photo + avatar */}
      <View className="relative">
        {/* Cover strip */}
        <View className="h-32 bg-zinc-900" />

        {/* Profile photo */}
        <View className="absolute bottom-0 left-6 translate-y-12">
          {user?.profileImage ? (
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
                {user?.name?.[0]?.toUpperCase() ?? "?"}
              </Text>
            </View>
          )}
        </View>

        {/* Header actions */}
        <View
          className="absolute top-4 right-4 flex-row gap-2"
          style={{ paddingTop: insets.top }}
        >
          <TouchableOpacity
            onPress={handleLogout}
            className="w-9 h-9 rounded-full bg-black/40 items-center justify-center"
          >
            <LogOut size={16} color="#a1a1aa" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Info section */}
      <View className="px-6 pt-16 pb-2">
        {/* Name + status */}
        <View className="flex-row items-start justify-between mb-1">
          <Text className="text-white text-2xl font-bold flex-1 mr-3">
            {user?.name}
          </Text>
          <View
            className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full ${statusCfg.bg}`}
          >
            <View className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
            <Text className={`text-xs font-bold ${statusCfg.text}`}>
              {statusCfg.label}
            </Text>
          </View>
        </View>

        {/* Meta */}
        <Text className="text-zinc-400 text-sm mb-1">
          {user.department}
          {user.level && !user.hideLevel ? ` · ${user.level}` : ""}
        </Text>
        <Text className="text-zinc-500 text-xs mb-4">{uniName}</Text>

        {/* Verification CTA for unverified */}
        {user?.verificationStatus === "unverified" && (
          <TouchableOpacity
            onPress={() => router.push("/(onboarding)/photos")}
            className="bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-3 mb-5 flex-row items-center gap-3"
          >
            <Text className="text-rose-400 text-sm font-bold flex-1">
              Complete verification to unlock the app
            </Text>
            <Text className="text-rose-400 text-base">→</Text>
          </TouchableOpacity>
        )}

        {/* Bio headline */}
        {user?.bio_headline ? (
          <Text className="text-zinc-200 text-sm leading-relaxed mb-5">
            {user.bio_headline}
          </Text>
        ) : null}

        {/* Prompt */}
        {user?.prompt_question && user?.prompt_answer ? (
          <View className="bg-zinc-900 rounded-2xl px-4 py-3 mb-5">
            <Text className="text-zinc-500 text-xs mb-1">
              {user.prompt_question}
            </Text>
            <Text className="text-white text-sm font-semibold">
              {user.prompt_answer}
            </Text>
          </View>
        ) : null}

        {/* Vibe tags */}
        {(user?.intent || user?.social_energy || user?.energy_vibe) && (
          <View className="flex-row flex-wrap gap-2 mb-5">
            {[user?.intent, user?.social_energy, user?.energy_vibe]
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
        )}

        {/* Interests */}
        {user?.interests && user.interests.length > 0 && (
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
        )}

        {/* Gallery strip */}
        {user?.images && user.images.length > 1 && (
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
        )}
      </View>

      {/* Divider */}
      <View className="h-px bg-zinc-900 mx-6 mb-4" />

      {/* Actions */}
      <View className="px-6 gap-3">
        <TouchableOpacity
          onPress={() => router.push("/(protected)/profile/edit")}
          className="flex-row items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4"
        >
          <Pencil size={18} color="#f43f5e" />
          <View className="flex-1">
            <Text className="text-white text-sm font-semibold">Edit Profile</Text>
            <Text className="text-zinc-500 text-xs mt-0.5">
              Update bio, interests and preferences
            </Text>
          </View>
          <Text className="text-zinc-600 text-base">›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/(protected)/profile/codes")}
          className="flex-row items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4"
        >
          <Ticket size={18} color="#f43f5e" />
          <View className="flex-1">
            <Text className="text-white text-sm font-semibold">
              My Vouch Codes
            </Text>
            <Text className="text-zinc-500 text-xs mt-0.5">
              Share codes with friends to invite them
            </Text>
          </View>
          <Text className="text-zinc-600 text-base">›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLogout}
          className="flex-row items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4"
        >
          <LogOut size={18} color="#71717a" />
          <Text className="text-zinc-400 text-sm font-medium flex-1">
            Log out
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
