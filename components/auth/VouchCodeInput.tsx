import { View, Text, TextInput, TouchableOpacity } from "react-native";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  error?: string;
  onBrowse: () => void;
}

export function VouchCodeInput({ value, onChange, onBlur, error, onBrowse }: Props) {
  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between mb-1.5">
        <Text className="text-zinc-300 text-sm font-medium">Vouch Code</Text>
        <TouchableOpacity onPress={onBrowse}>
          <Text className="text-rose-400 text-xs font-semibold">
            Browse available codes →
          </Text>
        </TouchableOpacity>
      </View>
      <TextInput
        className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3.5 text-white"
        placeholder="XXXX-XXXX"
        autoCapitalize="characters"
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholderTextColor="#52525b"
      />
      {error ? <Text className="text-rose-400 text-xs mt-1">{error}</Text> : null}
    </View>
  );
}
