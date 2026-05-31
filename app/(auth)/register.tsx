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
import { SUPPORTED_UNIVERSITIES } from "@/lib/constants";
import { api } from "@/lib/api";
import { FormField } from "@/components/auth/FormField";
import { ChipGroup } from "@/components/auth/ChipGroup";
import { VouchCodeInput } from "@/components/auth/VouchCodeInput";
import { CodePickerSheet } from "@/components/auth/CodePickerSheet";
import type { PublicCode } from "@/components/auth/CodePickerSheet";

const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "At least 8 characters"),
  name: z.string().min(2, "Name too short"),
  university: z.string().min(1, "Select a university"),
  department: z.string().min(2, "Department required"),
  level: z.string().min(1, "Select your level"),
  vouchCode: z.string().min(1, "Vouch code required"),
});
type FormValues = z.infer<typeof schema>;

const LEVELS = ["100L", "200L", "300L", "400L", "500L", "PG"];

const UNI_OPTIONS = SUPPORTED_UNIVERSITIES.map((u) => ({
  id: u.id,
  label: u.shortName ?? u.name,
}));

const LEVEL_OPTIONS = LEVELS.map((l) => ({ id: l, label: l }));

const INPUT_CLASS = "bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3.5 text-white";

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [codes, setCodes] = useState<PublicCode[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { university: "uniben", level: "200L" },
  });

  const openPicker = async () => {
    setShowPicker(true);
    if (codes.length > 0) return;
    setLoadingCodes(true);
    try {
      const res = await api.get<{ codes: PublicCode[] }>("/api/mobile/public/codes");
      setCodes(res.data.codes);
    } catch {
      // user will see the empty state
    } finally {
      setLoadingCodes(false);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    const result = await register(values);
    if (result.error) {
      setServerError(result.error);
    } else {
      router.replace("/(onboarding)/photos");
    }
  };

  return (
    <>
      <KeyboardAvoidingView
        className="flex-1 bg-zinc-950"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerClassName="px-6 py-12"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-8">
            <TouchableOpacity onPress={() => router.back()} className="mb-4">
              <Text className="text-zinc-400 text-sm">← Back</Text>
            </TouchableOpacity>
            <Text className="text-3xl font-bold text-white">Request entry</Text>
            <Text className="text-zinc-400 mt-1 text-sm">
              You need a Vouch Code from someone already inside.
            </Text>
          </View>

          <FormField label="Full name" error={errors.name?.message}>
            <Controller
              control={control}
              name="name"
              render={({ field: f }) => (
                <TextInput
                  className={INPUT_CLASS}
                  placeholder="Your name"
                  value={f.value}
                  onChangeText={f.onChange}
                  onBlur={f.onBlur}
                  placeholderTextColor="#52525b"
                />
              )}
            />
          </FormField>

          <FormField label="Institutional email" error={errors.email?.message}>
            <Controller
              control={control}
              name="email"
              render={({ field: f }) => (
                <TextInput
                  className={INPUT_CLASS}
                  placeholder="you@student.uniben.edu"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={f.value}
                  onChangeText={f.onChange}
                  onBlur={f.onBlur}
                  placeholderTextColor="#52525b"
                />
              )}
            />
          </FormField>

          <FormField label="Passphrase" error={errors.password?.message}>
            <Controller
              control={control}
              name="password"
              render={({ field: f }) => (
                <TextInput
                  className={INPUT_CLASS}
                  placeholder="••••••••"
                  secureTextEntry
                  value={f.value}
                  onChangeText={f.onChange}
                  onBlur={f.onBlur}
                  placeholderTextColor="#52525b"
                />
              )}
            />
          </FormField>

          <FormField label="University" error={errors.university?.message}>
            <Controller
              control={control}
              name="university"
              render={({ field: f }) => (
                <ChipGroup options={UNI_OPTIONS} value={f.value} onChange={f.onChange} />
              )}
            />
          </FormField>

          <FormField label="Academic level" error={errors.level?.message}>
            <Controller
              control={control}
              name="level"
              render={({ field: f }) => (
                <ChipGroup options={LEVEL_OPTIONS} value={f.value} onChange={f.onChange} />
              )}
            />
          </FormField>

          <FormField label="Department" error={errors.department?.message}>
            <Controller
              control={control}
              name="department"
              render={({ field: f }) => (
                <TextInput
                  className={INPUT_CLASS}
                  placeholder="e.g. Computer Science"
                  value={f.value}
                  onChangeText={f.onChange}
                  onBlur={f.onBlur}
                  placeholderTextColor="#52525b"
                />
              )}
            />
          </FormField>

          <Controller
            control={control}
            name="vouchCode"
            render={({ field: f }) => (
              <VouchCodeInput
                value={f.value}
                onChange={f.onChange}
                onBlur={f.onBlur}
                error={errors.vouchCode?.message}
                onBrowse={openPicker}
              />
            )}
          />

          {serverError && (
            <View className="mb-4 bg-rose-950 border border-rose-800 rounded-xl px-4 py-3">
              <Text className="text-rose-300 text-sm">{serverError}</Text>
            </View>
          )}

          <TouchableOpacity
            className="bg-rose-500 rounded-xl py-4 items-center active:bg-rose-600 mt-2"
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-semibold text-base">Create account</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CodePickerSheet
        visible={showPicker}
        codes={codes}
        loading={loadingCodes}
        onClose={() => setShowPicker(false)}
        onPick={(code) => {
          setValue("vouchCode", code, { shouldValidate: true });
          setShowPicker(false);
        }}
      />
    </>
  );
}
