import { metric } from "@vercel/functions";

export async function withApiMetrics<T extends Response>(
  route: string,
  method: string,
  operation: () => Promise<T>,
): Promise<T> {
  const startedAt = performance.now();
  let outcome: "success" | "rejected" | "error" = "success";
  try {
    const response = await operation();
    if (!response.ok) outcome = response.status >= 500 ? "error" : "rejected";
    return response;
  } catch (error) {
    outcome = "error";
    throw error;
  } finally {
    metric(`${route}.request`, 1, { method, outcome });
    metric(`${route}.duration_ms`, performance.now() - startedAt, { method });
  }
}
