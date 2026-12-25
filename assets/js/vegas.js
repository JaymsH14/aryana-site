/**
 * The hero sign runs on Las Vegas time: a live clock, and a line for what she is up to right now.
 * Loaded in <head> without defer, so the sign is in day or night mode before the first paint.
 * To change her day, edit DAY: each entry starts at `from` (0 to 23) and lasts until the next one.
 */
const VEGAS = "America/Los_Angeles"; // Las Vegas keeps Pacific time

const DAY = [
  { from: 0, line: (left) => `The night's still going. Tacos are at three, ${left(3)} from now.` },
  { from: 3, line: () => "Heels in my hand, tacos on the table. Best part of the night." },
  { from: 5, line: () => "Even Vegas gets quiet for a minute. I'm asleep, babe." },
  { from: 9, line: () => "Morning, babe. Coffee's on, then I'm off to the gym." },
  { from: 12, line: (left) => `Cold drink, good view. I start getting ready at six, ${left(18)} from now.` },
  { from: 18, line: (left) => `Hair, lashes, selfie. We're going out at nine, ${left(21)} from now.` },
  { from: 21, line: () => "I'm out, I'm dressed up, and I've already found a mirror." },
];

/** The hour, minute and weekday in Las Vegas. */
function vegasTime(now) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: VEGAS, weekday: "long", hour: "numeric", minute: "numeric", hourCycle: "h23" })
    .formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return { weekday: get("weekday"), hour: Number(get("hour")), minute: Number(get("minute")) };
}

/** "2 hours and 5 minutes" */
function spell(total) {
  const part = (n, word) => (n ? `${n} ${word}${n > 1 ? "s" : ""}` : "");
  return [part(Math.floor(total / 60), "hour"), part(total % 60, "minute")].filter(Boolean).join(" and ");
}

/** Set day or night, then the clock and her line once they exist. */
function updateSign() {
  const { weekday, hour, minute } = vegasTime(Date.now());
  document.documentElement.dataset.vegas = hour >= 18 || hour < 6 ? "night" : "day";
  const clock = document.querySelector(".hero-clock");
  if (!clock) return;
  clock.querySelector("b").textContent = `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
  clock.querySelector("span").textContent = `${weekday} in Las Vegas`;
  clock.hidden = false;
  const left = (until) => spell(until * 60 - hour * 60 - minute);
  document.querySelector(".hero-line").textContent = DAY.filter((entry) => hour >= entry.from).pop().line(left);
}

updateSign();
document.addEventListener("DOMContentLoaded", updateSign);
setInterval(updateSign, 5000);
