import React from "react";
import { View, Text, Pressable, StyleSheet, StatusBar } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function YouTubePlayerScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#080B09" />
      <Pressable style={styles.back} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={25} color="#fff" />
      </Pressable>
      <View style={styles.content}>
        <Ionicons name="headset-outline" color="#1ED760" size={44} />
        <Text style={styles.title}>Native playback only</Text>
        <Text style={styles.note}>YouTube browser or WebView playback is disabled in MUSENZY. Search results must come from an authorized native audio source to play here.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#080B09" },
  back: { width: 44, height: 44, margin: 16, borderRadius: 22, backgroundColor: "#1A241D", alignItems: "center", justifyContent: "center" },
  content: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 16 },
  title: { color: "#F5F8F5", fontSize: 22, fontWeight: "900" },
  note: { color: "#A4AFA6", fontSize: 13, lineHeight: 21, textAlign: "center" }
});
