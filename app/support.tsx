import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';

const rows: { icon: IconName; label: string; detail: string; href: '/companion' | '/legal'; params?: Record<string, string> }[] = [
  { icon: 'support', label: 'Chat with Lama', detail: 'Billing, unlocks, playback', href: '/companion', params: { mode: 'support' } },
  { icon: 'comment', label: 'FAQ', detail: 'Common questions', href: '/legal', params: { page: 'faq' } },
  { icon: 'edit', label: 'Terms of service', detail: 'The rules of the app', href: '/legal', params: { page: 'terms' } },
  { icon: 'settings', label: 'Privacy policy', detail: 'How data is used', href: '/legal', params: { page: 'privacy' } },
];

export default function SupportScreen() {
  return (
    <Subpage title="Support">
      <View style={styles.menu}>
        {rows.map((row, index) => (
          <Pressable
            key={row.label}
            onPress={() => router.push(row.params ? { pathname: row.href, params: row.params } : row.href)}
            style={[styles.row, index < rows.length - 1 && styles.divider]}>
            <Icon name={row.icon} size={20} color={colors.text} />
            <View style={styles.copy}>
              <Text style={styles.label}>{row.label}</Text>
              <Text style={styles.detail}>{row.detail}</Text>
            </View>
            <Icon name="forward" size={14} color={colors.faint} />
          </Pressable>
        ))}
      </View>
    </Subpage>
  );
}

const styles = StyleSheet.create({
  menu: {
    marginHorizontal: 16,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  divider: {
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
});
