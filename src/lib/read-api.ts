import { ApiError, NetworkError } from "@smartfin-ai/sdk";

export async function readApi<T>(request: () => Promise<T>) {
  try {
    return { ok: true, data: await request() } as const;
  } catch (error) {
    if (error instanceof ApiError || error instanceof NetworkError) return { ok: false } as const;
    throw error;
  }
}
