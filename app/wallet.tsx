import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';
import { useWallet, type Transaction } from '@/context/Wallet';

export default function WalletScreen() {
  const wallet = useWallet();
  return (
    <Subpage title="My wallet">
      <View style={styles.balances}>
        <Stat label="Paid coins" value={String(wallet.paidCoins)} />
        <Stat label="Bonus coins" value={String(wallet.bonusCoins)} />
        <Stat label={wallet.vipActive ? `Renews ${wallet.vipRenews}` : 'VIP status'} value={wallet.vipActive ? 'VIP' : 'Free'} />
      </View>
      {wallet.bonusExpiresAt && wallet.bonusCoins > 0 ? (
        <Text style={styles.expiry}>
          Bonus expires {new Date(wallet.bonusExpiresAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
        </Text>
      ) : null}
      <Pressable onPress={() => router.push('/store')} style={styles.store}>
        <Icon name="store" size={16} color={colors.accent} />
        <Text style={styles.storeText}>Store</Text>
      </Pressable>
      <Text style={styles.heading}>History</Text>
      {wallet.transactions.filter((item) => item.currency === 'coins').length === 0 ? (
        <Text style={styles.empty}>Purchases and unlocks show up here.</Text>
      ) : (
        wallet.transactions
          .filter((item) => item.currency === 'coins')
          .map((item) => <TransactionRow key={item.id} item={item} />)
      )}
    </Subpage>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function TransactionRow({ item }: { item: Transaction }) {
  const when = new Date(item.at).toLocaleDateString('en', { month: 'short', day: 'numeric' });
  const amount =
    item.amount === 0 ? 'VIP' : `${item.amount > 0 ? '+' : ''}${item.amount} ${item.currency}`;
  return (
    <View style={styles.row}>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowWhen}>{when}</Text>
      </View>
      <Text style={[styles.amount, item.amount < 0 && styles.spent]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  balances: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    paddingVertical: 16,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    textAlign: 'center',
  },
  expiry: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  store: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  storeText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 22,
    marginHorizontal: 16,
    marginBottom: 6,
  },
  empty: {
    color: colors.muted,
    marginHorizontal: 16,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowCopy: {
    flex: 1,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  rowWhen: {
    color: colors.faint,
    fontSize: 12,
    marginTop: 2,
  },
  amount: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  spent: {
    color: colors.muted,
  },
});
