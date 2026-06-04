import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";

const PROMPT_QUESTIONS = [
  "The most spontaneous thing I've done is...",
  "You'll win me over if you...",
  "A green flag I look for is...",
  "Hot take:",
  "My version of a perfect Sunday is...",
  "I'll know we're a match if...",
  "The thing I'm most proud of is...",
  "Two truths and a lie:",
  "Change my mind:",
  "I'd describe myself as...",
];

type StoryData = {
  bio_headline: string;
  lifestyle_snapshot: string;
  deal_breakers: string;
  relationship_vision: string;
  weekend_activity: string;
  happiness_trigger: string;
  passion_signal: string;
  misunderstood_trait: string;
  prompt_question: string;
  prompt_answer: string;
  hideLevel: boolean;
};

function Field({
  label,
  placeholder,
  value,
  onChange,
  required,
  multiline,
  maxLength,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  multiline?: boolean;
  maxLength?: number;
}) {
  return (
    <View className="mb-5">
      <Text className="text-zinc-300 text-sm font-medium mb-2">
        {label}
        {required ? <Text className="text-rose-500"> *</Text> : null}
      </Text>
      <TextInput
        className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white"
        style={multiline ? { minHeight: 80, textAlignVertical: "top" } : undefined}
        placeholder={placeholder}
        placeholderTextColor="#52525b"
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        maxLength={maxLength}
      />
    </View>
  );
}

