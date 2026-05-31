import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CAMPUS_INTERESTS } from "@/lib/constants";
import { api } from "@/lib/api";

const MIN_INTERESTS = 5;

export default function OnboardingInterests() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const toggle = (interest: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(interest)) {
        next.delete(interest);
      } else {
        next.add(interest);
      }
      return next;
    });
  };

  const handleNext = async () => {
    if (selected.size < MIN_INTERESTS) {
      Alert.alert("Pick more", `Choose at least ${MIN_INTERESTS} interests.`);
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/mobile/onboarding/interests", {
        interests: Array.from(selected),
      });
      router.push("/(onboarding)/bio");
    } catch {
      Alert.alert("Error", "Could not save interests. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {/* Fixed header */}
      <View className="px-6 pt-6 pb-4">
        <View className="flex-row items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <View
              key={s}
              className={`h-1 flex-1 rounded-full ${s <= 2 ? "bg-rose-500" : "bg-zinc-800"}`}
            />
          ))}
        </View>
        <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
          Step 2 of 6
        </Text>
        <Text className="text-white text-2xl font-bold">Your interests</Text>
        <Text className="text-zinc-400 text-sm mt-1">
          Pick at least 5 — used to find your people.
        </Text>
        <View className="mt-3 bg-zinc-900 rounded-xl px-4 py-2 self-start">
          <Text className={`text-sm font-bold ${selected.size >= MIN_INTERESTS ? "text-rose-400" : "text-zinc-400"}`}>
            {selected.size} selected
          </Text>
        </View>
      </View>

      {/* Scrollable chips */}
      <ScrollView contentContainerClassName="px-6 pb-32 flex-row flex-wrap gap-2">
        {CAMPUS_INTERESTS.map((interest) => {
          const active = selected.has(interest);
          return (
            <TouchableOpacity
              key={interest}
              onPress={() => toggle(interest)}
              className={`px-4 py-2 rounded-full border ${
                active
                  ? "bg-rose-500 border-rose-500"
                  : "bg-zinc-900 border-zinc-700"
              }`}
            >
              <Text className={`text-sm ${active ? "text-white font-semibold" : "text-zinc-300"}`}>
                {interest}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sticky continue */}
      <View
        className="absolute bottom-0 left-0 right-0 px-6 pt-4 bg-zinc-950/95 border-t border-zinc-900"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <TouchableOpacity
          onPress={handleNext}
          disabled={saving || selected.size < MIN_INTERESTS}
          className={`rounded-2xl py-4 items-center ${
            selected.size >= MIN_INTERESTS ? "bg-rose-500" : "bg-zinc-800"
          }`}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">Continue →</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
