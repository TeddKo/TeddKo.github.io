import assert from "node:assert/strict";
import { summary } from "../src/viz/net/restVsGraphql.ts";
import { ROWS, trailerOk, clientCount, serverCount } from "../src/viz/net/grpcCallTypes.ts";
import { pollingSim, webhookSim } from "../src/viz/net/pollingVsWebhook.ts";
import { simulate } from "../src/viz/net/lbRrVsLc.ts";

{
  const peak = (p: "rr" | "lc") => simulate(p)[8].peaks;
  assert.deepEqual(peak("rr"), [3, 1, 1]);
  assert.deepEqual(peak("lc"), [1, 1, 1]);
  assert.deepEqual(simulate("rr").map((t) => t.server + 1), [1, 2, 3, 1, 2, 3, 1, 2, 3]);
  assert.deepEqual(simulate("lc").map((t) => t.server + 1), [1, 2, 2, 2, 3, 3, 3, 1, 1]);
}

{
  const s = summary();
  assert.deepEqual([s.restTrips, s.gqlTrips, s.gqlUnused], [3, 1, 0]);
  assert.equal(s.restUnused, 16);
  assert.equal(s.restKb, 13.5);
}

{
  assert.ok(ROWS.every(trailerOk));
  assert.deepEqual(ROWS.map(clientCount), [1, 1, 3, 3]);
  assert.deepEqual(ROWS.map(serverCount), [1, 3, 1, 3]);
}

{
  const p = pollingSim();
  assert.deepEqual([p.requests, p.paidAt, p.delay], [4, 15, 3]);
  assert.deepEqual(p.polls.map((x) => x.status), ["PENDING", "PENDING", "PENDING", "PAID"]);
  const w = webhookSim();
  assert.deepEqual(w.map((x) => x.status), [500, 200, 200]);
  assert.deepEqual(w.map((x) => x.stored), [false, true, false]);
}

{
  const { routeL4, routeL7, REQS } = await import("../src/viz/net/lbL4VsL7.ts");
  assert.equal(new Set(routeL4(REQS)).size, 1);
  assert.deepEqual(routeL7(REQS), ["api-1", "static-1", "api-2"]);
}

{
  const { movedByMod, movedByRing, HASHES } = await import("../src/viz/net/lbHashRing.ts");
  assert.equal(HASHES.length, 12);
  assert.equal(movedByMod(3, 4), 9);
  assert.equal(movedByRing(), 3);
}

{
  const { simulate } = await import("../src/viz/net/lbHealthCheck.ts");
  const c = simulate();
  const downAt = c.find((x) => !x.st[1].up)!.n;
  assert.equal(downAt, 4);
  assert.equal(c.find((x) => x.n > downAt && x.st[1].up)!.n, 6);
  assert.deepEqual(c.map((x) => x.failed), [0, 2, 2, 0, 0, 0]);
  assert.deepEqual(c.map((x) => x.reqs), [[2, 2, 2], [2, 2, 2], [2, 2, 2], [3, 0, 3], [3, 0, 3], [2, 2, 2]]);
}
