import { View, Text, TouchableOpacity } from "react-native";

interface Props {
  onUndo: () => void;
  onPass: () => void;
  onPing: () => void;
  onLike: () => void;
  canUndo: boolean;
  canAct: boolean;
  likesLeft: number;
  paddingBottom: number;
}

// Undo / Pass / Ping / Like button row at the bottom of the Discover screen
export function ActionBar({
  onUndo,
  onPass,
  onPing,
  onLike,
  canUndo,
  canAct,
  likesLeft,
  paddingBottom,
}: Props) {
  return (
    <View
      className="flex-row items-center justify-center gap-5 px-8"
      style={{ paddingBottom }}
    >
      <TouchableOpacity
        onPress={onUndo}
        disabled={!canUndo}
        className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 items-center justify-center disabled:opacity-30"
      >
        <Text className="text-zinc-300 text-lg">↩</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onPass}
        disabled={!canAct}
        className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-700 items-center justify-center disabled:opacity-30"
      >
        <Text className="text-rose-500 text-2xl">✕</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onPing}
        disabled={!canAct}
        className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 items-center justify-center disabled:opacity-30"
      >
        <Text className="text-amber-400 text-lg">⚡</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onLike}
        disabled={!canAct || likesLeft === 0}
        className="w-14 h-14 rounded-full bg-rose-500 items-center justify-center disabled:opacity-30"
      >
        <Text className="text-white text-2xl">♥</Text>
      </TouchableOpacity>
    </View>
  );
}
