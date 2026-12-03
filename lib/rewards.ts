export const welcomeCoins = 40;
export const checkInPoints = 10;
export const streakBonusPoints = 50;
export const episodeFinishPoints = 8;

export function checkInPayout(streakDay: number) {
  return checkInPoints + (streakDay > 0 && streakDay % 7 === 0 ? streakBonusPoints : 0);
}

export const missionRewards = {
  checkin: 15,
  comment: 15,
  series: 20,
} as const;
