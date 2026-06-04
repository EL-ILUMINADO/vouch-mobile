import { View, Text, TouchableOpacity, Modal } from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn } from "react-native-reanimated";
import type { DiscoverPeer } from "./types";

interface Props {
  peer: DiscoverPeer;
  conversationId: string;
  onChat: () => void;
  onDismiss: () => void;
}

// Full-screen celebration modal shown when two users mutually like each other
export function MatchOverlay({ peer, onChat, onDismiss }: Props) {
  return (
    <Modal transparent animationType="fade">
      <View className="flex-1 bg-black/90 items-center justify-center px-8">
        <Animated.View entering={FadeIn.springify()} className="items-center">
          <Text className="text-rose-500 text-5xl font-black mb-2">{"IT'S A MATCH"}</Text>

          {peer.profileImage ? (
            <Image
              source={{ uri: peer.profileImage }}
              style={{ width: 100, height: 100, borderRadius: 50, marginBottom: 16 }}
              contentFit="cover"
            />
          ) : null}

          <Text className="text-white text-xl font-bold mb-1">{peer.name}</Text>
          <Text className="text-zinc-400 text-sm mb-8">You both liked each other</Text>

          <TouchableOpacity
            onPress={onChat}
            className="bg-rose-500 rounded-2xl w-full py-4 items-center mb-3"
          >
            <Text className="text-white font-bold text-base">Send a message</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDismiss}>
            <Text className="text-zinc-400 text-sm">Keep swiping</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}
