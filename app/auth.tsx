import React, { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

const GREEN="#1ED760", BG="#080B09";
export default function AuthScreen(){
  const router=useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [mode,setMode]=useState<"signin"|"signup">("signin");
  const [busy,setBusy]=useState(false);
  const [userEmail,setUserEmail]=useState<string|null>(null);

  useEffect(()=>{
    if (!isSupabaseConfigured) return;
    let mounted = true;
    supabase.auth.getSession().then(({data,error})=>{
      if (mounted && !error) setUserEmail(data.session?.user.email??null);
    });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setUserEmail(session?.user.email??null));
    return ()=>{ mounted=false; subscription.unsubscribe(); };
  },[]);

  async function submit(){
    if(!isSupabaseConfigured){
      Alert.alert("MUSENZY is not configured","Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the Expo build environment, then create a new build.");
      return;
    }
    if(!email.trim() || password.length<6){Alert.alert("Check your details","Enter a valid email and a password with at least 6 characters.");return;}
    setBusy(true);
    try{
      const result=mode==="signin"
        ? await supabase.auth.signInWithPassword({email:email.trim(),password})
        : await supabase.auth.signUp({email:email.trim(),password});
      if(result.error) throw result.error;
      const user=result.data.user;
      if(user && result.data.session){
        const {error:profileError}=await supabase.from("profiles").upsert({id:user.id,display_name:email.trim().split("@")[0],updated_at:new Date().toISOString()},{onConflict:"id"});
        if(profileError) console.warn("Profile sync failed:",profileError.message);
        Alert.alert(mode==="signin"?"Welcome back":"Account created","You're signed in to MUSENZY.");
        router.back();
      }else{
        Alert.alert("Check your email","Supabase requires email confirmation before the first sign-in. Open the confirmation email, then return here to sign in.");
        setMode("signin");
      }
    }catch(error){
      Alert.alert("Authentication failed",error instanceof Error?error.message:"Please try again.");
    }finally{setBusy(false);}
  }

  async function signOut(){
    const {error}=await supabase.auth.signOut();
    if(error) Alert.alert("Sign out failed",error.message);
    else setUserEmail(null);
  }

  return <SafeAreaView style={s.safe}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="chevron-back" color="#fff" size={23}/><Text style={s.backText}>Back to music</Text></Pressable>
        <View style={s.logo}><Ionicons name="pulse" color="#061009" size={30}/></View>
        <Text style={s.brand}>MUSENZY</Text>
        <Text style={s.title}>{userEmail?"Your account":mode==="signin"?"Welcome back.":"Join the sound."}</Text>
        <Text style={s.subtitle}>{userEmail?"Your music account is connected to Supabase.":"Sign in to sync your library, liked songs and playlists."}</Text>
        {!isSupabaseConfigured&&<View style={s.configNotice}><Ionicons name="warning-outline" color="#F2C66D" size={19}/><Text style={s.configNoticeText}>Backend configuration is missing. Authentication is unavailable until the Supabase environment variables are added to the build.</Text></View>}
        {userEmail ? <>
          <View style={s.account}><Ionicons name="person-circle-outline" color={GREEN} size={25}/><Text style={s.accountText}>{userEmail}</Text></View>
          <Pressable style={s.primary} onPress={signOut}><Text style={s.primaryText}>Sign out</Text></Pressable>
        </> : <>
          <Text style={s.label}>EMAIL ADDRESS</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#718078" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={s.input}/>
          <Text style={s.label}>PASSWORD</Text>
          <TextInput value={password} onChangeText={setPassword} placeholder="At least 6 characters" placeholderTextColor="#718078" secureTextEntry autoCapitalize="none" style={s.input}/>
          <Pressable style={[s.primary,(busy||!isSupabaseConfigured)&&{opacity:.45}]} disabled={busy||!isSupabaseConfigured} onPress={submit}><Text style={s.primaryText}>{busy?"Please wait…":mode==="signin"?"Sign in":"Create account"}</Text></Pressable>
          <Pressable onPress={()=>setMode(mode==="signin"?"signup":"signin")} style={s.switch}><Text style={s.switchText}>{mode==="signin"?"New to MUSENZY? Create an account":"Already have an account? Sign in"}</Text></Pressable>
          <Text style={s.note}>Your account and personal library are protected by Supabase authentication and row-level security.</Text>
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:BG},content:{flexGrow:1,padding:26,justifyContent:"center"},
 back:{flexDirection:"row",alignItems:"center",gap:6,position:"absolute",top:12,left:22},backText:{color:"#C4CEC6",fontSize:13},
 logo:{width:62,height:62,borderRadius:19,backgroundColor:GREEN,alignItems:"center",justifyContent:"center",marginBottom:18,marginTop:65},
 brand:{color:"#F4F8F4",fontWeight:"900",letterSpacing:4,fontSize:13},title:{color:"#F7FAF7",fontSize:34,fontWeight:"900",letterSpacing:-1,marginTop:32},
 subtitle:{color:"#9AA69D",fontSize:14,lineHeight:21,marginTop:10,marginBottom:34},
 label:{color:"#AAB6AD",fontSize:10,fontWeight:"900",letterSpacing:1.5,marginBottom:9,marginTop:15},
 input:{height:54,borderRadius:14,borderWidth:1,borderColor:"#2C3A30",backgroundColor:"#17221A",paddingHorizontal:15,color:"#fff",fontSize:15},
 primary:{height:54,borderRadius:28,backgroundColor:GREEN,alignItems:"center",justifyContent:"center",marginTop:26},
 primaryText:{color:"#061009",fontSize:15,fontWeight:"900"},switch:{alignItems:"center",padding:20},switchText:{color:GREEN,fontWeight:"700",fontSize:13},
 note:{color:"#718078",fontSize:11,lineHeight:17,textAlign:"center",marginTop:16},
 configNotice:{flexDirection:"row",alignItems:"flex-start",gap:10,padding:13,borderRadius:12,backgroundColor:"#3A2D16",borderWidth:1,borderColor:"#665024",marginBottom:12},
 configNoticeText:{color:"#F1D9A3",fontSize:12,lineHeight:18,flex:1},
 account:{flexDirection:"row",alignItems:"center",gap:12,backgroundColor:"#17221A",borderWidth:1,borderColor:"#2C3A30",borderRadius:14,padding:16,marginTop:20},
 accountText:{color:"#F4F8F4",fontSize:14,flex:1}
});
