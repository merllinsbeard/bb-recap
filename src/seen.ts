// The last recap shown in each thread and the banner's display mode, kept in the
// browser. The banner is drawn with the thread; without them it waits for the
// server's answer and then pushes the conversation up while it is being read.
import type { Recap } from "./server";
import { RECAP_DISPLAY_MODE_OPTIONS } from "./recap.ts";
import type { RecapDisplayMode } from "./recap.ts";

const RECAPS = "bb-recap:recaps";
const MODE = "bb-recap:display-mode";
const KEEP = 40;

let recaps: Map<string, Recap> | null = null;

function isRecap(value: unknown): value is Recap {
  if (value === null || typeof value !== "object") return false;
  const recap = value as Record<string, unknown>;
  return typeof recap.id === "string" && typeof recap.threadId === "string" &&
    typeof recap.summary === "string" && typeof recap.model === "string" &&
    typeof recap.automatic === "boolean" && typeof recap.generatedAt === "number";
}

function read(): Map<string, Recap> {
  const saved = new Map<string, Recap>();
  try {
    const list: unknown = JSON.parse(localStorage.getItem(RECAPS) ?? "[]");
    if (Array.isArray(list)) {
      for (const recap of list) if (isRecap(recap)) saved.set(recap.threadId, recap);
    }
  } catch {
    // Blocked storage or a damaged value: the server's answer fills it again.
  }
  return saved;
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked or full storage: the banner waits for the server, as before.
  }
}

export const lastRecap = (threadId: string): Recap | null =>
  (recaps ??= read()).get(threadId) ?? null;

export function keepRecap(threadId: string, recap: Recap | null) {
  const all = (recaps ??= read());
  const known = all.get(threadId)?.id;
  all.delete(threadId);
  if (recap) all.set(threadId, recap);
  if (known === recap?.id) return;
  for (const oldest of all.keys()) {
    if (all.size <= KEEP) break;
    all.delete(oldest);
  }
  write(RECAPS, JSON.stringify([...all.values()]));
}

export function lastDisplayMode(): RecapDisplayMode | null {
  try {
    const mode = localStorage.getItem(MODE);
    return RECAP_DISPLAY_MODE_OPTIONS.find((option) => option === mode) ?? null;
  } catch {
    return null;
  }
}

export const keepDisplayMode = (mode: RecapDisplayMode) => write(MODE, mode);
