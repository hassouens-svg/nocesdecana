/** Bound public invitation reads even when a mobile connection silently stalls. */
export async function publicInvitationRequest<T>(
  request: (signal: AbortSignal) => PromiseLike<{ data: T; error: unknown }>,
  { timeoutMs = 12000, attempts = 2 }: { timeoutMs?: number; attempts?: number } = {},
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        Promise.resolve().then(() => request(controller.signal)),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(new Error("Invitation request timed out"));
          }, timeoutMs);
        }),
      ]);
      if (response.error) throw response.error;
      return response.data;
    } catch (error) {
      lastError = error;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
  throw lastError;
}