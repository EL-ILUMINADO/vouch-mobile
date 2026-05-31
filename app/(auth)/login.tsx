import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/useAuth";

const schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "At least 8 characters"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    const result = await login(values.email, values.password);
    if (result.error) {
      setServerError(result.error);
    } else {
      router.replace("/(protected)/radar");
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-zinc-950"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerClassName="flex-1 justify-center px-6 py-12"
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo / wordmark */}
        <View className="mb-10">
          <Text className="text-4xl font-bold text-rose-500 tracking-tight">
            vouch
          </Text>
          <Text className="text-zinc-400 mt-1 text-sm">
            Campus trust, unlocked.
          </Text>
        </View>

        {/* Email */}
        <View className="mb-4">
          <Text className="text-zinc-300 text-sm mb-1.5 font-medium">
            Institutional email
          </Text>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value, onBlur } }) => (
              <TextInput
                className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3.5 placeholder:text-zinc-600"
                placeholder="you@student.uniben.edu"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholderTextColor="#52525b"
              />
            )}
          />
          {errors.email && (
            <Text className="text-rose-400 text-xs mt-1">
              {errors.email.message}
            </Text>
          )}
        </View>

        {/* Password */}
        <View className="mb-6">
          <Text className="text-zinc-300 text-sm mb-1.5 font-medium">
            Passphrase
          </Text>
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value, onBlur } }) => (
              <TextInput
                className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3.5 text-white"
                placeholder="••••••••"
                secureTextEntry
                autoComplete="password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholderTextColor="#52525b"
              />
            )}
          />
          {errors.password && (
            <Text className="text-rose-400 text-xs mt-1">
              {errors.password.message}
            </Text>
          )}
        </View>

        {/* Server error */}
        {serverError && (
          <View className="mb-4 bg-rose-950 border border-rose-800 rounded-xl px-4 py-3">
            <Text className="text-rose-300 text-sm">{serverError}</Text>
          </View>
        )}

        {/* Submit */}
        <TouchableOpacity
          className="bg-rose-500 rounded-xl py-4 items-center active:bg-rose-600"
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-semibold text-base">
              Access Vouch
            </Text>
          )}
        </TouchableOpacity>

        {/* Register link */}
        <TouchableOpacity
          className="mt-6 items-center"
          onPress={() => router.push("/(auth)/register")}
        >
          <Text className="text-zinc-400 text-sm">
            No account?{" "}
            <Text className="text-rose-400 font-medium">Request entry</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
