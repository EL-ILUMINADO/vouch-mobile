import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";

type Question = { id: number; question: string; options: string[]; answer: string };
type Phase = "loading" | "active" | "feedback" | "trial-failed" | "locked" | "passed";

const SECONDS = 10;
const TOTAL_QUESTIONS = 3;

export default function OnboardingCaptcha() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>("loading");
  const [uniName, setUniName] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const [results, setResults] = useState<boolean[]>([]); // per-question correct/wrong
  const [trialsRemaining, setTrialsRemaining] = useState(2);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const answersRef = useRef<string[]>([]); // accumulates answers as user goes

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const startTimer = () => {
    stopTimer();
    setTimeLeft(SECONDS);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { stopTimer(); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    loadQuestions();
    return stopTimer;
  }, []);

  useEffect(() => {
    if (phase === "active" && timeLeft === 0) {
      handleAnswer(""); // timed out — treat as wrong
    }
  }, [timeLeft, phase]);

  const loadQuestions = async () => {
    setPhase("loading");
    answersRef.current = [];
    setResults([]);
    setQIndex(0);
    setChosen(null);
    try {
      const { data } = await api.get<{
        questions: Question[];
        universityName: string;
        trialsRemaining: number;
      }>("/api/mobile/onboarding/captcha");
      setQuestions(data.questions);
      setUniName(data.universityName);
      setTrialsRemaining(data.trialsRemaining);
      setPhase("active");
      startTimer();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { lockedUntil?: string } } };
      if (e?.response?.data?.lockedUntil) {
        setLockedUntil(e.response.data.lockedUntil);
        setPhase("locked");
      } else {
        Alert.alert("Error", "Could not load questions. Try again.");
        setPhase("loading");
      }
    }
  };

  const handleAnswer = (option: string) => {
    if (phase !== "active") return;
    stopTimer();

    const q = questions[qIndex];
    const isCorrect = option === q.answer;

    setChosen(option || null);
    const newResults = [...results, isCorrect];
    setResults(newResults);
    answersRef.current = [...answersRef.current, option];

    // Show feedback briefly, then advance
    setPhase("feedback");
    setTimeout(() => {
      if (qIndex + 1 < TOTAL_QUESTIONS) {
        setQIndex((i) => i + 1);
        setChosen(null);
        setPhase("active");
        startTimer();
      } else {
        submitAnswers(answersRef.current);
      }
    }, 1200);
  };

  const submitAnswers = async (finalAnswers: string[]) => {
    setSubmitting(true);
    setPhase("loading");
    try {
      await api.post(
        "/api/mobile/onboarding/captcha",
        { answers: finalAnswers, questionIds: questions.map((q) => q.id) },
      );
      setPhase("passed");
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { lockedUntil?: string; trialsRemaining?: number } };
      };
      if (e?.response?.data?.lockedUntil) {
        setLockedUntil(e.response.data.lockedUntil);
        setPhase("locked");
      } else {
        const remaining = e?.response?.data?.trialsRemaining ?? 0;
        setTrialsRemaining(remaining);
        setPhase("trial-failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const q = questions[qIndex];

  return (
    <View
      className="flex-1 bg-zinc-950"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
    >
      <View className="px-6 pt-6 flex-1">
        <View className="flex-row items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <View
              key={s}
              className={`h-1 flex-1 rounded-full ${s <= 5 ? "bg-rose-500" : "bg-zinc-800"}`}
            />
          ))}
        </View>
        <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
          Step 5 of 6
        </Text>
        <Text className="text-white text-2xl font-bold mb-1">Culture Check</Text>
        <Text className="text-zinc-400 text-sm mb-8">
          Answer all 3 correctly — only a real {uniName || "campus"} student knows these.
        </Text>

        {/* Loading */}
        {(phase === "loading") && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#f43f5e" size="large" />
          </View>
        )}

        {/* Active or feedback — show the question */}
        {(phase === "active" || phase === "feedback") && q && (
          <View className="flex-1">
            <View className="flex-row items-center justify-between mb-6">
              <View className="flex-row items-center gap-2">
                <Text className="text-zinc-500 text-sm font-medium">
                  Question {qIndex + 1} of {TOTAL_QUESTIONS}
                </Text>
                {/* Per-question result dots */}
                <View className="flex-row gap-1">
                  {results.map((correct, i) => (
                    <View
                      key={i}
                      className={`w-2 h-2 rounded-full ${correct ? "bg-emerald-400" : "bg-rose-500"}`}
                    />
                  ))}
                </View>
              </View>
              <View
                className={`w-10 h-10 rounded-full items-center justify-center border-2 ${
                  timeLeft <= 3 ? "border-rose-500 bg-rose-500/10" : "border-zinc-700"
                }`}
              >
                <Text className={`font-bold text-sm ${timeLeft <= 3 ? "text-rose-400" : "text-zinc-300"}`}>
                  {timeLeft}
                </Text>
              </View>
            </View>

            <Text className="text-white text-lg font-bold mb-6 leading-snug">
              {q.question}
            </Text>

            <View className="gap-3">
              {q.options.map((opt) => {
                const isChosen = chosen === opt;
                const isCorrect = opt === q.answer;

                // During feedback phase: highlight correct green, wrong red
                let bgClass = "bg-zinc-900 border-zinc-800";
                if (phase === "feedback") {
                  if (isCorrect) bgClass = "bg-emerald-500/20 border-emerald-500";
                  else if (isChosen && !isCorrect) bgClass = "bg-rose-500/20 border-rose-500";
                } else if (isChosen) {
                  bgClass = "bg-rose-500/20 border-rose-500";
                }

                let textClass = "text-zinc-200";
                if (phase === "feedback") {
                  if (isCorrect) textClass = "text-emerald-300 font-bold";
                  else if (isChosen && !isCorrect) textClass = "text-rose-300";
                }

                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => handleAnswer(opt)}
                    disabled={phase !== "active"}
                    className={`px-5 py-4 rounded-2xl border ${bgClass}`}
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className={`text-base flex-1 ${textClass}`}>{opt}</Text>
                      {phase === "feedback" && isCorrect && (
                        <Text className="text-emerald-400 font-bold text-lg ml-2">✓</Text>
                      )}
                      {phase === "feedback" && isChosen && !isCorrect && (
                        <Text className="text-rose-400 font-bold text-lg ml-2">✗</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Trial failed — can retry */}
        {phase === "trial-failed" && (
          <View className="flex-1 items-center justify-center gap-6">
            <View className="w-20 h-20 rounded-full bg-rose-500/10 border-2 border-rose-500/30 items-center justify-center">
              <Text className="text-3xl">✗</Text>
            </View>
            <View className="items-center gap-2">
              <Text className="text-white text-xl font-black">Not all correct</Text>
              <Text className="text-zinc-400 text-sm text-center max-w-xs">
                You must answer all 3 questions correctly.{"\n"}
                {trialsRemaining > 0
                  ? `You have ${trialsRemaining} trial${trialsRemaining > 1 ? "s" : ""} remaining.`
                  : "No more trials."}
              </Text>
            </View>
            {/* Score dots */}
            <View className="flex-row gap-3">
              {results.map((correct, i) => (
                <View
                  key={i}
                  className={`w-12 h-12 rounded-full items-center justify-center border-2 ${
                    correct
                      ? "bg-emerald-500/10 border-emerald-500/40"
                      : "bg-rose-500/10 border-rose-500/40"
                  }`}
                >
                  <Text className={`font-bold text-lg ${correct ? "text-emerald-400" : "text-rose-400"}`}>
                    {correct ? "✓" : "✗"}
                  </Text>
                </View>
              ))}
            </View>
            {trialsRemaining > 0 ? (
              <TouchableOpacity
                onPress={loadQuestions}
                className="bg-rose-500 rounded-2xl px-8 py-4 w-full items-center"
              >
                <Text className="text-white font-bold text-base">Try again</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {/* Passed */}
        {phase === "passed" && (
          <View className="flex-1 items-center justify-center gap-6">
            <View className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 items-center justify-center">
              <Text className="text-3xl">✓</Text>
            </View>
            <View className="items-center gap-2">
              <Text className="text-white text-xl font-black">{"You're one of us"}</Text>
              <Text className="text-zinc-400 text-sm text-center max-w-xs">
                3/3 — campus knowledge confirmed.
              </Text>
            </View>
            <View className="flex-row gap-3">
              {[true, true, true].map((_, i) => (
                <View
                  key={i}
                  className="w-12 h-12 rounded-full bg-emerald-500/10 border-2 border-emerald-500/40 items-center justify-center"
                >
                  <Text className="text-emerald-400 font-bold text-lg">✓</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => router.push("/(onboarding)/liveness")}
              className="bg-rose-500 rounded-2xl px-8 py-4 w-full items-center"
            >
              <Text className="text-white font-bold text-base">Continue →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Locked out */}
        {phase === "locked" && (
          <View className="flex-1 items-center justify-center gap-6">
            <View className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500/30 items-center justify-center">
              <Text className="text-3xl">🔒</Text>
            </View>
            <View className="items-center gap-2">
              <Text className="text-white text-xl font-black">Locked out</Text>
              <Text className="text-zinc-400 text-sm text-center max-w-xs">
                {"You've used both trials. Come back in 24 hours to try again."}
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