export default function OnboardingStory() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [showPromptPicker, setShowPromptPicker] = useState(false);
  const [data, setData] = useState<StoryData>({
    bio_headline: "",
    lifestyle_snapshot: "",
    deal_breakers: "",
    relationship_vision: "",
    weekend_activity: "",
    happiness_trigger: "",
    passion_signal: "",
    misunderstood_trait: "",
    prompt_question: "",
    prompt_answer: "",
    hideLevel: false,
  });

  const set = (k: keyof StoryData) => (v: string | boolean) =>
    setData((prev) => ({ ...prev, [k]: v }));

  const canContinue = data.bio_headline.trim().length >= 10;

  const handleNext = async () => {
    if (!canContinue) return;
    setSaving(true);
    try {
      await api.post("/api/mobile/onboarding/bio", {
        bio_headline: data.bio_headline.trim() || undefined,
        lifestyle_snapshot: data.lifestyle_snapshot.trim() || undefined,
        deal_breakers: data.deal_breakers.trim() || undefined,
        relationship_vision: data.relationship_vision.trim() || undefined,
        weekend_activity: data.weekend_activity.trim() || undefined,
        happiness_trigger: data.happiness_trigger.trim() || undefined,
        passion_signal: data.passion_signal.trim() || undefined,
        misunderstood_trait: data.misunderstood_trait.trim() || undefined,
        prompt_question: data.prompt_question || undefined,
        prompt_answer: data.prompt_answer.trim() || undefined,
        hideLevel: data.hideLevel,
      });
      router.push("/(onboarding)/captcha");
    } catch {
      Alert.alert("Error", "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-zinc-950"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        contentContainerClassName="px-6 pt-6 pb-32"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <View
              key={s}
              className={`h-1 flex-1 rounded-full ${s <= 4 ? "bg-rose-500" : "bg-zinc-800"}`}
            />
          ))}
        </View>
        <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
          Step 4 of 6
        </Text>
        <Text className="text-white text-2xl font-bold mb-1">Your story</Text>
        <Text className="text-zinc-400 text-sm mb-8">
          Only the headline is required. The rest makes your profile stand out.
        </Text>

        <Field
          label="Campus vibe in one line"
          placeholder='e.g. "Law student who DJs by night"'
          value={data.bio_headline}
          onChange={set("bio_headline")}
          required
          maxLength={120}
        />

        <View className="mb-6">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-3">
            Daily life
          </Text>
          <Field
            label="Lifestyle snapshot"
            placeholder="What does a typical week look like for you?"
            value={data.lifestyle_snapshot}
            onChange={set("lifestyle_snapshot")}
            multiline
            maxLength={300}
          />
          <Field
            label="My typical weekend"
            placeholder="How do you unwind?"
            value={data.weekend_activity}
            onChange={set("weekend_activity")}
            multiline
            maxLength={300}
          />
          <Field
            label="What genuinely makes me happy"
            placeholder="The little or big things..."
            value={data.happiness_trigger}
            onChange={set("happiness_trigger")}
            multiline
            maxLength={300}
          />
        </View>

        <View className="mb-6">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-3">
            Values & vision
          </Text>
          <Field
            label="Deal-breakers"
            placeholder="What you won't compromise on..."
            value={data.deal_breakers}
            onChange={set("deal_breakers")}
            multiline
            maxLength={300}
          />
          <Field
            label="Relationship vision"
            placeholder="What does a great relationship look like to you?"
            value={data.relationship_vision}
            onChange={set("relationship_vision")}
            multiline
            maxLength={300}
          />
        </View>

        <View className="mb-6">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-3">
            More about you
          </Text>
          <Field
            label="I could talk for hours about..."
            placeholder="Your passion signal"
            value={data.passion_signal}
            onChange={set("passion_signal")}
            multiline
            maxLength={300}
          />
          <Field
            label="People tend to describe me as..."
            placeholder="How others see you"
            value={data.misunderstood_trait}
            onChange={set("misunderstood_trait")}
            multiline
            maxLength={300}
          />
        </View>

        <View className="mb-6">
          <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-3">
            Your prompt
          </Text>
          <TouchableOpacity
            onPress={() => setShowPromptPicker(!showPromptPicker)}
            className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 mb-3"
          >
            <Text className={data.prompt_question ? "text-white text-sm" : "text-zinc-500 text-sm"}>
              {data.prompt_question || "Choose a prompt question..."}
            </Text>
          </TouchableOpacity>

          {showPromptPicker && (
            <View className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-3">
              {PROMPT_QUESTIONS.map((q) => (
                <TouchableOpacity
                  key={q}
                  onPress={() => { set("prompt_question")(q); setShowPromptPicker(false); }}
                  className={`px-4 py-3 border-b border-zinc-800 ${
                    data.prompt_question === q ? "bg-rose-500/10" : ""
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      data.prompt_question === q ? "text-rose-400 font-medium" : "text-zinc-300"
                    }`}
                  >
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {data.prompt_question ? (
            <Field
              label="Your answer"
              placeholder="Be real, be you..."
              value={data.prompt_answer}
              onChange={set("prompt_answer")}
              multiline
              maxLength={500}
            />
          ) : null}
        </View>

        <TouchableOpacity
          onPress={() => set("hideLevel")(!data.hideLevel)}
          className="flex-row items-center justify-between bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4 mb-6"
        >
          <View>
            <Text className="text-white text-sm font-semibold">Hide academic level</Text>
            <Text className="text-zinc-500 text-xs mt-0.5">
              {"Your year won't appear on your profile"}
            </Text>
          </View>
          <View
            className={`w-12 h-6 rounded-full ${data.hideLevel ? "bg-rose-500" : "bg-zinc-700"}`}
            style={{ justifyContent: "center", padding: 2 }}
          >
            <View
              className="w-5 h-5 rounded-full bg-white"
              style={{ transform: [{ translateX: data.hideLevel ? 22 : 0 }] }}
            />
          </View>
        </TouchableOpacity>
      </ScrollView>

      <View
        className="absolute bottom-0 left-0 right-0 px-6 pt-4 bg-zinc-950/95 border-t border-zinc-900"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <TouchableOpacity
          onPress={handleNext}
          disabled={saving || !canContinue}
          className={`rounded-2xl py-4 items-center ${canContinue ? "bg-rose-500" : "bg-zinc-800"}`}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">Continue →</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
