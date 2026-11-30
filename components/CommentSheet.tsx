import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors } from '@/constants/theme';
import { useCommunity } from '@/context/Community';
import { useWallet } from '@/context/Wallet';
import type { Episode } from '@/data/catalog';
import { formatAgo, hasProfanity, seedComments, totalComments } from '@/data/comments';
import { formatCount } from '@/lib/time';

type Row = {
  id: string;
  author: string;
  authorId: string;
  text: string;
  minutesAgo: number;
  likes: number;
  mine?: boolean;
  parentId?: string;
};

type CommentSheetProps = {
  episode: Episode;
  visible: boolean;
  onClose: () => void;
};

export function CommentSheet({ episode, visible, onClose }: CommentSheetProps) {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const community = useCommunity();
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<Row | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const handle = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(handle);
  }, [toast]);

  const rows = useMemo(() => {
    const seeded: Row[] = seedComments(episode.id);
    const mine: Row[] = community.comments
      .filter((item) => item.episodeId === episode.id)
      .map((item) => ({
        id: item.id,
        author: item.author,
        authorId: item.authorId,
        text: item.text,
        minutesAgo: Math.max(0, Math.floor((Date.now() - item.createdAt) / 60000)),
        likes: 0,
        mine: item.authorId === 'me',
        parentId: item.parentId,
      }));
    return [...mine, ...seeded].filter(
      (item) => !community.hidden.includes(item.id) && !community.blocked.includes(item.authorId),
    );
  }, [community.blocked, community.comments, community.hidden, episode.id]);

  const replies = rows.filter((item) => item.parentId);
  const tops = rows
    .filter((item) => !item.parentId)
    .sort((a, b) => (sort === 'top' ? b.likes - a.likes : a.minutesAgo - b.minutesAgo));
  const total = totalComments(episode.id, community.count(episode.id));

  function post() {
    const text = draft.trim();
    if (!text) return;
    if (hasProfanity(text)) {
      setError('Please keep it friendly. This comment contains blocked words.');
      return;
    }
    const parent = replyTo && !replyTo.parentId ? replyTo : replyTo ? tops.find((item) => item.id === replyTo.parentId) : null;
    community.addComment({
      id: `${episode.id}-mine-${Date.now()}`,
      episodeId: episode.id,
      author: wallet.displayName || 'You',
      authorId: 'me',
      text: parent ? `@${parent.author} ${text.replace(/^@\S+\s*/, '')}` : text,
      createdAt: Date.now(),
      parentId: parent?.id,
    });
    setDraft('');
    setReplyTo(null);
    setError('');
    const earned = wallet.rewardComment();
    setToast(
      earned > 0
        ? `+${earned} points for commenting`
        : wallet.serverBacked
          ? 'Comment posted.'
          : 'Daily comment points are used up. The comment is still posted.',
    );
  }

  function report(row: Row) {
    community.report(row.id);
    Alert.alert('Comment reported', 'It is hidden for you now. Our team reviews reports within 24 hours.');
  }

  function block(row: Row) {
    community.block(row.authorId);
    Alert.alert('Viewer blocked', `You will not see comments from ${row.author}.`);
  }

  function renderRow(item: Row, nested = false) {
    const isLiked = community.liked.includes(item.id);
    const children = replies
      .filter((reply) => reply.parentId === item.id)
      .sort((a, b) => b.minutesAgo - a.minutesAgo);
    return (
      <View key={item.id}>
        <View style={[styles.comment, nested && styles.nested]}>
          <View style={[styles.avatar, item.mine && styles.avatarMine]}>
            <Text style={styles.avatarText}>{item.author[0]?.toUpperCase()}</Text>
          </View>
          <View style={styles.commentBody}>
            <Text style={styles.author}>
              {item.author} <Text style={styles.ago}>· {formatAgo(item.minutesAgo)}</Text>
            </Text>
            <Text style={styles.text}>{item.text}</Text>
            <View style={styles.actions}>
              <Pressable hitSlop={8} onPress={() => setReplyTo(item)}>
                <Text style={styles.action}>Reply</Text>
              </Pressable>
              {!item.mine ? (
                <>
                  <Pressable hitSlop={8} onPress={() => report(item)} style={styles.reportButton}>
                    <Icon name="flag" size={12} color={colors.faint} />
                    <Text style={styles.action}>Report</Text>
                  </Pressable>
                  <Pressable hitSlop={8} onPress={() => block(item)}>
                    <Text style={styles.action}>Block</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
          <Pressable
            hitSlop={8}
            style={styles.like}
            onPress={() => {
              const likedNow = community.toggleLike(item.id);
              if (likedNow) {
                const earned = wallet.rewardLike();
                if (earned > 0) setToast(`+${earned} points for the like`);
              }
            }}>
            <Icon name={isLiked ? 'heartFill' : 'heart'} size={16} color={isLiked ? colors.accent : colors.muted} />
            <Text style={styles.likeCount}>{formatCount(item.likes + (isLiked ? 1 : 0))}</Text>
          </Pressable>
        </View>
        {children.map((reply) => renderRow(reply, true))}
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 10 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{formatCount(total)} comments</Text>
            <Text style={styles.subtitle}>Ep. {episode.number}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
              <Icon name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
          <View style={styles.sorts}>
            {(['top', 'new'] as const).map((item) => (
              <Pressable key={item} onPress={() => setSort(item)} style={[styles.sort, sort === item && styles.sortOn]}>
                <Text style={[styles.sortText, sort === item && styles.sortTextOn]}>{item === 'top' ? 'Top' : 'Newest'}</Text>
              </Pressable>
            ))}
          </View>

          {toast ? (
            <View style={styles.toast}>
              <Icon name="points" size={16} color={colors.gold} />
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          ) : null}

          <FlatList
            data={tops}
            keyExtractor={(item) => item.id}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => renderRow(item)}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {replyTo ? (
            <View style={styles.replying}>
              <Text style={styles.replyingText}>Replying to {replyTo.author}</Text>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
                <Icon name="close" size={14} color={colors.muted} />
              </Pressable>
            </View>
          ) : null}
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                if (error) setError('');
              }}
              placeholder={wallet.isGuest ? 'Comment as guest...' : 'Add a comment...'}
              placeholderTextColor={colors.faint}
              style={styles.input}
              returnKeyType="send"
              onSubmitEditing={post}
              maxLength={300}
            />
            <Pressable onPress={post} disabled={!draft.trim()} hitSlop={8}>
              <Icon name="send" size={30} color={draft.trim() ? colors.accent : colors.faint} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  sheet: {
    backgroundColor: '#1A0C12',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,90,140,0.35)',
    paddingTop: 8,
    height: '68%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gold,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
  },
  close: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sorts: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  sort: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.card,
  },
  sortOn: {
    backgroundColor: colors.accent,
  },
  sortText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  sortTextOn: {
    color: colors.onAccent,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,195,77,0.12)',
  },
  toastText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  list: {
    flex: 1,
  },
  comment: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  nested: {
    paddingLeft: 58,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMine: {
    backgroundColor: colors.accent,
  },
  avatarText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  commentBody: {
    flex: 1,
  },
  author: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  ago: {
    color: colors.faint,
    fontWeight: '500',
  },
  text: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 6,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  action: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: '700',
  },
  like: {
    alignItems: 'center',
    gap: 2,
    paddingTop: 4,
    minWidth: 32,
  },
  likeCount: {
    color: colors.muted,
    fontSize: 11,
  },
  error: {
    color: colors.accent,
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  replyingText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
