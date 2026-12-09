#!/usr/bin/env node
/** F1 probe against configured OS hosts (real /api/healthz or mock /health). */

const hosts = {
  prospek: process.env.VITE_PROSPEK_OS_HOST || "http://127.0.0.1:18080",
  hdj: process.env.VITE_HDJ_OS_HOST || "http://127.0.0.1:18081",
};

async function probe(name, base) {
  for (const path of ["/api/healthz", "/healthz", "/health"]) {
    try {
      const res = await fetch(`${base.replace(/\/$/, "")}${path}`);
      const body = await res.json();
      const kind =
        body.status === "ok" ? "real_os" : body.fixture ? "mock_bridge" : "live";
      console.log(`${name}\t${res.status}\t${kind}\t${base}${path}\t${JSON.stringify(body)}`);
      return res.ok;
    } catch {
      /* try next */
    }
  }
  console.log(`${name}\tDOWN\t${base}`);
  return false;
}

const okP = await probe("prospek", hosts.prospek);
const okH = await probe("hdj", hosts.hdj);
if (!okP || !okH) process.exit(1);
console.log("F1 probe PASS · both SoRs reachable");
