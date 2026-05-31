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
import { api } from "@/lib/api";

const GENDER = ["Man", "Woman", "Non-binary"];
const LOOKING_FOR = ["Men", "Women", "Everyone"];
const INTENT = ["Long-term", "Short-term", "Casual & Friends", "Not sure"];
const RELATIONSHIP_STYLE = ["Traditional", "Modern/Equal", "Independent", "Still figuring it out"];
const SOCIAL_ENERGY = ["Extrovert", "Introvert", "Ambivert"];
const ENERGY_VIBE = ["Highly Spontaneous", "A bit of both", "Calculated & Planned"];
const CONFLICT_STYLE = ["Direct & Immediate", "Need time to process", "Avoidant (Working on it)"];

type VibeData = {
  gender: string;
  looking_for: string;
  intent: string;
  relationship_style: string;
  social_energy: string;
  energy_vibe: string;
  conflict_style: string;
};

const REQUIRED: (keyof VibeData)[] = ["gender", "intent", "social_energy"];

function ChipGroup({
  label,
  options,
  value,
  onChange,
  required,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <View className="mb-6">
      <Text className="text-zinc-300 text-sm font-medium mb-2">
        {label}
        {required && <Text className="text-rose-500"> *</Text>}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((opt) => (
          <TouchableOpacity
            key={opt}
            onPress={() => onChange(value === opt ? "" : opt)}
            className={`px-4 py-2.5 rounded-xl border ${
              value === opt ? "bg-rose-500 border-rose-500" : "bg-zinc-900 border-zinc-700"
            }`}
          >
            <Text className={`text-sm ${value === opt ? "text-white font-semibold" : "text-zinc-300"}`}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function OnboardingBio() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<VibeData>({
    gender: "", looking_for: "", intent: "", relationship_style: "",
    social_energy: "", energy_vibe: "", conflict_style: "",
  });

  const set = (k: keyof VibeData) => (v: string) =>
    setData((prev) => ({ ...prev, [k]: v }));

  const canContinue = REQUIRED.every((k) => data[k] !== "");

  const handleNext = async () => {
    if (!canContinue) return;
    setSaving(true);
    try {
      // Save chips-only now; story screen will POST all text fields
      await api.post("/api/mobile/onboarding/bio", {
        gender: data.gender || undefined,
        looking_for: data.looking_for || undefined,
        intent: data.intent || undefined,
        relationship_style: data.relationship_style || undefined,
        social_energy: data.social_energy || undefined,
        energy_vibe: data.energy_vibe || undefined,
        conflict_style: data.conflict_style || undefined,
      });
      router.push("/(onboarding)/story");
    } catch {
      Alert.alert("Error", "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerClassName="px-6 pt-6 pb-32"
        keyboardShouldPersistTaps="handled"
      >
        {/* Progress */}
        <View className="flex-row items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <View key={s} className={`h-1 flex-1 rounded-full ${s <= 3 ? "bg-rose-500" : "bg-zinc-800"}`} />
          ))}
        </View>
        <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
          Step 3 of 6
        </Text>
        <Text className="text-white text-2xl font-bold mb-1">Your vibe</Text>
        <Text className="text-zinc-400 text-sm mb-8">
          Fields marked * are required. The rest help us find better matches.
        </Text>

        <ChipGroup label="I am a" options={GENDER} value={data.gender} onChange={set("gender")} required />
        <ChipGroup label="Looking for" options={LOOKING_FOR} value={data.looking_for} onChange={set("looking_for")} />
        <ChipGroup label="Here for" options={INTENT} value={data.intent} onChange={set("intent")} required />
        <ChipGroup label="Relationship style" options={RELATIONSHIP_STYLE} value={data.relationship_style} onChange={set("relationship_style")} />
        <ChipGroup label="Social energy" options={SOCIAL_ENERGY} value={data.social_energy} onChange={set("social_energy")} required />
        <ChipGroup label="My pace" options={ENERGY_VIBE} value={data.energy_vibe} onChange={set("energy_vibe")} />
        <ChipGroup label="When things get tense" options={CONFLICT_STYLE} value={data.conflict_style} onChange={set("conflict_style")} />
      </ScrollView>

      {/* Sticky continue */}
      <View
        className="absolute bottom-0 left-0 right-0 px-6 pt-4 bg-zinc-950/95 border-t border-zinc-900"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <TouchableOpacity
          onPress={handleNext}
          disabled={saving || !canContinue}
          className={`rounded-2xl py-4 items-center ${canContinue ? "bg-rose-500" : "bg-zinc-800"}`}
        >
          {saving ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold text-base">Continue →</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
