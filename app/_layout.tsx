import "react-native-gesture-handler";
import React, { useEffect, useRef, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

const GREEN = "#19BD58";
const MINT = "#28C9A1";

function LaunchScreen({ onFinish }: { onFinish: () => void }) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.82)).current;
  const wordOpacity = useRef(new Animated.Value(0)).current;
  const wordLift = useRef(new Animated.Value(18)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, damping: 13, stiffness: 105, mass: 0.8, useNativeDriver: true }),
    ]);
    const reveal = Animated.parallel([
      Animated.timing(wordOpacity, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(wordLift, { toValue: 0, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(progress, { toValue: 1, duration: 1850, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]);
    Animated.sequence([
      entrance,
      Animated.delay(180),
      reveal,
      Animated.delay(220),
    ]).start(({ finished }) => { if (finished) onFinish(); });

    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 0.62, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.25, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    pulse.start();
    return () => { pulse.stop(); logoOpacity.stopAnimation(); logoScale.stopAnimation(); wordOpacity.stopAnimation(); wordLift.stopAnimation(); progress.stopAnimation(); };
  }, [glow, logoOpacity, logoScale, onFinish, progress, wordLift, wordOpacity]);

  const bars = [
    { h: 30, color: "#FFFFFF", w: 9 },
    { h: 54, color: "#FFFFFF", w: 11 },
    { h: 82, color: "#FFFFFF", w: 13 },
    { h: 112, color: GREEN, w: 18 },
    { h: 88, color: GREEN, w: 16 },
    { h: 62, color: GREEN, w: 14 },
    { h: 40, color: GREEN, w: 12 },
  ];

  return (
    <View style={styles.splash}>
      <Animated.View pointerEvents="none" style={[styles.halo, { opacity: glow }]} />
      <Animated.View style={[styles.brandBlock, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={styles.wave}>
          {bars.map((bar, index) => (
            <View key={index} style={[styles.waveBar, { height: bar.h, width: bar.w, backgroundColor: bar.color }]} />
          ))}
        </View>
        <Animated.View style={{ opacity: wordOpacity, transform: [{ translateY: wordLift }] }}>
          <Text style={styles.wordmark}>MUSENZY</Text>
        </Animated.View>
      </Animated.View>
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
        {showSplash && <View style={StyleSheet.absoluteFill} ><LaunchScreen onFinish={() => setShowSplash(false)} /></View>}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080B09" },
  splash: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  halo: { position: "absolute", width: 290, height: 290, borderRadius: 145, backgroundColor: "#0B6B38", top: "27%", alignSelf: "center" },
  brandBlock: { alignItems: "center", justifyContent: "center", marginTop: -12 },
  wave: { height: 150, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  waveBar: { borderRadius: 999 },
  wordmark: { marginTop: 24, color: MINT, fontSize: 39, fontWeight: "900", letterSpacing: 9, textAlign: "center", includeFontPadding: false },
  loadingArea: { position: "absolute", bottom: 116, width: "56%", alignItems: "center" },
  loadingLabel: { color: "#718078", fontSize: 9, fontWeight: "700", letterSpacing: 2.4, marginBottom: 15 },
  progressTrack: { width: "100%", height: 3, borderRadius: 4, backgroundColor: "#17231B", overflow: "hidden" },
  progressFill: { height: 3, borderRadius: 4, backgroundColor: GREEN },
  footer: { position: "absolute", bottom: 48, color: "#45534A", fontSize: 8, letterSpacing: 2.1, fontWeight: "700" },
});
