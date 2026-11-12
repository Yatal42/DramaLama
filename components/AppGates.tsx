import { router } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { usePlayback } from '@/context/Playback';
import { useWallet, welcomeCoins } from '@/context/Wallet';
import { buildMissions } from '@/lib/missions';

export function AppGates({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const { entries } = usePlayback();
  const routed = useRef(false);
  const { ready, checkedInToday, commentsToday, claimMission, celebration, clearCelebration, ageConfirmed, welcomed } =
    wallet;
  const missionKey = buildMissions({
    checkedInToday,
    commentsToday,
    entries,
  })
    .map((mission) => `${mission.id}:${mission.progress}`)
    .join('|');

  useEffect(() => {
    if (!ready) return;
    for (const mission of buildMissions({
      checkedInToday,
      commentsToday,
      entries,
    })) {
      if (mission.progress >= mission.goal) claimMission(mission.id, mission.reward, mission.title);
    }
  }, [checkedInToday, claimMission, commentsToday, entries, missionKey, ready]);

  useEffect(() => {
    if (!celebration) return;
    const handle = setTimeout(() => clearCelebration(), 2600);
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
      {wallet.celebration ? (
        <View pointerEvents="none" style={styles.toast}>
          <Text style={styles.toastText}>{wallet.celebration}</Text>
        </View>
      ) : null}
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
  kicker: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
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
    paddingVertical: 13,
    paddingHorizontal: 18,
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
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 96,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  toastText: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
});
