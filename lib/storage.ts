import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "vouch_token";
const USER_ID_KEY = "vouch_user_id";
const VERIFIED_KEY = "vouch_verified";
const ONBOARDING_KEY = "vouch_onboarding_done";

export const storage = {
  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async clearToken(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },

  async getUserId(): Promise<string | null> {
    return SecureStore.getItemAsync(USER_ID_KEY);
  },
  async setUserId(id: string): Promise<void> {
    await SecureStore.setItemAsync(USER_ID_KEY, id);
  },

  async isVerified(): Promise<boolean> {
    const v = await SecureStore.getItemAsync(VERIFIED_KEY);
    return v === "true";
  },
  async setVerified(verified: boolean): Promise<void> {
    await SecureStore.setItemAsync(VERIFIED_KEY, String(verified));
  },

  async isOnboardingDone(): Promise<boolean> {
    const v = await SecureStore.getItemAsync(ONBOARDING_KEY);
    return v === "true";
  },
  async setOnboardingDone(): Promise<void> {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_ID_KEY),
      SecureStore.deleteItemAsync(VERIFIED_KEY),
      SecureStore.deleteItemAsync(ONBOARDING_KEY),
    ]);
  },
};
