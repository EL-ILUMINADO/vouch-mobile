import { View, Text } from "react-native";
import { Star } from "lucide-react-native";

export default function LikesScreen() {
  return (
    <View className="flex-1 bg-zinc-950 items-center justify-center gap-3">
      <Star size={40} color="#f43f5e" />
      <Text className="text-white text-xl font-bold">Likes</Text>
      <Text className="text-zinc-500 text-sm text-center px-8">
        People who liked your profile.
      </Text>
    </View>
  );
}
