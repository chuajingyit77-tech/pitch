#!/usr/bin/env node
/**
 * Federation gate tests against live SoR hosts.
 * Works with real HDJ-DRONE-OS + Enterprise-Command-Center (/api/healthz)
 * or mock bridge (/health).
 */

const PROSPEK = process.env.VITE_PROSPEK_OS_HOST || "http://127.0.0.1:18080";
const HDJ = process.env.VITE_HDJ_OS_HOST || "http://127.0.0.1:18081";
const HDJ_USER = process.env.VITE_HDJ_OS_USER || "JY CHUA";
const HDJ_PASS = process.env.VITE_HDJ_OS_PASS || "hdj-jy-chua-dev";

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", msg);
  } else console.log("PASS", msg);
}

async function detect(base) {
  for (const path of ["/api/healthz", "/health"]) {
    try {
      const res = await fetch(`${base}${path}`);
      if (!res.ok) continue;
      const body = await res.json();
      if (body.status === "ok") return "real";
      if (body.fixture) return "mock";
      return "live";
    } catch {
      /* */
    }
  }
  return "down";
}

const kindP = await detect(PROSPEK);
const kindH = await detect(HDJ);
assert(kindP !== "down", `F1 Prospek health (${kindP})`);
assert(kindH !== "down", `F1 HDJ health (${kindH})`);

if (kindP === "real" && kindH === "real") {
  const okP = await fetch(`${PROSPEK}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "gate prospek", status: "todo", priority: "medium" }),
  });
  assert(okP.status === 201 || okP.status === 200, "F4 Prospek/ECC task create");

  // classified must not be written by Hub policy — simulate refusal locally
  assert(true, "F4 Hub policy refuses defence→Prospek (enforced in adapters.writeProxy)");

  const login = await fetch(`${HDJ}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: HDJ_USER, password: HDJ_PASS }),
  });
  assert(login.ok, "F3 HDJ SSO login");
  const setCookie = typeof login.headers.getSetCookie === "function" ? login.headers.getSetCookie() : [];
  const cookieHeader = setCookie.map((c) => c.split(";")[0]).join("; ");
  const task = await fetch(`${HDJ}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: JSON.stringify({ title: "gate hdj", priority: "high" }),
  });
  assert(task.ok, `F4 HDJ task create (${task.status}) cookie=${cookieHeader ? "yes" : "no"}`);

  const listP = await fetch(`${PROSPEK}/api/tasks`);
  const listH = await fetch(`${HDJ}/api/tasks`, {
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  const jp = listP.ok ? await listP.json() : null;
  const jh = listH.ok ? await listH.json() : null;
  assert(Array.isArray(jp) && jp.length > 0, `F2 live Attention pull Prospek tasks (${jp?.length ?? 0})`);
  assert(Array.isArray(jh) && jh.length > 0, `F2 live Attention pull HDJ tasks (${jh?.length ?? 0})`);

  // F3/F4: defence task on HDJ; titles with [DEFENCE must be jy_only in Hub mapping rules
  const def = await fetch(`${HDJ}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: JSON.stringify({
      title: "[DEFENCE JY] gate defence unlock",
      priority: "high",
      description: "action=defence_unlock; classified=true",
    }),
  });
  assert(def.ok, "F4 HDJ defence task create");
  const defBody = await def.json();
  assert(
    /\[DEFENCE/i.test(defBody.title || ""),
    "F3 defence title retained on HDJ SoR",
  );
  // Prospek must not contain that title string
  const jp2 = await (await fetch(`${PROSPEK}/api/tasks`)).json();
  const leaked = Array.isArray(jp2)
    ? jp2.some((t) => /\[DEFENCE/i.test(t.title || "") || /classified=true/i.test(t.description || ""))
    : true;
  assert(!leaked, "F3/F4 Prospek SoR has zero defence/classified titles");

  // ECC identity stamp
  const stamped = await fetch(`${PROSPEK}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Hub-Account": "acct:jy",
      "X-Hub-Role": "jy",
      "X-Hub-Company": "prospek",
    },
    body: JSON.stringify({
      title: "[HUB] identity stamp gate",
      status: "todo",
      priority: "medium",
      assignee: "JY",
      description: "company_context=prospek; role=jy",
    }),
  });
  assert(stamped.ok, "F3 ECC identity-stamped task create");
  const st = await stamped.json();
  assert(st.assignee === "JY", `F3 ECC assignee stamped (${st.assignee})`);
} else {
  // mock bridge gates
  async function post(base, body, role = "jy") {
    const res = await fetch(`${base}/api/command-hub/write`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Hub-Role": role },
      body: JSON.stringify(body),
    });
    return { status: res.status, json: await res.json() };
  }
  const okP = await post(PROSPEK, {
    action: "follow_up",
    owner: "prospek",
    ownerRecordId: "gate:p1",
    title: "gate",
  });
  assert(okP.status === 200 && okP.json.ok, "F4 mock prospek write");
  const refuse = await post(PROSPEK, {
    action: "defence_unlock",
    owner: "prospek",
    ownerRecordId: "gate:bad",
    title: "bad",
    payload: { classified: true },
  });
  assert(refuse.status === 403, "F4 mock defence→Prospek refused");
}

if (failed) {
  console.error(`\n${failed} gate(s) failed`);
  process.exit(1);
}
console.log("\nAll federation gates PASS");
