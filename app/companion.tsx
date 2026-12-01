import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ambient } from '@/components/Ambient';
import { AvatarStage } from '@/components/avatar/AvatarStage';
import { CompanionAvatar } from '@/components/CompanionButton';
import { Icon } from '@/components/Icon';
import { Poster } from '@/components/Poster';
import { colors } from '@/constants/theme';
import { useAvatar } from '@/context/Avatar';
import { useCompanionChat } from '@/context/CompanionChat';
import { useWallet } from '@/context/Wallet';
import { companionGreeting, companionQuickReplies, seriesByIds } from '@/lib/companion';
import { openSeries } from '@/lib/nav';

export default function CompanionScreen() {
  const insets = useSafeAreaInsets();
  const { look } = useAvatar();
  const { displayName } = useWallet();
  const chat = useCompanionChat();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);
  const greeting = useMemo(() => companionGreeting(chat.name, displayName), [chat.name, displayName]);
  const messages = chat.messages.length > 0 ? chat.messages : [greeting];

  function send(text: string) {
    const value = text.trim();
    if (!value || chat.typing || !chat.hydrated) return;
    setDraft('');
    void chat.send(value);
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ambient />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.push('/avatar')} hitSlop={6} style={styles.avatarRing} accessibilityLabel="Shape your friend">
          <CompanionAvatar size={40} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.name}>{chat.name}</Text>
          <Text style={styles.status}>{chat.typing ? 'typing...' : 'Your friend'}</Text>
        </View>
        <Pressable onPress={() => router.push('/avatar')} hitSlop={8} style={styles.chip} accessibilityLabel="Shape">
          <Text style={styles.chipText}>Shape</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.close} accessibilityLabel="Close">
          <Icon name="close" size={18} color={colors.muted} />
        </Pressable>
      </View>

      <View style={styles.lama}>
        <AvatarStage look={look} talking={chat.typing} interactive={false} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        {messages.map((item) => {
          const shows = item.role === 'companion' ? seriesByIds(item.seriesIds) : [];
          return (
            <View
              key={item.id}
              style={[styles.bubbleRow, item.role === 'viewer' && styles.bubbleRowMine]}>
              <View style={[styles.bubble, item.role === 'viewer' ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={styles.bubbleText}>{item.text}</Text>
              </View>
              {shows.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
                  {shows.map((show) => (
                    <Pressable
                      key={show.id}
                      onPress={() => openSeries(show.id)}
                      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
                      <Poster show={show} showMeta={false} style={styles.cardPoster} radius={8} />
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {show.title}
                      </Text>
                      <Text style={styles.cardMeta}>
                        {show.genre} · {show.episodes.length} eps
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>
          );
        })}
        {chat.typing ? (
          <View style={styles.bubbleRow}>
            <View style={[styles.bubble, styles.bubbleTheirs]}>
              <Text style={styles.typing}>• • •</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickBar}
        contentContainerStyle={styles.quick}
        keyboardShouldPersistTaps="handled">
        {companionQuickReplies.map((text) => (
          <Pressable
            key={text}
            onPress={() => send(text)}
            style={({ pressed }) => [styles.quickChip, pressed && styles.pressed]}>
            <Text style={styles.quickChipText}>{text}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${chat.name}...`}
          placeholderTextColor={colors.faint}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={() => send(draft)}
          editable={chat.hydrated && !chat.typing}
        />
        <Pressable onPress={() => send(draft)} disabled={!draft.trim() || !chat.hydrated} hitSlop={8}>
          <Icon name="send" size={32} color={draft.trim() && chat.hydrated ? colors.accent : colors.faint} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  headerCopy: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  avatarRing: {
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.blush,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  status: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  lama: {
    height: 168,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.32)',
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 10,
  },
  bubbleRow: {
    alignItems: 'flex-start',
    gap: 8,
  },
  bubbleRowMine: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleTheirs: {
    backgroundColor: colors.card,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  bubbleMine: {
    backgroundColor: colors.accent,
    borderBottomRightRadius: 6,
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  bubbleText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  typing: {
    color: colors.muted,
    fontSize: 15,
    letterSpacing: 2,
  },
  cards: {
    gap: 10,
    paddingRight: 16,
  },
  card: {
    width: 110,
  },
  cardPoster: {
    width: 110,
    height: 156,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  cardMeta: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  quickBar: {
    flexGrow: 0,
  },
  quick: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  quickChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgRaised,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  quickChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  pressed: {
    opacity: 0.75,
  },
});
