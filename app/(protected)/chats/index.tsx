import { View, Text } from "react-native";
import { MessageCircle } from "lucide-react-native";

export default function ChatsScreen() {
  return (
    <View className="flex-1 bg-zinc-950 items-center justify-center gap-3">
      <MessageCircle size={40} color="#f43f5e" />
      <Text className="text-white text-xl font-bold">Chats</Text>
      <Text className="text-zinc-500 text-sm text-center px-8">
        Your conversations with matches.
      </Text>
    </View>
  );
}
