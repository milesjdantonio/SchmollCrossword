import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

describe("App shell", () => {
  it("renders the migration landing screen accessibly", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Schmoll Crossword" })).toBeInTheDocument();
    expect(screen.getByText(/migrated incrementally/i)).toBeInTheDocument();
  });
});