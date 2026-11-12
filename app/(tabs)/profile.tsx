import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompanionButton } from '@/components/CompanionButton';
import { Icon, type IconName } from '@/components/Icon';
import { colors } from '@/constants/theme';
import { usePlayback } from '@/context/Playback';
import { checkInCoins, streakBonusCoins, useWallet } from '@/context/Wallet';
import { buildMissions } from '@/lib/missions';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const { entries } = usePlayback();
  const [reward, setReward] = useState('');
  const [copied, setCopied] = useState(false);
  const missions = buildMissions({
    checkedInToday: wallet.checkedInToday,
    commentsToday: wallet.commentsToday,
    entries,
  });

  const dayInWeek = wallet.streak === 0 ? 0 : ((wallet.streak - 1) % 7) + 1;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 110 }}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.userCard}>
          <View style={[styles.avatar, { backgroundColor: wallet.avatarColor }]}>
            <Text style={styles.avatarLetter}>{wallet.displayName[0]?.toUpperCase() || 'G'}</Text>
          </View>
          <View style={styles.userCopy}>
            <Text style={styles.userName}>{wallet.displayName}</Text>
            <Text style={styles.customerLabel}>Customer ID {copied ? '· copied' : ''}</Text>
            <View style={styles.idRow}>
              <Text selectable style={styles.customerId}>
                {wallet.customerId}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  Clipboard.setStringAsync(wallet.customerId).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  });
                }}>
                <Icon name="copy" size={16} color={colors.muted} />
              </Pressable>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/account')}
            style={({ pressed }) => [styles.signIn, pressed && styles.pressed]}>
            <Text style={styles.signInText}>{wallet.isGuest ? 'Sign in' : 'Account'}</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => router.push('/wallet')} style={styles.wallet}>
          <View style={styles.walletHeader}>
            <Text style={styles.cardTitle}>My wallet</Text>
            <Pressable onPress={() => router.push('/store')} hitSlop={8} style={styles.storeLink}>
              <Icon name="store" size={14} color={colors.accent} />
              <Text style={styles.storeLinkText}>Store</Text>
            </Pressable>
          </View>
          <View style={styles.balances}>
            <Balance icon="coin" color={colors.gold} value={String(wallet.coins)} label="Coins" />
            <Balance icon="points" color={colors.accent} value={String(wallet.points)} label="Points" />
            <Balance
              icon="crown"
              color={wallet.vipActive ? colors.gold : colors.muted}
              value={wallet.vipActive ? 'VIP' : 'Free'}
              label={wallet.vipActive ? `Renews ${wallet.vipRenews}` : 'VIP status'}
            />
          </View>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.walletHeader}>
            <Text style={styles.cardTitle}>Daily check-in</Text>
            <View style={styles.streak}>
              <Icon name="flame" size={14} color={colors.gold} />
              <Text style={styles.streakText}>{wallet.streak}-day streak</Text>
            </View>
          </View>
          <View style={styles.days}>
            {Array.from({ length: 7 }, (_, index) => {
              const day = index + 1;
              const done = day <= dayInWeek;
              return (
                <View key={day} style={styles.day}>
                  <View style={[styles.dayDot, done && styles.dayDotDone, day === 7 && styles.dayDotBonus]}>
                    {done ? (
                      <Icon name="check" size={14} color={colors.onAccent} />
                    ) : (
                      <Icon name={day === 7 ? 'gift' : 'points'} size={14} color={day === 7 ? colors.gold : colors.faint} />
                    )}
                  </View>
                  <Text style={styles.dayLabel}>+{day === 7 ? checkInCoins + streakBonusCoins : checkInCoins}</Text>
                </View>
              );
            })}
          </View>
          <Pressable
            disabled={wallet.checkedInToday}
            onPress={() => {
              const earned = wallet.checkIn();
              if (earned > 0) setReward(`+${earned} coins. Come back tomorrow to keep your streak.`);
            }}
            style={({ pressed }) => [
              styles.checkIn,
              wallet.checkedInToday && styles.checkInDone,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.checkInText}>
              {wallet.checkedInToday ? 'Checked in today' : `Check in · +${checkInCoins} coins`}
            </Text>
          </Pressable>
          {reward ? <Text style={styles.reward}>{reward}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Missions</Text>
          {missions.map((mission) => {
            const done = mission.progress >= mission.goal;
            return (
              <View key={mission.title} style={styles.mission}>
                <View style={[styles.missionIcon, done && styles.missionIconDone]}>
                  <Icon name={done ? 'check' : 'mission'} size={16} color={done ? colors.onAccent : colors.accent} />
                </View>
                <View style={styles.missionCopy}>
                  <Text style={styles.missionTitle}>{mission.title}</Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(mission.progress / mission.goal) * 100}%` }]} />
                  </View>
                </View>
                <Text style={styles.missionReward}>
                  {done ? 'Done' : `+${mission.reward}`}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.menu}>
          <MenuRow icon="store" label="Store" detail="Coins, VIP, points" onPress={() => router.push('/store')} />
          <MenuRow icon="preferences" label="My preferences" detail="Genres and tropes you love" onPress={() => router.push('/preferences')} />
          <MenuRow icon="edit" label="Edit details" detail="Name, email, photo" onPress={() => router.push('/account')} />
          <MenuRow icon="settings" label="Settings" detail="Notifications, auto-unlock, privacy" onPress={() => router.push('/settings')} />
          <MenuRow icon="support" label="Support" detail="Chat with Lama, FAQ, and policies" onPress={() => router.push('/support')} last />
        </View>
      </ScrollView>
      <CompanionButton />
    </View>
  );
}

function Balance({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  return (
    <View style={styles.balance}>
      <Icon name={icon} size={20} color={color} />
      <Text style={styles.balanceValue}>{value}</Text>
      <Text style={styles.balanceLabel}>{label}</Text>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  detail,
  onPress,
  last,
}: {
  icon: IconName;
  label: string;
  detail: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, !last && styles.menuDivider, pressed && styles.pressed]}>
      <Icon name={icon} size={20} color={colors.text} />
      <View style={styles.menuCopy}>
        <Text style={styles.menuLabel}>{label}</Text>
        <Text style={styles.menuDetail}>{detail}</Text>
      </View>
      <Icon name="forward" size={14} color={colors.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: colors.onAccent,
    fontSize: 24,
    fontWeight: '900',
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userCopy: {
    flex: 1,
  },
  userName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  customerLabel: {
    color: colors.faint,
    fontSize: 11,
    marginTop: 4,
  },
  customerId: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 1,
  },
  signIn: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  signInText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  wallet: {
    marginHorizontal: 16,
    marginTop: 18,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  storeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  storeLinkText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  balances: {
    flexDirection: 'row',
    marginTop: 14,
  },
  balance: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  balanceValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  balanceLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    padding: 16,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  streakText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  day: {
    alignItems: 'center',
    gap: 4,
  },
  dayDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDotDone: {
    backgroundColor: colors.accent,
  },
  dayDotBonus: {
    borderWidth: 1,
    borderColor: colors.gold,
  },
  dayLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  checkIn: {
    marginTop: 14,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  checkInDone: {
    backgroundColor: colors.card,
  },
  checkInText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  reward: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  mission: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  missionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionIconDone: {
    backgroundColor: colors.accent,
  },
  missionCopy: {
    flex: 1,
  },
  missionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    overflow: 'hidden',
    marginTop: 6,
    flexDirection: 'row',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  missionReward: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
    minWidth: 40,
    textAlign: 'right',
  },
  menu: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  menuDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  menuCopy: {
    flex: 1,
  },
  menuLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  menuDetail: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.75,
  },
});
