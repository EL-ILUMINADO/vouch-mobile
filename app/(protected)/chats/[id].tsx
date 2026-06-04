import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Pusher from "pusher-js";
import { Audio } from "expo-av";
import { api } from "@/lib/api";
import { storage } from "@/lib/storage";

type Reaction = { userId: string; emoji: string };
type Message = {
  id: string;
  senderId: string;
  content: string;
  messageType: string;
  audioUrl: string | null;
  replyToId: string | null;
  replyToContent: string | null;
  replyToSenderId: string | null;
  isRead: boolean;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  reactions: Reaction[];
  _optimistic?: boolean;
  _failed?: boolean;
};
type Peer = {
  id: string;
  name: string;
  profileImage: string | null;
  verificationStatus: string;
};
type Convo = { id: string; status: string; lastActivityAt: string };

let pusherInstance: Pusher | null = null;
function getPusher() {
  if (!pusherInstance) {
    pusherInstance = new Pusher(
      process.env.EXPO_PUBLIC_PUSHER_KEY ?? "",
      { cluster: process.env.EXPO_PUBLIC_PUSHER_CLUSTER ?? "mt1" },
    );
  }
  return pusherInstance;
}

function useExpiryCountdown(lastActivityAt: string | null) {
  const [msLeft, setMsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!lastActivityAt) return;
    const tick = () => {
      const expiry = new Date(lastActivityAt).getTime() + 24 * 60 * 60 * 1000;
      setMsLeft(Math.max(0, expiry - Date.now()));
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [lastActivityAt]);

  if (msLeft === null) return null;
  const h = Math.floor(msLeft / 3_600_000);
  const m = Math.floor((msLeft % 3_600_000) / 60_000);
  return { msLeft, label: h > 0 ? `${h}h ${m}m left` : `${m}m left` };
}

