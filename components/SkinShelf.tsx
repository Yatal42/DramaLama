import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, shadow } from '@/constants/theme';
import { useInventory } from '@/context/Inventory';
import { useWallet } from '@/context/Wallet';
import { collectionProgress, nextSkinGoal, skinNeedCopy } from '@/lib/loop';
import { equippedLabel, skinSlots, skinsInSlot } from '@/lib/skins';

export function SkinShelf() {
  const inventory = useInventory();
  const wallet = useWallet();
  const [note, setNote] = useState('');
  const progress = collectionProgress(inventory.owned);
  const goal = nextSkinGoal(wallet.points, inventory.owned);
  const goalNeed = goal ? Math.max(0, goal.price - wallet.points) : 0;
  const goalReady = Boolean(goal && wallet.points >= goal.price);

  return (
    <View style={styles.wrap}>
      <Text style={styles.balance}>{wallet.points} points</Text>
      <Text style={styles.collection}>
        {progress.count} of {progress.total} looks · Equipped · {equippedLabel(inventory.equipped)}
      </Text>
      {goal ? (
        <View style={[styles.goal, goalReady && styles.goalReady]}>
          <View style={styles.goalCopy}>
            <Text style={styles.goalKicker}>{goalReady ? 'Ready to unlock' : 'Next look'}</Text>
            <Text style={styles.goalTitle}>
              {goal.name} · {goal.price}
            </Text>
            <Text style={styles.goalMeta}>
              {goalReady
                ? 'You have enough. Buy it and equip.'
                : goalNeed <= 5
                  ? `Almost there — need ${goalNeed} more`
                  : `Need ${goalNeed} more · earn on Profile`}
            </Text>
          </View>
          {goal.swatch ? <View style={[styles.goalSwatch, { backgroundColor: goal.swatch }]} /> : <View style={styles.goalSwatchEmpty} />}
        </View>
      ) : (
        <Text style={styles.hint}>Every look is yours. Equip any of them on your friend.</Text>
      )}
      <Text style={styles.hint}>Owned looks stay yours. Equip changes your friend. The chat stays free. Points are not sold in the store.</Text>
      <Pressable onPress={() => router.navigate('/profile')} hitSlop={6}>
        <Text style={styles.earn}>Earn more on Profile</Text>
      </Pressable>
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {skinSlots.map((slot) => (
        <View key={slot.id} style={styles.group}>
          <Text style={styles.groupTitle}>{slot.title}</Text>
          {skinsInSlot(slot.id).map((skin) => {
            const owned = inventory.owns(skin.id);
            const wearing = inventory.wearing(skin.id);
            const short = !owned && wallet.points < skin.price;
            const almost = short && skin.price - wallet.points <= 5;
            const isGoal = goal?.id === skin.id;
            const label = wearing
              ? 'Wearing'
              : owned
                ? 'Equip'
                : short
                  ? skinNeedCopy(skin, wallet.points)
                  : `Buy ${skin.price}`;
            return (
              <View
                key={skin.id}
                style={[styles.row, wearing && styles.rowOn, almost && styles.rowAlmost, isGoal && !owned && styles.rowGoal]}>
                {skin.swatch ? <View style={[styles.swatch, { backgroundColor: skin.swatch }]} /> : <View style={styles.swatchEmpty} />}
                <View style={styles.copy}>
                  <Text style={styles.name}>{skin.name}</Text>
                  <Text style={styles.meta}>
                    {wearing ? 'Equipped' : owned ? 'Owned' : almost ? `Almost · ${skin.price} points` : `${skin.price} points`}
                  </Text>
                </View>
                <Pressable
                  disabled={short}
                  onPress={() => {
                    const action = wearing ? inventory.unequip(skin.id) : owned ? inventory.equip(skin.id) : inventory.buy(skin.id);
                    void action.then((result) => {
                      setNote(result.message);
                      if (result.ok) {
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                      }
                    });
                  }}
                  style={({ pressed }) => [
                    styles.button,
                    wearing && styles.buttonOn,
                    short && styles.buttonShort,
                    almost && styles.buttonAlmost,
                    !owned && !short && styles.buttonBuy,
                    pressed && !short && styles.pressed,
                  ]}>
                  <Text style={[styles.buttonText, (wearing || short) && styles.buttonTextOn, almost && styles.buttonTextAlmost]}>
                    {label}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  balance: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  collection: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  goal: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  goalReady: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(255,59,120,0.1)',
  },
  goalCopy: {
    flex: 1,
  },
  goalKicker: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  goalTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  goalMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  goalSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
  },
  goalSwatchEmpty: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgRaised,
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  earn: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 8,
  },
  note: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  group: {
    marginTop: 18,
  },
  groupTitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgRaised,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginBottom: 8,
  },
  rowOn: {
    borderColor: colors.accent,
  },
  rowAlmost: {
    borderColor: 'rgba(246,197,107,0.55)',
  },
  rowGoal: {
    borderColor: 'rgba(255,59,120,0.4)',
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  swatchEmpty: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  copy: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  buttonBuy: {
    ...shadow.glow,
  },
  buttonOn: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonShort: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonAlmost: {
    borderColor: colors.gold,
  },
  buttonText: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  buttonTextOn: {
    color: colors.text,
  },
  buttonTextAlmost: {
    color: colors.gold,
  },
  pressed: {
    opacity: 0.86,
  },
});
