const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});

export const easternDate = (now = Date.now()) => calendar.format(now);

export function nextEasternMidnight(day) {
  const tomorrow = Date.parse(day) + 86400000;
  const daylightMidnight = tomorrow + 4 * 3600000;
  return easternDate(daylightMidnight) === day ? daylightMidnight + 3600000 : daylightMidnight;
}

export function remainingClock(milliseconds) {
  const seconds = Math.max(0,Math.ceil(milliseconds/1000));
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(value=>String(value).padStart(2,"0")).join(":");
}
