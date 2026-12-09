import type { Component } from "svelte";

/** GIF basename (no hash, no extension) -> lazy visualization component. */
export const registry: Record<string, () => Promise<{ default: Component }>> = {
  "lb-round-robin-vs-least-connections": () => import("./net/LbRrVsLc.svelte"),
  "lb-l4-vs-l7": () => import("./net/LbL4VsL7.svelte"),
  "lb-modulo-vs-consistent-hash": () => import("./net/LbHashRing.svelte"),
  "lb-health-check-failover": () => import("./net/LbHealthCheck.svelte"),
  "api-rest-vs-graphql": () => import("./net/RestVsGraphql.svelte"),
  "api-grpc-call-types": () => import("./net/GrpcCallTypes.svelte"),
  "api-polling-vs-webhook": () => import("./net/PollingVsWebhook.svelte"),
  "auth-session-vs-jwt": () => import("./net/AuthSessionVsJwt.svelte"),
  "auth-refresh-rotation": () => import("./net/AuthRefreshRotation.svelte"),
  "auth-authenticator-retry": () => import("./net/AuthAuthenticator.svelte"),
  "effective-kotlin-1-mutability-grid": () =>
    import("./net/Ek1Mutability.svelte"),
  "effective-kotlin-1-failure-choice": () =>
    import("./net/Ek1FailureChoice.svelte"),
  "effective-kotlin-1-sequence-capture": () =>
    import("./net/Ek1SequenceCapture.svelte"),
  "rdbms-vs-nosql-order-model": () => import("./net/DbOrderModel.svelte"),
  "rdbms-vs-nosql-quorum": () => import("./net/DbQuorum.svelte"),
  "rdbms-vs-nosql-denormalize": () => import("./net/DbDenorm.svelte"),
  "auth-jwt-anatomy": () => import("./net/AuthJwtAnatomy.svelte"),
  "auth-alg-confusion": () => import("./net/AuthAlgConfusion.svelte"),
  "auth-keystore": () => import("./net/AuthKeystore.svelte"),
  "effective-kotlin-1-platform-type": () =>
    import("./net/Ek1PlatformType.svelte"),
  "effective-kotlin-1-require-check": () =>
    import("./net/Ek1RequireCheck.svelte"),
  "effective-kotlin-1-use-close": () => import("./net/Ek1UseClose.svelte"),
  "rdbms-vs-nosql-scale": () => import("./net/DbScale.svelte"),
  "rdbms-vs-nosql-cap": () => import("./net/DbCap.svelte"),
  "rdbms-vs-nosql-schema": () => import("./net/DbSchema.svelte"),
  "sort-bubble": () => import("./sort/Bubble.svelte"),
  "sort-selection": () => import("./sort/Selection.svelte"),
  "sort-insertion": () => import("./sort/Insertion.svelte"),
  "sort-quick": () => import("./sort/Quick.svelte"),
  "sort-merge": () => import("./sort/Merge.svelte"),
  "sort-heap": () => import("./sort/Heap.svelte"),
  "search-linear": () => import("./search/Linear.svelte"),
  "search-binary": () => import("./search/Binary.svelte"),
  "search-bfs": () => import("./search/Bfs.svelte"),
  "search-dfs": () => import("./search/Dfs.svelte"),
  "hash-chaining": () => import("./ds/HashChaining.svelte"),
  "hash-probing": () => import("./ds/HashProbing.svelte"),
  "hash-resize": () => import("./ds/HashResize.svelte"),
  "heap-insert": () => import("./ds/HeapInsert.svelte"),
  "heap-poll": () => import("./ds/HeapPoll.svelte"),
  "stack-push-pop": () => import("./ds/StackPushPop.svelte"),
  "queue-circular": () => import("./ds/QueueCircular.svelte"),
  "linked-list-insert": () => import("./ds/LinkedInsert.svelte"),
  "linked-list-reverse": () => import("./ds/LinkedReverse.svelte"),
  "linked-list-cycle": () => import("./ds/LinkedCycle.svelte"),
  "tree-bst-insert": () => import("./ds/TreeBstInsert.svelte"),
  "tree-traversals": () => import("./ds/TreeTraversals.svelte"),
  "process-state": () => import("./process/ProcessState.svelte"),
  "process-race-condition": () => import("./process/RaceCondition.svelte"),
  "memory-stack-frames": () => import("./memory/StackFrames.svelte"),
  "vm-lru-replacement": () => import("./vm/LruReplacement.svelte"),
  "java-virtual-threads-mount": () =>
    import("./java/VirtualThreadsMount.svelte"),
  "kotlin-coroutines-state-machine": () =>
    import("./kotlin/CoroutineStateMachine.svelte"),
  "kotlin-flow-operators": () => import("./kotlin/FlowOperators.svelte"),
  "kotlin-flow-stateflow-conflation": () =>
    import("./kotlin/StateFlowConflation.svelte"),
  "dart-null-safety-promotion": () =>
    import("./dart/NullSafetyPromotion.svelte"),
  "effective-kotlin-4-sequence-vs-iterable": () =>
    import("./kotlin/SequenceVsIterable.svelte"),
  "cqrs-event-stream-projection": () =>
    import("./server/EventProjection.svelte"),
  "spring-webflux-event-loop": () => import("./server/EventLoop.svelte"),
  "gitflow-timeline": () => import("./git/GitFlow.svelte"),
};
