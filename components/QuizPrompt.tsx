import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { quizPoints, useWallet } from '@/context/Wallet';

export function QuizPrompt({
  visible,
  onSkip,
  onStart,
}: {
  visible: boolean;
  onSkip: () => void;
  onStart: () => void;
}) {
  const wallet = useWallet();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip}>
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.title}>What should we play next?</Text>
          <Text style={styles.body}>
            {wallet.serverBacked
              ? 'Five quick picks, and Home starts matching series to your taste. You can skip and do it later from Profile.'
              : `Five quick picks, and Home starts matching series to your taste. Finish it once for +${quizPoints} points. You can skip and do it later from Profile.`}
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
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: colors.bgRaised,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,90,140,0.4)',
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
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
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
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
