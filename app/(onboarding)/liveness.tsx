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
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import { storage } from "@/lib/storage";
import { api } from "@/lib/api";

type Phase = "permission" | "ready" | "recording" | "uploading" | "done";

const MAX_SECONDS = 10;

export default function OnboardingLiveness() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>(
    permission?.granted ? "ready" : "permission",
  );
  const [facing] = useState<CameraType>("front");
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const handleRequestPermission = async () => {
    const result = await requestPermission();
    if (result.granted) setPhase("ready");
    else Alert.alert("Camera needed", "Allow camera access for the liveness check.");
  };

  const startRecording = async () => {
    if (!cameraRef.current) {
      Alert.alert("Camera not ready", "Please wait a moment and try again.");
      return;
    }
    setPhase("recording");
    setSecondsLeft(MAX_SECONDS);

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          cameraRef.current?.stopRecording();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: MAX_SECONDS });
      if (timerRef.current) clearInterval(timerRef.current);
      if (video?.uri) {
        await uploadAndSubmit(video.uri);
      }
    } catch {
      if (timerRef.current) clearInterval(timerRef.current);
      Alert.alert("Recording failed", "Could not record. Try again.");
      setPhase("ready");
    }
  };

  const stopEarly = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    cameraRef.current?.stopRecording();
  };

  const uploadAndSubmit = async (uri: string) => {
    setPhase("uploading");
    try {
      const { data: sig } = await api.get<{
        signature: string;
        timestamp: number;
        folder: string;
        cloudName: string;
        apiKey: string;
      }>("/api/mobile/upload/signature");

      const formData = new FormData();
      formData.append("file", { uri, type: "video/mp4", name: "liveness.mp4" } as unknown as Blob);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`,
        { method: "POST", body: formData },
      );
      const uploadData = (await uploadRes.json()) as { secure_url?: string; error?: { message: string } };

      if (!uploadData.secure_url) throw new Error(uploadData.error?.message ?? "Upload failed");

      await api.post("/api/mobile/onboarding/liveness", { videoUrl: uploadData.secure_url });
      await storage.setOnboardingDone();
      setPhase("done");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      Alert.alert("Upload failed", `${msg}. Check connection and try again.`);
      setPhase("ready");
    }
  };

  const progress = ((MAX_SECONDS - secondsLeft) / MAX_SECONDS) * 100;

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      {/* Header — always visible */}
      <View className="px-6 pt-6 pb-4">
        <View className="flex-row items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <View key={s} className="h-1 flex-1 rounded-full bg-rose-500" />
          ))}
        </View>
        <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
          Step 6 of 6
        </Text>
        <Text className="text-white text-2xl font-bold mb-1">Liveness check</Text>
        <Text className="text-zinc-400 text-sm">
          {"Record a 10-second clip so our team can verify it's really you."}
        </Text>
      </View>

      {/* Permission request */}
      {phase === "permission" && (
        <View className="flex-1 items-center justify-center px-8 gap-6">
          <View className="w-20 h-20 rounded-full bg-rose-500/10 border-2 border-rose-500/20 items-center justify-center">
            <Text className="text-3xl">📷</Text>
          </View>
          <View className="items-center gap-2">
            <Text className="text-white text-lg font-bold">Camera access needed</Text>
            <Text className="text-zinc-400 text-sm text-center">
              We need your front camera to record your verification clip.
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleRequestPermission}
            className="bg-rose-500 rounded-2xl px-8 py-4 w-full items-center"
          >
            <Text className="text-white font-bold">Allow Camera</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Camera is mounted in both "ready" and "recording" phases so ref is always available */}
      {(phase === "ready" || phase === "recording") && (
        <View className="flex-1 relative">
          <CameraView
            ref={cameraRef}
            style={{ flex: 1 }}
            facing={facing}
            mode="video"
          />

          {/* Oval face guide */}
          <View className="absolute inset-0 items-center justify-center pointer-events-none">
            <View className="w-56 h-72 rounded-full border-4 border-white/30" />
          </View>

          {/* Instructions overlay — shown in "ready" phase */}
          {phase === "ready" && (
            <View className="absolute bottom-0 left-0 right-0 px-5 pb-8">
              <View className="bg-black/75 rounded-3xl p-5 mb-4 gap-3">
                <Text className="text-white font-bold text-sm mb-1">Before you record:</Text>
                {[
                  "Face the camera in good lighting",
                  "Slowly turn head left, then right",
                  "Blink twice, then smile",
                  "Hold still for the last 2 seconds",
                ].map((tip) => (
                  <View key={tip} className="flex-row items-start gap-2">
                    <View className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    <Text className="text-zinc-200 text-xs flex-1">{tip}</Text>
                  </View>
                ))}
              </View>
              <TouchableOpacity
                onPress={startRecording}
                className="bg-rose-500 rounded-2xl py-4 items-center"
              >
                <Text className="text-white font-bold text-base">Start recording ●</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Recording UI — shown in "recording" phase */}
          {phase === "recording" && (
            <>
              <View className="absolute top-0 left-0 right-0 px-6 pt-4">
                <View className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <View className="h-full bg-rose-500 rounded-full" style={{ width: `${progress}%` }} />
                </View>
                <View className="flex-row items-center justify-between mt-2">
                  <View className="flex-row items-center gap-1.5">
                    <View className="w-2 h-2 rounded-full bg-rose-500" />
                    <Text className="text-white text-xs font-bold">REC</Text>
                  </View>
                  <Text className="text-white text-sm font-bold">{secondsLeft}s</Text>
                </View>
              </View>
              <View className="absolute bottom-0 left-0 right-0 px-6 pb-8">
                <TouchableOpacity
                  onPress={stopEarly}
                  className="bg-white/10 border border-white/20 rounded-2xl py-4 items-center"
                >
                  <Text className="text-white font-semibold">Stop early</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}

      {/* Uploading */}
      {phase === "uploading" && (
        <View className="flex-1 items-center justify-center gap-4">
          <ActivityIndicator color="#f43f5e" size="large" />
          <Text className="text-zinc-400 text-sm">Transmitting to review team…</Text>
          <Text className="text-zinc-600 text-xs">This may take a moment</Text>
        </View>
      )}

      {/* Done */}
      {phase === "done" && (
        <View className="flex-1 items-center justify-center px-8 gap-6">
          <View className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 items-center justify-center">
            <Text className="text-3xl">✓</Text>
          </View>
          <View className="items-center gap-2">
            <Text className="text-white text-xl font-black">Clip received</Text>
            <Text className="text-zinc-400 text-sm text-center max-w-xs">
              Our team will review your clip within{" "}
              <Text className="text-white font-bold">6–24 hours</Text>. Browse the app while you wait.
            </Text>
          </View>
          <View className="w-full gap-3">
            <View className="bg-amber-500/10 border border-amber-500/20 rounded-2xl px-4 py-3">
              <Text className="text-amber-400 text-xs font-bold text-center uppercase tracking-wider">
                Connecting & liking locked until verified
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.replace("/(protected)/radar")}
              className="bg-rose-500 rounded-2xl py-4 items-center"
            >
              <Text className="text-white font-bold text-base">Go to Radar →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
