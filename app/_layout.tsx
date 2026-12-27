import "react-native-gesture-handler";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#080b09" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#080b09" }, animation: "fade" }} />
    </SafeAreaProvider>
  );
}
