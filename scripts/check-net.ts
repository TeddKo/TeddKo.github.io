import assert from "node:assert/strict";
import { summary } from "../src/viz/net/restVsGraphql.ts";
import { ROWS, trailerOk, clientCount, serverCount } from "../src/viz/net/grpcCallTypes.ts";
import { pollingSim, webhookSim } from "../src/viz/net/pollingVsWebhook.ts";
import { simulate } from "../src/viz/net/lbRrVsLc.ts";
import { CHAIN } from "../src/viz/net/acaUdfFlow.ts";
import { R, NAMES } from "../src/viz/net/acaCleanRings.ts";
import { MAP } from "../src/viz/net/acaMapping.ts";
import { crossing, GOOGLE_LAYER, CLEAN_LAYER } from "../src/viz/net/acaDepInversion.ts";
import { MAPPINGS, MODELS, REACH } from "../src/viz/net/acaModelMapping.ts";
import { REACHES } from "../src/viz/net/acaModuleWall.ts";
import { viz as s2Limits, VERSIONS } from "../src/viz/net/s2wmLimits.ts";
import { viz as s2Doze } from "../src/viz/net/s2wmDoze.ts";
import { viz as s2Bg } from "../src/viz/net/s2wmBgService.ts";
import { viz as s2Exact } from "../src/viz/net/s2wmExactAlarm.ts";
import { viz as s2Work } from "../src/viz/net/s2wmWork.ts";
import { viz as s2Choice, BUCKETS, TASKS } from "../src/viz/net/s2wmChoice.ts";
import { HASH, SLOT } from "../src/viz/net/hashtBucketIndex.ts";
import { TREEIFY, MIN_CAP, UNTREEIFY, DEPTH, EDGES, MOVED } from "../src/viz/net/hashtTreeify.ts";
import { slotOf, ID_A, ID_B, FROM, TO } from "../src/viz/net/hashtMutableKey.ts";
import { KEYS as CH_KEYS, AFTER, COLLIDED } from "../src/viz/net/hashtChaining.ts";
import { KEYS as PR_KEYS, PROBES, FINAL, WIPED, CLUSTER } from "../src/viz/net/hashtProbing.ts";
import { KEYS as RS_KEYS, NEW, THRESH, MOVES } from "../src/viz/net/hashtResize.ts";
import { events as stackEvents } from "../src/viz/net/stqStack.ts";
import { events as queueEvents } from "../src/viz/net/stqCircular.ts";
import { simulate as driftSim } from "../src/viz/net/stqDrift.ts";
import { trace as bracketTrace } from "../src/viz/net/stqBrackets.ts";
import { simulate as undoSim, OPS as UNDO_OPS } from "../src/viz/net/stqUndo.ts";
import { trace as bfsTrace } from "../src/viz/net/stqBfs.ts";
import { linearFrames } from "../src/viz/search/linearFrames.ts";
import { MISS } from "../src/viz/net/srchLinear.ts";
import { probes } from "../src/viz/net/srchBinary.ts";
import { bound, BA, BT } from "../src/viz/net/srchBounds.ts";
import { events as srchBfsEvents } from "../src/viz/net/srchBfs.ts";
import { events as srchDfsEvents } from "../src/viz/net/srchDfs.ts";
import { ADDR, VPN, OFFSET, PFN, PADDR } from "../src/viz/net/vmpgTranslation.ts";
import { BITS, TABLE_BYTES, WALK } from "../src/viz/net/vmpgMultilevel.ts";
import { step, GROUPS } from "../src/viz/net/vmpgLru.ts";
import { PROCS, KILL_ORDER } from "../src/viz/net/vmpgLmkd.ts";
import { fifoFaults, optFaults, REFS } from "../src/viz/vm/lruFrames.ts";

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

{
  const { authenticatorSim } = await import("../src/viz/net/authAuthenticator.ts");
  const { rotationSim } = await import("../src/viz/net/authRefreshRotation.ts");
  const a = authenticatorSim(3);
  assert.equal(a.refreshCalls, 1);
  assert.deepEqual(a.retried, ["T2", "T2", "T2"]);
  const r = rotationSim();
  assert.deepEqual([r[1].r1, r[1].r2], ["used", "valid"]);
  assert.deepEqual([r[2].r1, r[2].r2], ["revoked", "revoked"]);
}

{
  const { CELLS, changePaths } = await import("../src/viz/net/ek1Mutability.ts");
  const { AFTER_FIRST, AFTER_SECOND, consume } = await import("../src/viz/net/ek1SequenceCapture.ts");
  assert.deepEqual(CELLS.map(changePaths), [0, 1, 1, 2]);
  assert.equal(AFTER_FIRST, 4);
  assert.equal(AFTER_SECOND, 8);
  assert.deepEqual(consume(0).result, [2, 4]);
}

{
  const { READ_UNITS } = await import("../src/viz/net/dbOrderModel.ts");
  const { RF, quorum, overlaps } = await import("../src/viz/net/dbQuorum.ts");
  const { ORDERS, updates } = await import("../src/viz/net/dbDenorm.ts");
  assert.deepEqual({ ...READ_UNITS }, { relational: 3, mongo: 1, dynamo: 1 });
  assert.equal(quorum(RF), 2);
  assert.ok(overlaps(2, 2, RF));
  assert.ok(!overlaps(1, 1, RF));
  assert.deepEqual({ ...updates }, { normalized: 1, embedded: ORDERS });
  assert.equal(ORDERS, 3);
}
{
  const j = await import("../src/viz/net/authJwtAnatomy.ts");
  const { accepts, TOKENS } = await import("../src/viz/net/authAlgConfusion.ts");
  const k = await import("../src/viz/net/authKeystore.ts");
  assert.ok(j.signingInput(j.HEADER, j.PAYLOAD).startsWith("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."));
  assert.equal(j.unb64url(j.b64url(JSON.stringify(j.PAYLOAD))), JSON.stringify(j.PAYLOAD));
  assert.ok(!/[+/=]/.test(j.signingInput(j.HEADER, j.PAYLOAD)));
  assert.notEqual(j.signingInput(j.HEADER, j.PAYLOAD), j.signingInput(j.HEADER, j.TAMPERED));
  const t = [TOKENS.none, TOKENS.hs, TOKENS.ok];
  assert.deepEqual(t.map((x) => accepts("header", x)), [true, true, true]);
  assert.deepEqual(t.map((x) => accepts("pinned", x)), [false, false, true]);
  assert.equal(k.blobLen(k.TOKEN_LEN), 68);
}

{
  const { firstFailure } = await import("../src/viz/net/ek1PlatformType.ts");
  const { GUARDS, fails } = await import("../src/viz/net/ek1RequireCheck.ts");
  const { ROWS, closed } = await import("../src/viz/net/ek1UseClose.ts");
  assert.deepEqual(firstFailure("platform"), { stage: 3, kind: "runtime" });
  assert.deepEqual(firstFailure("nullable"), { stage: 3, kind: "compile" });
  assert.deepEqual(GUARDS.map((g) => g.ex), ["IllegalArgumentException", "IllegalStateException", "AssertionError"]);
  assert.deepEqual(GUARDS.map((g) => fails(g, false)), [true, true, false]);
  assert.deepEqual(GUARDS.map((g) => fails(g, true)), [true, true, true]);
  assert.deepEqual(ROWS.map((r) => [closed(r, false), closed(r, true)]), [[true, true], [true, true], [true, false]]);
}

{
  const { load, REQ_CUSTOMER, REQ_DATE, touched } = await import("../src/viz/net/dbScale.ts");
  assert.deepEqual(load(REQ_CUSTOMER), [4, 4, 4]);
  assert.equal(Math.max(...load(REQ_DATE)), 12);
  assert.equal(load(REQ_DATE).filter((c) => c === 0).length, 2);
  assert.equal(touched(true), 1);
  assert.equal(touched(false), 3);
  const { readDuringPartition, ackSteps } = await import("../src/viz/net/dbCap.ts");
  assert.deepEqual(readDuringPartition("CP"), { ok: false, value: null });
  assert.deepEqual(readDuringPartition("AP"), { ok: true, value: "v1" });
  assert.equal(ackSteps(true).length, 4);
  assert.equal(ackSteps(false).length, 3);
  const { V1, V2, TYPO, shapes, addColumn, validate } = await import("../src/viz/net/dbSchema.ts");
  assert.equal(shapes(V1), 1);
  assert.equal(shapes([...V1, V2]), 2);
  assert.equal(shapes([...V1, V2, TYPO]), 3);
  assert.ok(addColumn(V1, "coupon").every((r) => r.coupon === "NULL"));
  assert.equal(validate(TYPO, "error"), "reject");
  assert.equal(validate(TYPO, "warn"), "warn");
  assert.equal(validate(V2, "error"), "ok");
}

{
  const log = await import("../src/viz/net/kafkaLog.ts");
  const grp = await import("../src/viz/net/kafkaGroup.ts");
  const isr = await import("../src/viz/net/kafkaIsr.ts");
  assert.equal(log.base.length, 3);
  assert.equal(grp.idleConsumers(5, grp.PARTITIONS), 2);
  assert.equal(grp.idleConsumers(2, grp.PARTITIONS), 0);
  assert.equal(isr.RF, 3);
  assert.ok(isr.writable(2));
  assert.ok(!isr.writable(1));
}

{
  const { GOOD, BAD, rebuilt } = await import("../src/viz/net/dockerBuild.ts");
  assert.deepEqual(rebuilt(BAD, 1), [false, true, true, true]);
  assert.deepEqual(rebuilt(GOOD, 3), [false, false, false, true, true]);
  assert.deepEqual(rebuilt(GOOD, 1), [false, true, true, true, true]);
}

