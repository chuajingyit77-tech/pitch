/**
 * Verified snapshot from Google Drive (agent sync 2026-12-09 Asia/Kuala_Lumpur).
 * Sources:
 *   - CEO OS DATABASE STAFF MASTER
 *     https://docs.google.com/spreadsheets/d/12ktVj5-lbsGYqS1qKNeR9dTLddBDyCZ3Xijh9sVRmro
 *   - TASK ASSIGNMENT DATABASE Form responses
 *     https://docs.google.com/spreadsheets/d/1gD79rI0xPfVG8kGOWKKFYijsQZNs__0Z2RTb4RlQDk8
 *
 * CEO OS TASK MASTER / APPROVAL QUEUE were empty templates at sync time.
 * WhatsApp numbers redacted in source already (6012XXXXXX).
 */

import type { AttentionItem } from "../federation";

export const CEO_OS_SYNC = {
  syncedAtMyt: "2026-12-09 11:30 Asia/Kuala_Lumpur",
  staffSheet: "CEO OS DATABASE · STAFF MASTER",
  taskSheet: "TASK ASSIGNMENT DATABASE · Form responses 1",
  taskMasterEmpty: true,
  approvalQueueEmpty: true,
} as const;

export type LiveStaff = {
  name: string;
  position: string;
  dept: string;
  reports: string;
  status: string;
  responsibility: string;
};

export const LIVE_STAFF: LiveStaff[] = [
  {
    name: "HANIF",
    position: "TECHNICAL EXECUTIVE",
    dept: "TECHNICAL / MAPPING",
    reports: "JY",
    status: "ACTIVE",
    responsibility: "QGIS, MAPPING, 3D, DRONE TECHNICAL",
  },
  {
    name: "SHERMYN",
    position: "SYSTEM PLANNER",
    dept: "CEO OFFICE",
    reports: "JY",
    status: "ACTIVE",
    responsibility: "PROPOSAL, PLANNING, SYSTEM DOCUMENTATION",
  },
  {
    name: "KF",
    position: "BUSINESS DEVELOPMENT",
    dept: "BD",
    reports: "JY",
    status: "ACTIVE",
    responsibility: "CLIENT FOLLOW-UP, MEETINGS, PARTNERSHIP",
  },
  {
    name: "DRIVER",
    position: "LOGISTICS ASSISTANT",
    dept: "OPERATIONS",
    reports: "JY",
    status: "ACTIVE",
    responsibility: "TRANSPORT, PURCHASING, DELIVERY",
  },
  {
    name: "ARCEL",
    position: "CK CREW",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "SUPERVISOR",
  },
  {
    name: "PAPPU",
    position: "CK CREW",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "STOCK INCHARGE",
  },
  {
    name: "NAZRUL",
    position: "EVENT CREW",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "EVENT INCHARGE",
  },
  {
    name: "SAJJAD",
    position: "EVENT CREW",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "EVENT INCHARGE",
  },
  {
    name: "ALFIAN",
    position: "DRIVER",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "DRIVER AND HELP EVENT PERSON",
  },
  {
    name: "TIRU",
    position: "DRIVER",
    dept: "BURGER BLEK F&B",
    reports: "ZQ",
    status: "ACTIVE",
    responsibility: "DRIVER AND HELP EVENT PERSON",
  },
];

function ownerForProject(project: string): AttentionItem["owner"] {
  const p = project.toUpperCase();
  if (p.includes("IIUM") || p.includes("HDJ") || p.includes("UAV") || p.includes("DRONE")) {
    return "hdj";
  }
  if (p.includes("BLEK") || p.includes("F&B")) return "internal";
  return "prospek";
}

/** Real assignment rows → Attention (stale calendar dates kept as source truth). */
export const LIVE_ASSIGNMENT_ATTENTION: AttentionItem[] = [
  {
    id: "live-task-sde-demo",
    owner: ownerForProject("SDE HIGHWAY"),
    kind: "overdue",
    title: "PREPARE SDE DEMO PRESENTATION",
    detail: "Assigned KF · due 22/06/2026 · evidence required · from TASK ASSIGNMENT DB",
    tone: "danger",
    visibility: "all",
    ownerRecordId: "sheet:task-assign:2026-06-19:sde-demo",
    verified: true,
  },
  {
    id: "live-task-blek-menu",
    owner: ownerForProject("BURGER BLEK F&B"),
    kind: "overdue",
    title: "DEVELOP COCONUT MENU",
    detail: "Assigned DRIVER · due 20/06/2026 · BURGER BLEK · from TASK ASSIGNMENT DB",
    tone: "danger",
    visibility: "all",
    ownerRecordId: "sheet:task-assign:2026-06-19:coconut-menu",
    verified: true,
  },
  {
    id: "live-task-iium-lab",
    owner: ownerForProject("IIUM"),
    kind: "overdue",
    title: "PREPARE IIUM LAB LAYOUT",
    detail: "Assigned HANIF · due 24/06/2026 · HDJ/technical lane · from TASK ASSIGNMENT DB",
    tone: "danger",
    visibility: "all",
    ownerRecordId: "sheet:task-assign:2026-06-19:iium-lab",
    verified: true,
  },
];
