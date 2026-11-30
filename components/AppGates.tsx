import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { RewardToast } from '@/components/RewardToast';
import { colors } from '@/constants/theme';
import { useWallet, welcomeCoins } from '@/context/Wallet';

export function AppGates({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const routed = useRef(false);
  const buzzed = useRef<string | undefined>(undefined);
  const { ready, celebration, clearCelebration, ageConfirmed, welcomed } = wallet;

  useEffect(() => {
    if (!celebration) return;
    if (buzzed.current !== celebration) {
      buzzed.current = celebration;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    const handle = setTimeout(() => clearCelebration(), 2800);
    return () => clearTimeout(handle);
  }, [celebration, clearCelebration]);

  useEffect(() => {
    if (!ready || !ageConfirmed || welcomed || routed.current) return;
    routed.current = true;
    router.navigate('/foryou');
  }, [ageConfirmed, ready, welcomed]);

  if (wallet.ready && wallet.ageBlocked) {
    return (
      <View style={styles.blocked}>
        <Text style={styles.blockedTitle}>DramaLama is for viewers 13 and older.</Text>
        <Pressable onPress={wallet.confirmAge} style={styles.primary}>
          <Text style={styles.primaryText}>I am 13 or older</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      {children}
      <Modal visible={wallet.ready && !wallet.ageConfirmed && !wallet.ageBlocked} transparent animationType="fade">
        <View style={styles.scrim}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Before you watch</Text>
            <Text style={styles.cardBody}>DramaLama is for viewers 13 and older.</Text>
            <Pressable onPress={wallet.confirmAge} style={styles.primary}>
              <Text style={styles.primaryText}>I am 13 or older</Text>
            </Pressable>
            <Pressable onPress={wallet.blockAge} style={styles.secondary}>
              <Text style={styles.secondaryText}>I am under 13</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={wallet.ready && wallet.ageConfirmed && !wallet.welcomed} transparent animationType="fade">
        <View style={styles.scrim}>
          <View style={styles.card}>
            <Text style={styles.kicker}>Welcome gift</Text>
            <Text style={styles.cardTitle}>{welcomeCoins} coins are yours</Text>
            <Text style={styles.cardBody}>
              The first episodes of every series are free. These coins unlock a few more. Your balance is{' '}
              {wallet.coins} coins.
            </Text>
            <Pressable onPress={wallet.dismissWelcome} style={styles.primary}>
              <Text style={styles.primaryText}>Start watching</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {wallet.celebration ? <RewardToast message={wallet.celebration} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  blocked: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  blockedTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  scrim: {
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
    borderColor: 'rgba(246,197,107,0.38)',
  },
  kicker: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 6,
  },
  cardBody: {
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
    paddingHorizontal: 18,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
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
