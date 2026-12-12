// Campus dates follow IST, including when the presenter is in another time zone.
export function campusDate(daysFromToday = 0) {
  const istOffset = 330 * 60_000;
  return new Date(Date.now() + istOffset + daysFromToday * 86_400_000).toISOString().slice(0, 10);
}
