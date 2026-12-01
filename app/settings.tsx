import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';
import { useCommunity } from '@/context/Community';
import { usePlayback } from '@/context/Playback';
import { useWallet } from '@/context/Wallet';
import { clearStoredAvatar } from '@/context/Avatar';
import { clearStoredCompanion } from '@/context/CompanionChat';
import { clearStoredSkins } from '@/context/Inventory';
import { clearStoredSearches } from '@/lib/useRecentSearches';

export default function SettingsScreen() {
  const wallet = useWallet();
  const playback = usePlayback();
  const community = useCommunity();

  function restore() {
    void wallet.restore().then((result) => {
      Alert.alert(result.ok ? 'Restored' : 'Nothing to restore', result.message);
    });
  }

  function signOut() {
    Alert.alert('Sign out?', 'Coins, unlocks, and watch progress stay on this device as a guest.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', onPress: () => void wallet.signOut() },
    ]);
  }

  function erase() {
    Alert.alert(
      'Delete account?',
      'This removes your profile, coins, unlocks, watch history, and your friend from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void wallet.deleteAccount();
            playback.reset();
            community.reset();
            clearStoredSearches();
            clearStoredAvatar();
            clearStoredSkins();
            clearStoredCompanion();
            router.replace('/');
          },
        },
      ],
    );
  }

  return (
    <Subpage title="Settings">
      <Toggle
        label="Auto-unlock"
        detail="Spend coins on the next locked episode without asking"
        value={wallet.autoUnlock}
        onChange={(value) => wallet.setPref({ autoUnlock: value })}
      />
      <Toggle
        label="Notifications"
        detail="New episodes of saved series, and continue watching"
        value={wallet.notifications}
        onChange={(value) => wallet.setPref({ notifications: value })}
      />
      <Toggle
        label="English captions"
        detail="Show captions on the player"
        value={wallet.captions}
        onChange={(value) => wallet.setPref({ captions: value })}
      />
      <Toggle
        label="Hide mature series"
        detail="Skip series marked for older viewers"
        value={wallet.matureFilter}
        onChange={(value) => wallet.setPref({ matureFilter: value })}
      />
      <Toggle
        label="Personalized recommendations"
        detail="Home and search can use your taste profile"
        value={wallet.personalization}
        onChange={(value) => wallet.setPref({ personalization: value })}
      />
      <Row label="Language" detail="English" onPress={() => Alert.alert('Language', 'English is the launch language. The app is ready for more later.')} />
      <Row label="Restore purchases" detail="VIP and packs bought on this device" onPress={restore} />
      <Row label="Privacy policy" detail="How data is used" onPress={() => router.push({ pathname: '/legal', params: { page: 'privacy' } })} />
      <Row label="Terms of service" detail="The rules of the app" onPress={() => router.push({ pathname: '/legal', params: { page: 'terms' } })} />
      <Row label="Subscription terms" detail="How VIP renews" onPress={() => router.push({ pathname: '/legal', params: { page: 'subscription' } })} />
      {wallet.isGuest ? null : <Row label="Sign out" detail="Stay on this device as a guest" onPress={signOut} />}
      <Row label="Delete account" detail="Erase this device's data" onPress={erase} danger />
    </Subpage>
  );
}

function Toggle({
  label,
  detail,
  value,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.line, true: colors.accent }}
        thumbColor={colors.text}
      />
    </View>
  );
}

function Row({
  label,
  detail,
  onPress,
  danger,
}: {
  label: string;
  detail: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={styles.copy}>
        <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  copy: {
    flex: 1,
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  detail: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  danger: {
    color: colors.accent,
  },
});
