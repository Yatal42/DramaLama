export const welcomeCoins = 50;
export const episodeCoinPrice = 10;
export const seriesCommentCoins = 5;
export const seriesCommentSeriesCap = 10;
export const seriesCommentCoinCap = seriesCommentCoins * seriesCommentSeriesCap;
export const placeholderAdSeconds = 25;
export const checkInCoins = 10;
export const streakBonusCoins = 50;
export const episodeFinishCoins = 8;
export const rewardedAdCoins = 10;
export const rewardedAdDailyCap = 5;
export const bonusExpiryDays = 30;

export function checkInPayout(streakDay: number) {
  return checkInCoins + (streakDay > 0 && streakDay % 7 === 0 ? streakBonusCoins : 0);
}

export const missionRewards = {
  checkin: 15,
  comment: 15,
  series: 20,
} as const;

export function missionReward(id: string) {
  if (id === 'checkin' || id === 'comment' || id === 'series') return missionRewards[id];
  return undefined;
}