export default function ChatThreadScreen() {
  const { id: conversationId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [myId, setMyId] = useState<string | null>(null);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [convo, setConvo] = useState<Convo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSecs, setRecordingSecs] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const listRef = useRef<FlatList>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const soundRef = useRef<{ [id: string]: Audio.Sound }>({});
  const optimisticCounter = useRef(0);

  useEffect(() => {
    storage.getUserId().then((id) => setMyId(id));
  }, []);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/mobile/chats/${conversationId}`);
      setPeer(data.peer);
      setConvo(data.conversation);
      setMessages(data.messages);
      setHasMore(data.hasMore);
    } catch {
      Alert.alert("Error", "Could not load chat.");
      router.back();
    } finally {
      setLoading(false);
    }
  }, [conversationId, router]);

  useEffect(() => { load(); }, [load]);

  // Pusher
  useEffect(() => {
    if (!conversationId) return;
    const pusher = getPusher();
    const channel = pusher.subscribe(conversationId);

    channel.bind("new-message", (msg: Message) => {
      setMessages((prev) => {
        // Replace matching optimistic message if senderId matches
        const optimisticIdx = prev.findIndex(
          (m) => m._optimistic && m.content === msg.content && m.senderId === msg.senderId,
        );
        if (optimisticIdx !== -1) {
          const next = [...prev];
          next[optimisticIdx] = { ...msg, reactions: msg.reactions ?? [] };
          return next;
        }
        if (prev.find((m) => m.id === msg.id)) return prev;
        return [...prev, { ...msg, reactions: msg.reactions ?? [] }];
      });
    });

    channel.bind("messages-read", () => {
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
    });

    channel.bind(
      "message-reaction",
      ({ messageId, userId, emoji }: { messageId: string; userId: string; emoji: string | null }) => {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== messageId) return m;
            const filtered = m.reactions.filter((r) => r.userId !== userId);
            return { ...m, reactions: emoji ? [...filtered, { userId, emoji }] : filtered };
          }),
        );
      },
    );

    channel.bind("typing", ({ typingUserId }: { typingUserId: string }) => {
      if (typingUserId === myId) return;
      setPeerTyping(true);
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current);
      peerTypingTimerRef.current = setTimeout(() => setPeerTyping(false), 3000);
    });

    return () => {
      pusher.unsubscribe(conversationId);
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current);
    };
  }, [conversationId, myId]);

  const loadMore = async () => {
    if (!hasMore || loadingMore || !messages.length) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get(
        `/api/mobile/chats/${conversationId}?before=${messages[0].id}`,
      );
      setMessages((prev) => [...data.messages, ...prev]);
      setHasMore(data.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const sendTypingEvent = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      api.post("/api/mobile/chats/typing", { conversationId }).catch(() => {});
    }, 300);
  }, [conversationId]);

  const sendMessage = async () => {
    const content = text.trim();
    if (!content || sending) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setText("");

    // Optimistic insert
    const tempId = `optimistic-${++optimisticCounter.current}`;
    const optimisticMsg: Message = {
      id: tempId,
      senderId: myId ?? "",
      content,
      messageType: "text",
      audioUrl: null,
      replyToId: null,
      replyToContent: null,
      replyToSenderId: null,
      isRead: false,
      editedAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      reactions: [],
      _optimistic: true,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);

    setSending(true);
    try {
      await api.post(`/api/mobile/chats/${conversationId}`, { content });
      // Update lastActivityAt locally so expiry timer refreshes
      setConvo((prev) => prev ? { ...prev, lastActivityAt: new Date().toISOString() } : prev);
    } catch {
      // Mark as failed
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, _failed: true } : m)),
      );
      Alert.alert("Failed", "Could not send. Tap the message to retry.");
    } finally {
      setSending(false);
    }
  };

  const retryMessage = async (msg: Message) => {
    if (!msg._failed) return;
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    setText(msg.content);
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Microphone needed", "Allow microphone access to send voice messages.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      recordingRef.current = recording;
      setRecording(true);
      setRecordingSecs(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSecs((s) => {
          if (s >= 59) { stopRecording(); return s; }
          return s + 1;
        });
      }, 1000);
    } catch {
      Alert.alert("Error", "Could not start recording.");
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setRecording(false);
    setRecordingSecs(0);
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      if (uri) await uploadAndSendVoice(uri);
    } catch {
      Alert.alert("Error", "Recording failed.");
    }
  };

  const uploadAndSendVoice = async (uri: string) => {
    setSending(true);
    const tempId = `optimistic-voice-${++optimisticCounter.current}`;
    const optimisticMsg: Message = {
      id: tempId,
      senderId: myId ?? "",
      content: "🎙 Voice message",
      messageType: "voice",
      audioUrl: uri,
      replyToId: null,
      replyToContent: null,
      replyToSenderId: null,
      isRead: false,
      editedAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      reactions: [],
      _optimistic: true,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      const { data: sig } = await api.get<{
        signature: string; timestamp: number; folder: string;
        cloudName: string; apiKey: string;
      }>("/api/mobile/upload/signature");

      const form = new FormData();
      form.append("file", { uri, type: "audio/m4a", name: "voice.m4a" } as unknown as Blob);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`,
        { method: "POST", body: form },
      );
      const uploadData = await uploadRes.json() as { secure_url?: string };
      if (!uploadData.secure_url) throw new Error("Upload failed");

      await api.post(`/api/mobile/chats/${conversationId}`, {
        content: "🎙 Voice message",
        audioUrl: uploadData.secure_url,
        messageType: "voice",
      });
      setConvo((prev) => prev ? { ...prev, lastActivityAt: new Date().toISOString() } : prev);
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, _failed: true } : m)),
      );
    } finally {
      setSending(false);
    }
  };

  const playVoice = async (msgId: string, url: string) => {
    if (playingId === msgId) {
      await soundRef.current[msgId]?.stopAsync();
      setPlayingId(null);
      return;
    }
    if (playingId && soundRef.current[playingId]) {
      await soundRef.current[playingId].stopAsync();
    }
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: true });
      soundRef.current[msgId] = sound;
      setPlayingId(msgId);
      sound.setOnPlaybackStatusUpdate((status) => {
        if ("didJustFinish" in status && status.didJustFinish) setPlayingId(null);
      });
    } catch {
      Alert.alert("Playback error", "Could not play this voice message.");
    }
  };

  // Cleanup sounds on unmount
  useEffect(() => {
    const sounds = soundRef.current;
    return () => {
      Object.values(sounds).forEach((s) => s.unloadAsync().catch(() => {}));
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  const expiry = useExpiryCountdown(convo?.lastActivityAt ?? null);
  const isClosed = convo?.status === "closed_inactive";
  const isExpiringSoon = expiry !== null && expiry.msLeft < 3 * 3_600_000; // < 3 hours

  if (loading) {
    return (
      <View className="flex-1 bg-zinc-950 items-center justify-center">
        <ActivityIndicator color="#f43f5e" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-zinc-950"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View
        className="border-b border-zinc-900 bg-zinc-950"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center gap-3 px-4 pb-3">
          <TouchableOpacity onPress={() => router.back()} className="w-8 h-8 items-center justify-center">
            <Text className="text-zinc-400 text-xl">←</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => peer && router.push(`/(protected)/discover/${peer.id}`)}
            className="flex-row items-center gap-3 flex-1"
            activeOpacity={0.7}
          >
            {peer?.profileImage ? (
              <Image
                source={{ uri: peer.profileImage }}
                style={{ width: 38, height: 38, borderRadius: 19 }}
                resizeMode="cover"
              />
            ) : (
              <View style={{ width: 38, height: 38, borderRadius: 19 }} className="bg-zinc-800 items-center justify-center">
                <Text className="text-zinc-400 font-bold">{peer?.name?.[0]?.toUpperCase() ?? "?"}</Text>
              </View>
            )}
            <View>
              <Text className="text-white font-bold text-base">{peer?.name ?? "Chat"}</Text>
              {peerTyping && (
                <Text className="text-rose-400 text-xs">typing…</Text>
              )}
            </View>
          </TouchableOpacity>
          {/* Expiry countdown */}
          {!isClosed && expiry && (
            <View className={`px-2.5 py-1 rounded-full ${isExpiringSoon ? "bg-rose-500/15 border border-rose-500/30" : "bg-zinc-800"}`}>
              <Text className={`text-[10px] font-bold ${isExpiringSoon ? "text-rose-400" : "text-zinc-500"}`}>
                {expiry.label}
              </Text>
            </View>
          )}
        </View>
        {isExpiringSoon && !isClosed && (
          <View className="mx-4 mb-2 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
            <Text className="text-amber-400 text-xs text-center">
              Chat closes after 24h of inactivity — send a message to keep it alive
            </Text>
          </View>
        )}
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 8, gap: 4 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          loadingMore ? (
            <ActivityIndicator color="#f43f5e" style={{ marginBottom: 8 }} />
          ) : hasMore ? (
            <TouchableOpacity onPress={loadMore} className="items-center py-2 mb-2">
              <Text className="text-zinc-500 text-xs">Load older messages</Text>
            </TouchableOpacity>
          ) : null
        }
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-16">
            <Text className="text-zinc-500 text-sm text-center">Say hi — be the first to send a message.</Text>
          </View>
        }
        renderItem={({ item: msg }) => {
          const isMe = msg.senderId === myId;
          const deleted = !!msg.deletedAt;
          const isVoice = msg.messageType === "voice";
          const isPlaying = playingId === msg.id;

          return (
            <TouchableOpacity
              onLongPress={() => msg._failed && retryMessage(msg)}
              activeOpacity={msg._failed ? 0.6 : 1}
              className={`flex-row mb-1 ${isMe ? "justify-end" : "justify-start"}`}
            >
              <View
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                  msg._failed
                    ? "bg-zinc-700 rounded-br-sm opacity-60"
                    : isMe
                    ? "bg-rose-500 rounded-br-sm"
                    : "bg-zinc-800 rounded-bl-sm"
                } ${msg._optimistic && !msg._failed ? "opacity-70" : ""}`}
              >
                {msg.replyToContent && (
                  <View className="border-l-2 border-white/30 pl-2 mb-1.5">
                    <Text className="text-white/50 text-xs" numberOfLines={1}>{msg.replyToContent}</Text>
                  </View>
                )}
                {isVoice ? (
                  <TouchableOpacity
                    onPress={() => msg.audioUrl && playVoice(msg.id, msg.audioUrl)}
                    className="flex-row items-center gap-3"
                    style={{ minWidth: 120 }}
                  >
                    <View className="w-8 h-8 rounded-full bg-white/20 items-center justify-center">
                      <Text className="text-white text-sm">{isPlaying ? "⏸" : "▶"}</Text>
                    </View>
                    <Text className="text-white/80 text-sm">Voice message</Text>
                  </TouchableOpacity>
                ) : (
                  <Text className={`text-sm leading-relaxed ${deleted ? "italic text-white/40" : "text-white"}`}>
                    {deleted ? "Message deleted" : msg.content}
                  </Text>
                )}
                <View className="flex-row items-center justify-end gap-1 mt-0.5">
                  {msg._failed && <Text className="text-white/50 text-[9px]">Failed · tap to retry</Text>}
                  {msg._optimistic && !msg._failed && <Text className="text-white/30 text-[9px]">sending…</Text>}
                  {msg.editedAt && !deleted && !msg._optimistic && <Text className="text-white/40 text-[9px]">edited</Text>}
                  {isMe && !msg._optimistic && (
                    <Text className="text-white/40 text-[10px]">{msg.isRead ? "✓✓" : "✓"}</Text>
                  )}
                </View>
                {msg.reactions.length > 0 && (
                  <View className="flex-row flex-wrap gap-1 mt-1">
                    {Object.entries(
                      msg.reactions.reduce((acc: Record<string, number>, r: Reaction) => {
                        acc[r.emoji] = (acc[r.emoji] ?? 0) + 1;
                        return acc;
                      }, {}),
                    ).map(([emoji, count]) => (
                      <View key={emoji} className="flex-row items-center bg-black/20 rounded-full px-1.5 py-0.5 gap-0.5">
                        <Text className="text-xs">{emoji}</Text>
                        {(count as number) > 1 && (
                          <Text className="text-white/60 text-[10px]">{count as number}</Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Input */}
      {isClosed ? (
        <View className="px-5 py-4 border-t border-zinc-900" style={{ paddingBottom: insets.bottom + 16 }}>
          <Text className="text-zinc-500 text-sm text-center">This chat has closed due to inactivity.</Text>
        </View>
      ) : recording ? (
        <View
          className="flex-row items-center justify-between px-5 py-4 border-t border-zinc-900 bg-zinc-950"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View className="flex-row items-center gap-3">
            <View className="w-2 h-2 rounded-full bg-rose-500" />
            <Text className="text-white font-semibold">Recording… {recordingSecs}s</Text>
          </View>
          <TouchableOpacity
            onPress={stopRecording}
            className="bg-rose-500 rounded-full w-10 h-10 items-center justify-center"
          >
            <Text className="text-white text-base">■</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View
          className="flex-row items-end gap-2 px-4 py-3 border-t border-zinc-900 bg-zinc-950"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <TextInput
            value={text}
            onChangeText={(v) => { setText(v); if (v) sendTypingEvent(); }}
            placeholder="Say something…"
            placeholderTextColor="#52525b"
            multiline
            maxLength={1000}
            className="flex-1 bg-zinc-900 rounded-2xl px-4 py-3 text-white text-sm"
            style={{ maxHeight: 120 }}
          />
          {!text.trim() && (
            <TouchableOpacity
              onPress={startRecording}
              className="w-10 h-10 rounded-full bg-zinc-800 items-center justify-center"
            >
              <Text className="text-zinc-400 text-base">🎙</Text>
            </TouchableOpacity>
          )}
          {text.trim() && (
            <TouchableOpacity
              onPress={sendMessage}
              disabled={sending}
              className="w-10 h-10 rounded-full bg-rose-500 items-center justify-center"
            >
              {sending ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text className="text-white text-base">↑</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
