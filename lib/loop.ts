export function celebrateCheckIn(earned: number, streak: number) {
  if (streak > 0 && streak % 7 === 0) {
    return `Week complete · day ${streak} · +${earned}`;
  }
  return `Streak day ${streak} · +${earned}`;
}

export function celebrateMission(title: string, earned: number) {
  return `Claimed · ${title} · +${earned}`;
}
