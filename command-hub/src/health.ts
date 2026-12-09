import { configuredOsHosts } from "./env";
import type { Health, SorId } from "./federation";

export type LiveHealth = {
  id: SorId;
  health: Health;
  detail: string;
  atIso: string;
};

export async function probeSorHealth(): Promise<LiveHealth[]> {
  const hosts = configuredOsHosts();
  const out: LiveHealth[] = [];

  for (const id of ["prospek", "hdj"] as const) {
    const base = hosts[id];
    if (!base) {
      out.push({
        id,
        health: id === "hdj" ? "down" : "unverified",
        detail: "VITE host unset · using browser mock store",
        atIso: new Date().toISOString(),
      });
      continue;
    }
    try {
      const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2500) });
      if (!res.ok) {
        out.push({
          id,
          health: "down",
          detail: `HTTP ${res.status} from ${base}`,
          atIso: new Date().toISOString(),
        });
        continue;
      }
      const body = (await res.json()) as { fixture?: boolean; note?: string };
      out.push({
        id,
        health: "live",
        detail: body.fixture
          ? `LIVE mock bridge · ${base}`
          : `LIVE · ${base}${body.note ? ` · ${body.note}` : ""}`,
        atIso: new Date().toISOString(),
      });
    } catch (err) {
      out.push({
        id,
        health: "down",
        detail: `${base} unreachable · ${err instanceof Error ? err.message : "error"}`,
        atIso: new Date().toISOString(),
      });
    }
  }

  out.push({
    id: "internal",
    health: "stale",
    detail: "CEO OS sheet aggregate · no live API",
    atIso: new Date().toISOString(),
  });

  return out;
}
