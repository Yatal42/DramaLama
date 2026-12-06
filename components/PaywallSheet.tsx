import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors, gradients } from '@/constants/theme';
import { useWallet } from '@/context/Wallet';
import type { Episode, Series } from '@/data/catalog';
import { coinPacks, demoPurchaseNote, firstPurchaseBonus, vipPlans, type Product } from '@/data/store';
import { track } from '@/lib/analytics';
import { episodeCoinPrice, placeholderAdSeconds, rewardedAdCoins } from '@/lib/rewards';

type PaywallSheetProps = {
  show: Series;
  episode: Episode;
  visible: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  onAdActive?: (active: boolean) => void;
};

export function PaywallSheet({ show, episode, visible, onClose, onUnlocked, onAdActive }: PaywallSheetProps) {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const [error, setError] = useState('');
  const [adSeconds, setAdSeconds] = useState<number | null>(null);
  const adEpisodeId = useRef(episode.id);
  const completingAd = useRef(false);
  const [open, setOpen] = useState(visible);
  const viewedKey = useRef('');
  if (visible !== open) {
    const opening = visible && !open;
    setOpen(visible);
    if (opening && adSeconds === null) setError('');
  }

  const finishAd = useEffectEvent(() => {
    if (completingAd.current) return;
    completingAd.current = true;
    const episodeId = adEpisodeId.current;
    void wallet
      .unlockWithAd(episodeId, `${show.title} · Ep. ${episode.number} · ad`)
      .then((result) => {
        if (result.ok) {
          setError(`קיבלת ${rewardedAdCoins} מטבעות בונוס.`);
          track('ad_reward', {
            series_id: show.id,
            episode_id: episodeId,
            customerId: wallet.customerId,
          });
        } else setError(result.message ?? 'הפרסומת לא אושרה.');
      })
      .catch(() => {
        setError('הפרסומת לא אושרה.');
      })
      .finally(() => {
        completingAd.current = false;
        setAdSeconds(null);
        onAdActive?.(false);
      });
  });

  useEffect(() => {
    onAdActive?.(adSeconds !== null);
  }, [adSeconds, onAdActive]);

  useEffect(() => {
    if (!visible) {
      viewedKey.current = '';
      return;
    }
    const key = `${show.id}:${episode.id}`;
    if (viewedKey.current === key) return;
    viewedKey.current = key;
    track('paywall_view', {
      series_id: show.id,
      episode_id: episode.id,
      customerId: wallet.customerId,
    });
  }, [episode.id, show.id, visible, wallet.customerId]);

  useEffect(() => {
    if (adSeconds === null || completingAd.current) return;
    if (adSeconds <= 0) {
      const handle = setTimeout(() => {
        finishAd();
      }, 400);
      return () => clearTimeout(handle);
    }
    const handle = setTimeout(() => setAdSeconds((current) => (current == null ? current : current - 1)), 1000);
    return () => clearTimeout(handle);
  }, [adSeconds]);

  function startAd() {
    adEpisodeId.current = episode.id;
    onAdActive?.(true);
    setError('');
    setAdSeconds(placeholderAdSeconds);
  }

  async function unlockCoins() {
    if (wallet.coins < episodeCoinPrice) {
      setError('אין מספיק מטבעות. צפו בפרסומת או הפעילו מנוי.');
      return;
    }
    const result = await wallet.unlockWithCoins(episode.id, episodeCoinPrice, `${show.title} · Ep. ${episode.number}`);
    if (!result.ok) {
      setError(result.message ?? 'אין מספיק מטבעות. צפו בפרסומת או הפעילו מנוי.');
      return;
    }
    track('unlock_coins', {
      series_id: show.id,
      episode_id: episode.id,
      customerId: wallet.customerId,
    });
    onUnlocked();
  }

  function buy(product: Product, thenUnlock: boolean) {
    const note = wallet.serverBacked
      ? 'The store receipt has to reach the server before coins or VIP change. This button does not grant them.'
      : demoPurchaseNote;
    Alert.alert(product.title, `${product.price}\n\n${note}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        onPress: () => {
          void wallet.purchase(product.id).then(async (bought) => {
            if (!bought.ok) {
              setError(bought.message);
              return;
            }
            if (product.kind === 'vip') {
              onUnlocked();
              return;
            }
            if (!thenUnlock) return;
            const unlocked = await wallet.unlockWithCoins(
              episode.id,
              episodeCoinPrice,
              `${show.title} · Ep. ${episode.number}`,
            );
            if (unlocked.ok) {
              track('unlock_coins', {
                series_id: show.id,
                episode_id: episode.id,
                customerId: wallet.customerId,
              });
              onUnlocked();
            } else setError('Coins added. You still need a few more for this episode.');
          });
        },
      },
    ]);
  }

  const short = wallet.coins < episodeCoinPrice;

  if (!visible) return null;

  return (
      <View style={styles.root} pointerEvents="box-none">
        <Pressable style={styles.backdrop} onPress={adSeconds === null ? onClose : undefined} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          {adSeconds !== null ? (
            <View style={styles.ad}>
              <Text style={styles.adLabel}>פרסומת</Text>
              <Text style={styles.adCount}>{adSeconds}</Text>
              <Text style={styles.adTitle}>המטבעות ייכנסו כשהספירה מגיעה ל-0</Text>
              <Text style={styles.adBody}>אי אפשר לדלג. הפרסומת מוסיפה מטבעות בונוס, והן לא פותחות את הפרק לבד.</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.titleRow}>
                <Icon name="lock" size={18} color={colors.gold} />
                <Text style={styles.title}>פרק {episode.number} נעול</Text>
              </View>
              <Text style={styles.subtitle}>
                {episodeCoinPrice} מטבעות לפרק. יש לך {wallet.coins}. פרסומת מוסיפה מטבעות בונוס. מנוי פותח את כל הפרקים.
              </Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable
                onPress={unlockCoins}
                style={({ pressed }) => [
                  styles.primary,
                  short && styles.primaryMuted,
                  pressed && styles.pressed,
                ]}>
                {short ? null : (
                  <LinearGradient
                    colors={gradients.accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
                <Text style={[styles.primaryText, short && styles.primaryTextMuted]}>
                  {short ? `צריך ${episodeCoinPrice} מטבעות` : `שלמו ${episodeCoinPrice} מטבעות`}
                </Text>
              </Pressable>

              {short ? (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>
                    Coin packs{wallet.firstPurchaseDone ? '' : ` · first purchase adds ${firstPurchaseBonus} bonus coins`}
                  </Text>
                  {coinPacks.slice(0, 2).map((pack) => (
                    <Pressable key={pack.id} onPress={() => buy(pack, true)} style={styles.row}>
                      <Text style={styles.rowTitle}>{pack.title}</Text>
                      <Text style={styles.rowPrice}>{pack.price}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <View style={styles.block}>
                <Text style={styles.blockTitle}>מנוי פותח את כל הפרקים</Text>
                {vipPlans.map((plan) => (
                  <Pressable key={plan.id} onPress={() => buy(plan, false)} style={styles.row}>
                    <View>
                      <Text style={styles.rowTitle}>{plan.title}</Text>
                      {plan.bonus ? <Text style={styles.rowBonus}>{plan.bonus}</Text> : null}
                    </View>
                    <Text style={styles.rowPrice}>{plan.price}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={startAd}
                disabled={wallet.adsRemaining <= 0}
                style={[styles.secondary, wallet.adsRemaining <= 0 && styles.primaryMuted]}>
                <Text style={styles.secondaryText}>
                  {wallet.adsRemaining <= 0
                    ? 'המכסה היומית של הפרסומות נגמרה'
                    : `צפו בפרסומת · ${placeholderAdSeconds} שניות · +${rewardedAdCoins} מטבעות`}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => wallet.setPref({ autoUnlock: !wallet.autoUnlock })}
                style={styles.auto}>
                <Icon name={wallet.autoUnlock ? 'check' : 'coin'} size={16} color={colors.gold} />
                <Text style={styles.autoText}>
                  {wallet.autoUnlock ? 'Auto-unlock is on' : 'Auto-unlock the next episode with coins'}
                </Text>
              </Pressable>
              <Pressable onPress={() => { onClose(); router.push('/store'); }}>
                <Text style={styles.store}>Open the store</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 2,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
  },
  sheet: {
    backgroundColor: '#1A0C12',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,90,140,0.4)',
    paddingHorizontal: 16,
    paddingTop: 8,
    maxHeight: '82%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gold,
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  primary: {
    marginTop: 16,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    overflow: 'hidden',
  },
  primaryMuted: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  primaryText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  primaryTextMuted: {
    color: colors.muted,
  },
  block: {
    marginTop: 16,
  },
  blockTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  rowBonus: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  rowPrice: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  secondary: {
    marginTop: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,155,180,0.45)',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,59,120,0.06)',
  },
  secondaryText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  auto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  autoText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  store: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 14,
    marginBottom: 6,
  },
  ad: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  adLabel: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  adCount: {
    color: colors.text,
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: -1,
  },
  adTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  adBody: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
});
