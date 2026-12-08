import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Board from "./Board";
import { useGame } from "../stores/game";
import { puzzleSchema } from "../domain/puzzle";

const e = (number: number, direction: "across" | "down", row: number, col: number, answer: string) => ({ number, direction, row, col, length: answer.length, answer, clue: "c" });
const puzzle = puzzleSchema.parse({
  mode: "custom", seed: 1, difficulty: "easy", size: 2, solution: ["AB", "CD"], numbers: [[1, 2], [3, 0]],
  across: [e(1, "across", 0, 0, "AB"), e(3, "across", 1, 0, "CD")], down: [e(1, "down", 0, 0, "AC"), e(2, "down", 0, 1, "BD")],
});

describe("Board", () => {
  let n = 0;
  beforeEach(() => { localStorage.clear(); useGame.getState().open(`test-${n++}`, puzzle); });

  it("types letters, advances, and wins when every square is right", () => {
    const g = useGame.getState();
    g.type("A"); g.type("B");
    expect(useGame.getState()).toMatchObject({ row: 0, col: 1, solved: false });
    useGame.getState().select(1, 0);
    useGame.getState().type("C"); useGame.getState().type("D");
    expect(useGame.getState()).toMatchObject({ solved: true, surrendered: false });
  });

  it("selects on pointer down and renders numbers", async () => {
    render(<Board />);
    expect(screen.getByText("3")).toBeInTheDocument();
    await userEvent.pointer({ keys: "[MouseLeft>]", target: screen.getAllByRole("gridcell")[3] });
    expect(useGame.getState()).toMatchObject({ row: 1, col: 1 });
  });

  it("locks right letters and counts a check", () => {
    const g = useGame.getState();
    g.type("A"); g.type("X");
    useGame.getState().check("puzzle");
    const s = useGame.getState();
    expect(s.locked[0][0]).toBe(true);
    expect(s.wrong[0][1]).toBe(true);
    expect(s.checked).toBe(4);
  });

  it("solving saves the daily score once", () => {
    useGame.getState().open("daily-easy", { ...puzzle, mode: "daily", seed: 202611291 });
    useGame.getState().reveal("puzzle");
    expect(useGame.getState().surrendered).toBe(true);
    expect(JSON.parse(localStorage.getItem("schmoll.dailyScores")!)["20261129-easy"].points).toBe(0);
  });
});
