import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';

const pages = {
  faq: {
    title: 'FAQ',
    body: `The first episodes of a series are free. Later episodes unlock with coins or VIP.

Coins unlock episodes. Paid coins come from coin packs. Bonus coins come from the welcome gift, the first comment on a series, check-in, missions, finishing an episode, and rewarded ads. A rewarded ad adds bonus coins and does not unlock the episode. Bonus coins expire.

VIP unlocks every episode until it renews. Restore it from Settings if this device already bought it.

If a purchase does not unlock an episode, copy your customer ID from Profile and contact support.`,
  },
  terms: {
    title: 'Terms of service',
    body: `DramaLama lets you stream short drama we produce. You need to be 13 or older.

Coins have no cash value. Unlocks stay on your account. VIP renews until you cancel it in the App Store or Google Play.

Comments have to stay friendly. We can hide comments and limit accounts that break that rule.

The catalog can change as series are added or retired.`,
  },
  privacy: {
    title: 'Privacy policy',
    body: `We keep a customer ID, watch progress, saves, likes, wallet activity, comments, and taste answers so the app can resume, unlock, and recommend.

You can turn off personalized recommendations in Settings, reset your taste profile, and delete the account from inside the app.

Install attribution and ads, when they are switched on, wait for your tracking choice on iPhone. This demo stores data on the device only.`,
  },
  subscription: {
    title: 'Subscription terms',
    body: `VIP is an auto-renewing subscription: weekly, monthly, or yearly.

Payment is charged to your Apple ID or Google Play account when you confirm. It renews unless you cancel at least 24 hours before the period ends. Manage the subscription in your store account settings.

This demo activates VIP on the device without a store charge. The live app grants VIP only after the store receipt is validated.`,
  },
} as const;

export default function LegalScreen() {
  const params = useLocalSearchParams<{ page?: string }>();
  const page = pages[params.page as keyof typeof pages] ?? pages.faq;
  return (
    <Subpage title={page.title}>
      <Text style={styles.body}>{page.body}</Text>
    </Subpage>
  );
}

const styles = StyleSheet.create({
  body: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginHorizontal: 16,
  },
});