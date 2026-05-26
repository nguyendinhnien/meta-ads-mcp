import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { V2AuthGate } from "./V2AuthGate";

const pushMock = vi.fn();
let keysMock: any;
let getUserInfoMock: ReturnType<typeof vi.fn>;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: keysMock }),
}));

vi.mock("@/lib/hooks/use-api-authentication", () => ({
  useApiAuthentication: () => ({ getUserInfo: getUserInfoMock }),
}));

vi.mock("@/lib/hooks/use-general", () => ({
  useEffectOnce: ({ callback }: { callback: () => void }) => callback(),
}));

describe("V2AuthGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    keysMock = { userInfo: { email: "operator@example.com" } };
    getUserInfoMock = vi.fn().mockResolvedValue({ email: "operator@example.com" });
  });

  it("renders children when user is authenticated", async () => {
    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();
    await waitFor(() => expect(getUserInfoMock).toHaveBeenCalled());
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("redirects to login when local keys have no user", async () => {
    keysMock = { userInfo: null };
    getUserInfoMock.mockResolvedValue(null);

    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });

  it("redirects to login when getUserInfo returns null", async () => {
    getUserInfoMock.mockResolvedValue(null);

    render(
      <V2AuthGate>
        <div>Protected content</div>
      </V2AuthGate>,
    );

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });
});
