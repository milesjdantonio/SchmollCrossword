// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Contact } from "./Contact";

let status = 200;
let sent: unknown[] = [];
beforeEach(() => {
  status = 200;
  sent = [];
  vi.stubGlobal("U", { CONTACT: "someone@example.com" });
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => { sent.push([url, JSON.parse(init.body)]); return { ok: status === 200, status }; });
});
afterEach(cleanup);
const press = () => act(async () => { fireEvent.click(screen.getByText("Send Message")); });

it("sends a message without needing an email address", async () => {
  render(<Contact />);
  await press();
  expect(sent).toEqual([]);
  expect(screen.getByRole("alert").textContent).toContain("write a message");
  fireEvent.change(screen.getByLabelText("Topic"), { target: { value: "idea" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: " More owls " } });
  await press();
  expect(sent).toEqual([["/api/contact", { topic: "idea", message: "More owls", email: "" }]]);
  expect(screen.getByRole("status").textContent).toBe("Message Sent. Thank you.");
});

it("links to the game's own accounts in a new tab", () => {
  render(<Contact />);
  expect(["TikTok", "Instagram"].map(n => { const a = screen.getByText(n); return [a.getAttribute("href"), a.getAttribute("target"), a.getAttribute("rel")]; })).toEqual([
    ["https://www.tiktok.com/@schmoll.crossword", "_blank", "noopener"], ["https://www.instagram.com/schmollcrossword", "_blank", "noopener"]]);
});

it("keeps what was typed when the server says no", async () => {
  status = 429;
  render(<Contact />);
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
  await press();
  expect(screen.getByRole("alert").textContent).toContain("try again later");
  expect((screen.getByLabelText("Message") as HTMLTextAreaElement).value).toBe("Hello");
  expect(screen.getByText("someone@example.com").getAttribute("href")).toBe("mailto:someone@example.com");
});
