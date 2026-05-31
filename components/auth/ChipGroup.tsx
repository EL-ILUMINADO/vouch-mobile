import { View, Text, TouchableOpacity } from "react-native";

export interface ChipOption {
  id: string;
  label: string;
}

interface Props {
  options: ChipOption[];
  value: string;
  onChange: (id: string) => void;
}

export function ChipGroup({ options, value, onChange }: Props) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <TouchableOpacity
            key={opt.id}
            onPress={() => onChange(opt.id)}
            className={`px-4 py-2 rounded-lg border ${
              active ? "bg-rose-500 border-rose-500" : "bg-zinc-900 border-zinc-700"
            }`}
          >
            <Text className={active ? "text-white font-medium" : "text-zinc-300"}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
