import "../global.css";
import { Slot } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#09090b" }}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor="#09090b" />
        <Slot />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
