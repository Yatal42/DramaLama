import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Subpage } from '@/components/Subpage';
import { colors } from '@/constants/theme';
import { useCatalog } from '@/context/Catalog';
import { quizPoints, useWallet, type Taste } from '@/context/Wallet';
import { dismissQuizPrompt } from '@/lib/quizSession';
const timeOptions = ['Commute', 'A break', 'Before sleep'];
const lengthOptions: { id: Taste['length']; label: string }[] = [
  { id: 'short', label: 'One evening' },
  { id: 'any', label: 'Either is fine' },
  { id: 'long', label: 'Long sagas' },
];

export default function PreferencesScreen() {
  const wallet = useWallet();
  const { genres, seriesList, tagsIn } = useCatalog();
  const genreOptions = genres.filter((item) => item !== 'All');
  const tropeOptions = tagsIn(seriesList);
  const [draft, setDraft] = useState<Taste>(wallet.taste);

  function update(patch: Partial<Taste>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    wallet.saveTaste(next);
  }

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  const ready = draft.genres.length > 0 && draft.tropes.length > 0 && draft.length !== '' && draft.times.length > 0;

  function finish() {
    if (!ready) return;
    dismissQuizPrompt();
    const earned = wallet.completeQuiz();
    router.back();
    if (earned > 0) return;
  }

  return (
    <Subpage
      title="My preferences"
      footer={
        <View style={styles.footer}>
          <Pressable onPress={() => ready && finish()} style={[styles.finish, !ready && styles.finishOff]}>
            <Text style={styles.finishText}>
              {wallet.serverBacked || wallet.taste.rewarded ? 'Save changes' : `Finish · +${quizPoints} points`}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              dismissQuizPrompt();
              router.back();
            }}>
            <Text style={styles.skip}>Skip for now</Text>
          </Pressable>
        </View>
      }>
      <Text style={styles.lead}>
        Pick what you like. Home and search use this, and you can change it any time. Points are awarded once.
      </Text>
      <Question title="Favorite genres">
        <Chips options={genreOptions} selected={draft.genres} onToggle={(value) => update({ genres: toggle(draft.genres, value) })} />
      </Question>
      <Question title="Tropes you want">
        <Chips options={tropeOptions} selected={draft.tropes} onToggle={(value) => update({ tropes: toggle(draft.tropes, value) })} />
      </Question>
      <Question title="Themes to skip">
        <Chips options={tropeOptions} selected={draft.disliked} onToggle={(value) => update({ disliked: toggle(draft.disliked, value) })} />
      </Question>
      <Question title="How long a series">
        <Chips
          options={lengthOptions.map((item) => item.label)}
          selected={lengthOptions.filter((item) => item.id === draft.length).map((item) => item.label)}
          onToggle={(label) => {
            const match = lengthOptions.find((item) => item.label === label);
            if (match) update({ length: match.id });
          }}
        />
      </Question>
      <Question title="When you watch">
        <Chips options={timeOptions} selected={draft.times} onToggle={(value) => update({ times: toggle(draft.times, value) })} />
      </Question>
      {wallet.taste.completed || draft.genres.length + draft.tropes.length > 0 ? (
        <Pressable
          onPress={() => {
            wallet.resetTaste();
            setDraft({
              genres: [],
              tropes: [],
              disliked: [],
              length: '',
              times: [],
              completed: false,
              rewarded: wallet.taste.rewarded,
            });
          }}
          style={styles.reset}>
          <Text style={styles.resetText}>Reset taste profile</Text>
        </Pressable>
      ) : null}
    </Subpage>
  );
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.question}>
      <Text style={styles.questionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Chips({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <Pressable key={option} onPress={() => onToggle(option)} style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lead: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginHorizontal: 16,
  },
  question: {
    marginTop: 18,
    paddingHorizontal: 16,
  },
  questionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipOn: {
    backgroundColor: colors.accent,
    borderColor: colors.blush,
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  chipText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextOn: {
    color: colors.onAccent,
  },
  reset: {
    marginTop: 22,
    alignItems: 'center',
  },
  resetText: {
    color: colors.faint,
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  finish: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  finishOff: {
    opacity: 0.45,
  },
  finishText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  skip: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 6,
  },
});
