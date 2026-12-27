import React from "react";
import { View, Text, Pressable, StyleSheet, StatusBar } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";

const BG = "#080B09";
const GREEN = "#1ED760";

export default function YouTubePlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ videoId?: string; title?: string; artist?: string }>();
  const videoId = String(params.videoId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  const title = String(params.title || "YouTube track");
  const artist = String(params.artist || "YouTube");

  if (!videoId) {
    return (
      <SafeAreaView style={styles.screen}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={25} color="#fff" />
        </Pressable>
        <Text style={styles.error}>This YouTube video link is invalid.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={BG} />
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={25} color="#fff" />
        </Pressable>
        <View style={styles.heading}>
          <Text numberOfLines={1} style={styles.title}>{title}</Text>
          <Text numberOfLines={1} style={styles.artist}>{artist} · YouTube</Text>
        </View>
        <Ionicons name="logo-youtube" color="#FF3333" size={25} />
      </View>
      <View style={styles.player}>
        <WebView
          source={{ uri: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&controls=1&rel=0` }}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
          originWhitelist={["https://*"]}
          style={styles.webview}
          allowsInlineMediaPlayback
          onError={() => undefined}
        />
      </View>
      <Text style={styles.note}>YouTube playback runs in its official embedded player. Background audio availability is controlled by YouTube.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { minHeight: 66, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "#1D2920" },
  back: { width: 42, height: 42, borderRadius: 22, backgroundColor: "#1A241D", alignItems: "center", justifyContent: "center" },
  heading: { flex: 1 },
  title: { color: "#F5F8F5", fontSize: 14, fontWeight: "800" },
  artist: { color: "#98A49B", fontSize: 11, marginTop: 4 },
  player: { width: "100%", aspectRatio: 16 / 9, marginTop: 20, backgroundColor: "#000" },
  webview: { flex: 1, backgroundColor: "#000" },
  note: { color: "#87938A", fontSize: 11, lineHeight: 17, paddingHorizontal: 18, paddingTop: 15 },
  error: { color: "#fff", padding: 22 }
});
