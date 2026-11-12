import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { quizPoints } from '@/context/Wallet';

export function QuizPrompt({
  visible,
  onSkip,
  onStart,
}: {
  visible: boolean;
  onSkip: () => void;
  onStart: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip}>
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.title}>What should we play next?</Text>
          <Text style={styles.body}>
            Five quick picks, and Home starts matching series to your taste. Finish it once for +{quizPoints}{' '}
            points. You can skip and do it later from Profile.
          </Text>
          <Pressable onPress={onStart} style={styles.primary}>
            <Text style={styles.primaryText}>Take the quiz</Text>
          </Pressable>
          <Pressable onPress={onSkip} style={styles.secondary}>
            <Text style={styles.secondaryText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: colors.bgRaised,
    borderRadius: 20,
    padding: 20,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  primary: {
    marginTop: 18,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  secondary: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
});
