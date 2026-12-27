// Settings' two cards about the player's own device: a daily reminder, kept by their calendar (the site sends
// nothing), and putting the game on the home screen.
//   startDevice()   called once, as early as possible: the browser offers its install box only once, near the start
const SITE = "https://www.schmollcrossword.com/";
const TITLE = "Today's Crosswords";

interface InstallOffer extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let offer: InstallOffer | null = null;

const two = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;

/** The next time the clock shows `time` ("09:00"); a time that can't be read means nine in the morning. */
export function firstAt(time: string, now = new Date()): Date {
  const [, h, m] = /^([01]\d|2[0-3]):([0-5]\d)/.exec(time) ?? [null, "09", "00"];
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +h!, +m!);
  if (at <= now) at.setDate(at.getDate() + 1);
  return at;
}

/** A calendar file with one event a day. Its times name no time zone, so it follows the player's own clock. */
export function calendarFile(time: string, now = new Date()): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Schmoll Crossword//Daily Reminder//EN", "BEGIN:VEVENT", "UID:daily-reminder@schmollcrossword.com",
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${stamp(firstAt(time, now))}`, "DURATION:PT10M", "RRULE:FREQ=DAILY",
    `SUMMARY:${TITLE}`, `DESCRIPTION:${SITE}`, `URL:${SITE}`, "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${TITLE}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

export function googleLink(time: string, now = new Date()): string {
  const at = firstAt(time, now), end = new Date(at.getTime() + 600000);
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: TITLE, details: SITE,
    dates: `${stamp(at)}/${stamp(end)}`, recur: "RRULE:FREQ=DAILY" });
}

const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** How to install where the browser has no button of its own, or "" where there's no way to. */
export function howTo(agent: string, touchMac: boolean): string {
  if (/iPhone|iPad/.test(agent) || touchMac) return "Tap Share, then Add to Home Screen.";
  if (/Android/.test(agent)) return "Open your browser's menu, then tap Add to Home Screen or Install.";
  if (/Macintosh/.test(agent) && /Version\/\d+.*Safari/.test(agent)) return "In Safari's File menu, choose Add to Dock.";
  return "";
}

function drawInstall(): void {
  const card = document.getElementById("install-card"), go = document.getElementById("install-go"), how = document.getElementById("install-how");
  if (!card || !go || !how) return;
  const words = offer ? "" : howTo(navigator.userAgent, /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  go.hidden = !offer;
  how.hidden = !words;
  how.textContent = words;
  card.hidden = installed() || (!offer && !words);
}

export function startDevice(): void {
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e as InstallOffer; drawInstall(); });
  addEventListener("appinstalled", () => { offer = null; drawInstall(); });
  addEventListener("hashchange", drawInstall);
  addEventListener("load", drawInstall);
  const time = () => (document.getElementById("remind-time") as HTMLInputElement | null)?.value ?? "";
  document.addEventListener("click", async e => {
    const at = e.target instanceof Element ? e.target.closest("#remind-file, #remind-google, #install-go") : null;
    if (!at) return;
    if (at.id === "remind-google") (at as HTMLAnchorElement).href = googleLink(time());         // (before the browser follows it)
    if (at.id === "remind-file") {
      const url = URL.createObjectURL(new Blob([calendarFile(time())], { type: "text/calendar;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "schmoll-crossword-reminder.ics";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      FX.toast({ icon: "📅", kicker: "REMINDER", title: "Open the File to Add It", ms: 3200 });
    }
    if (at.id === "install-go" && offer) {
      const box = offer;
      offer = null;                                                         // (a box can be shown only once)
      await box.prompt();
      drawInstall();
    }
  });
}
