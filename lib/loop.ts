import { checkInPoints, streakBonusPoints } from '@/lib/rewards';
import type { MissionView } from '@/lib/missions';
import { skinCatalog, type SkinOffer } from '@/lib/skins';

export function streakDayInWeek(streak: number, checkedInToday: boolean) {
  if (streak <= 0) return 0;
  const cycle = ((streak - 1) % 7) + 1;
  if (!checkedInToday && streak % 7 === 0) return 0;
  return cycle;
}

export function streakHookCopy(input: {
  streak: number;
  checkedInToday: boolean;
  dayInWeek: number;
}) {
  const { streak, checkedInToday, dayInWeek } = input;
  if (checkedInToday) {
    if (streak > 0 && streak % 7 === 0) {
      return `Week locked · +${checkInPoints + streakBonusPoints} was yours. Start the next run tomorrow.`;
    }
    const left = 7 - dayInWeek;
    if (left <= 0) return `Streak day ${streak} locked in. Come back tomorrow.`;
    if (left === 1) {
      return `Day ${dayInWeek} of 7 locked. Miss tomorrow and you restart — day 7 pays +${checkInPoints + streakBonusPoints}.`;
    }
    return `Day ${dayInWeek} of 7 locked. Miss tomorrow and the streak restarts.`;
  }
  if (streak <= 0) {
    return `Tap once for +${checkInPoints}. Day 7 jumps to +${checkInPoints + streakBonusPoints}.`;
  }
  if (dayInWeek === 6) {
    return `One check-in from the week bonus (+${checkInPoints + streakBonusPoints}). Don't drop it.`;
  }
  return `Keep day ${streak + 1} alive. A miss resets you to day 1.`;
}

export function celebrateCheckIn(earned: number, streak: number) {
  if (streak > 0 && streak % 7 === 0) {
    return `Week complete · day ${streak} · +${earned}`;
  }
  return `Streak day ${streak} · +${earned}`;
}

export function celebrateMission(title: string, earned: number) {
  return `Claimed · ${title} · +${earned}`;
}

export function celebrateEpisode(earned: number) {
  return `Episode finished · +${earned}`;
}

export function sortMissions(missions: MissionView[]) {
  const rank = (mission: MissionView) => {
    if (mission.progress >= mission.goal && !mission.claimed) return 0;
    if (!mission.claimed) return 1;
    return 2;
  };
  return [...missions].sort((a, b) => rank(a) - rank(b));
}

export function missionReadyCount(missions: MissionView[]) {
  return missions.filter((mission) => mission.progress >= mission.goal && !mission.claimed).length;
}

export function missionClaimablePoints(missions: MissionView[]) {
  return missions
    .filter((mission) => mission.progress >= mission.goal && !mission.claimed)
    .reduce((sum, mission) => sum + mission.reward, 0);
}

export function collectionProgress(owned: string[]) {
  const total = skinCatalog.length;
  const count = owned.filter((id) => skinCatalog.some((skin) => skin.id === id)).length;
  return { count, total };
}

export function nextSkinGoal(points: number, owned: string[]): SkinOffer | undefined {
  const open = skinCatalog
    .filter((skin) => !owned.includes(skin.id))
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  if (open.length === 0) return undefined;
  const affordable = open.find((skin) => skin.price <= points);
  return affordable ?? open[0];
}

export function skinNeedCopy(skin: SkinOffer, points: number) {
  if (points >= skin.price) return `Ready · ${skin.price} points`;
  const need = skin.price - points;
  if (need <= 5) return `Almost · need ${need} more`;
  return `Need ${need} more`;
}

export function firstSkinHint(points: number, ownedCount: number) {
  if (ownedCount > 0) return undefined;
  if (points >= 15) return 'You can buy Bald (15) or Sand (10) right now.';
  if (points >= 10) return 'Sand is yours for 10. Claim a mission and Bald (15) opens.';
  if (points > 0) return `Sand costs 10. You have ${points} — check in or claim a mission.`;
  return 'Check in once (+10) → Sand. Claim the check-in mission (+15) → Bald is close.';
}
