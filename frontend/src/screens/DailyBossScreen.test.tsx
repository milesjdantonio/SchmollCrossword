import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ useQuery: vi.fn(), setScreen: vi.fn() }));

vi.mock("@tanstack/react-query", () => ({ useQuery: mocks.useQuery }));
vi.mock("../api/campaign", () => ({ fetchDailyBossWorld: vi.fn() }));
vi.mock("../api/daily", () => ({ localDateKey: () => "2026-12-07" }));
vi.mock("../state/app-store", () => ({
  useAppStore: (selector: (state: { setScreen: typeof mocks.setScreen }) => unknown) => selector({ setScreen: mocks.setScreen })
}));
vi.mock("./BossBattle", () => ({
  default: ({ onAttemptStart, onAttemptEnd }: { onAttemptStart?: () => void; onAttemptEnd?: (won: boolean) => void }) => (
    <div>
      <button onClick={onAttemptStart}>Simulate attempt start</button>
      <button onClick={() => onAttemptEnd?.(false)}>Simulate attempt end</button>
    </div>
  )
}));

import DailyBossScreen from "./DailyBossScreen";

describe("DailyBossScreen", () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.setScreen.mockReset();
    mocks.useQuery.mockReturnValue({ data: "garden", isPending: false, isError: false, refetch: vi.fn() });
  });

  it("refreshes the visible attempt total after reload recovery and after a finished attempt", () => {
    render(<DailyBossScreen />);
    expect(screen.getByText("Attempts: 0")).toBeInTheDocument();

    localStorage.setItem("schmoll.campaign", JSON.stringify({
      specials: { "daily-2026-12-07-tries": 1, "daily-2026-12-07-live": true }
    }));
    fireEvent.click(screen.getByRole("button", { name: "Simulate attempt start" }));
    expect(screen.getByText("Attempts: 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Simulate attempt end" }));
    expect(screen.getByText("Attempts: 2")).toBeInTheDocument();
  });
});
