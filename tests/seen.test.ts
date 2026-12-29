import assert from "node:assert/strict";
import test from "node:test";

const stored = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  },
});

let load = 0;
/** A new page: the same storage, a fresh module. */
const open = () => import(`../src/seen.ts?${load++}`) as Promise<typeof import("../src/seen.ts")>;

const recap = (threadId: string, id = "r1") => ({
  id, threadId, summary: `About ${threadId}`, automatic: true, generatedAt: 1, turns: 2,
  lastUserRowId: null, model: "m", suppressed: false,
});

test("remembers a thread's recap across page loads and forgets it when it is gone", async () => {
  (await open()).keepRecap("t1", recap("t1"));
  const next = await open();
  assert.equal(next.lastRecap("t1")?.summary, "About t1");
  assert.equal(next.lastRecap("t2"), null);
  next.keepRecap("t1", null);
  assert.equal((await open()).lastRecap("t1"), null);
});

test("keeps the threads opened most recently", async () => {
  const page = await open();
  for (let n = 0; n < 40; n++) page.keepRecap(`n${n}`, recap(`n${n}`));
  page.keepRecap("n0", recap("n0"));
  page.keepRecap("new", recap("new"));
  const next = await open();
  assert.ok(next.lastRecap("n0"));
  assert.ok(next.lastRecap("new"));
  assert.equal(next.lastRecap("n1"), null);
});

test("starts empty when the stored value is damaged", async () => {
  stored.set("bb-recap:recaps", "[{\"threadId\":\"t1\"}, 3");
  assert.equal((await open()).lastRecap("t1"), null);
  stored.set("bb-recap:recaps", "[{\"threadId\":\"t1\"}, 3]");
  assert.equal((await open()).lastRecap("t1"), null);
  stored.set("bb-recap:display-mode", "nonsense");
  assert.equal((await open()).lastDisplayMode(), null);
});
