#!/usr/bin/env node
/**
 * Federated mock SoR HTTP server.
 * Run TWO instances with different --sor and --port so Prospek and HDJ
 * never share a database file (defence stays out of commercial store).
 *
 *   node sor-mocks/server.mjs --sor=prospek --port=18080
 *   node sor-mocks/server.mjs --sor=hdj --port=18081
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function arg(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
}

const SOR = arg("sor", "prospek");
const PORT = Number(arg("port", SOR === "hdj" ? "18081" : "18080"));
if (SOR !== "prospek" && SOR !== "hdj") {
  console.error("sor must be prospek|hdj");
  process.exit(1);
}

const dataDir = path.join(__dirname, "data", SOR);
fs.mkdirSync(dataDir, { recursive: true });
const storePath = path.join(dataDir, "records.json");

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(storePath, "utf8"));
  } catch {
    return [];
  }
}

function writeStore(rows) {
  fs.writeFileSync(storePath, JSON.stringify(rows, null, 2));
}

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Hub-Account, X-Hub-Role, X-Hub-Company");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
}

function json(res, status, body) {
  cors(res);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return json(res, 200, {
      ok: true,
      sor: SOR,
      role: SOR === "prospek" ? "commercial_hr_books" : "ops_defence",
      fixture: true,
      note: "MOCK SoR — replace with Papu named host for production",
      at: new Date().toISOString(),
    });
  }

  if (req.method === "POST" && url.pathname === "/api/command-hub/session") {
    const body = await readBody(req);
    const role = body.role === "staff" || body.role === "manager" ? body.role : "jy";
    return json(res, 200, {
      ok: true,
      authOwner: "prospek",
      sorEcho: SOR,
      accountId: `live:${String(body.displayName || "jy").toLowerCase()}`,
      role,
      companyContexts: ["prospek", "hdj", "blek"],
      defenceGrant: role === "jy" && (body.companyContext === "hdj" || SOR === "hdj"),
      mode: "live_mock_sso",
    });
  }

  if (req.method === "GET" && url.pathname === "/api/command-hub/records") {
    const role = req.headers["x-hub-role"] || "staff";
    let rows = readStore();
    if (role === "staff") {
      rows = rows.filter((r) => !r.classified && r.amountJyOnly == null);
    }
    return json(res, 200, { sor: SOR, records: rows });
  }

  if (req.method === "POST" && url.pathname === "/api/command-hub/write") {
    const body = await readBody(req);
    const role = req.headers["x-hub-role"] || "staff";
    const owner = body.owner;

    if (owner && owner !== SOR) {
      return json(res, 409, {
        ok: false,
        reason: `wrong SoR: this is ${SOR}, request owner=${owner}`,
      });
    }

    const classified =
      body.action === "defence_unlock" ||
      Boolean(body.payload?.classified) ||
      (SOR === "hdj" && body.action === "approve_quote");

    if (SOR === "prospek" && classified) {
      return json(res, 403, {
        ok: false,
        reason: "REFUSED: classified/defence payload cannot enter Prospek SoR",
      });
    }

    if (body.action === "defence_unlock") {
      if (SOR !== "hdj") {
        return json(res, 403, { ok: false, reason: "defence_unlock is HDJ-only" });
      }
      if (role !== "jy") {
        return json(res, 403, { ok: false, reason: "defence_unlock requires JY" });
      }
    }

    const id = `${SOR}:${body.action || "write"}:${Date.now().toString(36)}`;
    const rows = readStore();
    rows.unshift({
      id,
      kind: body.action || "write",
      title: body.title || "",
      sourceOwnerRecordId: body.ownerRecordId || null,
      classified: classified || undefined,
      amountJyOnly:
        typeof body.payload?.amountJyOnly === "number" ? body.payload.amountJyOnly : undefined,
      updatedAtIso: new Date().toISOString(),
    });
    writeStore(rows.slice(0, 500));
    return json(res, 200, { ok: true, ownerRecordId: id, sor: SOR, mode: "live_mock" });
  }

  return json(res, 404, { ok: false, reason: "not found", sor: SOR });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[${SOR}] mock SoR listening http://127.0.0.1:${PORT}  store=${storePath}`);
});
