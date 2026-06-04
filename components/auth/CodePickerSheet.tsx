import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { SUPPORTED_UNIVERSITIES } from "@/lib/constants";

export type PublicCode = {
  code: string;
  issuerName: string;
  issuerDept: string;
  issuerUniversity: string;
  issuerBioHeadline: string | null;
};

interface Props {
  visible: boolean;
  codes: PublicCode[];
  loading: boolean;
  onClose: () => void;
  onPick: (code: string) => void;
}

function maskName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

export function CodePickerSheet({ visible, codes, loading, onClose, onPick }: Props) {
  const byUniversity = codes.reduce<Record<string, PublicCode[]>>((acc, c) => {
    (acc[c.issuerUniversity] ??= []).push(c);
    return acc;
  }, {});

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-zinc-950">
        <View className="flex-row items-center justify-between px-6 pt-6 pb-4 border-b border-zinc-900">
          <View>
            <Text className="text-white text-lg font-bold">Open Codes</Text>
            <Text className="text-zinc-500 text-xs mt-0.5">Tap a code to use it</Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            className="bg-zinc-800 rounded-full px-4 py-2"
          >
            <Text className="text-zinc-300 text-sm font-medium">Done</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="px-6 py-4 gap-6"
          keyboardShouldPersistTaps="handled"
        >
          {loading ? (
            <View className="items-center py-16">
              <ActivityIndicator color="#f43f5e" />
              <Text className="text-zinc-500 text-sm mt-3">Loading codes...</Text>
            </View>
          ) : codes.length === 0 ? (
            <View className="items-center py-16 gap-2">
              <Text className="text-zinc-400 text-sm font-medium">
                No codes available right now.
              </Text>
              <Text className="text-zinc-600 text-xs text-center">
                {"Ask a friend who's already on Vouch to share theirs."}
              </Text>
            </View>
          ) : (
            Object.entries(byUniversity).map(([uniId, uniCodes]) => {
              const uniName =
                SUPPORTED_UNIVERSITIES.find((u) => u.id === uniId)?.name ?? uniId;
              return (
                <View key={uniId} className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                      {uniName}
                    </Text>
                    <View className="flex-1 h-px bg-zinc-800" />
                    <Text className="text-zinc-600 text-[10px] font-bold">
                      {uniCodes.length} available
                    </Text>
                  </View>

                  {uniCodes.map((item) => {
                    const initial = item.issuerName.trim()[0].toUpperCase();
                    const masked = maskName(item.issuerName);
                    return (
                      <Pressable
                        key={item.code}
                        onPress={() => onPick(item.code)}
                        className="bg-zinc-900 border border-zinc-800 active:border-rose-500 rounded-2xl p-4 flex-row items-center gap-4"
                      >
                        <View className="w-10 h-10 rounded-full bg-rose-500/10 items-center justify-center shrink-0">
                          <Text className="text-rose-400 font-black text-base">
                            {initial}
                          </Text>
                        </View>
                        <View className="flex-1 min-w-0">
                          <View className="flex-row items-center gap-2 flex-wrap">
                            <Text className="text-white text-sm font-bold">{masked}</Text>
                            <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">
                              {item.issuerDept}
                            </Text>
                          </View>
                          {item.issuerBioHeadline ? (
                            <Text
                              className="text-zinc-500 text-[11px] italic mt-0.5"
                              numberOfLines={1}
                            >
                              &ldquo;{item.issuerBioHeadline}&rdquo;
                            </Text>
                          ) : null}
                          <Text className="text-white font-mono font-bold text-sm tracking-wider mt-1">
                            {item.code}
                          </Text>
                        </View>
                        <Text className="text-rose-500 text-lg font-bold">→</Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
