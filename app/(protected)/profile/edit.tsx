import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { CAMPUS_INTERESTS } from "@/lib/constants";

const INTENTS = [
  "Long-term relationship",
  "Short-term fun",
  "Friendship",
  "Not sure yet",
];
const SOCIAL_ENERGY = ["Introvert", "Extrovert", "Ambivert"];
const ENERGY_VIBE = ["Spontaneous", "Planner", "Mix of both"];

const PROMPT_QUESTIONS = [
  "Two truths and a lie",
  "My love language is…",
  "The way to my heart is…",
  "I get way too excited about…",
  "Green flag I look for…",
  "A perfect Sunday looks like…",
  "My guilty pleasure is…",
  "Unpopular opinion I hold…",
];

type FormState = {
  bio_headline: string;
  prompt_question: string;
  prompt_answer: string;
  intent: string;
  social_energy: string;
  energy_vibe: string;
  hideLevel: boolean;
  interests: string[];
};

function ChipGroup({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
}) {
  return (
    <View className="mb-5">
      <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((opt) => (
          <TouchableOpacity
            key={opt}
            onPress={() => onSelect(opt)}
            className={`rounded-xl border ${
              selected === opt
                ? "bg-rose-500 border-rose-500"
                : "bg-zinc-900 border-zinc-700"
            }`}
            style={{ paddingHorizontal: 14, paddingVertical: 8 }}
          >
            <Text
              className={`text-sm font-medium ${
                selected === opt ? "text-white" : "text-zinc-300"
              }`}
            >
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>({
    bio_headline: "",
    prompt_question: "",
    prompt_answer: "",
    intent: "",
    social_energy: "",
    energy_vibe: "",
    hideLevel: false,
    interests: [],
  });

  useEffect(() => {
    api.get("/api/mobile/profile/me").then(({ data }) => {
      const u = data.user;
      setForm({
        bio_headline: u.bio_headline ?? "",
        prompt_question: u.prompt_question ?? "",
        prompt_answer: u.prompt_answer ?? "",
        intent: u.intent ?? "",
        social_energy: u.social_energy ?? "",
        energy_vibe: u.energy_vibe ?? "",
        hideLevel: u.hideLevel ?? false,
        interests: u.interests ?? [],
      });
    }).finally(() => setLoading(false));
  }, []);

  const toggleInterest = (interest: string) => {
    setForm((prev) => {
      const has = prev.interests.includes(interest);
      if (has) {
        return { ...prev, interests: prev.interests.filter((i) => i !== interest) };
      }
      if (prev.interests.length >= 15) return prev;
      return { ...prev, interests: [...prev.interests, interest] };
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/api/mobile/profile/me", form);
      Alert.alert("Saved", "Profile updated.");
      router.back();
    } catch {
      Alert.alert("Error", "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-4 pb-3 border-b border-zinc-900">
        <TouchableOpacity onPress={() => router.back()} className="w-8">
          <Text className="text-zinc-400 text-xl">←</Text>
        </TouchableOpacity>
        <Text className="text-white font-bold text-base">Edit Profile</Text>
        <TouchableOpacity onPress={save} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#f43f5e" size="small" />
          ) : (
            <Text className="text-rose-500 font-bold">Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 20,
          paddingBottom: insets.bottom + 40,
        }}
        keyboardDismissMode="on-drag"
      >
        {/* Bio headline */}
        <View className="mb-5">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">
            Bio
          </Text>
          <TextInput
            value={form.bio_headline}
            onChangeText={(v) => setForm((p) => ({ ...p, bio_headline: v }))}
            placeholder="Write something about yourself…"
            placeholderTextColor="#52525b"
            multiline
            maxLength={280}
            className="bg-zinc-900 rounded-2xl px-4 py-3 text-white text-sm"
            style={{ minHeight: 80, textAlignVertical: "top" }}
          />
          <Text className="text-zinc-600 text-[10px] mt-1 text-right">
            {form.bio_headline.length}/280
          </Text>
        </View>

        {/* Prompt question */}
        <View className="mb-5">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">
            Prompt
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-3">
            {PROMPT_QUESTIONS.map((q) => (
              <TouchableOpacity
                key={q}
                onPress={() =>
                  setForm((p) => ({ ...p, prompt_question: q, prompt_answer: "" }))
                }
                className={`rounded-xl border ${
                  form.prompt_question === q
                    ? "bg-rose-500 border-rose-500"
                    : "bg-zinc-900 border-zinc-700"
                }`}
                style={{ paddingHorizontal: 12, paddingVertical: 7 }}
              >
                <Text
                  className={`text-xs font-medium ${
                    form.prompt_question === q ? "text-white" : "text-zinc-300"
                  }`}
                >
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {form.prompt_question ? (
            <TextInput
              value={form.prompt_answer}
              onChangeText={(v) =>
                setForm((p) => ({ ...p, prompt_answer: v }))
              }
              placeholder="Your answer…"
              placeholderTextColor="#52525b"
              maxLength={200}
              className="bg-zinc-900 rounded-2xl px-4 py-3 text-white text-sm"
            />
          ) : null}
        </View>

        <ChipGroup
          label="Looking for"
          options={INTENTS}
          selected={form.intent}
          onSelect={(v) => setForm((p) => ({ ...p, intent: v }))}
        />

        <ChipGroup
          label="Social energy"
          options={SOCIAL_ENERGY}
          selected={form.social_energy}
          onSelect={(v) => setForm((p) => ({ ...p, social_energy: v }))}
        />

        <ChipGroup
          label="Energy vibe"
          options={ENERGY_VIBE}
          selected={form.energy_vibe}
          onSelect={(v) => setForm((p) => ({ ...p, energy_vibe: v }))}
        />

        {/* Hide level toggle */}
        <View className="flex-row items-center justify-between mb-6 bg-zinc-900 rounded-2xl px-4 py-4">
          <View>
            <Text className="text-white text-sm font-semibold">
              Hide year/level
            </Text>
            <Text className="text-zinc-500 text-xs mt-0.5">
              {"Don't show your academic level on your profile"}
            </Text>
          </View>
          <Switch
            value={form.hideLevel}
            onValueChange={(v) => setForm((p) => ({ ...p, hideLevel: v }))}
            trackColor={{ false: "#3f3f46", true: "#f43f5e" }}
            thumbColor="#fff"
          />
        </View>

        {/* Interests */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest">
              Interests
            </Text>
            <Text className="text-zinc-600 text-xs">
              {form.interests.length}/15 selected
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {CAMPUS_INTERESTS.map((interest) => {
              const selected = form.interests.includes(interest);
              return (
                <TouchableOpacity
                  key={interest}
                  onPress={() => toggleInterest(interest)}
                  className={`rounded-xl border ${
                    selected
                      ? "bg-rose-500 border-rose-500"
                      : "bg-zinc-900 border-zinc-700"
                  }`}
                  style={{ paddingHorizontal: 12, paddingVertical: 7 }}
                >
                  <Text
                    className={`text-xs font-medium ${
                      selected ? "text-white" : "text-zinc-300"
                    }`}
                  >
                    {interest}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
