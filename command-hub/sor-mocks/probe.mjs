#!/usr/bin/env node
/** F1 probe against configured / default mock SoR hosts. */

const hosts = {
  prospek: process.env.VITE_PROSPEK_OS_HOST || "http://127.0.0.1:18080",
  hdj: process.env.VITE_HDJ_OS_HOST || "http://127.0.0.1:18081",
};

async function probe(name, base) {
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/health`);
    const body = await res.json();
    console.log(`${name}\t${res.status}\t${base}\t${JSON.stringify(body)}`);
    return res.ok;
  } catch (err) {
    console.log(`${name}\tDOWN\t${base}\t${err instanceof Error ? err.message : err}`);
    return false;
  }
}

const okP = await probe("prospek", hosts.prospek);
const okH = await probe("hdj", hosts.hdj);
if (!okP || !okH) process.exit(1);
console.log("F1 probe PASS · both mock SoRs reachable");
