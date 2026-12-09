import { configuredOsHosts } from "./env";
import type { Health, SorId } from "./federation";

export type LiveHealth = {
  id: SorId;
  health: Health;
  detail: string;
  atIso: string;
};

async function fetchHealth(base: string): Promise<{ ok: boolean; kind: string; detail: string }> {
  const paths = ["/api/healthz", "/healthz", "/health"];
  let lastErr = "no path tried";
  for (const path of paths) {
    try {
      const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(2500) });
      if (!res.ok) {
        lastErr = `HTTP ${res.status} ${path}`;
        continue;
      }
      const body = (await res.json()) as {
        status?: string;
        fixture?: boolean;
        note?: string;
        sor?: string;
      };
      if (body.fixture) {
        return { ok: true, kind: "mock_bridge", detail: `LIVE mock bridge · ${base}${path}` };
      }
      if (body.status === "ok" || body.status === "OK") {
        return { ok: true, kind: "real_os", detail: `LIVE real OS · ${base}${path}` };
      }
      return {
        ok: true,
        kind: "live",
        detail: `LIVE · ${base}${path}${body.note ? ` · ${body.note}` : ""}`,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "error";
    }
  }
  return { ok: false, kind: "down", detail: lastErr };
}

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
    const hit = await fetchHealth(base);
    out.push({
      id,
      health: hit.ok ? "live" : "down",
      detail: hit.ok ? hit.detail : `${base} unreachable · ${hit.detail}`,
      atIso: new Date().toISOString(),
    });
  }

  out.push({
    id: "internal",
    health: "stale",
    detail: "CEO OS sheet aggregate · no live API",
    atIso: new Date().toISOString(),
  });

  return out;
}
