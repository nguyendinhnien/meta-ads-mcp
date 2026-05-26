import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SmartFilterBar from "./SmartFilterBar";

let allGameOptionsMock: Array<{ game_id: string; app_name: string }> = [];

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({ allGameOptions: allGameOptionsMock }),
}));

describe("SmartFilterBar", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    allGameOptionsMock = [
      { game_id: "1", app_name: "dummy" },
      { game_id: "2", app_name: "tongitstonk_us" },
      { game_id: "103", app_name: "tongits_ph" },
      { game_id: "3", app_name: "tonk_us" },
      { game_id: "479", app_name: "cachetapro_br" },
      { game_id: "4", app_name: "bidala_br" },
    ];
  });

  it("searches games by name and stores selected games in recent view", () => {
    const onFilterChange = vi.fn();

    render(
      <SmartFilterBar
        filters={{ game: "dummy", geo: "", platform: "", channel: "" }}
        onFilterChange={onFilterChange}
        onRefresh={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /game.*dummy/i }));
    fireEvent.change(screen.getByPlaceholderText(/search game/i), { target: { value: "cache" } });

    expect(screen.getByRole("option", { name: /cachetapro_br/i })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /tongitstonk_us/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: /cachetapro_br/i }));

    expect(onFilterChange).toHaveBeenCalledWith("game", "cachetapro_br");

    fireEvent.click(screen.getByRole("button", { name: /game.*dummy/i }));
    const recentSection = screen.getByRole("group", { name: /your most viewed/i });
    expect(
      within(recentSection).getByRole("option", { name: /cachetapro_br/i }),
    ).toBeInTheDocument();
  });

  it("finds tongits_ph by search name", () => {
    render(
      <SmartFilterBar
        filters={{ game: "dummy", geo: "", platform: "", channel: "" }}
        onFilterChange={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /game.*dummy/i }));
    fireEvent.change(screen.getByPlaceholderText(/search game/i), {
      target: { value: "tongits_ph" },
    });

    expect(screen.getByRole("option", { name: /tongits_ph/i })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /cachetapro_br/i })).not.toBeInTheDocument();
  });
});
