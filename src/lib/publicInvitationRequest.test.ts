import { afterEach, describe, expect, it, vi } from "vitest";
import { publicInvitationRequest } from "./publicInvitationRequest";

afterEach(() => vi.useRealTimers());

describe("public invitation network recovery", () => {
  it("retries a failed read and returns the actual wedding", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ data: null, error: new Error("Load failed") })
      .mockResolvedValueOnce({ data: { slug: "emmanuella-et-hass" }, error: null });
    expect(await publicInvitationRequest(request)).toEqual({ slug: "emmanuella-et-hass" });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("aborts stalled reads and stops after the two bounded attempts", async () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const request = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<{ data: null; error: null }>(() => {});
    });
    const result = publicInvitationRequest(request);
    const assertion = expect(result).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(24000);
    await assertion;
    expect(request).toHaveBeenCalledTimes(2);
    expect(signals.every(signal => signal.aborted)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not treat an unavailable password check as an unlocked page", async () => {
    const request = vi.fn().mockResolvedValue({ data: null, error: new Error("Network unavailable") });
    await expect(publicInvitationRequest(request)).rejects.toThrow("Network unavailable");
  });

  it("allows an optional envelope read to stop after four seconds", async () => {
    vi.useFakeTimers();
    const request = vi.fn(() => new Promise<{ data: null; error: null }>(() => {}));
    const result = publicInvitationRequest(request, { timeoutMs: 4000, attempts: 1 }).catch(() => ({ style: "ivory-gold" }));
    await vi.advanceTimersByTimeAsync(4000);
    expect(await result).toEqual({ style: "ivory-gold" });
    expect(request).toHaveBeenCalledTimes(1);
  });
});