{
  const { DESIRED, diff } = await import("../src/viz/net/k8sReconcile.ts");
  const { STEPS, withinLimits, REPLICAS } = await import("../src/viz/net/k8sRollout.ts");
  const { startupBudget } = await import("../src/viz/net/k8sProbes.ts");
  const { desired, TARGET } = await import("../src/viz/net/k8sHpa.ts");
  assert.equal(diff(DESIRED, 2), 1);
  assert.equal(diff(DESIRED, 4), -1);
  assert.ok(STEPS.every(withinLimits));
  assert.deepEqual([STEPS[0].v1, STEPS.at(-1)!.v2], [REPLICAS, REPLICAS]);
  assert.equal(startupBudget(), 150);
  assert.equal(TARGET, 70);
  assert.equal(desired(2, 105), 3);
  assert.equal(desired(3, 70), 3);
  assert.equal(desired(3, 35), 2);
  assert.equal(desired(2, 10), 2);
}

{
  const a = await import("../src/viz/net/jenkinsArchitecture.ts");
  const p = await import("../src/viz/net/jenkinsPipeline.ts");
  const r = await import("../src/viz/net/jenkinsRelease.ts");
  const pl = await import("../src/viz/net/jenkinsPlugins.ts");
  const k = await import("../src/viz/net/jenkinsK8sAgent.ts");
  const l = await import("../src/viz/net/jenkinsLibrary.ts");
  assert.equal(a.BUILT_IN_EXECUTORS, 0);
  assert.deepEqual(a.AGENTS.map((x) => x.executors), [2, 1, 1]);
  assert.equal(p.POST.length, 6);
  assert.equal(p.POST[p.POST.length - 1], "cleanup");
  assert.equal(r.LTS_WEEKS, 12);
  assert.deepEqual(r.PATCHES.map((x) => x.v), ["2.580.1", "2.580.2"]);
  const end = r.JAVA.map((j) => r.X(j.end[0], j.end[1]));
  assert.ok(end[0] < end[1] && end[1] < end[2]);
  assert.deepEqual(r.JAVA.map((j) => j.end.join("-")), ["2026-3", "2027-9", "2029-9"]);
  assert.equal(pl.CHAIN.length, 5);
  assert.deepEqual([...k.POD], ["jnlp", "builder"]);
  assert.equal(k.FIXED_AGENTS, 3);
  assert.deepEqual(l.LIB_DIRS.map((d) => d.dir), ["vars/", "src/", "resources/"]);
  assert.deepEqual(l.BRANCHES.filter((b) => b.jenkinsfile).length, 2);
}

