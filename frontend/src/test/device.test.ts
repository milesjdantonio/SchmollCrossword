// The calendar reminder and the install advice.
import { describe, expect, it } from "vitest";
import { calendarFile, firstAt, googleLink, howTo } from "../features/device";

const now = new Date(2026, 11, 31, 10, 30);

describe("the daily reminder", () => {
  it("starts today if the time is still to come, and tomorrow if it has gone", () => {
    expect(firstAt("18:05", now)).toEqual(new Date(2026, 11, 31, 18, 5));
    expect(firstAt("09:00", now)).toEqual(new Date(2027, 0, 1, 9, 0));
    for (const bad of ["", "25:00", "x"]) expect(firstAt(bad, now)).toEqual(new Date(2027, 0, 1, 9, 0));
  });
  it("is a calendar file that repeats every day at the player's own time", () => {
    const file = calendarFile("18:05", now);
    expect(file).toContain("\r\nDTSTART:20261231T180500\r\n");
    expect(file).toContain("\r\nRRULE:FREQ=DAILY\r\n");
    expect(file).toMatch(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/);
    for (const line of file.split("\r\n")) { expect(line).not.toContain("\n"); expect(line.length).toBeLessThan(75); }
    expect(file.match(/BEGIN:/g)).toHaveLength(file.match(/END:/g)!.length);
  });
  it("opens the same event in Google Calendar", () => {
    const q = new URL(googleLink("18:05", now)).searchParams;
    expect(q.get("dates")).toBe("20261231T180500/20261231T181500");
    expect(q.get("recur")).toBe("RRULE:FREQ=DAILY");
  });
});

describe("installing", () => {
  it("says how on each kind of device, and nothing where it can't be done", () => {
    expect(howTo("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)", false)).toContain("Share");
    expect(howTo("Mozilla/5.0 (Macintosh; Intel Mac OS X) Version/19 Safari/605", true)).toContain("Share");
    expect(howTo("Mozilla/5.0 (Macintosh; Intel Mac OS X) Version/19 Safari/605", false)).toContain("Dock");
    expect(howTo("Mozilla/5.0 (Linux; Android 16)", false)).toContain("menu");
    expect(howTo("Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0", false)).toBe("");
  });
});
