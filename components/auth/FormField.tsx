import { View, Text } from "react-native";

interface Props {
  label: string;
  error?: string;
  children: React.ReactNode;
}

// Generic label + content + error wrapper used across all register fields
export function FormField({ label, error, children }: Props) {
  return (
    <View className="mb-4">
      <Text className="text-zinc-300 text-sm mb-1.5 font-medium">{label}</Text>
      {children}
      {error ? <Text className="text-rose-400 text-xs mt-1">{error}</Text> : null}
    </View>
  );
}