{
  const { LEVELS, MG_DEPTH } = await import("../src/viz/net/cloudHierarchy.ts");
  const { SUD_SERIES, sudApplies } = await import("../src/viz/net/cloudPricing.ts");
  const { CREDITS, FREE_E2_REGIONS, e2Free } = await import("../src/viz/net/cloudFreeTier.ts");
  assert.deepEqual([LEVELS.aws.length, LEVELS.azure.length, LEVELS.gcp.length], [3, 5, 3]);
  assert.equal(MG_DEPTH, 6);
  assert.deepEqual(SUD_SERIES, ["N1", "N2", "N2D", "C2", "M1", "M2"]);
  assert.ok(sudApplies("N2"));
  assert.ok(!sudApplies("E2"));
  assert.deepEqual({ ...CREDITS }, { aws: 200, azure: 200, gcp: 300 });
  assert.equal(FREE_E2_REGIONS.length, 3);
  assert.ok(e2Free("us-central1"));
  assert.ok(!e2Free("asia-northeast3"));
}
// 수치·상태를 주장하는 viz 없음: assert 추가 불필요
// 수치 주장 viz 없음: assert 블록 불필요
{
  const { BYTES, ratio } = await import("../src/viz/net/xjStructure.ts");
  assert.equal(ratio(BYTES.minified.xmlEl, BYTES.minified.json), 1.77);
  assert.equal(ratio(BYTES.minified.xmlAttr, BYTES.minified.json), 1.23);
  assert.ok(BYTES.indented.xmlAttr < BYTES.indented.json);
  assert.ok(BYTES.gzip.json < BYTES.gzip.xmlAttr && BYTES.gzip.xmlAttr < BYTES.gzip.xmlEl);
}
{
  const apis = await Promise.all(
    ["apisStyleCalls", "apisWebhookVerify", "apisStickySession", "apisTlsHa", "apisGraphqlOps"].map(
      (n) => import(`../src/viz/net/${n}.ts`)
    )
  );
  assert.deepEqual(apis.map((m) => m.viz.scenes().length), [6, 7, 5, 6, 5]);
  assert.ok(apis.every((m) => m.viz.scenes().every((s: { caption: string }) => s.caption.length > 0)));
}
{
  const b = await import("../src/viz/net/honoBenchmark.ts");
  assert.ok(b.FASTIFY.get > b.EXPRESS.get && b.FASTIFY.post > b.EXPRESS.post);
  assert.ok(b.ELYSIA_BUN > b.HONO_BUN);
  assert.equal(b.barW(b.FASTIFY.get, b.FASTIFY.get), 360);
  assert.ok(b.barW(b.EXPRESS.get, b.FASTIFY.get) < 360);
  const v = await import("../src/viz/net/honoVersions.ts");
  assert.deepEqual({ ...v.LATEST }, { Hono: "4.13.17", Express: "5.3.0", Fastify: "5.12.8", Elysia: "2.0.0-rc.4", NestJS: "12.4.0" });
}
{
  const { SOURCE, times10 } = await import("../src/viz/net/wfMonoFlux.ts");
  const { mvcThreads } = await import("../src/viz/net/wfChoice.ts");
  assert.deepEqual(times10(SOURCE), [10, 20, 30]);
  assert.equal(mvcThreads(0), 1);
  assert.equal(mvcThreads(1), 8);
  assert.ok(mvcThreads(0.6) > mvcThreads(0.2));
}
{
  const { readFileSync } = await import("node:fs");
  const md = readFileSync(new URL("../src/content/posts/ddd-basics.md", import.meta.url), "utf8");
  const kt = [...md.matchAll(/```kotlin\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
  const cm = await import("../src/viz/net/dddContextMap.ts");
  const rel = await import("../src/viz/net/dddRelations.ts");
  const vo = await import("../src/viz/net/dddValueObject.ts");
  const flow = await import("../src/viz/net/dddOrderFlow.ts");
  assert.deepEqual(
    cm.MEANINGS.map((x) => x[1]),
    ["주문한 사람", "결제 수단의 소유자", "수령인"]
  );
  assert.deepEqual(cm.LINKS, rel.EXAMPLE_LINKS);
  for (const p of [
    "Partnership",
    "Shared Kernel",
    "Customer/Supplier",
    "Conformist",
    "Anticorruption Layer",
    "Open-host Service",
    "Published Language",
    "Separate Ways",
    "Big Ball of Mud",
  ])
    assert.ok(
      md.includes(p) && rel.viz.scenes().some((s) => s.svg.includes(p)),
      p
    );
  assert.ok(vo.valid(0, "KRW"));
  assert.ok(!vo.valid(-1, "KRW"));
  assert.ok(!vo.valid(100, "KR"));
  assert.deepEqual(
    vo.GUARDS.map((g) => g.site),
    ["init", "init", "plus", "plus"]
  );
  assert.ok(kt.includes("require(currency == other.currency)"));
  const svc = kt.slice(kt.indexOf("class ConfirmOrderService"));
  const at = ["findById(", "order.confirm()", "orders.save(", "pullEvents()"].map(
    (k) => svc.indexOf(k)
  );
  assert.ok(at.every((v, i) => v > (at[i - 1] ?? -1)));
  assert.deepEqual(
    flow.STEPS.map((s) => s.split("(")[0].split(".").pop()),
    ["findById", "confirm", "save", "pullEvents"]
  );
}
{
  const { RINGS } = await import("../src/viz/net/archDependencyRule.ts");
  assert.deepEqual(
    RINGS.map(([n]) => n),
    ["Entities", "Use Cases", "Interface Adapters", "Frameworks and Drivers"]
  );
  const { QTY, UNIT } = await import("../src/viz/net/archTestFake.ts");
  assert.equal(QTY * UNIT, 1000);
}
{
  const { rebuilt } = await import("../src/viz/net/smonoAffected.ts");
  const { owners } = await import("../src/viz/net/smonoCodeowners.ts");
  assert.deepEqual(rebuilt("domain-core").sort(), ["batch-worker", "domain-core", "order-api"]);
  assert.deepEqual(rebuilt("common-web").sort(), ["common-web", "order-api"]);
  assert.equal(owners("libs/domain-core/Order.kt"), "@example-org/order-team @example-org/platform");
  assert.equal(owners("apps/admin-api/Main.kt"), "@example-org/platform");
}
{
  const { edits, affected } = await import("../src/viz/net/ek2Knowledge.ts");
  const { vetoable, lazyRuns } = await import("../src/viz/net/ek2Delegation.ts");
  const { assignable } = await import("../src/viz/net/ek2Variance.ts");
  const { fixes } = await import("../src/viz/net/ek2Wrapper.ts");
  const { bump } = await import("../src/viz/net/ek2Semver.ts");
  assert.deepEqual([edits(false), edits(true)], [4, 1]);
  assert.deepEqual(affected(true), ["아이디 입력", "제목 입력"]);
  assert.deepEqual(affected(false), ["아이디 입력"]);
  assert.equal(vetoable(5, [7, 12]), 7);
  assert.deepEqual([lazyRuns(1), lazyRuns(2)], [1, 1]);
  assert.equal(assignable("out", "Dog", "Animal"), true);
  assert.equal(assignable("out", "Animal", "Dog"), false);
  assert.equal(assignable("in", "Animal", "Dog"), true);
  assert.equal(assignable("inv", "Dog", "Animal"), false);
  assert.deepEqual([fixes(true), fixes(false)], [1, 4]);
  assert.deepEqual(bump([1, 4, 2], "minor"), [1, 5, 0]);
  assert.deepEqual(bump([1, 5, 0], "patch"), [1, 5, 1]);
  assert.deepEqual(bump([1, 5, 1], "major"), [2, 0, 0]);
}
{
  const { MONEY } = await import("../src/viz/net/ek3FactoryReturn.ts");
  const { addTo } = await import("../src/viz/net/ek3DslReceiver.ts");
  const { BASE, HAS, NEED } = await import("../src/viz/net/ek3Inheritance.ts");
  const { bucket } = await import("../src/viz/net/ek3HashBucket.ts");
  const { pick } = await import("../src/viz/net/ek3ExtDispatch.ts");
  assert.equal(MONEY.of(5), 500);
  assert.equal(MONEY.fromCents(5), 5);
  assert.equal(addTo(3, 4), 7);
  assert.deepEqual(NEED.map((i) => BASE[i]), ["권한", "분석"]);
  assert.deepEqual(HAS.map((h) => h.map((i) => BASE[i])), [["권한"], ["분석"]]);
  assert.equal(bucket(2), 2);
  assert.notEqual(bucket(3), bucket(2));
  assert.equal(pick("member", "A", "B"), "B");
  assert.equal(pick("extension", "A", "B"), "A");
}

{
  const { sizes, footers, OBJ, PER_BOXED  } = await import("../src/viz/net/ek4Boxing.ts");
  const { normalCost, inlineCost, CALLS  } = await import("../src/viz/net/ek4InlineCost.ts");
  const { opsCount, untouched  } = await import("../src/viz/net/ek4SeqVsIter.ts");
  const { costs, RESULT  } = await import("../src/viz/net/ek4MergeOps.ts");
  const { copiedBy, N: EK4_N  } = await import("../src/viz/net/ek4MutableCopy.ts");

{
  assert.equal(OBJ, 16);
  assert.equal(PER_BOXED, 20);
  assert.deepEqual(sizes(4), { prim: 16, boxed: 80 });
  assert.deepEqual(footers(), {
    plain: "4B",
    boxed: "4B + 16B = 20B",
    intArray: "4 × 4B = 16B",
    boxedArray: "4 × (4B + 16B) = 80B",
  });
}

{
  assert.deepEqual(normalCost(CALLS), { objects: 3, jumps: 12 });
  assert.deepEqual(inlineCost(CALLS), { objects: 0, jumps: 0, copies: 3 });
}

{
  assert.equal(opsCount("iter"), 12);
  assert.equal(opsCount("seq"), 6);
  assert.equal(untouched(), 3);
}

{
  assert.deepEqual(costs(), { two: { passes: 2, temps: 1 }, one: { passes: 1, temps: 0 } });
  assert.deepEqual(RESULT, [1, 3]);
}

{
  assert.equal(copiedBy(EK4_N), 10);
}
}

{
  const { totals  } = await import("../src/viz/net/kcpsNoBlock.ts");
  const { OUTPUT  } = await import("../src/viz/net/kcpsResume.ts");
  const { STEPS  } = await import("../src/viz/net/kcpsStateMachine.ts");
  const { POOLS  } = await import("../src/viz/net/kcpsDispatcher.ts");
  const { stopsAt, CANCEL_X, TICKS  } = await import("../src/viz/net/kcpsStructured.ts");

{
  assert.deepEqual(totals(4), { sleep: 400, delay: 100 });
  assert.deepEqual(OUTPUT, ["main continues", "after first resume", "result = AB"]);
  assert.deepEqual(STEPS.map((s) => s.label), [0, 1, 2]);
  assert.deepEqual(STEPS.map((s) => s.suspends), ["fetchA", "fetchB", null]);
  assert.deepEqual(POOLS, ["Default", "IO", "Main"]);
  assert.equal(stopsAt(CANCEL_X), 310);
  assert.equal(stopsAt(TICKS[TICKS.length - 1] + 1), null);
}
}

{


{
  const { MEMBERS } = await import("../src/viz/net/kdcMembers.ts");
  assert.equal(MEMBERS.length, 5);
}

{
  const { user, equalsUser, copyUser } = await import("../src/viz/net/kdcEqualsCopy.ts");
  const a = user("Kim", 30, "A");
  assert.ok(equalsUser(a, user("Kim", 30, "B")));
  assert.equal(copyUser(a).memo, "");
}

{
  const { sim } = await import("../src/viz/net/kdcShallowCopy.ts");
  const r = sim();
  assert.equal(r.sharedAfterCopy, true);
  assert.deepEqual(r.t1Members, ["a", "b"]);
  assert.deepEqual(r.fixedMembers, ["a", "b", "c"]);
  assert.equal(r.sharedAfterFix, false);
}

{
  const { sim } = await import("../src/viz/net/kdcHashVar.ts");
  const r = sim();
  assert.equal(r.foundAfterMutate, false);
  assert.equal(r.foundAfterCopy, true);
}

{
  const { destructure } = await import("../src/viz/net/kdcDestructure.ts");
  const v = { x: 3, y: 4 };
  assert.deepEqual(destructure(["x", "y"], v), [3, 4]);
  assert.deepEqual(destructure(["y", "x"], v), [4, 3]);
}

{
  const { viz } = await import("../src/viz/net/kdcHashVar.ts");
  const sc = viz.scenes();
  assert.ok(sc[2].svg.includes(">false<"));
  assert.ok(sc[4].svg.includes(">true<"));
}

{
  const { viz } = await import("../src/viz/net/kdcDestructure.ts");
  assert.ok(viz.scenes()[2].svg.includes("x = 4"));
}
}

{

{
  const { simulate } = await import("../src/viz/net/kflowBackpressure.ts");
  const total = (m: "default" | "buffer" | "conflate" | "latest") => simulate(m).total;
  assert.deepEqual(["default", "buffer", "conflate", "latest"].map(m => total(m as "default")), [1200, 1000, 700, 600]);
  assert.deepEqual(simulate("default").output, [1, 2, 3]);
  assert.deepEqual(simulate("buffer").output, [1, 2, 3]);
  assert.deepEqual(simulate("conflate").output, [1, 3]);
  assert.deepEqual(simulate("latest").output, [3]);
}

{
  const { SETS, GETS } = await import("../src/viz/net/kflowStateFlow.ts");
  assert.deepEqual(GETS.map(g => g.v), [0, 3]);
  assert.deepEqual(SETS.map(s => s.v), [1, 2, 3]);
}

{
  const { startCount } = await import("../src/viz/net/kflowWhileSubscribed.ts");
  assert.equal(startCount([]), 1);
  assert.equal(startCount([100]), 1);
  assert.equal(startCount([100, 300]), 2);
}

{
  const { RESULT } = await import("../src/viz/net/kflowOperators.ts");
  assert.deepEqual(RESULT, [20, 40, 60]);
}
}

{
  const { CASES: VCASES, assignable  } = await import("../src/viz/net/kgenVariance.ts");
  const { CASES: ICASES, wildcard  } = await import("../src/viz/net/kgenInterop.ts");
  const { ITEMS, PASS  } = await import("../src/viz/net/kgenReified.ts");

{
  assert.deepEqual(VCASES.map((c) => c.ok), [true, true, false]);
  assert.equal(assignable("in", "Cat", "Animal"), false);
  assert.deepEqual(ICASES.map((c) => c.to), ["List<? extends Number>", "Consumer<? super Number>", "List<Number>", "List<String>"]);
  assert.ok(ICASES.every((c) => c.wild === c.to.includes("?")));
  assert.equal(wildcard("inv", "param", false), "");
  assert.deepEqual(ITEMS.filter((_, i) => PASS[i]), [1, 2]);
}
}

{
  const { greet } = await import("../src/viz/net/knmiSelf.ts");
  assert.equal(greet("inherit"), "hi derived");
  assert.equal(greet("delegate"), "hi base");
}

{
  const { frogMove } = await import("../src/viz/net/knmiSuper.ts");
  assert.deepEqual(frogMove(), ["walk", "swim"]);
}

{
  const { SUBTYPES } = await import("../src/viz/net/ksealedClosed.ts");
  assert.deepEqual(SUBTYPES, ["Loading", "Success", "Error"]);
}

{
  const { GL, KINDS, EXPR_KINDS } = await import("../src/viz/net/ksealedStmt.ts");
  assert.deepEqual(
    GL.map((g, i) => [g, KINDS[i]]),
    [
      ["1.6 이전", "통과"],
      ["1.6", "경고"],
      ["1.7 이상", "오류"],
    ]
  );
  assert.deepEqual(EXPR_KINDS, ["오류", "오류", "오류"]);
}

{
  const { GROUPS, FEATURED } = await import("../src/viz/net/kdpGofMap.ts");
  assert.deepEqual(GROUPS.map(g => g.items.length), [5, 7, 11]);
  const all = GROUPS.flatMap(g => g.items);
  assert.equal(new Set(all).size, 23);
  assert.ok(FEATURED.every(n => all.includes(n)));
}

{
  const { sim, viz } = await import("../src/viz/net/kdpBuilder.ts");
  assert.deepEqual(sim(), { copied: 1, shared: 2 });
  const blue = (s: string) => (s.match(/class="bluebox"/g) ?? []).length;
  const scenes = viz.scenes();
  assert.equal(blue(scenes[3].svg), 2);
  assert.equal(blue(scenes[4].svg), 3);
}

{
  const { countReads, fileCalls, viz } = await import("../src/viz/net/kdpDecorator.ts");
  assert.equal(countReads([65, 66, -1]), 2);
  assert.deepEqual(fileCalls(2, 3, 2), [1, 0, 1]);
  assert.deepEqual(fileCalls(4, 5, 2), [1, 0, 1, 0, 1]);
  const fileLit = /height="100" rx="10" class="cmp"/;
  const scenes = viz.scenes();
  assert.ok(scenes[0].steps!.some(s => fileLit.test(s)));
  assert.ok(scenes[2].steps!.every(s => !fileLit.test(s)));
  assert.ok(scenes[3].steps!.some(s => fileLit.test(s)));
  assert.ok(scenes[1].svg.includes("bytesRead 1"));
  assert.ok(scenes[3].svg.includes("bytesRead 2"));
}

{
  const { innerSendLandsOn, viz } = await import("../src/viz/net/kdpDelegation.ts");
  assert.equal(innerSendLandsOn("del"), "inner");
  assert.equal(innerSendLandsOn("inh"), "override");
  const scenes = viz.scenes();
  assert.ok(scenes[2].svg.includes("!! msg"));
  assert.ok(!scenes[2].svg.includes("[app]"));
  assert.ok(scenes[3].svg.includes("[app] !! msg"));
}

{
  const { adapt, fitsLogger, viz } = await import("../src/viz/net/kdpAdapter.ts");
  assert.equal(adapt("hi"), "[LOG] hi");
  assert.equal(fitsLogger("LegacyPrinter"), false);
  assert.equal(fitsLogger("PrinterLogger"), true);
  const scenes = viz.scenes();
  assert.ok(scenes[1].svg.includes("[LOG] hi"));
  assert.ok(scenes[2].svg.includes("Logger 가 아님"));
  assert.ok(!scenes[3].svg.includes("Logger 가 아님"));
}

{
  const { POOL, TASKS, SLEEP_SEC, STATES } = await import("../src/viz/net/jvtSleepTasks.ts");
  assert.equal(Math.ceil(TASKS / POOL) * SLEEP_SEC, 3);
  assert.equal(Object.keys(STATES.virtual).length, TASKS);
  assert.ok(Object.values(STATES.virtual).every(v => v.st === "end"));
  assert.ok(Object.values(STATES.pool).every(v => v.st === "io" && v.endAt === 1));
}
{
  const { CAR, STATES } = await import("../src/viz/net/jvtMount.ts");
  assert.deepEqual(STATES[3].V1.at, CAR[1]);
  assert.equal(STATES[3].V1.st, "run");
}
{
  const { STATES, DONE } = await import("../src/viz/net/jvtPinning.ts");
  const n = (l: Record<string, { st: string }>, st: string) => Object.values(l).filter(v => v.st === st).length;
  assert.equal(n(STATES.left.s5, "end"), DONE.left[4]);
  assert.equal(n(STATES.right.s3, "end") + n(STATES.right.s5, "end"), DONE.right[4]);
}
{
  const { STATES } = await import("../src/viz/net/jvtMapping.ts");
  assert.equal(Object.keys(STATES[0]).length, 6);
  STATES.forEach(s => assert.equal(Object.values(s).filter(v => v.st === "run").length, 2));
}

{
  const { tagAt, chipTag } = await import("../src/viz/net/dnullPromotion.ts");
  assert.deepEqual(
    [tagAt(200, 470), tagAt(300, 470), tagAt(500, 470), tagAt(600, null)],
    ["String?", "String", "String?", "String"]
  );
  assert.equal(chipTag("null", 300, 470), "String?");
  assert.equal(chipTag("dart", 300, 470), "String");
}

{
  const { promotable } = await import("../src/viz/net/dnullField.ts");
  assert.deepEqual(
    [promotable(true, true), promotable(false, true), promotable(true, false)],
    [true, false, false]
  );
}

{
  const { isNullSafe } = await import("../src/viz/net/dnullMigration.ts");
  assert.deepEqual([11, 12].map(isNullSafe), [false, true]);
}

{
  const { acceptsNull } = await import("../src/viz/net/dnullHierarchy.ts");
  assert.deepEqual(
    ["Object", "Object?", "String?", "Null"].map(acceptsNull),
    [false, true, true, true]
  );
}

{
  const { clearsStore } = await import("../src/viz/net/aacvmStore.ts");
  assert.equal(clearsStore("ON_DESTROY", false), true);
  assert.equal(clearsStore("ON_DESTROY", true), false);
  assert.equal(clearsStore("ON_STOP", false), false);
}

{
  const { SURVIVES } = await import("../src/viz/net/aacvmLifespan.ts");
  assert.deepEqual(SURVIVES["재컴포지션"], [true, true, true, true]);
  assert.deepEqual(SURVIVES["컴포지션 이탈"], [false, false, false, true]);
  assert.deepEqual(SURVIVES["구성 변경"], [false, true, true, true]);
  assert.deepEqual(SURVIVES["프로세스 종료"], [false, false, true, false]);
}

{
  const { survivors } = await import("../src/viz/net/aacvmOwner.ts");
  assert.deepEqual(survivors([]), [true, true, true, true]);
  assert.deepEqual(survivors([3]), [true, true, true, false]);
  assert.deepEqual(survivors([3, 1]), [true, false, true, false]);
  assert.deepEqual(survivors([0]), [false, false, false, false]);
}

{
  assert.deepEqual(CHAIN, ["UI", "ViewModel", "UseCase", "Repository", "DataSource"]);
  assert.deepEqual(R, [35, 70, 105, 140]);
  assert.equal(NAMES.length, 4);
  assert.deepEqual(MAP.map((m) => m.ring), [3, 2, 1, 2, 3]);
}

{
  assert.deepEqual(crossing(GOOGLE_LAYER), ["domain>data"]);
  assert.deepEqual(crossing(CLEAN_LAYER), ["data>domain"]);
}

{
  assert.deepEqual(MAPPINGS, [0, 2]);
  assert.equal(MODELS[1].length - 1, MAPPINGS[1]);
  assert.ok(REACH[0].includes(1));
  assert.ok(!REACH[1].includes(1));
}

{
  assert.deepEqual([REACHES.doc.android, REACHES.pure.android], [true, false]);
  assert.ok(REACHES.doc.kotlinx && REACHES.pure.kotlinx);
}

{
  const { donutCounts, FINAL } = await import("../src/viz/net/crsDonut.ts");
  assert.deepEqual(donutCounts(), [
    { ran: 2, skipped: 2, notCalled: 0 },
    { ran: 1, skipped: 0, notCalled: 3 },
  ]);
  assert.equal(FINAL.length, 2);
}

{
  const { skipped } = await import("../src/viz/net/crsPhases.ts");
  assert.deepEqual([0, 1, 2].map(skipped), [0, 1, 2]);
}

{
  const { outcome, compares } = await import("../src/viz/net/crsPassInstance.ts");
  assert.deepEqual([outcome("ref", 1, 1), outcome("ref", 1, 2), outcome("deep", 1, 2)], ["skip", "run", "skip"]);
  assert.deepEqual([compares("ref"), compares("deep")], [1, 3]);
}

{
  const { decide, pick } = await import("../src/viz/net/crsModuleBoundary.ts");
  assert.deepEqual([decide(true), decide(false)], ["runtime", "unstable"]);
  assert.deepEqual([pick(true), pick(false)], ["equals", "==="]);
}

{
  const { cartRun } = await import("../src/viz/net/crsContract.ts");
  assert.deepEqual(cartRun(), { skipped: true, data: 2, ui: 1 });
}

{
  const { stateOwner } = await import("../src/viz/net/rvlcKey.ts");
  const before = ["A", "B", "C"];
  const after = ["X", "A", "B", "C"];
  assert.equal(stateOwner(false, before, after, "B"), "A");
  assert.equal(stateOwner(true, before, after, "B"), "B");
}

{
  const { collides } = await import("../src/viz/net/sduiKey.ts");
  assert.equal(collides(["t1", "c1"]), false);
  assert.equal(collides(["t1", "c1", "", ""]), true);
  assert.equal(collides(["t1", "t1"]), true);
}

{
  assert.deepEqual(
    VERSIONS.map((v) => [v.v, v.api]),
    [["6.0", 23], ["8.0", 26], ["12", 31], ["13", 33], ["14", 34], ["15", 35]]
  );
  for (const v of [s2Limits, s2Doze, s2Bg, s2Exact, s2Work, s2Choice]) {
    const scenes = v.scenes();
    assert.ok(scenes.length >= 4 && scenes.length <= 7);
    for (const s of scenes) {
      assert.equal(s.steps?.[s.steps.length - 1], s.svg);
      assert.ok(!s.svg.includes("NaN"));
    }
  }
  assert.ok(s2Doze.scenes()[4].svg.includes("앱당 9분"));
  assert.ok(s2Bg.scenes()[2].svg.includes("5초"));
  assert.ok(s2Limits.scenes()[5].svg.includes("타입마다 6시간"));
  assert.deepEqual(TASKS.map((t) => BUCKETS[t.to].name), ["코루틴", "AlarmManager", "포그라운드 서비스", "WorkManager"]);
}

{
  const { SAR } = await import("../src/viz/net/bioidStrength.ts");
  assert.deepEqual([SAR.class3, SAR.class2], [7, 20]);
}

{
  const { USABLE_AFTER_NEW_FINGERPRINT: u } = await import("../src/viz/net/bioidIosFlags.ts");
  assert.deepEqual([u[".biometryCurrentSet"], u[".biometryAny"]], [false, true]);
}

{
  const { RUNS, viz } = await import("../src/viz/net/duiWeb.ts");
  assert.deepEqual(RUNS, [2, 1, 0]);
  const last = viz.scenes().at(-1)!.caption;
  assert.match(last, /React 2개, Vue 1개, Svelte 와 SolidJS 는 0개/);
}

{
  const imp = await import("../src/viz/net/rnfcImpeller.ts");
  const bridge = await import("../src/viz/net/rnfcBridge.ts");
  assert.equal(imp.costs(true)[imp.STALL_AT], imp.STALL_COST);
  assert.equal(imp.total(imp.costs(false)), imp.CELLS);
  assert.ok(imp.total(imp.costs(true)) > imp.total(imp.costs(false)));
  assert.equal(imp.ROUTES.find(r => r.from === "API 29 이상")?.to, "Impeller");
  assert.equal(imp.ROUTES.find(r => r.from === "API 29 미만")?.to, "예전 OpenGL 렌더러");
  assert.equal(imp.ROUTES.find(r => r.from === "Vulkan 없는 기기")?.to, "예전 OpenGL 렌더러");
  assert.ok(bridge.replyX(bridge.LEGACY_PATH) > bridge.FRAME_X);
  assert.ok(bridge.replyX(bridge.JSI_PATH) < bridge.FRAME_X);
}

{
  const { depsOf } = await import("../src/viz/net/fsfmPackages.ts");
  assert.deepEqual(depsOf("app").sort(), ["core_data", "core_designsystem", "router", "shared_common"]);
  assert.deepEqual(depsOf("core_domain"), ["shared_common"]);
  assert.deepEqual(depsOf("core_data").sort(), ["core_database", "core_domain", "core_network"]);
  assert.ok(depsOf("feature_search").includes("core_data"));
  assert.ok(!depsOf("feature_root").includes("core_data"));
  assert.deepEqual(depsOf("feature_root").sort(), ["core_domain", "shared_ui"]);
}

{
  const { inDegree } = await import("../src/viz/net/fsfmPackages.ts");
  assert.equal(inDegree("core_domain"), 4);
  assert.equal(inDegree("shared_ui"), 3);
  assert.equal(inDegree("core_data"), 3);
}

{
  const { EDGES } = await import("../src/viz/net/fsfmPackages.ts");
  const { LEVELS } = await import("../src/viz/net/fsfmBuild.ts");
  const lv = (n: string) => LEVELS.findIndex((l) => l.includes(n));
  assert.equal(LEVELS.flat().length, 12);
  for (const e of EDGES)
    if (e.from !== "router" && lv(e.from) >= 0 && lv(e.to) >= 0) assert.ok(lv(e.to) < lv(e.from), e.from + " -> " + e.to);
}

{
  const { DEPS } = await import("../src/viz/net/solidtrDip.ts");
  assert.ok(DEPS.every(([a]) => a !== "dom"));
  assert.ok(!DEPS.some(([a, b]) => a === "impl" && b === "data"));
  assert.ok(DEPS.some(([a, b]) => a === "impl" && b === "dom"));
  assert.ok(DEPS.some(([a, b]) => a === "data" && b === "dom"));
}

{
  const { COLLAB, MUTEX, MUTEX_NAMES, REASONS, DUP_RULES } = await import("../src/viz/net/solidtrSrp.ts");
  assert.equal(Object.values(COLLAB).reduce((a, b) => a + b, 0), 11);
  assert.equal(MUTEX, 6);
  assert.equal(MUTEX_NAMES.length, 6);
  assert.equal(REASONS.length, 3);
  assert.equal(DUP_RULES.length, 3);
}

{
  const { FORMATS, TOUCHES } = await import("../src/viz/net/solidtrOcp.ts");
  assert.equal(FORMATS.length, 6);
  assert.equal(TOUCHES.length, 7);
  assert.ok(TOUCHES.includes("정보 화면 레이블 when"));
}

{
  const { ROWS, FAKES, inContract } = await import("../src/viz/net/solidtrLsp.ts");
  assert.deepEqual(ROWS.map((r) => r.err), ["ISE", "ISE", "FNF", "SEC"]);
  assert.deepEqual(ROWS.map((r) => inContract(r.err)), [true, true, false, false]);
  assert.equal(FAKES, 7);
}

{
  const { NARROW, TOTAL, DEFAULTS, USED, USED_IDX, hasDefault } = await import("../src/viz/net/solidtrIsp.ts");
  assert.deepEqual(NARROW.map((n) => n[1]), [1, 3, 4, 4]);
  assert.equal(TOTAL, 24);
  assert.equal(DEFAULTS, 16);
  assert.equal(TOTAL - DEFAULTS, 8);
  assert.equal(USED.length, 7);
  assert.equal(USED_IDX.length, 7);
  assert.equal(USED_IDX.filter((i) => !hasDefault(i)).length, 1);
}

{
  const pl = await import("../src/viz/net/trcmpPipeline.ts");
  const rc = await import("../src/viz/net/trcmpRecompose.ts");
  const st = await import("../src/viz/net/trcmpStability.ts");
  assert.equal(pl.pageOf(pl.EDGES_SMALL, pl.PIN_X), 1);
  assert.equal(pl.pageOf(pl.EDGES_LARGE, pl.PIN_X), 2);
  assert.equal(pl.EDGES_SMALL.map(e => e.length - 1).join(), "3,2");
  assert.equal(pl.EDGES_LARGE.map(e => e.length - 1).join(), "4,3");
  assert.ok(rc.viz.scenes()[2].svg.includes("composition " + rc.THRESHOLD_HITS + "회"));
  assert.ok(rc.viz.scenes()[2].svg.includes("draw 14회"));
  const ss = st.viz.scenes();
  assert.deepEqual(
    ss.map(s => [s.svg.includes("composition 2회"), s.svg.includes("건너뜀")]),
    [[true, false], [false, true], [true, false], [false, true]]
  );
  for (const m of ["trcmpModules", "trcmpExpectActual", "trcmpPipeline", "trcmpStateFlow", "trcmpRecompose", "trcmpStability"]) {
    const { viz } = await import("../src/viz/net/" + m + ".ts");
    const sc = viz.scenes();
    assert.ok(sc.length >= 4 && sc.length <= 7);
    assert.ok(sc.every((s: { steps?: string[]; svg: string }) => s.steps && s.steps[s.steps.length - 1] === s.svg));
  }
}

{
  const { partOk } = await import("../src/viz/net/dfrzCodegen.ts");
  assert.deepEqual(
    [partOk("person.dart", "person"), partOk("user.dart", "person")],
    [true, false]
  );
}

{
  const { copyWith, equal, sameFields } = await import("../src/viz/net/dfrzCopy.ts");
  const a = { firstName: "Ted", lastName: "Ko", age: 30 };
  const b = copyWith(a, { age: 31 });
  assert.equal(a.age, 30);
  assert.deepEqual(sameFields(a, b), [true, true, false]);
  assert.deepEqual([equal(a, b), equal(a, copyWith(a, {}))], [false, true]);
}

{
  const { setAssistantName } = await import("../src/viz/net/dfrzDeepCopy.ts");
  const co = { name: "C", director: { name: "D", assistant: { name: "A" } } };
  const up = setAssistantName(co, "John");
  assert.equal(up?.director.assistant?.name, "John");
  assert.equal(co.director.assistant.name, "A");
  assert.equal(setAssistantName({ ...co, director: { name: "D", assistant: null } }, "John"), null);
}

{
  const { TYPES, missingArms } = await import("../src/viz/net/dfrzUnion.ts");
  assert.deepEqual(missingArms(TYPES, TYPES), []);
  assert.deepEqual(missingArms([...TYPES, "Empty"], TYPES), ["Empty"]);
}

{
  const { SUBTYPES, missing, viz } = await import("../src/viz/net/dsealCheck.ts");
  assert.deepEqual(SUBTYPES, ["Circle", "Square", "Triangle"]);
  assert.deepEqual(missing(["Circle", "Square", "Triangle"]), []);
  assert.deepEqual(missing(["Circle", "Square"]), ["Triangle"]);
  const s = viz.scenes();
  assert.ok(s[2].svg.includes("컴파일 통과") && !s[2].svg.includes("컴파일 오류"));
  assert.ok(s[3].svg.includes("컴파일 오류") && !s[3].svg.includes("컴파일 통과"));
}

{
  const { unhandled, checking, viz } = await import("../src/viz/net/dsealWildcard.ts");
  const all = ["Circle", "Square", "Triangle", "Pentagon"] as const;
  assert.deepEqual(unhandled([...all], ["Circle", "Square", "_"]), []);
  assert.deepEqual(unhandled([...all], ["Circle", "Square", "Triangle"]), ["Pentagon"]);
  assert.equal(checking(["Circle", "_"]), false);
  const s = viz.scenes();
  assert.ok(s[0].svg.includes("OFF") && s[0].svg.includes("컴파일 통과"));
  assert.ok(s[2].svg.includes("컴파일 오류") && s[2].svg.includes("ON"));
  assert.ok(s[3].svg.includes("컴파일 통과") && s[3].svg.includes("ON"));
}

{
  const { route, uncoveredTypes, CASES, viz } = await import("../src/viz/net/dsealGuard.ts");
  assert.deepEqual(
    [{ kind: "Ok", value: 150 }, { kind: "Ok", value: 50 }, { kind: "Err" }].map((v) => route(v as any, CASES)),
    [0, 1, 2]
  );
  assert.equal(route({ kind: "Ok", value: 50 }, [CASES[0], CASES[2]]), -1);
  assert.deepEqual(uncoveredTypes(CASES), []);
  assert.deepEqual(uncoveredTypes([CASES[0], CASES[2]]), ["Ok"]);
  assert.deepEqual(uncoveredTypes([CASES[1], CASES[2]]), []);
  const s = viz.scenes();
  assert.ok(s[2].svg.includes("컴파일 통과"));
  assert.ok(s[3].svg.includes("컴파일 오류"));
}

{
  const { uncovered, CASES, viz } = await import("../src/viz/net/dsealRecord.ts");
  assert.deepEqual(uncovered(CASES), []);
  assert.deepEqual(uncovered([CASES[0], [CASES[1][0]]]), [["Ok", "Err"]]);
  const s = viz.scenes();
  assert.ok(s[3].svg.includes("4 / 4"));
  assert.ok(s[4].svg.includes("3 / 4") && s[4].svg.includes("컴파일 오류"));
}

{
  const { verdict } = await import("../src/viz/net/dsealModifier.ts");
  assert.equal(verdict("base", "implements", false), "wall");
  assert.equal(verdict("base", "extends", false), "subtype");
  assert.equal(verdict("base", "extends", true), "ok");
  assert.equal(verdict("interface", "extends", false), "wall");
  assert.equal(verdict("interface", "implements", false), "ok");
}

{
  const { MERGES, PB_PER_DAY, CHECKOUTS_PER_DAY, WORKING_COPY_GB } = await import("../src/viz/net/scionGitLoad.ts");
  assert.equal(MERGES.sep / MERGES.dot, 12);
  assert.equal(MERGES.may / MERGES.dot, 1);
  assert.equal(CHECKOUTS_PER_DAY, 25_000_000);
  assert.equal(WORKING_COPY_GB, 25);
  assert.ok(PB_PER_DAY >= 600);
}

{
  const { plan, HAVE, WANT_BLOBS } = await import("../src/viz/net/scionFetch.ts");
  assert.deepEqual(HAVE, ["A", "a1"]);
  const p = plan(HAVE, WANT_BLOBS);
  assert.deepEqual(p.trees, ["root", "B", "C"]);
  assert.deepEqual(p.blobs, ["b1", "c1"]);
}

{
  const { route } = await import("../src/viz/net/scionTiers.ts");
  assert.deepEqual(route(0), [0]);
  assert.deepEqual(route(1), [0, 1]);
  assert.deepEqual(route(3), [0, 1, 2, 3]);
}

{
  const { CHAIN, DERIVED } = await import("../src/viz/net/scionChangeset.ts");
  assert.deepEqual(CHAIN, ["C1", "C2", "C3", "C4"]);
  assert.equal(DERIVED.length, 5);
}

{
  const { FILES, CONE, sparseWritten } = await import("../src/viz/net/scionPartial.ts");
  assert.equal(FILES.length, 12);
  assert.deepEqual(sparseWritten(FILES, CONE), ["feature-a/f1", "feature-a/f2", "feature-a/f3"]);
}

{
  assert.deepEqual([HASH, SLOT], [3105, 1]);
}

{
  assert.deepEqual(CH_KEYS, [12, 5, 20, 13, 7, 28]);
  assert.deepEqual(AFTER[AFTER.length - 1][4], [12, 20, 28]);
  assert.deepEqual(COLLIDED, [false, false, true, true, false, true]);
}

{
  assert.deepEqual(PR_KEYS, [12, 5, 20, 13, 7, 28]);
  assert.deepEqual(PROBES[2], [4, 5, 6]);
  assert.deepEqual(PROBES[5], [4, 5, 6, 7, 0, 1]);
  assert.deepEqual(FINAL, [7, 28, null, null, 12, 5, 20, 13]);
  assert.equal(WIPED[6], null);
  assert.equal(CLUSTER, 6);
}

{
  assert.deepEqual([TREEIFY, MIN_CAP, UNTREEIFY], [8, 64, 6]);
  assert.equal(DEPTH.length - MOVED.length, UNTREEIFY);
  assert.equal(EDGES.length, DEPTH.length - 1);
}

{
  assert.deepEqual([slotOf(ID_A), slotOf(ID_B)], [(1 ^ (1 >>> 16)) & 15, (2 ^ (2 >>> 16)) & 15]);
  assert.deepEqual([FROM, TO], [1, 2]);
}

{
  assert.deepEqual(RS_KEYS, [8, 5, 12, 3]);
  assert.deepEqual(THRESH, [3, 6]);
  assert.equal(NEW.length, 8);
  assert.deepEqual(MOVES.filter((m) => m.key === 8 || m.key === 12).map((m) => m.to), [0, 4]);
}

{
  const { heapify, INPUT } = await import("../src/viz/net/heapqHeapify.ts");
  assert.deepEqual(heapify(INPUT).out, [1, 2, 3, 7, 9, 8, 4]);
  assert.equal(heapify(INPUT).moves.length, 4);
}

{
  const { topK, STREAM, K } = await import("../src/viz/net/heapqTopk.ts");
  const r = topK(STREAM, K);
  assert.deepEqual([...r.heap].sort((a, b) => b - a), [9, 8, 7]);
  assert.deepEqual(r.log.map(l => l.evicted), [null, null, null, 2, 4, 3]);
}

{
  const { TREE, parent, left, right, height } = await import("../src/viz/net/heapqArrayIndex.ts");
  assert.deepEqual([parent(1), left(1), right(1)], [0, 3, 4]);
  assert.equal(height(TREE.length), 2);
}

{
  const { hopsTo, ARRAY_STEPS } = await import("../src/viz/net/llistIndex.ts");
  assert.equal(hopsTo(3), 3);
  assert.equal(ARRAY_STEPS, 1);
}

{
  const { SINGLY_VISITS, DOUBLY_VISITS } = await import("../src/viz/net/llistTypes.ts");
  assert.equal(SINGLY_VISITS, 2);
  assert.equal(DOUBLY_VISITS, 0);
}

{
  const { ORDER, WRONG } = await import("../src/viz/net/llistInsert.ts");
  assert.deepEqual(ORDER, [10, 20, 30, 40]);
  assert.deepEqual(WRONG, [10, 20, 30]);
}

{
  const { HEAD_END, FINAL } = await import("../src/viz/net/llistReverse.ts");
  assert.equal(HEAD_END, 4);
  assert.deepEqual(FINAL, [0, 1, 2, 3]);
}

{
  const { MEET_ROUND, MEET_NODE, ENTRY_NODE, CHIPS } = await import("../src/viz/net/llistCycle.ts");
  assert.equal(MEET_ROUND, 6);
  assert.equal(MEET_NODE, 7);
  assert.equal(ENTRY_NODE, 3);
  assert.deepEqual(CHIPS, { a: 2, b: 4, L: 6 });
  assert.equal((CHIPS.a + CHIPS.b) % CHIPS.L, 0);
}

{
  const { ARRAY_MISSES, LIST_MISSES } = await import("../src/viz/net/llistCache.ts");
  assert.equal(ARRAY_MISSES, 2);
  assert.equal(LIST_MISSES, 8);
}

{
  const { LOOP_STEPS, ITER_STEPS, ITER_LEFT, stepsOf } = await import("../src/viz/net/llistGetLoop.ts");
  assert.equal(stepsOf(3), 3);
  assert.equal(stepsOf(6), 1);
  assert.equal(LOOP_STEPS, 12);
  assert.equal(ITER_STEPS, 7);
  assert.deepEqual(ITER_LEFT, [1, 3]);
}

{
  const ev = stackEvents();
  assert.deepEqual(ev.map((e) => e.kind + e.v), ["push4", "push7", "push2", "pop2", "push9", "pop9", "pop7"]);
  const q = queueEvents();
  assert.equal(q.length, 10);
  assert.deepEqual(q[q.length - 1].head, [2, 2]);
  assert.equal(q[q.length - 1].size, 6);
  const d = driftSim();
  assert.equal(d[2].moves, 6);
  assert.equal(d[5].full, true);
  assert.equal(d[4].tail, 6);
}

{
  assert.equal(bracketTrace("{[()]}").ok, true);
  const bad = bracketTrace("([)]");
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.events[bad.events.length - 1], { kind: "fail", i: 2, ch: ")", top: "[", open: 1 });
  const u = undoSim(UNDO_OPS);
  assert.deepEqual(u[2].after, { undo: ["A", "B", "C"], redo: [] });
  assert.deepEqual(u[4].after, { undo: ["A"], redo: ["C", "B"] });
  assert.deepEqual(u[5].after, { undo: ["A", "D"], redo: [] });
  const b = bfsTrace();
  assert.deepEqual(b.filter((e) => e.kind === "deq").map((e) => e.n), [1, 2, 3, 4]);
  assert.equal(b.filter((e) => e.kind === "enq" && e.n === 4).length, 1);
  assert.equal(b.filter((e) => e.kind === "skip").length, 1);
}

{
  const T = await import("../src/viz/net/treesTerms.ts");
  assert.equal(T.height("A"), 3);
  assert.equal(T.depth("G"), 3);
  assert.deepEqual(["A", "B", "C", "D", "E", "F", "G"].map(T.degree), [2, 2, 1, 0, 1, 0, 0]);
  assert.equal(T.treeDegree(), 2);
}

{
  const { slotOf } = await import("../src/viz/net/treesBstInsert.ts");
  assert.deepEqual(slotOf([8], 3), [8, 0]);
  assert.deepEqual(slotOf([8, 3, 10, 1, 6, 14], 4), [6, 0]);
}

{
  const { neighbors } = await import("../src/viz/net/treesDelete.ts");
  assert.deepEqual(neighbors(3), { pred: 1, succ: 4 });
}

{
  const { visits } = await import("../src/viz/net/treesTraversal.ts");
  assert.deepEqual(visits("pre"), [8, 3, 1, 6, 4, 10, 14]);
  assert.deepEqual(visits("in"), [1, 3, 4, 6, 8, 10, 14]);
  assert.deepEqual(visits("post"), [1, 4, 6, 3, 14, 10, 8]);
}

{
  const T = await import("../src/viz/net/treesDelete.ts");
  const { afterRemove, removed } = T;
  const a = afterRemove(3);
  assert.deepEqual(a.kids[8], [4, 10]);
  assert.deepEqual(a.kids[4], [1, 6]);
  assert.deepEqual(removed(3), [1, 4, 6, 8, 10, 14]);
  assert.deepEqual(afterRemove(10).kids[8], [3, 14]);
  assert.equal(afterRemove(4).kids[6][0], null);
}

{
  const { order } = await import("../src/viz/ds/traversalFrames.ts");
  const { KEYS, buildTree } = await import("../src/viz/ds/bstInsertFrames.ts");
  const { visits } = await import("../src/viz/net/treesTraversal.ts");
  const { levelRun } = await import("../src/viz/net/treesLevel.ts");
  for (const k of ["pre", "in", "post"] as const) assert.deepEqual(visits(k), order(k, buildTree(KEYS), 8));
  assert.deepEqual(levelRun().out, order("level", buildTree(KEYS), 8));
  assert.deepEqual(levelRun().queues[3], [1, 6, 14]);
}

{
  const { heightOf, pathOf, ASC, MID } = await import("../src/viz/net/treesSkew.ts");
  assert.equal(heightOf(ASC), 6);
  assert.equal(heightOf(MID), 2);
  assert.equal(heightOf([]), -1);
  assert.equal(pathOf(ASC, 7).length, 7);
  assert.equal(pathOf(MID, 7).length, 3);
}

{
  const hit = linearFrames();
  assert.equal(hit.length, 9);
  assert.equal(hit.at(-1)!.found, 8);
  const miss = linearFrames(undefined, MISS);
  assert.equal(miss.length, 16);
  assert.ok(miss.every(f => f.found === -1));
}

{
  const P = probes();
  assert.deepEqual(P.map(p => p.mid), [7, 11, 9, 10]);
  assert.deepEqual(P.map(p => p.hi - p.lo + 1), [16, 8, 3, 1]);
  assert.equal(P[3].op, "=");
}

{
  const lo = bound(BA, BT, false).result;
  const up = bound(BA, BT, true).result;
  assert.deepEqual([lo, up], [1, 4]);
  assert.equal(up - lo, BA.filter(x => x === BT).length);
}

{
  const e = srchBfsEvents();
  assert.ok(e[5].rest.includes(7));
  assert.deepEqual(e.map(x => x.cur), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(e.map(x => x.fresh), [[1, 2], [3, 4], [5, 6], [], [7], [], [], []]);
}

{
  const e = srchDfsEvents();
  assert.deepEqual(e.filter(x => x.kind === "push").map(x => x.node), [0, 1, 3, 4, 7, 5, 2, 6]);
  assert.equal(Math.max(...e.map(x => x.stack.length)), 8);
  assert.equal(e.filter(x => x.kind === "pop").length, 8);
}

{
  const last = (m: { frames: () => { compares: number; swaps: number; values: number[] }[] }) => m.frames().at(-1)!;
  const bub = await import("../src/viz/net/sortgBubble.ts");
  const sel = await import("../src/viz/net/sortgSelection.ts");
  const ins = await import("../src/viz/net/sortgInsertion.ts");
  const mrg = await import("../src/viz/net/sortgMerge.ts");
  const qck = await import("../src/viz/net/sortgQuick.ts");
  const hp = await import("../src/viz/net/sortgHeap.ts");
  const stb = await import("../src/viz/net/sortgStable.ts");
  const kit = await import("../src/viz/net/sortgKit.ts");
  assert.deepEqual(kit.INPUT6, [6, 2, 4, 1, 5, 3]);
  for (const m of [bub, sel, ins, qck, hp]) assert.deepEqual(last(m).values, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([last(bub).compares, last(bub).swaps], [14, 9]);
  assert.deepEqual([last(sel).compares, last(sel).swaps], [15, 3]);
  assert.deepEqual([last(qck).compares, last(qck).swaps], [9, 5]);
  assert.deepEqual([last(hp).compares, last(hp).swaps], [14, 9]);
  assert.deepEqual(ins.summary(), { compares: 12, shifts: 9, keys: 5 });
  const ms = mrg.merges();
  assert.deepEqual(
    [ms.reduce((s, m) => s + m.picks.filter(p => p.compare).length, 0), ms.reduce((s, m) => s + m.picks.length, 0)],
    [10, 16]
  );
  assert.deepEqual(ms.map(m => m.level), [1, 2, 1, 2, 3]);
  /** 글의 Kotlin 코드를 그대로 옮긴 참조 계산(병합은 mid = size / 2, 퀵은 실제로 자리가 바뀐 교환만 센다). */
  const refMerge = (a: number[], st = { c: 0, w: 0 }): number[] => {
    if (a.length <= 1) return a;
    const mid = Math.floor(a.length / 2);
    const left = refMerge(a.slice(0, mid), st);
    const right = refMerge(a.slice(mid), st);
    const out: number[] = [];
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
      st.c++;
      out.push(left[i] <= right[j] ? left[i++] : right[j++]);
    }
    while (i < left.length) out.push(left[i++]);
    while (j < right.length) out.push(right[j++]);
    st.w += out.length;
    return out;
  };
  const mst = { c: 0, w: 0 };
  refMerge([...kit.INPUT6], mst);
  assert.deepEqual([mst.c, mst.w], [10, 16]);
  assert.deepEqual(
    ms.map(m => [m.left, m.right]),
    [
      [[2], [4]],
      [[6], [2, 4]],
      [[5], [3]],
      [[1], [3, 5]],
      [[2, 4, 6], [1, 3, 5]],
    ]
  );
  const refQuick = (a: number[], lo = 0, hi = a.length - 1, st = { c: 0, m: 0 }) => {
    if (lo >= hi) return st;
    const pivot = a[hi];
    let i = lo;
    const swap = (x: number, y: number) => {
      if (x !== y) st.m++;
      [a[x], a[y]] = [a[y], a[x]];
    };
    for (let j = lo; j < hi; j++) {
      st.c++;
      if (a[j] < pivot) swap(i++, j);
    }
    swap(i, hi);
    refQuick(a, lo, i - 1, st);
    refQuick(a, i + 1, hi, st);
    return st;
  };
  const qst = refQuick([...kit.INPUT6]);
  assert.deepEqual([last(qck).compares, last(qck).swaps], [qst.c, qst.m]);
  assert.deepEqual(stb.scan(stb.IDS), [0, 0, 2]);
  assert.deepEqual(stb.selectionOnce(stb.IDS).out, ["2", "5b", "5a"]);
  assert.deepEqual(stb.insertionLast(stb.IDS).out, ["2", "5a", "5b"]);
  for (const v of [bub, sel, ins, mrg, qck, hp, stb]) assert.ok(v.viz.scenes().length >= (v === stb ? 4 : 3));
}

{
  const addr = await import("../src/viz/net/memlAddress.ts");
  const stack = await import("../src/viz/net/memlStack.ts");
  const frag = await import("../src/viz/net/memlFrag.ts");
  const leak = await import("../src/viz/net/memlLeak.ts");
  assert.equal(addr.GROW.힙, "높은 주소");
  assert.equal(addr.GROW.스택, "낮은 주소");
  assert.deepEqual([stack.fact(1), stack.fact(2), stack.fact(3)], [1, 2, 6]);
  const after = frag.ALLOC.filter(b => b.k !== "B" && b.k !== "D");
  const runs = frag.freeRuns(after);
  assert.deepEqual(runs.map(r => r.n), [2, 2, 3]);
  assert.equal(runs.reduce((a, r) => a + r.n, 0), 7);
  assert.ok(Math.max(...runs.map(r => r.n)) < frag.REQUEST);
  assert.deepEqual(frag.freeRuns([{ k: "A", s: 0, n: 3 }, { k: "C", s: 3, n: 3 }, { k: "E", s: 6, n: 3 }]).map(r => r.n), [7]);
  assert.deepEqual(leak.reachable(), ["A", "B", "C", "D"]);
}

{
  const { viz: ps, CENTER } = await import("../src/viz/net/proctState.ts");
  const { stateFrames } = await import("../src/viz/process/stateFrames.ts");
  const f = stateFrames();
  assert.equal(ps.scenes().length, 5);
  assert.ok(!f.some((x, i) => i > 0 && f[i - 1].state === "waiting" && x.state === "running"));
  assert.ok(f.some((x, i) => i > 0 && f[i - 1].state === "waiting" && x.state === "ready"));
  assert.deepEqual(Object.keys(CENTER).sort(), ["new", "ready", "running", "terminated", "waiting"]);
}

{
  const { RACE, SERIAL, viz } = await import("../src/viz/net/proctRace.ts");
  assert.equal(RACE.at(-1)!.counter, 1);
  assert.deepEqual([RACE[1].reg.A, RACE[2].reg.B], [0, 0]);
  assert.equal(SERIAL.at(-1), 2);
  assert.equal(viz.scenes().length, 5);
}

{
  const { SHARED, OWN, viz } = await import("../src/viz/net/proctShared.ts");
  assert.deepEqual(SHARED, ["코드", "데이터/BSS", "열린 파일", "힙"]);
  assert.deepEqual(OWN, ["스택", "레지스터 + PC"]);
  assert.equal(viz.scenes().length, 5);
}

{
  const { REGS, CACHE_CELLS, TLB_CELLS, viz } = await import("../src/viz/net/proctSwitch.ts");
  assert.equal(REGS, 4);
  assert.equal(CACHE_CELLS, 6);
  assert.equal(TLB_CELLS, 6);
  assert.equal(viz.scenes().length, 5);
}

{
  const { CYCLE, viz } = await import("../src/viz/net/proctDeadlock.ts");
  assert.equal(viz.scenes().length, 5);
  assert.deepEqual(CYCLE[0], CYCLE.at(-1));
  assert.equal(CYCLE.length, 13);
}

{
  const { PERMITS, THREADS, viz } = await import("../src/viz/net/proctSemaphore.ts");
  assert.equal(PERMITS, 3);
  assert.equal(THREADS.length, 5);
  assert.equal(viz.scenes().length, 4);
}

{
  const { ANR_SECONDS, EVENTS, viz } = await import("../src/viz/net/proctAndroid.ts");
  assert.equal(ANR_SECONDS, 5);
  assert.equal(EVENTS.length, 3);
  assert.equal(viz.scenes().length, 4);
}

{
  assert.equal(ADDR, 0x00403a10);
  assert.deepEqual([VPN, OFFSET, PFN, PADDR], [0x403, 0xa10, 0x1f2, 0x1f2a10]);
}

{
  assert.deepEqual(BITS, [9, 9, 9, 9, 12]);
  assert.equal(BITS.reduce((a, b) => a + b, 0), 48);
  assert.equal(TABLE_BYTES, 4096);
  assert.equal(WALK.length, 4);
}

{
  assert.equal(GROUPS.at(-1)![1], REFS.length);
  assert.equal(step(REFS.length - 1).faults, 12);
  assert.equal(fifoFaults(), 15);
  assert.equal(optFaults(), 9);
  assert.equal(step(2).victim, null);
  assert.equal(step(3).victim, 7);
}

{
  assert.deepEqual(PROCS.map(p => p[1]), ["음수", "0", "900 이상", "900 이상"]);
  assert.deepEqual(KILL_ORDER, ["캐시 앱 A", "캐시 앱 B"]);
}

{
  const a = await import("../src/viz/net/gsjAutoRebase.ts");
  const o = await import("../src/viz/net/gsjOpLog.ts");
  const c = await import("../src/viz/net/gsjConflict.ts");
  const s = await import("../src/viz/net/gsjStacks.ts");
  assert.deepEqual(a.CHANGE, ["a", "b", "c", "d"]);
  assert.deepEqual(a.COMMIT_AFTER.map((v, i) => v !== a.COMMIT_BEFORE[i]), [false, true, true, true]);
  assert.equal(o.REBASE_MOVES, o.REFS.length);
  const lastSvg = c.viz.scenes().at(-1)!.svg;
  assert.equal(c.GIT_STOPS.length, c.MOVED.length);
  assert.equal(c.JJ_CONFLICTS.length, c.MOVED.length);
  assert.equal(c.GIT_STOPS.filter(Boolean).length, 1);
  assert.ok(c.JJ_CONFLICTS.every(Boolean));
  assert.ok(!lastSvg.includes("충돌 해결 "));
  assert.deepEqual(s.PR_RANGE, [[1, 1], [1, 2], [1, 3]]);
  assert.equal(s.PRS.length, s.BRANCHES.length - 1);
}

{
  const gr = await import("../src/viz/net/gmvrGraph.ts");
  const ri = await import("../src/viz/net/gmvrRebaseI.ts");
  const ur = await import("../src/viz/net/gmvrUpdateRefs.ts");
  const cf = await import("../src/viz/net/gmvrConflict.ts");
  const ls = await import("../src/viz/net/gmvrLease.ts");
  const rv = await import("../src/viz/net/gmvrRevert.ts");
  assert.equal(gr.PARENTS.M.length, 2);
  assert.equal(gr.PARENTS.S.length, 1);
  assert.deepEqual(gr.PARENTS["A'"], ["D"]);
  assert.deepEqual(gr.PARENTS["B'"], ["A'"]);
  assert.equal(ri.FOLDS.fixup, true);
  assert.equal(ri.FOLDS.squash, true);
  assert.equal(ri.FOLDS.pick, false);
  assert.equal(ri.FOLDS.reword, false);
  assert.deepEqual(ur.MOVED.rebase, ["c"]);
  assert.deepEqual(ur.MOVED.updateRefs, ["a", "b", "c"]);
  assert.deepEqual([ur.PARENTS.a2, ur.PARENTS.b2, ur.PARENTS.c2], [["N"], ["a2"], ["b2"]]);
  assert.equal(cf.manualConflicts("merge"), 1);
  assert.equal(cf.manualConflicts("squash"), 1);
  assert.equal(cf.manualConflicts("rebase"), cf.COMMITS);
  assert.equal(cf.manualConflicts("rerere"), 1); // 시험 merge 에서 푼 한 번만 직접 푼다
  assert.deepEqual(rv.PARENTS.M, ["C", "f2"]);
  assert.deepEqual(rv.REMERGE, ["f3"]);
  assert.ok(ls.lease("Q", "Q"));
  assert.ok(!ls.lease("T", "Q"));
  assert.ok(ls.lease("T", "T"));
  assert.ok(!ls.includes("T", ["Q", "L"]));
  assert.ok(ls.includes("Q", ["Q", "L"]));
  for (const m of [gr, ri, ur, cf, ls, rv]) {
    const sc = m.viz.scenes();
    assert.ok(sc.length >= 4 && sc.length <= 7);
    for (const s of sc) assert.equal(s.steps![s.steps!.length - 1], s.svg);
  }
}

{
  const b = await import("../src/viz/net/gflBranches.ts");
  const h = await import("../src/viz/net/gflHotfix.ts");
  const t = await import("../src/viz/net/gflTimeline.ts");
  assert.deepEqual(b.ROUTES["feature/login"], { from: "develop", to: ["develop"] });
  assert.deepEqual(b.ROUTES["release/1.0"], { from: "develop", to: ["main", "develop"] });
  assert.deepEqual(b.ROUTES["hotfix/1.0.1"], { from: "main", to: ["main", "develop"] });
  assert.deepEqual(h.LEFT_MERGE, { newMainCommits: 1, unreleasedInAncestors: 2 });
  assert.deepEqual(t.MERGE_TARGETS, ["d1", "m1", "d2", "m2", "d3"]);
}

{
  const sn = await import("../src/viz/net/lsduSnapshot.ts");
  const ct = await import("../src/viz/net/lsduCounter.ts");
  assert.deepEqual(sn.RUN.map(r => r.server), [0, 1]);
  assert.ok(sn.RUN.every(r => r.to === r.from + 1));
  assert.equal(sn.RUN[1].from, sn.RUN[0].to);
  assert.equal(sn.RUN[0].from, 0);
  assert.deepEqual(ct.LANES.map(l => l.trips), [true, true, true, false]);
}

{
  const names = ["rvsCompare", "rvsCompiler", "rvsZoneless", "rvsReactivity"];
  for (const n of names) {
    const { viz } = await import(`../src/viz/net/${n}.ts`);
    const sc = viz.scenes();
    assert.ok(sc.length >= 4 && sc.length <= 7);
    for (const s of sc) {
      assert.ok(s.steps && s.steps.length > 1);
      assert.equal(s.steps[s.steps.length - 1], s.svg);
    }
  }
}

{
  const d = await import("../src/viz/net/vfcDeploy.ts");
  assert.equal(d.SRC.filter(s => s.kind === "prod").length, 1);
  assert.deepEqual(d.urlsAt(1), { prod: [1], prev: [] });
  assert.deepEqual(d.urlsAt(d.SRC.length), { prod: [1], prev: [2] });
  assert.deepEqual([d.BRANCH.from, d.BRANCH.to], [2, 3]);
}

{
  const mf = await import("../src/viz/net/spaMpaFlow.ts");
  const rt = await import("../src/viz/net/spaRouter.ts");
  const fp = await import("../src/viz/net/spaFirstPaint.ts");
  assert.deepEqual(mf.STATE.mpaAfter, [0, 0]);
  assert.deepEqual(mf.STATE.spaAfter, mf.STATE.before);
  const r = rt.route();
  assert.equal(r.afterPush.len, 2);
  assert.equal(r.afterPush.cur, 1);
  assert.equal(r.afterBack.len, 2);
  assert.equal(r.afterBack.cur, 0);
  const end = (s: { x: number; w: number }[]) => s[s.length - 1].x + s[s.length - 1].w;
  assert.equal(fp.SPA_SEGS[1].w, fp.SSR_SEGS[1].w);
  assert.equal(end(fp.SPA_SEGS), fp.SPA_SHOWN);
  assert.equal(fp.SSR_SEGS[0].x + fp.SSR_SEGS[0].w, fp.SSR_SHOWN);
  assert.equal(end(fp.SSR_SEGS), fp.SSR_LIVE);
  assert.equal(fp.SSR_LIVE, fp.SPA_SHOWN);
  assert.ok(fp.SSR_SHOWN < fp.SSR_LIVE);
}
