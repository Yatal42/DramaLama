import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';
import { avatarColors, useWallet, type SignInProvider } from '@/context/Wallet';

export default function AccountScreen() {
  const wallet = useWallet();
  const [name, setName] = useState(wallet.displayName);
  const [email, setEmail] = useState(wallet.email);
  const [password, setPassword] = useState('');

  function save() {
    if (email.trim() && !email.includes('@')) {
      Alert.alert('Check the email', 'Enter an email address with an @.');
      return;
    }
    wallet.updateProfile({ displayName: name, email, avatarColor: wallet.avatarColor });
    Alert.alert('Saved', wallet.serverBacked ? 'Your details were sent to your account.' : 'Your details are updated on this device.');
  }

  async function link(provider: SignInProvider) {
    if (provider === 'email') {
      if (!email.includes('@')) {
        Alert.alert('Add an email', 'Type an email above, then link email sign-in.');
        return;
      }
      const result = await wallet.linkAccount('email', {
        name,
        email,
        password: wallet.serverBacked ? password : undefined,
      });
      if (!result.ok) Alert.alert('Not linked', result.message);
      return;
    }
    const result = await wallet.linkAccount(provider, {
      name: name.trim() && name.trim() !== 'Guest viewer' ? name.trim() : undefined,
    });
    if (!result.ok) Alert.alert('Not linked', result.message);
  }

  return (
    <Subpage title="Edit details">
      <View style={styles.avatarRow}>
        {avatarColors.map((color) => (
          <Pressable
            key={color}
            onPress={() => wallet.updateProfile({ avatarColor: color })}
            style={[styles.swatch, { backgroundColor: color }, wallet.avatarColor === color && styles.swatchOn]}>
            <Text style={styles.swatchText}>{name.trim()[0]?.toUpperCase() || 'G'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Name</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.faint} style={styles.input} />
      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="you@email.com"
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      {wallet.serverBacked ? (
        <>
          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            placeholderTextColor={colors.faint}
            secureTextEntry
            style={styles.input}
          />
        </>
      ) : null}
      <Pressable onPress={save} style={styles.save}>
        <Text style={styles.saveText}>Save details</Text>
      </Pressable>

      <Text style={styles.section}>{wallet.isGuest ? 'Create an account' : 'Linked sign-in'}</Text>
      <Text style={styles.help}>
        {wallet.isGuest
          ? wallet.serverBacked
            ? 'Email needs a password. Apple and Google stay unavailable until their client IDs are set on the server.'
            : 'Link Apple, Google, or email so coins, unlocks, and progress can move to another device. This demo keeps them on this phone.'
          : 'These methods are linked on this device. Signing out keeps your wallet here as a guest.'}
      </Text>
      <ProviderRow label="Apple" linked={wallet.providers.includes('apple')} onPress={() => link('apple')} />
      <ProviderRow label="Google" linked={wallet.providers.includes('google')} onPress={() => link('google')} />
      <ProviderRow label="Email" linked={wallet.providers.includes('email')} onPress={() => link('email')} />
    </Subpage>
  );
}

function ProviderRow({ label, linked, onPress }: { label: string; linked: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.provider}>
      <Text style={styles.providerLabel}>{label}</Text>
      <Text style={[styles.providerState, linked && styles.providerOn]}>{linked ? 'Linked' : 'Link'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchOn: {
    borderWidth: 2,
    borderColor: colors.text,
  },
  swatchText: {
    color: colors.onAccent,
    fontWeight: '900',
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  save: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  section: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginHorizontal: 16,
    marginTop: 26,
  },
  help: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 8,
  },
  provider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  providerLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  providerState: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  providerOn: {
    color: colors.gold,
  },
});
