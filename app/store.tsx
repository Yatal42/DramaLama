import { router } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ambient } from '@/components/Ambient';
import { Icon, type IconName } from '@/components/Icon';
import { colors, shadow } from '@/constants/theme';
import { useWallet } from '@/context/Wallet';
import { coinPacks, demoPurchaseNote, firstPurchaseBonus, vipPlans, type Product } from '@/data/store';
import { track } from '@/lib/analytics';

export default function StoreScreen() {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const { coins } = wallet;
  const seen = useRef(false);

  useEffect(() => {
    if (seen.current) return;
    seen.current = true;
    track('store_view', { customerId: wallet.customerId });
  }, [wallet.customerId]);

  function buy(pack: Product) {
    track('purchase_start', { product_id: pack.id, customerId: wallet.customerId });
    const note = wallet.serverBacked
      ? 'The store receipt has to reach the server before the balance changes. Continuing will not add coins on this device.'
      : demoPurchaseNote;
    Alert.alert(pack.title, `${pack.price}\n\n${note}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        onPress: () => {
          void wallet.purchase(pack.id).then((result) => {
            if (result.ok) {
              track('purchase_success', { product_id: pack.id, customerId: wallet.customerId });
              if (pack.kind === 'vip') {
                track('subscription_start', { product_id: pack.id, customerId: wallet.customerId });
              }
            }
            Alert.alert(result.ok ? 'Purchase complete' : 'Purchase failed', result.message);
          });
        },
      },
    ]);
  }

  return (
    <View style={styles.screen}>
    <Ambient />
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Icon name="back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Store</Text>
      </View>

      <View style={styles.balances}>
        <Balance icon="coin" color={colors.gold} label="Coins" value={coins} />
      </View>

      <Section title="VIP" subtitle="Unlock every episode and remove ads" icon="crown">
        {vipPlans.map((pack) => (
          <PackRow key={pack.id} pack={pack} onPress={() => buy(pack)} />
        ))}
      </Section>
      <Section
        title="Coins"
        subtitle={
          wallet.firstPurchaseDone
            ? 'Unlock episodes one by one'
            : `Unlock episodes one by one. First purchase adds ${firstPurchaseBonus} bonus coins.`
        }
        icon="coin">
        {coinPacks.map((pack) => (
          <PackRow key={pack.id} pack={pack} onPress={() => buy(pack)} />
        ))}
      </Section>
      <Pressable
        onPress={() => {
          void wallet.restore().then((result) => {
            Alert.alert(result.ok ? 'Restored' : 'Nothing to restore', result.message);
          });
        }}>
        <Text style={styles.restore}>Restore purchases</Text>
      </Pressable>
    </ScrollView>
    </View>
  );
}

function Balance({ icon, color, label, value }: { icon: IconName; color: string; label: string; value: number }) {
  return (
    <View style={styles.balance}>
      <Icon name={icon} size={22} color={color} />
      <View>
        <Text style={styles.balanceValue}>{value}</Text>
        <Text style={styles.balanceLabel}>{label}</Text>
      </View>
    </View>
  );
}

function Section({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Icon name={icon} size={18} color={colors.gold} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      <View style={styles.packs}>{children}</View>
    </View>
  );
}

function PackRow({ pack, onPress }: { pack: Product; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.pack, pack.highlight && styles.packHighlight, pressed && styles.pressed]}>
      <View style={styles.packCopy}>
        <Text style={styles.packTitle}>{pack.title}</Text>
        {pack.bonus ? <Text style={styles.packBonus}>{pack.bonus}</Text> : null}
      </View>
      <View style={styles.price}>
        <Text style={styles.priceText}>{pack.price}</Text>
      </View>
    </Pressable>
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
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  balances: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
  },
  balance: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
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
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
  },
  packs: {
    gap: 8,
    marginTop: 12,
  },
  pack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  packHighlight: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(246,197,107,0.1)',
    ...shadow.gold,
  },
  packCopy: {
    flex: 1,
  },
  packTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  packBonus: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  price: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...shadow.glow,
  },
  priceText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  restore: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 28,
  },
  skinsLink: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  skinsLinkText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
});
