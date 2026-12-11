import assert from "node:assert/strict";
import { stateFrames } from "../src/viz/process/stateFrames.ts";
import { raceFrames } from "../src/viz/process/raceFrames.ts";
import { stackFrames } from "../src/viz/memory/stackFrames.ts";
import { lruFrames, fifoFaults, optFaults } from "../src/viz/vm/lruFrames.ts";

// process-state: new -> ready -> running -> ready -> running -> waiting -> ready -> running -> terminated
assert.deepEqual(
  stateFrames().map(f => f.state),
  ["new", "ready", "running", "ready", "running", "waiting", "ready", "running", "terminated"]
);

// race: lost update, counter 1 instead of 2
{
  const r = raceFrames();
  const last = r.at(-1)!;
  assert.equal(last.counter, 1);
  assert.equal(last.reg.A, 1);
  assert.equal(last.reg.B, 1);
  assert.equal(last.result, true);
  assert.equal(r.length, 8);
}

// stack: ends with main r = 6, depth peaks at 4 frames
{
  const s = stackFrames();
  assert.equal(s.length, 11);
  assert.equal(Math.max(...s.map(f => f.stack.length)), 4);
  assert.deepEqual(s.at(-1)!.stack, [{ name: "main", r: 6 }]);
}

// LRU 12 / FIFO 15 / OPT 9
{
  const l = lruFrames();
  assert.equal(l.length, 22);
  assert.equal(l.at(-1)!.faults, 12);
  assert.equal(l.at(-1)!.result.filter(x => x === "F").length, 12);
  assert.equal(fifoFaults(), 15);
  assert.equal(optFaults(), 9);
  assert.equal(fifoFaults([1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3), 9);
  assert.equal(fifoFaults([1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4), 10);
}
