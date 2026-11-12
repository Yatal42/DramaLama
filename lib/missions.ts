import type { Progress } from '@/context/Playback';
import { startOfDay } from '@/lib/day';

export type MissionView = {
  id: string;
  title: string;
  reward: number;
  progress: number;
  goal: number;
};

export function buildMissions(input: {
  checkedInToday: boolean;
  commentsToday: number;
  entries: Progress[];
}): MissionView[] {
  const start = startOfDay();
  const seriesToday = new Set(
    input.entries.filter((entry) => entry.updatedAt >= start).map((entry) => entry.seriesId),
  ).size;
  return [
    {
      id: 'checkin',
      title: 'Check in today',
      reward: 15,
      progress: input.checkedInToday ? 1 : 0,
      goal: 1,
    },
    {
      id: 'comment',
      title: 'Comment on an episode',
      reward: 15,
      progress: Math.min(input.commentsToday, 1),
      goal: 1,
    },
    {
      id: 'series',
      title: 'Watch 2 different series today',
      reward: 20,
      progress: Math.min(seriesToday, 2),
      goal: 2,
    },
  ];
}
