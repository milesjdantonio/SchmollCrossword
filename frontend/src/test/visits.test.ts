import { describe, expect, it } from "vitest";
import { bytesOf, sourceOf } from "../features/visits";

describe("counting visits", () => {
  const from = (search: string, referrer = "") => sourceOf(search, referrer, "www.schmollcrossword.com");
  it("says where a visit came from in one word", () => {
    expect(from("?from=Reddit")).toBe("reddit");
    expect(from("?play=daily&d=easy")).toBe("share");
    expect(from("?play=daily&from=friends")).toBe("friends");
    expect(from("")).toBe("direct");
    expect(from("", "https://news.ycombinator.com/item?id=1")).toBe("hn");
    expect(from("", "https://www.google.co.uk/")).toBe("search");
    expect(from("", "https://t.co/abc")).toBe("twitter");
    expect(from("", "https://www.schmollcrossword.com/x")).toBe("direct");
  });
  it("never passes on another site's address", () => {
    expect(from("", "https://someones-private-blog.example/secret")).toBe("other");
    expect(from("", "https://notreddit.com/")).toBe("other");
    expect(from("?from=a%20very%20odd<value>")).toBe("direct");
  });
  it("leaves out what the service worker counts itself", () => {
    expect(bytesOf([{ transferSize: 500 }, { transferSize: 900, workerStart: 12 }, {}] as never)).toBe(500);
  });
});
