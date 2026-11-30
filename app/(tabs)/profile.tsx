import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ambient } from '@/components/Ambient';
import { CompanionButton } from '@/components/CompanionButton';
import { Icon, type IconName } from '@/components/Icon';
import { colors, gradients, shadow } from '@/constants/theme';
import { useAvatar } from '@/context/Avatar';
import { useInventory } from '@/context/Inventory';
import { usePlayback } from '@/context/Playback';
import { useWallet } from '@/context/Wallet';
import { accessoryLabels, hairLabels } from '@/lib/avatar';
import {
  firstSkinHint,
  missionClaimablePoints,
  missionReadyCount,
  sortMissions,
  streakDayInWeek,
  streakHookCopy,
} from '@/lib/loop';
import { buildMissions } from '@/lib/missions';
import { checkInPoints, checkInPayout, streakBonusPoints } from '@/lib/rewards';
import { equippedNames } from '@/lib/skins';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const inventory = useInventory();
  const { look } = useAvatar();
  const { entries } = usePlayback();
  const [reward, setReward] = useState('');
  const [claiming, setClaiming] = useState('');
  const [copied, setCopied] = useState(false);
  const missions = sortMissions(
    buildMissions({
      checkedInToday: wallet.checkedInToday,
      commentsToday: wallet.commentsToday,
      entries,
      claimed: wallet.claimedMissions,
    }),
  );
  const readyCount = missionReadyCount(missions);
  const claimable = missionClaimablePoints(missions);
  const dayInWeek = streakDayInWeek(wallet.streak, wallet.checkedInToday);
  const payout = checkInPayout(wallet.checkedInToday ? wallet.streak : wallet.streak + 1);
  const streakCopy = streakHookCopy({
    streak: wallet.streak,
    checkedInToday: wallet.checkedInToday,
    dayInWeek,
  });
  const lookNames = equippedNames(inventory.equipped);
  const lookPride = lookNames.length > 0 ? lookNames.join(' · ') : 'Nothing equipped yet';
  const pacing = firstSkinHint(wallet.points, inventory.owned.length);

  return (
    <View style={styles.screen}>
      <Ambient />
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
          <LinearGradient colors={gradients.velvet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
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
              <Text style={styles.streakText}>
                {wallet.streak > 0 ? `${wallet.streak}-day streak` : 'Start a streak'}
              </Text>
            </View>
          </View>
          <Text style={styles.streakHook}>{streakCopy}</Text>
          <View style={styles.days}>
            {Array.from({ length: 7 }, (_, index) => {
              const day = index + 1;
              const done = day <= dayInWeek;
              const next = !wallet.checkedInToday && day === dayInWeek + 1;
              return (
                <View key={day} style={styles.day}>
                  <View
                    style={[
                      styles.dayDot,
                      done && styles.dayDotDone,
                      next && styles.dayDotNext,
                      day === 7 && styles.dayDotBonus,
                    ]}>
                    {done ? (
                      <Icon name="check" size={14} color={colors.onAccent} />
                    ) : (
                      <Icon
                        name={day === 7 ? 'gift' : 'points'}
                        size={14}
                        color={day === 7 ? colors.gold : next ? colors.accent : colors.faint}
                      />
                    )}
                  </View>
                  <Text style={[styles.dayLabel, next && styles.dayLabelNext, day === 7 && styles.dayLabelBonus]}>
                    +{day === 7 ? checkInPoints + streakBonusPoints : checkInPoints}
                  </Text>
                </View>
              );
            })}
          </View>
          <Pressable
            disabled={wallet.checkedInToday}
            onPress={() => {
              void wallet.checkIn().then((result) => {
                if (result.earned > 0) {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  setReward(`+${result.earned} · balance ${result.points}. Come back tomorrow or the streak resets.`);
                }
              });
            }}
            style={({ pressed }) => [
              styles.checkIn,
              wallet.checkedInToday && styles.checkInDone,
              pressed && styles.pressed,
            ]}>
            {wallet.checkedInToday ? null : (
              <LinearGradient
                colors={gradients.accent}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            )}
            <Text style={[styles.checkInText, wallet.checkedInToday && styles.checkInTextDone]}>
              {wallet.checkedInToday ? 'Checked in · streak safe for today' : `Check in · +${payout} points`}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.walletHeader}>
            <Text style={styles.cardTitle}>Missions</Text>
            {readyCount > 0 ? (
              <Text style={styles.missionReadyBadge}>
                {readyCount} ready · +{claimable}
              </Text>
            ) : (
              <Text style={styles.missionQuiet}>Once a day each</Text>
            )}
          </View>
          <Text style={styles.missionHint}>
            {readyCount > 0
              ? 'Tap Claim — points land now, then spend them on skins.'
              : 'Finish a goal, then Claim. Watching still comes first.'}
          </Text>
          {missions.map((mission) => {
            const ready = mission.progress >= mission.goal && !mission.claimed;
            return (
              <View key={mission.id} style={[styles.mission, ready && styles.missionReady]}>
                <View
                  style={[
                    styles.missionIcon,
                    mission.claimed && styles.missionIconDone,
                    ready && styles.missionIconReady,
                  ]}>
                  <Icon
                    name={mission.claimed ? 'check' : ready ? 'gift' : 'mission'}
                    size={16}
                    color={mission.claimed || ready ? colors.onAccent : colors.accent}
                  />
                </View>
                <View style={styles.missionCopy}>
                  <Text style={styles.missionTitle}>{mission.title}</Text>
                  <Text style={styles.missionProgress}>
                    {mission.claimed
                      ? `${mission.progress}/${mission.goal} · +${mission.reward} collected`
                      : ready
                        ? `Done · claim +${mission.reward}`
                        : `${mission.progress}/${mission.goal}`}
                  </Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(mission.progress / mission.goal) * 100}%` }]} />
                  </View>
                </View>
                {mission.claimed ? (
                  <Text style={styles.missionReward}>Claimed</Text>
                ) : ready ? (
                  <Pressable
                    disabled={claiming === mission.id}
                    onPress={() => {
                      setClaiming(mission.id);
                      void wallet.claimMission(mission.id, mission.reward, mission.title).then((result) => {
                        setClaiming('');
                        if (result.earned > 0) {
                          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                          setReward(`+${result.earned} claimed · you have ${result.points}`);
                        }
                      });
                    }}
                    style={({ pressed }) => [styles.claim, pressed && styles.pressed]}>
                    <LinearGradient
                      colors={gradients.accent}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text style={styles.claimText}>{claiming === mission.id ? '...' : `Claim +${mission.reward}`}</Text>
                  </Pressable>
                ) : (
                  <Text style={styles.missionReward}>+{mission.reward}</Text>
                )}
              </View>
            );
          })}
          {reward ? <Text style={styles.reward}>{reward}</Text> : null}
        </View>

        <Pressable
          onPress={() => router.push('/skins')}
          style={[styles.card, lookNames.length > 0 && styles.lookCardOn]}>
          <View style={styles.walletHeader}>
            <Text style={styles.cardTitle}>Your look</Text>
            <Text style={styles.lookCta}>{lookNames.length > 0 ? 'Show off · skins' : 'Open skins'}</Text>
          </View>
          <View style={styles.lookRow}>
            <View style={[styles.swatch, { backgroundColor: look.skin }]} />
            <View style={[styles.swatch, { backgroundColor: look.hairColor }]} />
            <View style={[styles.swatch, { backgroundColor: look.cloth }]} />
            <Text style={styles.lookText}>{lookPride}</Text>
          </View>
          <Text style={styles.lookMeta}>
            {hairLabels[look.hair]} · {accessoryLabels[look.accessory]} · {wallet.points} points
          </Text>
          {pacing ? <Text style={styles.pacing}>{pacing}</Text> : null}
        </Pressable>

        <View style={styles.menu}>
          <MenuRow icon="sparkles" label="Skins" detail="Spend points on looks" onPress={() => router.push('/skins')} />
          <MenuRow icon="store" label="Store" detail="Coins and VIP" onPress={() => router.push('/store')} />
          <MenuRow
            icon="preferences"
            label="My preferences"
            detail="Genres and tropes you love"
            onPress={() => router.push('/preferences')}
          />
          <MenuRow icon="edit" label="Edit details" detail="Name, email, photo" onPress={() => router.push('/account')} />
          <MenuRow
            icon="settings"
            label="Settings"
            detail="Notifications, auto-unlock, privacy"
            onPress={() => router.push('/settings')}
          />
          <MenuRow
            icon="support"
            label="Support"
            detail="Chat with Lama, FAQ, and policies"
            onPress={() => router.push('/support')}
            last
          />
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
    letterSpacing: -0.6,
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
    borderWidth: 2,
    borderColor: colors.blush,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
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
    ...shadow.glow,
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
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(246,197,107,0.35)',
    overflow: 'hidden',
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
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  lookCardOn: {
    borderColor: 'rgba(255,59,120,0.45)',
  },
  lookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
  },
  lookText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  lookMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 8,
  },
  lookCta: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  pacing: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
    lineHeight: 17,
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
  streakHook: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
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
    shadowColor: colors.accent,
    shadowOpacity: 0.7,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  dayDotNext: {
    borderWidth: 1.5,
    borderColor: colors.accent,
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
  dayLabelNext: {
    color: colors.accent,
  },
  dayLabelBonus: {
    color: colors.gold,
  },
  checkIn: {
    marginTop: 14,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    overflow: 'hidden',
  },
  checkInDone: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  checkInText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  checkInTextDone: {
    color: colors.muted,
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
    borderRadius: 14,
    padding: 2,
  },
  missionReady: {
    backgroundColor: 'rgba(255,59,120,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,59,120,0.35)',
    padding: 10,
    marginHorizontal: -2,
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
  missionIconReady: {
    backgroundColor: colors.accent,
  },
  missionCopy: {
    flex: 1,
  },
  missionHint: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  missionReadyBadge: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
  },
  missionQuiet: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: '700',
  },
  missionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  missionProgress: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  claim: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    overflow: 'hidden',
    ...shadow.glow,
  },
  claimText: {
    color: colors.onAccent,
    fontSize: 12,
    fontWeight: '800',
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
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.line,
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
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
});
