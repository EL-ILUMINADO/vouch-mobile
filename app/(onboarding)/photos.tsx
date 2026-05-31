import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";

const MAX_PHOTOS = 4;

export default function OnboardingPhotos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState<string[]>([]); // base64 data URIs
  const [uploading, setUploading] = useState(false);

  const pickPhoto = async () => {
    if (photos.length >= MAX_PHOTOS) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Allow photo access to add pictures.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const dataUri = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setPhotos((prev) => [...prev, dataUri]);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNext = async () => {
    if (photos.length === 0) {
      Alert.alert("Add at least one photo", "Your first photo becomes your profile picture.");
      return;
    }
    setUploading(true);
    try {
      await api.post("/api/mobile/onboarding/photos", { images: photos });
      router.push("/(onboarding)/interests");
    } catch {
      Alert.alert("Upload failed", "Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <View className="flex-1 bg-zinc-950" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="px-6 pt-6 pb-10">
        {/* Header */}
        <View className="mb-8">
          <View className="flex-row items-center gap-1 mb-5">
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <View
                key={s}
                className={`h-1 flex-1 rounded-full ${s === 1 ? "bg-rose-500" : "bg-zinc-800"}`}
              />
            ))}
          </View>
          <Text className="text-rose-500 text-xs font-bold uppercase tracking-widest mb-2">
            Step 1 of 6
          </Text>
          <Text className="text-white text-2xl font-bold">Add your photos</Text>
          <Text className="text-zinc-400 text-sm mt-1">
            First photo is your profile picture. Add up to 4.
          </Text>
        </View>

        {/* Photo grid */}
        <View className="flex-row flex-wrap gap-3 mb-8">
          {photos.map((uri, i) => (
            <View key={i} className="relative">
              <Image
                source={{ uri }}
                className="w-36 h-48 rounded-2xl bg-zinc-900"
                resizeMode="cover"
              />
              {i === 0 && (
                <View className="absolute top-2 left-2 bg-rose-500 rounded-full px-2 py-0.5">
                  <Text className="text-white text-[10px] font-bold">MAIN</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={() => removePhoto(i)}
                className="absolute top-2 right-2 w-6 h-6 bg-black/60 rounded-full items-center justify-center"
              >
                <Text className="text-white text-xs font-bold">✕</Text>
              </TouchableOpacity>
            </View>
          ))}

          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity
              onPress={pickPhoto}
              className="w-36 h-48 rounded-2xl border-2 border-dashed border-zinc-700 items-center justify-center bg-zinc-900/50"
            >
              <Text className="text-zinc-400 text-3xl mb-1">+</Text>
              <Text className="text-zinc-500 text-xs">Add photo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Next */}
        <TouchableOpacity
          onPress={handleNext}
          disabled={uploading || photos.length === 0}
          className={`rounded-2xl py-4 items-center ${
            photos.length > 0 ? "bg-rose-500" : "bg-zinc-800"
          }`}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">
              Continue →
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
