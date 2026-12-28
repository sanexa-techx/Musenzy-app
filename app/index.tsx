import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useFocusEffect } from "expo-router";
import { Alert, BackHandler, Linking } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import { searchTracks, SearchTrack, MUSENZY_API_BASE_URL } from "../lib/music-api";
import { downloadCatalogueTrack, listOfflineTracks, removeOfflineCatalogueTrack, type OfflineTrack } from "../lib/offline-library";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import {
  View, Text, ScrollView, Pressable, TextInput, StyleSheet, Dimensions, Image,
  type DimensionValue,
  Animated, Easing, StatusBar, ImageBackground
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");
const GREEN = "#1ED760";
const BG = "#080B09";
const formatTime = (seconds:number) => { if (!Number.isFinite(seconds) || seconds < 0) return "0:00"; return `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,"0")}`; };
type Track = { id: string; title: string; artist: string; album: string; duration: string; colors: [string,string,string]; art: string; tag: string };
const TRACKS: Track[] = [
  { id:"1", title:"Husn", artist:"Anuv Jain", album:"Guitar & Dreams", duration:"3:37", colors:["#9C6C58","#382B37","#171D27"], art:"https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=900", tag:"INDIE LOVE" },
  { id:"2", title:"Heeriye", artist:"Jasleen Royal, Arijit Singh", album:"Romantic Hits", duration:"3:14", colors:["#547E76","#1C3435","#101B20"], art:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900", tag:"DREAM POP" },
  { id:"3", title:"Apna Bana Le", artist:"Arijit Singh", album:"Bhediya", duration:"4:21", colors:["#8872A6","#3A3156","#17182C"], art:"https://images.unsplash.com/photo-1519681393784-d120267933ba?w=900", tag:"ROMANTIC" },
  { id:"4", title:"Kesariya", artist:"Arijit Singh", album:"Brahmastra", duration:"4:28", colors:["#BA8050","#5B3A2B","#211A1C"], art:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900", tag:"BOLLYWOOD" },
  { id:"5", title:"O Maahi", artist:"Arijit Singh", album:"Dunki", duration:"3:53", colors:["#6686A3","#2B4059","#151F30"], art:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900", tag:"SLOW BURN" }
];

type Tab = "Home" | "Search" | "Explore" | "Library";
const remoteLibraryKey = (item: SearchTrack) => {
  const id = item.videoId || item.id || "";
  if (String(item.source || "").toLowerCase() === "youtube") return `youtube:${id}`;
  if (String(item.source || "").toLowerCase() === "musenzy" || id.startsWith("cat_")) return `catalog:${id}`;
  return `audius:${id}`;
};
const isRemoteLibraryKey = (key: string) => key.startsWith("audius:") || key.startsWith("youtube:") || key.startsWith("catalog:");
const remoteLibraryId = (key: string) => key.replace(/^(?:audius:|youtube:|catalog:)/, "");

function RemoteArtwork({ item, size = 54 }: { item: SearchTrack; size?: number }) {
  const candidates = item.thumbnailCandidates?.length ? item.thumbnailCandidates : item.thumbnail ? [item.thumbnail] : [];
  const [candidateIndex, setCandidateIndex] = useState(0);
  useEffect(() => setCandidateIndex(0), [item.id, item.thumbnail, item.thumbnailCandidates?.join("|")]);
  const uri = candidates[candidateIndex];
  if (!uri) return <View style={[styles.exploreThumb,{width:size,height:size,backgroundColor:"#20392A"}]}><Ionicons name="musical-notes" color={GREEN} size={size*.42}/></View>;
  return <Image source={{uri}} onError={() => setCandidateIndex((index) => index + 1)} style={{width:size,height:size,borderRadius:12,backgroundColor:"#20392A"}} resizeMode="cover"/>;
}
export default function Home() {
  const [tab,setTabState] = useState<Tab>("Home");
  const tabHistory = useRef<Tab[]>([]);
  const navigateTab = (nextTab: Tab) => {
    if (nextTab === tab) return;
    tabHistory.current.push(tab);
    setTabState(nextTab);
  };
  const [query,setQuery] = useState("");
  const [current,setCurrent] = useState(0);
  const [playing,setPlaying] = useState(false);
  const [fullPlayer,setFullPlayer] = useState(false);
  const [liked,setLiked] = useState<string[]>([]);
  const [progress,setProgress] = useState(28);
  const [showQueue,setShowQueue] = useState(false);
  const [remoteResults,setRemoteResults] = useState<SearchTrack[]>([]);
  const [searching,setSearching] = useState(false);
  const [remoteTrack,setRemoteTrack] = useState<SearchTrack|null>(null);
  const [savedRemoteTracks,setSavedRemoteTracks] = useState<SearchTrack[]>([]);
  const [offlineDownloads,setOfflineDownloads] = useState<OfflineTrack[]>([]);
  const [downloadingTrackId,setDownloadingTrackId] = useState<string|null>(null);
  const [streamLoading,setStreamLoading] = useState(false);
  const [sleepTimerMinutes,setSleepTimerMinutes] = useState<number|null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout>|null>(null);
  const audioPlayer = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(audioPlayer);
  const router = useRouter();
  const [shuffle,setShuffle] = useState(false);
  const [repeat,setRepeat] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(16)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const track = TRACKS[current];
  const activeTitle = remoteTrack?.title || track.title;
  const activeArtist = remoteTrack?.artist || track.artist;
  const activeAlbum = remoteTrack ? "Online search" : track.album;
  const activeDuration = audioStatus.duration > 0 ? formatTime(audioStatus.duration) : remoteTrack?.duration ? formatTime(Number(remoteTrack.duration)) : "--:--";
  const liveProgress = audioStatus.duration > 0 ? Math.min(100,audioStatus.currentTime/audioStatus.duration*100) : remoteTrack ? 0 : progress;
  const filtered = useMemo(()=>TRACKS.filter(t=>(t.title+" "+t.artist+" "+t.album).toLowerCase().includes(query.toLowerCase())),[query]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (showQueue) { setShowQueue(false); return true; }
      if (fullPlayer) { setFullPlayer(false); return true; }
      if (query.trim()) { setQuery(""); return true; }
      const previousTab = tabHistory.current.pop();
      if (previousTab) { setTabState(previousTab); return true; }
      if (router.canGoBack()) { router.back(); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [showQueue, fullPlayer, query, router]));

  useEffect(()=>{
    let active=true;
    listOfflineTracks().then(items=>{if(active)setOfflineDownloads(items);}).catch(error=>console.warn("Offline library load failed",error));
    return ()=>{active=false;};
  },[]);

  useEffect(()=>{
    setAudioModeAsync({playsInSilentMode:true,shouldPlayInBackground:true,interruptionMode:"doNotMix"}).catch(error=>console.warn("Audio session setup failed",error));
    return ()=>{if(sleepTimerRef.current)clearTimeout(sleepTimerRef.current);};
  },[]);
  useEffect(()=>{if(remoteTrack)setPlaying(audioStatus.playing);},[audioStatus.playing,remoteTrack]);
  const configureSleepTimer=(minutes:number|null)=>{
    if(sleepTimerRef.current){clearTimeout(sleepTimerRef.current);sleepTimerRef.current=null;}
    setSleepTimerMinutes(minutes);
    if(minutes===null){Alert.alert("Sleep timer cancelled","Playback will no longer stop automatically.");return;}
    sleepTimerRef.current=setTimeout(()=>{
      audioPlayer.pause();
      setPlaying(false);
      setSleepTimerMinutes(null);
      sleepTimerRef.current=null;
      Alert.alert("Sleep timer finished","Playback has been paused.");
    },minutes*60*1000);
    Alert.alert("Sleep timer set",`Playback will stop in ${minutes} minutes.`);
  };
  const openSleepTimer=()=>Alert.alert("Sleep timer","Choose when MUSENZY should pause playback.",[
    {text:"15 minutes",onPress:()=>configureSleepTimer(15)},
    {text:"30 minutes",onPress:()=>configureSleepTimer(30)},
    {text:"60 minutes",onPress:()=>configureSleepTimer(60)},
    ...(sleepTimerMinutes!==null?[{text:"Cancel timer",style:"destructive" as const,onPress:()=>configureSleepTimer(null)}]:[]),
    {text:"Close",style:"cancel" as const}
  ]);
  useEffect(()=>{
    if(tab!=="Search" || query.trim().length<2){ setRemoteResults([]); setSearching(false); return; }
    let active=true;
    const timer=setTimeout(async()=>{
      setSearching(true);
      try { const results=await searchTracks(query); if(active) setRemoteResults(results); }
      catch(error){ if(active) Alert.alert("Music search unavailable", error instanceof Error ? error.message : "Please try again."); }
      finally { if(active) setSearching(false); }
    },450);
    return ()=>{ active=false; clearTimeout(timer); };
  },[query,tab]);

  useEffect(()=>{
    Animated.parallel([
      Animated.timing(fade,{toValue:1,duration:420,easing:Easing.out(Easing.cubic),useNativeDriver:true}),
      Animated.spring(lift,{toValue:0,damping:18,stiffness:110,useNativeDriver:true})
    ]).start();
  },[tab,fullPlayer]);
  useEffect(()=>{
    if(playing){
      const loop=Animated.loop(Animated.timing(rotate,{toValue:1,duration:18000,easing:Easing.linear,useNativeDriver:true}));
      loop.start(); return ()=>loop.stop();
    }
    rotate.stopAnimation();
  },[playing]);
  const playRemoteTrack = async (item:SearchTrack) => {
    const id=item.videoId||item.id;
    if(!id){Alert.alert("Cannot play","This result has no track ID.");return;}
    if (String(item.source || "").toLowerCase() === "youtube" || String(id).startsWith("yt:")) {
      const videoId = String(item.videoId || id).replace(/^yt:/, "");
      if (!/^[A-Za-z0-9_-]{6,}$/.test(videoId)) {
        Alert.alert("YouTube link unavailable", "This result does not contain a valid YouTube video ID.");
        return;
      }
      try {
        await Linking.openURL("https://www.youtube.com/watch?v=" + encodeURIComponent(videoId));
      } catch {
        Alert.alert("Could not open YouTube", "Install or enable YouTube, or open the link in a browser.");
      }
      return;
    }
    setStreamLoading(true);
    try {
      const offline=offlineDownloads.find(saved=>(saved.videoId||saved.id)===id);
      const streamUrl=offline?.localUri || `${MUSENZY_API_BASE_URL}/stream/${encodeURIComponent(id)}`;
      audioPlayer.replace({uri:streamUrl});
      audioPlayer.setActiveForLockScreen(true,{title:item.title,artist:item.artist||"Unknown artist",albumTitle:"MUSENZY"});
      setRemoteTrack(item); setPlaying(true); setFullPlayer(true); audioPlayer.play();
    } catch(error){Alert.alert("Playback unavailable",error instanceof Error?error.message:"Unable to start playback.");}
    finally{setStreamLoading(false);}
  };
  const downloadCurrentTrack=async()=>{
    if(!remoteTrack){Alert.alert("Download unavailable","Choose a catalogue track first.");return;}
    const id=remoteTrack.videoId||remoteTrack.id||"";
    if(!id.startsWith("cat_")){Alert.alert("Download unavailable","Offline downloads are available only for catalogue tracks with an explicit download licence.");return;}
    setDownloadingTrackId(id);
    try{
      const saved=await downloadCatalogueTrack(remoteTrack,MUSENZY_API_BASE_URL);
      setOfflineDownloads(old=>[saved,...old.filter(item=>(item.videoId||item.id)!==id)]);
      Alert.alert("Downloaded","This track is now available offline on this device.");
    }catch(error){Alert.alert("Download failed",error instanceof Error?error.message:"This track may not permit offline downloads.");}
    finally{setDownloadingTrackId(null);}
  };
  const removeDownloadedTrack=async(item:OfflineTrack)=>{
    const id=item.videoId||item.id||"";
    try{
      if(remoteTrack && (remoteTrack.videoId||remoteTrack.id)===id){
        audioPlayer.pause(); audioPlayer.clearLockScreenControls(); setRemoteTrack(null); setPlaying(false); setFullPlayer(false);
      }
      const remaining=await removeOfflineCatalogueTrack(id);
      setOfflineDownloads(remaining);
    }catch(error){Alert.alert("Could not remove download",error instanceof Error?error.message:"Please try again.");}
  };
  const togglePlayback=()=>{ if(!remoteTrack){Alert.alert("Choose a playable track","Search results from Audius or the authorised MUSENZY catalogue can be played here.");return;} if(audioStatus.playing){audioPlayer.pause();setPlaying(false);}else{audioPlayer.play();setPlaying(true);} };
  const changeTrack=(index:number)=>{
    Animated.sequence([
      Animated.timing(fade,{toValue:0.35,duration:100,useNativeDriver:true}),
      Animated.timing(fade,{toValue:1,duration:300,useNativeDriver:true})
    ]).start();
    if(remoteTrack){audioPlayer.pause();audioPlayer.clearLockScreenControls();setRemoteTrack(null);}
    setCurrent((index+TRACKS.length)%TRACKS.length); setPlaying(false); setProgress(0);
  };
  const next=()=>{
    if(remoteTrack && remoteResults.length){
      const index=remoteResults.findIndex(item=>(item.videoId||item.id)===(remoteTrack.videoId||remoteTrack.id));
      const target=shuffle?Math.floor(Math.random()*remoteResults.length):(index+1)%remoteResults.length;
      playRemoteTrack(remoteResults[target]);
      return;
    }
    Alert.alert("Queue unavailable","Play a track from Search to build a real playback queue.");
  };
  const previous=()=>{
    if(remoteTrack && remoteResults.length){
      if(audioStatus.currentTime>3){audioPlayer.seekTo(0);return;}
      const index=remoteResults.findIndex(item=>(item.videoId||item.id)===(remoteTrack.videoId||remoteTrack.id));
      const target=shuffle?Math.floor(Math.random()*remoteResults.length):(index-1+remoteResults.length)%remoteResults.length;
      playRemoteTrack(remoteResults[target]);
      return;
    }
    Alert.alert("Queue unavailable","Play a track from Search to build a real playback queue.");
  };
  useEffect(()=>{
    if (!isSupabaseConfigured) return;
    let active=true;
    (async()=>{
      const {data:{user}}=await supabase.auth.getUser();
      if(!user || !active) return;
      const {data,error}=await supabase.from("user_library_items").select("provider_track_id,track_data");
      if(error){ console.warn("Could not load saved library",error.message); return; }
      if(active && data) {
        setLiked(data.map(row=>row.provider_track_id));
        setSavedRemoteTracks(data.filter(row=>row.provider_track_id.startsWith("audius:") || row.provider_track_id.startsWith("youtube:") || row.provider_track_id.startsWith("catalog:")).map(row=>row.track_data as SearchTrack));
      }
    })();
    const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{ if(active) {
      supabase.from("user_library_items").select("provider_track_id,track_data").then(({data,error})=>{
        if(!error && data) {
          setLiked(data.map(row=>row.provider_track_id));
          setSavedRemoteTracks(data.filter(row=>row.provider_track_id.startsWith("audius:") || row.provider_track_id.startsWith("youtube:") || row.provider_track_id.startsWith("catalog:")).map(row=>row.track_data as SearchTrack));
        }
      });
    }});
    return ()=>{active=false;subscription.unsubscribe();};
  },[]);
  const toggleLike=async(key:string, item?:SearchTrack|Track)=>{
    const wasLiked=liked.includes(key);
    if (!isSupabaseConfigured) {
      Alert.alert("Sign in required","Connect your MUSENZY account to save songs to your library.");
      return;
    }
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError || !user) {
      Alert.alert("Sign in required","Sign in to save songs across your devices.");
      return;
    }
    const trackData=item ?? {id:key};
    setLiked(old=>wasLiked?old.filter(x=>x!==key):[...old,key]);
    if(isRemoteLibraryKey(key)) {
      setSavedRemoteTracks(old=>wasLiked?old.filter(x=>(x.videoId||x.id)!==remoteLibraryId(key)):[...old,trackData as SearchTrack]);
    }
    const result=wasLiked
      ? await supabase.from("user_library_items").delete().eq("provider_track_id",key).eq("user_id",user.id)
      : await supabase.from("user_library_items").upsert({user_id:user.id,provider_track_id:key,track_data:trackData},{onConflict:"user_id,provider_track_id"});
    if(result.error){
      setLiked(old=>wasLiked?[...old,key]:old.filter(x=>x!==key));
      if(isRemoteLibraryKey(key)) setSavedRemoteTracks(old=>wasLiked?[...old,trackData as SearchTrack]:old.filter(x=>(x.videoId||x.id)!==remoteLibraryId(key)));
      Alert.alert("Library sync failed",result.error.message);
    }
  };
  const artwork=(size:number)=>(
    <LinearGradient colors={track.colors} style={[styles.artwork,{width:size,height:size}]}>
      <View style={styles.artGlow}/>
      <View style={styles.artCenter}>
        <Ionicons name="musical-notes" color="#FFFFFFD9" size={size*.23}/>
        <Text style={[styles.artWordmark,{fontSize:size*.075}]}>MUSENZY</Text>
        <Text style={[styles.artTag,{fontSize:size*.027}]}>{track.tag}</Text>
      </View>
      <View style={styles.artBottom}><Text style={[styles.artSmall,{fontSize:size*.025}]}>MUSIC FOR THE MOMENT</Text></View>
    </LinearGradient>
  );
  const openTrackSearch=(item:Track)=>{setQuery(`${item.title} ${item.artist}`);navigateTab("Search");setFullPlayer(false);};
  const SongRow=({item}:{item:Track,index:number})=>(
    <Pressable style={styles.songRow} onPress={()=>openTrackSearch(item)}>
      {artwork(54)}
      <View style={{flex:1}}>
        <Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.songArtist} numberOfLines={1}>{item.artist} · Search to play</Text>
      </View>
      <Ionicons name="search" color={GREEN} size={19}/>
    </Pressable>
  );

  if(fullPlayer) return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={[track.colors[0]+"88","#101713",BG]} style={StyleSheet.absoluteFill}/>
      <View style={styles.playerHeader}>
        <Pressable onPress={()=>setFullPlayer(false)} style={styles.roundButton}><Ionicons name="chevron-down" color="#fff" size={24}/></Pressable>
        <View style={{alignItems:"center"}}><Text style={styles.playerEyebrow}>NOW PLAYING</Text><Text style={styles.playerContext}>From • {activeAlbum}</Text></View>
        <Pressable onPress={()=>setShowQueue(!showQueue)} style={styles.roundButton}><Ionicons name="list" color="#fff" size={23}/></Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.playerContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{opacity:fade,transform:[{scale:fade.interpolate({inputRange:[0,1],outputRange:[.96,1]})}]}}>
          <View style={styles.vinylFrame}>
            <Animated.View style={{transform:[{rotate:rotate.interpolate({inputRange:[0,1],outputRange:["0deg","360deg"]})}]}}>
              {remoteTrack?.thumbnail?<RemoteArtwork item={remoteTrack} size={Math.min(width-64,390)}/>:artwork(Math.min(width-64,390))}
            </Animated.View>
          </View>
        </Animated.View>
        <View style={styles.playerSongInfo}>
          <View style={{flex:1}}>
            <Text style={styles.playerTitle}>{activeTitle}</Text>
            <Text style={styles.playerArtist}>{activeArtist}</Text>
          </View>
          <Pressable onPress={()=>toggleLike(remoteTrack?remoteLibraryKey(remoteTrack):`demo:${track.id}`,remoteTrack||track)}><Ionicons name={liked.includes(remoteTrack?remoteLibraryKey(remoteTrack):`demo:${track.id}`)?"heart":"heart-outline"} color={GREEN} size={29}/></Pressable>
        </View>
        <Pressable style={styles.progressTrack} onPress={(event:any)=>{if(audioStatus.duration>0){const ratio=Math.max(0,Math.min(1,event.nativeEvent.locationX/Math.max(1,width-52)));audioPlayer.seekTo(ratio*audioStatus.duration);}}}><View style={[styles.progressFill,{width:(liveProgress+"%") as DimensionValue}]}/><View style={[styles.progressDot,{left:(liveProgress+"%") as DimensionValue}]}/></Pressable>
        <View style={styles.timeRow}><Text style={styles.duration}>{formatTime(audioStatus.currentTime)}</Text><Text style={styles.duration}>{activeDuration}</Text></View>
        <View style={styles.controls}>
          <Pressable onPress={()=>setShuffle(!shuffle)}><Ionicons name="shuffle" color={shuffle?GREEN:"#AAB4AC"} size={23}/></Pressable>
          <Pressable onPress={previous}><Ionicons name="play-skip-back" color="#fff" size={31}/></Pressable>
          <Pressable onPress={togglePlayback} style={styles.playButton}><Ionicons name={(remoteTrack?audioStatus.playing:playing)?"pause":"play"} color="#061009" size={31}/></Pressable>
          <Pressable onPress={next}><Ionicons name="play-skip-forward" color="#fff" size={31}/></Pressable>
          <Pressable onPress={()=>{setRepeat(!repeat);if(remoteTrack)audioPlayer.loop=!repeat;}}><Ionicons name="repeat" color={repeat?GREEN:"#AAB4AC"} size={23}/></Pressable>
        </View>
        <View style={styles.playerTools}>
          <Pressable style={styles.tool} onPress={()=>setShowQueue(!showQueue)}><Ionicons name="list" color="#AAB4AC" size={18}/><Text style={styles.toolText}>Queue</Text></Pressable>
          <Pressable style={styles.tool} onPress={()=>Alert.alert("Playback device","MUSENZY currently plays on this device. External device casting is not available yet.")}><Ionicons name="phone-portrait-outline" color="#AAB4AC" size={18}/><Text style={styles.toolText}>Devices</Text></Pressable>
          <Pressable style={styles.tool} onPress={openSleepTimer}><Ionicons name="timer-outline" color={sleepTimerMinutes!==null?GREEN:"#AAB4AC"} size={18}/><Text style={styles.toolText}>{sleepTimerMinutes!==null?`Sleep ${sleepTimerMinutes}m`:"Sleep timer"}</Text></Pressable>
          <Pressable style={styles.tool} onPress={downloadCurrentTrack} disabled={Boolean(downloadingTrackId)}><Ionicons name={downloadingTrackId?"cloud-download":"download-outline"} color={downloadingTrackId?GREEN:"#AAB4AC"} size={18}/><Text style={styles.toolText}>{downloadingTrackId?"Saving…":"Download"}</Text></Pressable>
        </View>
        {showQueue&&<View style={styles.queuePanel}><Text style={styles.sectionTitle}>UP NEXT</Text>{remoteResults.length?remoteResults.map((item,i)=><Pressable key={item.videoId||item.id||i} onPress={()=>playRemoteTrack(item)} style={styles.queueRow}><Text style={styles.queueIndex}>{i+1}</Text><View style={{flex:1}}><Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.songArtist} numberOfLines={1}>{item.artist||"Unknown artist"}</Text></View><Ionicons name="play-outline" color={GREEN}/></Pressable>):<Text style={styles.empty}>Search and play a track to build your queue.</Text>}</View>}
      </ScrollView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View style={styles.brandIcon}><Ionicons name="pulse" size={21} color="#061009"/></View>
        <Text style={styles.brand}>MUSENZY</Text>
        <View style={{flex:1}}/>
        <Pressable style={styles.topIcon}><Ionicons name="notifications-outline" size={22} color="#EAF0EB"/></Pressable>
        <Pressable style={styles.avatar} onPress={()=>router.push("/auth")}><Text style={styles.avatarText}>S</Text></Pressable>
      </View>
      <Animated.View style={{flex:1,opacity:fade,transform:[{translateY:lift}]}}>
      {tab==="Home"&&<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.greeting}><Text style={styles.greetingSmall}>SUNDAY, YOUR SOUNDTRACK AWAITS</Text><Text style={styles.heading}>Good evening.</Text></View>
        <LinearGradient colors={["#1C3B28","#10251A","#101A14"]} style={styles.hero}>
          <View style={styles.heroGlow}/>
          <Text style={styles.heroLabel}>THE MUSENZY EDIT</Text>
          <Text style={styles.heroTitle}>Find your{ "\n" }frequency.</Text>
          <Text style={styles.heroSub}>A little discovery. A lot of feeling.</Text>
          <Pressable style={styles.heroButton} onPress={()=>navigateTab("Explore")}><Text style={styles.heroButtonText}>Explore your sound</Text><Ionicons name="arrow-forward" color="#071009" size={16}/></Pressable>
          <View style={styles.heroWave}><Ionicons name="pulse" size={100} color="#1ED76025"/></View>
        </LinearGradient>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>MADE FOR YOUR MOOD</Text><Text style={styles.seeAll} onPress={()=>navigateTab("Explore")}>VIEW ALL</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:11,paddingBottom:5}}>
          {[["Afterglow","#6B4550","heart"],["Blue hour","#365E65","moon"],["Deep focus","#3D4C69","headset"],["Unwind","#53634A","leaf"]].map(([name,color,icon])=><Pressable key={name} onPress={()=>navigateTab("Explore")} style={[styles.moodCard,{backgroundColor:color}]}><Ionicons name={icon as any} color="#fff" size={21}/><Text style={styles.moodName}>{name}</Text><Text style={styles.moodCaption}>A curated feeling</Text></Pressable>)}
        </ScrollView>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>YOUR DAILY ROTATION</Text><Text style={styles.seeAll} onPress={()=>navigateTab("Search")}>SEE ALL</Text></View>
        {TRACKS.slice(0,4).map((item,index)=><SongRow key={item.id} item={item} index={index}/>)}
        <View style={{height:24}}/>
      </ScrollView>}
      {tab==="Search"&&<ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Search</Text><Text style={styles.subheading}>Find the feeling you're looking for.</Text>
        <View style={styles.searchBox}><Ionicons name="search" size={20} color="#99A69C"/><TextInput value={query} onChangeText={setQuery} placeholder="Songs, artists, albums..." placeholderTextColor="#78847B" style={styles.searchInput}/>{!!query&&<Pressable onPress={()=>setQuery("")}><Ionicons name="close-circle" color="#8C988F" size={19}/></Pressable>}</View>
        <Text style={[styles.sectionTitle,{marginBottom:10}]}>INDIAN MUSIC</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingBottom:17}}>
          {[["Hindi","Hindi songs"],["Bollywood","Bollywood songs"],["Punjabi","Punjabi songs"],["Bengali","Bengali songs"],["Tamil","Tamil songs"],["Telugu","Telugu songs"],["Marathi","Marathi songs"],["Kannada","Kannada songs"],["Malayalam","Malayalam songs"],["Gujarati","Gujarati songs"],["Odia","Odia songs"],["Assamese","Assamese songs"],["Bhojpuri","Bhojpuri songs"],["Urdu","Urdu songs"]].map(([label,value])=><Pressable key={label} onPress={()=>setQuery(value)} style={{paddingHorizontal:14,paddingVertical:9,borderRadius:18,backgroundColor:query===value?"#1ED760":"#1A241D",borderWidth:1,borderColor:query===value?"#1ED760":"#29372D"}}><Text style={{color:query===value?"#061009":"#DCE6DE",fontSize:11,fontWeight:"800"}}>{label}</Text></Pressable>)}
        </ScrollView>
        <Text style={styles.sectionTitle}>{query?"MATCHING TRACKS":"TRENDING SEARCHES"}</Text>
        {query.trim().length>=2&&<Text style={[styles.sectionTitle,{marginTop:18,marginBottom:8}]}>{searching?"SEARCHING ONLINE…":"ONLINE RESULTS"}</Text>}
        {remoteResults.map((item,index)=><Pressable key={item.videoId||item.id||`${item.title}-${index}`} style={styles.songRow} onPress={()=>playRemoteTrack(item)}>
          <RemoteArtwork item={item} size={54}/>
          <View style={{flex:1}}><Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.songArtist} numberOfLines={1}>{item.artist||"Unknown artist"}{item.duration?` • ${item.duration}`:""}{String(item.source||"").toLowerCase()==="youtube"?" • YOUTUBE":""}</Text></View><Ionicons name="play-circle-outline" color={GREEN} size={24}/>
        </Pressable>)}
        {filtered.map(item=><SongRow key={item.id} item={item} index={TRACKS.findIndex(t=>t.id===item.id)}/>)}
        {!filtered.length&&!remoteResults.length&&!searching&&<Text style={styles.empty}>No matches yet. Try another search.</Text>}
      </ScrollView>}
      {tab==="Explore"&&<ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Explore</Text><Text style={styles.subheading}>Curated for every version of you.</Text>
        <LinearGradient colors={["#62444C","#322B3B"]} style={styles.exploreFeature}><Text style={styles.heroLabel}>EDITOR'S PICK</Text><Text style={styles.exploreTitle}>The art of{ "\n" }falling in love.</Text><Text style={styles.heroSub}>A collection for the soft-hearted.</Text><Pressable onPress={()=>{setQuery("romantic songs");navigateTab("Search");}}><Text style={styles.seeAll}>FIND TRACKS ↗</Text></Pressable></LinearGradient>
        {["Romance, reimagined","Indie discoveries","Late-night atmosphere","The new classics"].map((x,i)=><Pressable key={x} onPress={()=>{setQuery(["romantic songs","indie discoveries","late night songs","new classics"][i]);navigateTab("Search");}} style={styles.exploreRow}><View style={[styles.exploreThumb,{backgroundColor:TRACKS[i].colors[0]}]}><Ionicons name={["heart","sparkles","moon","radio"][i] as any} color="#fff" size={22}/></View><View style={{flex:1}}><Text style={styles.songTitle}>{x}</Text><Text style={styles.songArtist}>A MUSENZY COLLECTION</Text></View><Ionicons name="chevron-forward" color="#A0AAA2"/></Pressable>)}
      </ScrollView>}
      {tab==="Library"&&<ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Your Library</Text><Text style={styles.subheading}>Everything you want to come back to.</Text>
        <View style={styles.likedCard}><LinearGradient colors={["#1ED760","#0E7D43"]} style={styles.likedArt}><Ionicons name="heart" color="#071009" size={34}/></LinearGradient><View style={{flex:1}}><Text style={styles.likedTitle}>Liked Songs</Text><Text style={styles.songArtist}>{liked.length} tracks saved</Text></View></View>
        <Text style={styles.sectionTitle}>YOUR COLLECTION</Text>
        {TRACKS.filter(t=>liked.includes(`demo:${t.id}`)).map(item=><SongRow key={item.id} item={item} index={TRACKS.findIndex(t=>t.id===item.id)}/>)}
        {savedRemoteTracks.map((item,index)=><Pressable key={item.videoId||item.id||index} style={styles.songRow} onPress={()=>playRemoteTrack(item)}><RemoteArtwork item={item}/><View style={{flex:1}}><Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.songArtist} numberOfLines={1}>{item.artist||"Unknown artist"}</Text></View><Ionicons name="play-circle-outline" color={GREEN} size={24}/></Pressable>)}
        <Text style={[styles.sectionTitle,{marginTop:24,marginBottom:8}]}>OFFLINE DOWNLOADS</Text>
        {offlineDownloads.map((item,index)=><View key={item.videoId||item.id||index} style={styles.songRow}>
          <Pressable style={{flex:1,flexDirection:"row",alignItems:"center",gap:12}} onPress={()=>playRemoteTrack(item)}>
            <RemoteArtwork item={item} size={48}/><View style={{flex:1}}><Text style={styles.songTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.songArtist} numberOfLines={1}>{item.artist||"Unknown artist"} · On this device</Text></View>
          </Pressable>
          <Pressable hitSlop={10} onPress={()=>removeDownloadedTrack(item)}><Ionicons name="trash-outline" color="#AAB4AC" size={19}/></Pressable>
        </View>)}
        {!offlineDownloads.length&&<Text style={styles.empty}>No offline tracks yet. Download a licensed catalogue track from the player.</Text>}
        <Text style={[styles.sectionTitle,{marginTop:24}]}>RECENTLY PLAYED</Text>
        {TRACKS.slice(0,3).map(item=><SongRow key={item.id} item={item} index={TRACKS.findIndex(t=>t.id===item.id)}/>)}
      </ScrollView>}
      </Animated.View>
      <View style={styles.bottomArea}>
        {remoteTrack&&<Pressable style={styles.miniPlayer} onPress={()=>setFullPlayer(true)}>
          {remoteTrack?.thumbnail?<RemoteArtwork item={remoteTrack} size={43}/>:artwork(43)}
          <View style={{flex:1}}><Text style={styles.miniTitle} numberOfLines={1}>{activeTitle}</Text><Text style={styles.miniArtist} numberOfLines={1}>{activeArtist}</Text></View>
          <Pressable hitSlop={10} onPress={togglePlayback}><Ionicons name={(remoteTrack?audioStatus.playing:playing)?"pause":"play"} color="#fff" size={25}/></Pressable>
          <Pressable hitSlop={10} onPress={next}><Ionicons name="play-skip-forward" color="#fff" size={21} style={{marginLeft:13}}/></Pressable>
          <View style={styles.miniProgress}><View style={[styles.miniProgressFill,{width:(liveProgress+"%") as DimensionValue}]}/></View>
        </Pressable>}
        <View style={styles.tabBar}>
          {(["Home","Search","Explore","Library"] as Tab[]).map((name)=><Pressable key={name} style={styles.tab} onPress={()=>navigateTab(name)}><Ionicons name={({Home:"home",Search:"search",Explore:"compass",Library:"library"} as any)[name]} size={21} color={tab===name?GREEN:"#78847B"}/><Text style={[styles.tabText,tab===name&&{color:GREEN}]}>{name}</Text></Pressable>)}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:BG},
  topBar:{height:58,paddingHorizontal:20,flexDirection:"row",alignItems:"center",gap:10},
  brandIcon:{width:31,height:31,borderRadius:10,backgroundColor:GREEN,alignItems:"center",justifyContent:"center"},
  brand:{color:"#F4F8F4",fontSize:17,fontWeight:"900",letterSpacing:2.5},
  topIcon:{padding:7},
  avatar:{width:31,height:31,borderRadius:18,backgroundColor:"#24382A",alignItems:"center",justifyContent:"center"},
  avatarText:{color:GREEN,fontWeight:"800"},
  content:{paddingHorizontal:20,paddingTop:14,paddingBottom:145},
  greeting:{marginBottom:19},
  greetingSmall:{color:GREEN,fontSize:9,fontWeight:"800",letterSpacing:1.7,marginBottom:7},
  heading:{color:"#F5F8F5",fontSize:31,fontWeight:"900",letterSpacing:-1},
  subheading:{color:"#9AA69D",fontSize:13,marginTop:6,marginBottom:21},
  hero:{minHeight:222,borderRadius:25,padding:22,justifyContent:"center",overflow:"hidden",marginBottom:27},
  heroGlow:{position:"absolute",width:220,height:220,borderRadius:120,borderWidth:1,borderColor:"#1ED76040",right:-85,top:-20,backgroundColor:"#1ED7600C"},
  heroLabel:{color:GREEN,fontSize:9,fontWeight:"900",letterSpacing:2},
  heroTitle:{color:"#F6FFF7",fontSize:39,fontWeight:"900",lineHeight:41,letterSpacing:-1.3,marginTop:10},
  heroSub:{color:"#B6C8BA",fontSize:12,marginTop:8},
  heroButton:{alignSelf:"flex-start",flexDirection:"row",alignItems:"center",gap:9,backgroundColor:GREEN,borderRadius:25,paddingHorizontal:15,paddingVertical:11,marginTop:18},
  heroButtonText:{color:"#061009",fontSize:11,fontWeight:"900"},
  heroWave:{position:"absolute",right:7,bottom:9},
  sectionHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:12,marginTop:5},
  sectionTitle:{color:"#A4AFA6",fontSize:10,fontWeight:"900",letterSpacing:1.7},
  seeAll:{color:GREEN,fontSize:9,fontWeight:"900",letterSpacing:1},
  moodCard:{width:128,height:116,borderRadius:17,padding:13,justifyContent:"space-between"},
  moodName:{color:"#fff",fontSize:14,fontWeight:"800"},
  moodCaption:{color:"#E3EAE4",fontSize:9},
  songRow:{flexDirection:"row",alignItems:"center",gap:12,paddingVertical:9},
  artwork:{borderRadius:12,overflow:"hidden",alignItems:"center",justifyContent:"center"},
  artGlow:{position:"absolute",width:"80%",height:"80%",borderRadius:200,borderWidth:1,borderColor:"#FFFFFF22",backgroundColor:"#FFFFFF0A"},
  artCenter:{alignItems:"center",justifyContent:"center",gap:7},
  artWordmark:{color:"#FFFFFF",fontWeight:"900",letterSpacing:2},
  artTag:{color:"#FFFFFFC9",fontWeight:"800",letterSpacing:2},
  artBottom:{position:"absolute",bottom:"7%"},
  artSmall:{color:"#FFFFFFB0",letterSpacing:2,fontWeight:"700"},
  songTitle:{color:"#F2F6F2",fontSize:13,fontWeight:"800"},
  songArtist:{color:"#929E95",fontSize:11,marginTop:4},
  duration:{color:"#849087",fontSize:10},
  searchBox:{height:51,borderRadius:14,backgroundColor:"#1A241D",borderWidth:1,borderColor:"#29372D",flexDirection:"row",alignItems:"center",paddingHorizontal:14,gap:10,marginBottom:24,marginTop:8},
  searchInput:{flex:1,color:"#F5F8F5",fontSize:13},
  empty:{color:"#89968D",textAlign:"center",marginTop:30},
  exploreFeature:{borderRadius:22,padding:21,minHeight:190,justifyContent:"center",marginTop:18,marginBottom:20},
  exploreTitle:{color:"#fff",fontSize:32,fontWeight:"900",lineHeight:34,marginTop:10,marginBottom:7},
  exploreRow:{flexDirection:"row",alignItems:"center",gap:13,paddingVertical:12},
  exploreThumb:{width:53,height:53,borderRadius:13,alignItems:"center",justifyContent:"center"},
  likedCard:{backgroundColor:"#17231A",borderRadius:18,padding:13,flexDirection:"row",alignItems:"center",gap:13,marginTop:20,marginBottom:25},
  likedArt:{width:57,height:57,borderRadius:12,alignItems:"center",justifyContent:"center"},
  likedTitle:{color:"#fff",fontSize:15,fontWeight:"900"},
  bottomArea:{position:"absolute",bottom:0,left:0,right:0,backgroundColor:BG,paddingTop:7},
  miniPlayer:{height:61,marginHorizontal:10,marginBottom:5,borderRadius:14,backgroundColor:"#202B23",borderWidth:1,borderColor:"#344238",flexDirection:"row",alignItems:"center",paddingHorizontal:9,gap:10,overflow:"hidden"},
  miniTitle:{color:"#F5F8F5",fontSize:12,fontWeight:"800"},
  miniArtist:{color:"#A1ADA4",fontSize:10,marginTop:3},
  miniProgress:{position:"absolute",bottom:0,left:0,right:0,height:2,backgroundColor:"#536057"},
  miniProgressFill:{height:2,backgroundColor:GREEN},
  tabBar:{height:61,flexDirection:"row",alignItems:"center",justifyContent:"space-around",borderTopWidth:1,borderTopColor:"#1D2920"},
  tab:{minWidth:62,alignItems:"center",gap:4},
  tabText:{color:"#78847B",fontSize:9,fontWeight:"700"},
  playerHeader:{height:59,paddingHorizontal:19,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  roundButton:{width:39,height:39,borderRadius:22,backgroundColor:"#FFFFFF13",alignItems:"center",justifyContent:"center"},
  playerEyebrow:{color:"#F2F7F3",fontSize:10,fontWeight:"900",letterSpacing:2},
  playerContext:{color:"#B4C0B7",fontSize:10,marginTop:4},
  playerContent:{paddingHorizontal:26,paddingBottom:35,alignItems:"stretch"},
  vinylFrame:{alignItems:"center",justifyContent:"center",marginTop:15,marginBottom:29},
  playerSongInfo:{flexDirection:"row",alignItems:"center",marginBottom:22},
  playerTitle:{color:"#fff",fontSize:25,fontWeight:"900",letterSpacing:-.6},
  playerArtist:{color:"#BAC5BD",fontSize:13,marginTop:5},
  progressTrack:{height:4,borderRadius:4,backgroundColor:"#FFFFFF35",overflow:"visible"},
  progressFill:{height:4,borderRadius:4,backgroundColor:"#F5F8F5"},
  progressDot:{position:"absolute",top:-4,width:12,height:12,borderRadius:8,backgroundColor:"#fff",marginLeft:-6},
  timeRow:{flexDirection:"row",justifyContent:"space-between",marginTop:10,marginBottom:23},
  controls:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:25},
  playButton:{width:67,height:67,borderRadius:40,backgroundColor:GREEN,alignItems:"center",justifyContent:"center"},
  playerTools:{flexDirection:"row",justifyContent:"space-around",paddingVertical:13,borderTopWidth:1,borderBottomWidth:1,borderColor:"#FFFFFF18"},
  tool:{alignItems:"center",gap:6},
  toolText:{color:"#AEB9B1",fontSize:9},
  queuePanel:{backgroundColor:"#FFFFFF0C",borderRadius:16,padding:15,marginTop:15},
  queueRow:{flexDirection:"row",alignItems:"center",gap:13,paddingVertical:10},
  queueIndex:{color:"#829087",width:15,fontSize:11}
});
