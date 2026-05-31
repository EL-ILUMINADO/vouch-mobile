import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

interface Props {
  verificationStatus: string | undefined;
  paddingTop: number;
}

// Full-screen state shown when the user has not yet been verified
export function GatedScreen({ verificationStatus, paddingTop }: Props) {
  const router = useRouter();
  const isPendingReview = verificationStatus === "pending_review";
  const isRejected = verificationStatus === "rejected";

  return (
    <View
      className="flex-1 bg-zinc-950 items-center justify-center px-8 gap-6"
      style={{ paddingTop }}
    >
      <View
        className={`w-20 h-20 rounded-full items-center justify-center ${
          isPendingReview
            ? "bg-amber-500/10 border-2 border-amber-500/30"
            : "bg-rose-500/10 border-2 border-rose-500/20"
        }`}
      >
        <Text className="text-3xl">
          {isPendingReview ? "⏳" : isRejected ? "🔒" : "🔍"}
        </Text>
      </View>

      <View className="items-center gap-2">
        <Text className="text-white text-xl font-black text-center">
          {isPendingReview
            ? "Under review"
            : isRejected
            ? "Verification failed"
            : "Verify to unlock Radar"}
        </Text>
        <Text className="text-zinc-400 text-sm text-center max-w-xs leading-relaxed">
          {isPendingReview
            ? "Our team is reviewing your submission. You'll be verified within 6–24 hours."
            : isRejected
            ? "Your culture check failed. You can retry after 24 hours."
            : "Complete your verification to see who's nearby."}
        </Text>
      </View>

      {!isPendingReview && !isRejected && (
        <TouchableOpacity
          onPress={() => router.push("/(onboarding)/photos")}
          className="bg-rose-500 rounded-2xl py-4 px-8 items-center w-full"
        >
          <Text className="text-white font-bold text-base">
            Complete Verification →
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
