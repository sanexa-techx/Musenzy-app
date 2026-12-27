import "react-native-gesture-handler";
import React, { useEffect, useRef, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

const GREEN = "#19BD58";
const MINT = "#28C9A1";

function LaunchScreen({ onFinish }: { onFinish: () => void }) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.78)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.18)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 720, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, damping: 12, stiffness: 95, mass: 0.85, useNativeDriver: true }),
      Animated.timing(progress, { toValue: 1, duration: 2450, easing: Easing.inOut(Easing.cubic), useNativeDriver: false })
    ]);
    Animated.sequence([entrance, Animated.delay(260)]).start(({ finished }) => {
      if (finished) onFinish();
    });

    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 0.48, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.18, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
    pulse.start();
    return () => {
      pulse.stop();
      logoOpacity.stopAnimation();
      logoScale.stopAnimation();
      progress.stopAnimation();
    };
  }, [glow, logoOpacity, logoScale, onFinish, progress]);

  return (
    <View style={styles.splash}>
      <Animated.View pointerEvents="none" style={[styles.halo, { opacity: glow }]} />
      <Animated.Image
        source={require("../assets/musenzy-icon.png")}
        accessibilityLabel="MUSENZY logo"
        resizeMode="contain"
        style={[styles.logo, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
      />
      <View style={styles.loadingArea}>
        <Text style={styles.loadingLabel}>YOUR SOUND. YOUR MOMENT.</Text>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
        </View>
      </View>
      <Text style={styles.footer}>MADE FOR THE LOVE OF MUSIC</Text>
    </View>
  );
}

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#000000" hidden={showSplash} />
      <View style={styles.root}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#080b09" }, animation: "fade" }} />
        {showSplash && <View style={StyleSheet.absoluteFill}><LaunchScreen onFinish={() => setShowSplash(false)} /></View>}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080B09" },
  splash: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  halo: { position: "absolute", width: 310, height: 310, borderRadius: 155, backgroundColor: "#0B6B38", top: "25%", alignSelf: "center" },
  logo: { width: 286, height: 286, marginTop: -12 },
  loadingArea: { position: "absolute", bottom: 116, width: "56%", alignItems: "center" },
  loadingLabel: { color: "#718078", fontSize: 9, fontWeight: "700", letterSpacing: 2.4, marginBottom: 15 },
  progressTrack: { width: "100%", height: 3, borderRadius: 4, backgroundColor: "#17231B", overflow: "hidden" },
  progressFill: { height: 3, borderRadius: 4, backgroundColor: GREEN },
  footer: { position: "absolute", bottom: 48, color: "#45534A", fontSize: 8, letterSpacing: 2.1, fontWeight: "700" }
});
