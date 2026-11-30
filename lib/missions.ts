import type { Progress } from '@/context/Playback';
import { dayKey, normalizeDay, startOfDay } from '@/lib/day';
import { missionRewards } from '@/lib/rewards';

export type MissionView = {
  id: string;
  title: string;
  reward: number;
  progress: number;
  goal: number;
  claimed: boolean;
};

export function isMissionClaimed(claimed: string[], id: string) {
  const today = dayKey();
  return claimed.some((key) => {
    const split = key.lastIndexOf(':');
    if (split < 0) return false;
    return key.slice(0, split) === id && normalizeDay(key.slice(split + 1)) === today;
  });
}

export function mergeClaimedToday(existing: string[], missionIds: string[]) {
  const today = dayKey();
  const kept = existing.filter((key) => {
    const split = key.lastIndexOf(':');
    if (split < 0) return true;
    return normalizeDay(key.slice(split + 1)) !== today;
  });
  return [...kept, ...missionIds.map((id) => `${id}:${today}`)];
}

export function buildMissions(input: {
  checkedInToday: boolean;
  commentsToday: number;
  entries: Progress[];
  claimed?: string[];
}): MissionView[] {
  const start = startOfDay();
  const seriesToday = new Set(
    input.entries.filter((entry) => entry.updatedAt >= start).map((entry) => entry.seriesId),
  ).size;
  const claimed = input.claimed ?? [];
  return [
    {
      id: 'checkin',
      title: 'Show up today',
      reward: missionRewards.checkin,
      progress: input.checkedInToday ? 1 : 0,
      goal: 1,
      claimed: isMissionClaimed(claimed, 'checkin'),
    },
    {
      id: 'comment',
      title: 'Drop a comment',
      reward: missionRewards.comment,
      progress: Math.min(input.commentsToday, 1),
      goal: 1,
      claimed: isMissionClaimed(claimed, 'comment'),
    },
    {
      id: 'series',
      title: 'Sample 2 series today',
      reward: missionRewards.series,
      progress: Math.min(seriesToday, 2),
      goal: 2,
      claimed: isMissionClaimed(claimed, 'series'),
    },
  ];
}
