#!/usr/bin/env node
/**
 * Federation gate tests — run with SoR bridges up:
 *   npm run sor:prospek & npm run sor:hdj
 *   npm run test:gates
 */

const PROSPEK = process.env.VITE_PROSPEK_OS_HOST || "http://127.0.0.1:18080";
const HDJ = process.env.VITE_HDJ_OS_HOST || "http://127.0.0.1:18081";

let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", msg);
  } else {
    console.log("PASS", msg);
  }
}

async function post(base, body, role = "jy") {
  const res = await fetch(`${base}/api/command-hub/write`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Hub-Role": role,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

const hP = await fetch(`${PROSPEK}/health`).then((r) => r.json());
const hH = await fetch(`${HDJ}/health`).then((r) => r.json());
assert(hP.ok && hP.sor === "prospek", "F1 Prospek health");
assert(hH.ok && hH.sor === "hdj", "F1 HDJ health");

const okP = await post(PROSPEK, {
  action: "follow_up",
  owner: "prospek",
  ownerRecordId: "gate:p1",
  title: "gate prospek write",
});
assert(okP.status === 200 && okP.json.ok, "F4 prospek follow_up accepted");

const refuse = await post(PROSPEK, {
  action: "defence_unlock",
  owner: "prospek",
  ownerRecordId: "gate:bad",
  title: "must refuse",
  payload: { classified: true },
});
assert(refuse.status === 403 && !refuse.json.ok, "F4 defence cannot enter Prospek");

const wrong = await post(PROSPEK, {
  action: "follow_up",
  owner: "hdj",
  ownerRecordId: "gate:wrong",
  title: "wrong owner",
});
assert(wrong.status === 409, "F4 wrong-SoR rejected by Prospek");

const def = await post(HDJ, {
  action: "defence_unlock",
  owner: "hdj",
  ownerRecordId: "gate:d1",
  title: "defence ok",
  payload: { classified: true },
});
assert(def.status === 200 && def.json.ok, "F4 HDJ defence_unlock accepted for JY");

const staffDef = await post(
  HDJ,
  {
    action: "defence_unlock",
    owner: "hdj",
    ownerRecordId: "gate:d2",
    title: "staff blocked",
  },
  "staff",
);
assert(staffDef.status === 403, "F3 staff cannot defence_unlock");

const staffView = await fetch(`${HDJ}/api/command-hub/records`, {
  headers: { "X-Hub-Role": "staff" },
}).then((r) => r.json());
assert(
  Array.isArray(staffView.records) &&
    staffView.records.every((r) => !r.classified && r.amountJyOnly == null),
  "F3 staff records omit classified",
);

if (failed) {
  console.error(`\n${failed} gate(s) failed`);
  process.exit(1);
}
console.log("\nAll federation gates PASS");
