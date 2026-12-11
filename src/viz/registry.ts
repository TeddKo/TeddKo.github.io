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
  "effective-kotlin-2-same-knowledge": () =>
    import("./net/Ek2Knowledge.svelte"),
  "effective-kotlin-2-delegation": () => import("./net/Ek2Delegation.svelte"),
  "effective-kotlin-2-variance": () => import("./net/Ek2Variance.svelte"),
  "effective-kotlin-2-wrapper-layer": () => import("./net/Ek2Wrapper.svelte"),
  "effective-kotlin-2-semver": () => import("./net/Ek2Semver.svelte"),
  "effective-kotlin-3-factory-return": () =>
    import("./net/Ek3FactoryReturn.svelte"),
  "effective-kotlin-3-dsl-receiver": () =>
    import("./net/Ek3DslReceiver.svelte"),
  "effective-kotlin-3-inheritance-vs-composition": () =>
    import("./net/Ek3Inheritance.svelte"),
  "effective-kotlin-3-data-value": () => import("./net/Ek3DataValue.svelte"),
  "effective-kotlin-3-hash-bucket": () => import("./net/Ek3HashBucket.svelte"),
  "effective-kotlin-3-ext-dispatch": () =>
    import("./net/Ek3ExtDispatch.svelte"),
  "sort-bubble": () => import("./net/SortgBubble.svelte"),
  "sort-selection": () => import("./net/SortgSelection.svelte"),
  "sort-insertion": () => import("./net/SortgInsertion.svelte"),
  "sort-quick": () => import("./net/SortgQuick.svelte"),
  "sort-merge": () => import("./net/SortgMerge.svelte"),
  "sort-heap": () => import("./net/SortgHeap.svelte"),
  "search-linear": () => import("./net/SrchLinear.svelte"),
  "search-binary": () => import("./net/SrchBinary.svelte"),
  "search-bfs": () => import("./net/SrchBfs.svelte"),
  "search-dfs": () => import("./net/SrchDfs.svelte"),
  "hash-chaining": () => import("./net/HashtChaining.svelte"),
  "hash-probing": () => import("./net/HashtProbing.svelte"),
  "hash-resize": () => import("./net/HashtResize.svelte"),
  "heap-insert": () => import("./net/HeapqInsert.svelte"),
  "heap-poll": () => import("./net/HeapqPoll.svelte"),
  "stack-push-pop": () => import("./net/StqStack.svelte"),
  "queue-circular": () => import("./net/StqCircular.svelte"),
  "linked-list-insert": () => import("./net/LlistInsert.svelte"),
  "linked-list-reverse": () => import("./net/LlistReverse.svelte"),
  "linked-list-cycle": () => import("./net/LlistCycle.svelte"),
  "tree-bst-insert": () => import("./net/TreesBstInsert.svelte"),
  "tree-traversals": () => import("./net/TreesTraversal.svelte"),
  "process-state": () => import("./net/ProctState.svelte"),
  "process-race-condition": () => import("./net/ProctRace.svelte"),
  "memory-stack-frames": () => import("./net/MemlStack.svelte"),
  "vm-lru-replacement": () => import("./net/VmpgLru.svelte"),
  "kotlin-no-multiple-inheritance-diamond": () =>
    import("./net/KnmiDiamond.svelte"),
  "kotlin-no-multiple-inheritance-super": () =>
    import("./net/KnmiSuper.svelte"),
  "kotlin-no-multiple-inheritance-interface-state": () =>
    import("./net/KnmiState.svelte"),
  "kotlin-no-multiple-inheritance-delegation": () =>
    import("./net/KnmiDelegate.svelte"),
  "kotlin-no-multiple-inheritance-delegate-self": () =>
    import("./net/KnmiSelf.svelte"),
  "kotlin-sealed-closed": () => import("./net/KsealedClosed.svelte"),
  "kotlin-sealed-when": () => import("./net/KsealedWhen.svelte"),
  "kotlin-sealed-statement-when": () => import("./net/KsealedStmt.svelte"),
  "kotlin-sealed-vs-enum": () => import("./net/KsealedEnum.svelte"),
  "kotlin-sealed-outcome": () => import("./net/KsealedOutcome.svelte"),
  "design-patterns-in-kotlin-gof-map": () => import("./net/KdpGofMap.svelte"),
  "design-patterns-in-kotlin-builder": () => import("./net/KdpBuilder.svelte"),
  "design-patterns-in-kotlin-adapter": () => import("./net/KdpAdapter.svelte"),
  "design-patterns-in-kotlin-factory": () => import("./net/KdpFactory.svelte"),
  "design-patterns-in-kotlin-decorator": () =>
    import("./net/KdpDecorator.svelte"),
  "design-patterns-in-kotlin-delegation": () =>
    import("./net/KdpDelegation.svelte"),
  "java-virtual-threads-mount": () => import("./net/JvtMount.svelte"),
  "java-virtual-threads-mapping": () => import("./net/JvtMapping.svelte"),
  "java-virtual-threads-sleep": () => import("./net/JvtSleepTasks.svelte"),
  "java-virtual-threads-pinning": () => import("./net/JvtPinning.svelte"),
  "java-virtual-threads-threadlocal": () =>
    import("./net/JvtThreadLocal.svelte"),
  "dart-null-safety-type-hierarchy": () =>
    import("./net/DnullHierarchy.svelte"),
  "dart-null-safety-operators": () => import("./net/DnullOperators.svelte"),
  "dart-null-safety-late-required": () => import("./net/DnullLate.svelte"),
  "dart-null-safety-promotion": () => import("./net/DnullPromotion.svelte"),
  "dart-null-safety-field-promotion": () => import("./net/DnullField.svelte"),
  "dart-null-safety-migration": () => import("./net/DnullMigration.svelte"),
  "effective-kotlin-4-sequence-vs-iterable": () =>
    import("./net/Ek4SeqVsIter.svelte"),
  "effective-kotlin-4-boxing": () => import("./net/Ek4Boxing.svelte"),
  "effective-kotlin-4-inline-cost": () => import("./net/Ek4InlineCost.svelte"),
  "effective-kotlin-4-merge-ops": () => import("./net/Ek4MergeOps.svelte"),
  "effective-kotlin-4-mutable-copy": () =>
    import("./net/Ek4MutableCopy.svelte"),
  "kotlin-coroutines-cps": () => import("./net/KcpsSignature.svelte"),
  "kotlin-coroutines-state-machine": () =>
    import("./net/KcpsStateMachine.svelte"),
  "kotlin-coroutines-resume-flow": () => import("./net/KcpsResume.svelte"),
  "kotlin-coroutines-no-block": () => import("./net/KcpsNoBlock.svelte"),
  "kotlin-coroutines-dispatcher": () => import("./net/KcpsDispatcher.svelte"),
  "kotlin-coroutines-structured-cancel": () =>
    import("./net/KcpsStructured.svelte"),
  "kotlin-data-class-members": () => import("./net/KdcMembers.svelte"),
  "kotlin-data-class-equals-copy": () => import("./net/KdcEqualsCopy.svelte"),
  "kotlin-data-class-shallow-copy": () => import("./net/KdcShallowCopy.svelte"),
  "kotlin-data-class-hash-var": () => import("./net/KdcHashVar.svelte"),
  "kotlin-data-class-destructuring": () =>
    import("./net/KdcDestructure.svelte"),
  "kotlin-flow-cold-hot": () => import("./net/KflowColdHot.svelte"),
  "kotlin-flow-operators": () => import("./net/KflowOperators.svelte"),
  "kotlin-flow-backpressure": () => import("./net/KflowBackpressure.svelte"),
  "kotlin-flow-stateflow-conflation": () =>
    import("./net/KflowStateFlow.svelte"),
  "kotlin-flow-while-subscribed": () =>
    import("./net/KflowWhileSubscribed.svelte"),
  "kotlin-flow-catch": () => import("./net/KflowCatch.svelte"),
  "kotlin-generics-erasure": () => import("./net/KgenErasure.svelte"),
  "kotlin-generics-wildcard": () => import("./net/KgenWildcard.svelte"),
  "kotlin-generics-variance": () => import("./net/KgenVariance.svelte"),
  "kotlin-generics-interop": () => import("./net/KgenInterop.svelte"),
  "kotlin-generics-star-raw": () => import("./net/KgenStar.svelte"),
  "kotlin-generics-reified": () => import("./net/KgenReified.svelte"),
  "cqrs-event-sourcing-split": () => import("./net/CqrsSplit.svelte"),
  "cqrs-event-sourcing-version": () => import("./net/CqrsVersion.svelte"),
  "cqrs-event-sourcing-replay": () => import("./net/CqrsReplay.svelte"),
  "cqrs-event-sourcing-outbox": () => import("./net/CqrsOutbox.svelte"),
  "cqrs-event-sourcing-account": () => import("./net/CqrsAccount.svelte"),
  "cqrs-event-sourcing-saga": () => import("./net/CqrsSaga.svelte"),
  "cqrs-event-stream-projection": () => import("./net/CqrsProjection.svelte"),
  "ddd-basics-context-map": () => import("./net/DddContextMap.svelte"),
  "ddd-basics-relations": () => import("./net/DddRelations.svelte"),
  "ddd-basics-value-object": () => import("./net/DddValueObject.svelte"),
  "ddd-basics-aggregate": () => import("./net/DddAggregate.svelte"),
  "ddd-basics-rules": () => import("./net/DddRules.svelte"),
  "ddd-basics-order-flow": () => import("./net/DddOrderFlow.svelte"),
  "monolith-vs-microservices-shapes": () => import("./net/MvmShapes.svelte"),
  "monolith-vs-microservices-db-per-service": () =>
    import("./net/MvmDbPerService.svelte"),
  "monolith-vs-microservices-saga": () => import("./net/MvmSaga.svelte"),
  "monolith-vs-microservices-network": () => import("./net/MvmNetwork.svelte"),
  "monolith-vs-microservices-conway": () => import("./net/MvmConway.svelte"),
  "monolith-vs-microservices-strangler": () =>
    import("./net/MvmStrangler.svelte"),
  "server-layered-hexagonal-clean-layered-deps": () =>
    import("./net/ArchLayeredDeps.svelte"),
  "server-layered-hexagonal-clean-hex-ports": () =>
    import("./net/ArchHexPorts.svelte"),
  "server-layered-hexagonal-clean-dependency-rule": () =>
    import("./net/ArchDependencyRule.svelte"),
  "server-layered-hexagonal-clean-inversion": () =>
    import("./net/ArchInversion.svelte"),
  "server-layered-hexagonal-clean-layered-vs-hex": () =>
    import("./net/ArchLayeredVsHex.svelte"),
  "server-layered-hexagonal-clean-test-fake": () =>
    import("./net/ArchTestFake.svelte"),
  "server-layered-hexagonal-clean-onion": () =>
    import("./net/ArchOnion.svelte"),
  "server-layered-hexagonal-clean-map-chain": () =>
    import("./net/ArchMapChain.svelte"),
  "server-monorepo-layout": () => import("./net/SmonoLayout.svelte"),
  "server-monorepo-conventions": () => import("./net/SmonoConventions.svelte"),
  "server-monorepo-catalog": () => import("./net/SmonoCatalog.svelte"),
  "server-monorepo-speed": () => import("./net/SmonoSpeed.svelte"),
  "server-monorepo-affected": () => import("./net/SmonoAffected.svelte"),
  "server-monorepo-codeowners": () => import("./net/SmonoCodeowners.svelte"),
  "apache-kafka-partition-log": () => import("./net/KafkaLog.svelte"),
  "apache-kafka-acks": () => import("./net/KafkaAcks.svelte"),
  "apache-kafka-consumer-group": () => import("./net/KafkaGroup.svelte"),
  "apache-kafka-replication-isr": () => import("./net/KafkaIsr.svelte"),
  "apache-kafka-delivery": () => import("./net/KafkaDelivery.svelte"),
  "apache-kafka-share-group": () => import("./net/KafkaShareGroup.svelte"),
  "docker-isolation": () => import("./net/DockerIsolation.svelte"),
  "docker-layers": () => import("./net/DockerLayers.svelte"),
  "docker-build": () => import("./net/DockerBuild.svelte"),
  "docker-run-chain": () => import("./net/DockerRunChain.svelte"),
  "docker-platform": () => import("./net/DockerPlatform.svelte"),
  "docker-compose": () => import("./net/DockerCompose.svelte"),
  "kubernetes-control-plane-flow": () => import("./net/K8sApplyFlow.svelte"),
  "kubernetes-reconcile-loop": () => import("./net/K8sReconcile.svelte"),
  "kubernetes-rolling-update": () => import("./net/K8sRollout.svelte"),
  "kubernetes-service-types": () => import("./net/K8sService.svelte"),
  "kubernetes-probes": () => import("./net/K8sProbes.svelte"),
  "kubernetes-hpa": () => import("./net/K8sHpa.svelte"),
  "jenkins-architecture": () => import("./net/JenkinsArchitecture.svelte"),
  "jenkins-pipeline": () => import("./net/JenkinsPipeline.svelte"),
  "jenkins-shared-library": () => import("./net/JenkinsLibrary.svelte"),
  "jenkins-release": () => import("./net/JenkinsRelease.svelte"),
  "jenkins-plugins": () => import("./net/JenkinsPlugins.svelte"),
  "jenkins-k8s-agent": () => import("./net/JenkinsK8sAgent.svelte"),
  "aws-azure-gcp-hierarchy": () => import("./net/CloudHierarchy.svelte"),
  "aws-azure-gcp-iam": () => import("./net/CloudIam.svelte"),
  "aws-azure-gcp-pricing": () => import("./net/CloudPricing.svelte"),
  "aws-azure-gcp-free-tier": () => import("./net/CloudFreeTier.svelte"),
  "aws-azure-gcp-firebase": () => import("./net/CloudFirebase.svelte"),
  "aws-azure-gcp-containers": () => import("./net/CloudContainers.svelte"),
  "client-server-protocols-stack": () => import("./net/CspStack.svelte"),
  "client-server-protocols-http-hol": () => import("./net/CspHttpHol.svelte"),
  "client-server-protocols-quic-migration": () =>
    import("./net/CspQuic.svelte"),
  "client-server-protocols-websocket": () => import("./net/CspWs.svelte"),
  "client-server-protocols-sse": () => import("./net/CspSse.svelte"),
  "client-server-protocols-push": () => import("./net/CspPush.svelte"),
  "ws-was-api-server-roles": () => import("./net/WswasRoles.svelte"),
  "ws-was-api-server-edge-roles": () => import("./net/WswasEdge.svelte"),
  "ws-was-api-server-layout": () => import("./net/WswasLayout.svelte"),
  "ws-was-api-server-ajp-ghostcat": () => import("./net/WswasAjp.svelte"),
  "ws-was-api-server-nginx-proxy": () => import("./net/WswasNginx.svelte"),
  "ws-was-api-server-embedded-server": () =>
    import("./net/WswasEmbedded.svelte"),
  "xml-to-json-timeline": () => import("./net/XjTimeline.svelte"),
  "xml-to-json-structure": () => import("./net/XjStructure.svelte"),
  "xml-to-json-model": () => import("./net/XjModel.svelte"),
  "xml-to-json-xxe": () => import("./net/XjXxe.svelte"),
  "xml-to-json-gaps": () => import("./net/XjGaps.svelte"),
  "api-styles-and-load-balancing-soap-rest-rpc-flow": () =>
    import("./net/ApisStyleCalls.svelte"),
  "api-styles-and-load-balancing-webhook-verify": () =>
    import("./net/ApisWebhookVerify.svelte"),
  "api-styles-and-load-balancing-sticky-session": () =>
    import("./net/ApisStickySession.svelte"),
  "api-styles-and-load-balancing-tls-lb-failover": () =>
    import("./net/ApisTlsHa.svelte"),
  "api-styles-and-load-balancing-graphql-ops": () =>
    import("./net/ApisGraphqlOps.svelte"),
  "hono-express-fastify-elysia-nestjs-runtime-layers": () =>
    import("./net/HonoRuntimeLayers.svelte"),
  "hono-express-fastify-elysia-nestjs-middleware": () =>
    import("./net/HonoMiddleware.svelte"),
  "hono-express-fastify-elysia-nestjs-validation": () =>
    import("./net/HonoValidation.svelte"),
  "hono-express-fastify-elysia-nestjs-di": () => import("./net/HonoDi.svelte"),
  "hono-express-fastify-elysia-nestjs-benchmark": () =>
    import("./net/HonoBenchmark.svelte"),
  "hono-express-fastify-elysia-nestjs-versions": () =>
    import("./net/HonoVersions.svelte"),
  "server-js-jvm-php-python-event-loop": () =>
    import("./net/SjvmEventLoop.svelte"),
  "server-js-jvm-php-python-threads": () => import("./net/SjvmThreads.svelte"),
  "server-js-jvm-php-python-php-worker": () => import("./net/SjvmPhp.svelte"),
  "server-js-jvm-php-python-python-gil": () =>
    import("./net/SjvmPython.svelte"),
  "server-js-jvm-php-python-ruby-puma": () => import("./net/SjvmRuby.svelte"),
  "server-js-jvm-php-python-type-strip": () =>
    import("./net/SjvmTypeStrip.svelte"),
  "mysql-oracle-postgresql-mvcc": () => import("./net/DbmsMvcc.svelte"),
  "mysql-oracle-postgresql-isolation": () =>
    import("./net/DbmsIsolation.svelte"),
  "mysql-oracle-postgresql-upsert": () => import("./net/DbmsUpsert.svelte"),
  "mysql-oracle-postgresql-license": () => import("./net/DbmsLicense.svelte"),
  "mysql-oracle-postgresql-rank": () => import("./net/DbmsRank.svelte"),
  "supabase-vs-firebase-access-control": () =>
    import("./net/SupaAccessControl.svelte"),
  "supabase-vs-firebase-rls-vs-rules": () =>
    import("./net/SupaRlsVsRules.svelte"),
  "supabase-vs-firebase-billing": () => import("./net/SupaBilling.svelte"),
  "supabase-vs-firebase-realtime": () => import("./net/SupaRealtime.svelte"),
  "supabase-vs-firebase-lockin": () => import("./net/SupaLockin.svelte"),
  "spring-vs-ktor-pipeline": () => import("./net/SkPipeline.svelte"),
  "spring-vs-ktor-config": () => import("./net/SkConfig.svelte"),
  "spring-vs-ktor-coroutine": () => import("./net/SkCoroutine.svelte"),
  "spring-vs-ktor-engine": () => import("./net/SkEngine.svelte"),
  "spring-vs-ktor-di": () => import("./net/SkDi.svelte"),
  "spring-vs-ktor-routing": () => import("./net/SkRouting.svelte"),
  "spring-webflux-thread-vs-eventloop": () =>
    import("./net/WfThreadModel.svelte"),
  "spring-webflux-backpressure": () => import("./net/WfBackpressure.svelte"),
  "spring-webflux-mono-flux": () => import("./net/WfMonoFlux.svelte"),
  "spring-webflux-profile-flow": () => import("./net/WfProfileFlow.svelte"),
  "spring-webflux-blocking": () => import("./net/WfBlocking.svelte"),
  "spring-webflux-choice": () => import("./net/WfChoice.svelte"),
  "aac-viewmodel-mvvm-retain-mvvm": () => import("./net/AacvmMvvm.svelte"),
  "aac-viewmodel-mvvm-retain-store": () => import("./net/AacvmStore.svelte"),
  "aac-viewmodel-mvvm-retain-owner": () => import("./net/AacvmOwner.svelte"),
  "aac-viewmodel-mvvm-retain-retain": () => import("./net/AacvmRetain.svelte"),
  "aac-viewmodel-mvvm-retain-lifespan": () =>
    import("./net/AacvmLifespan.svelte"),
  "android-arch-udf-flow": () => import("./net/AcaUdfFlow.svelte"),
  "android-arch-clean-rings": () => import("./net/AcaCleanRings.svelte"),
  "android-arch-mapping": () => import("./net/AcaMapping.svelte"),
  "android-arch-dependency-inversion": () =>
    import("./net/AcaDepInversion.svelte"),
  "android-arch-model-mapping": () => import("./net/AcaModelMapping.svelte"),
  "android-arch-module-wall": () => import("./net/AcaModuleWall.svelte"),
  "compose-recomposition-donut-hole": () => import("./net/CrsDonut.svelte"),
  "compose-recomposition-read-phase": () => import("./net/CrsPhases.svelte"),
  "compose-recomposition-skip-compare": () =>
    import("./net/CrsPassInstance.svelte"),
  "compose-stability-module-boundary": () =>
    import("./net/CrsModuleBoundary.svelte"),
  "compose-stability-immutable-contract": () =>
    import("./net/CrsContract.svelte"),
  "recyclerview-to-lazycolumn-reuse": () => import("./net/RvlcReuse.svelte"),
  "recyclerview-to-lazycolumn-mapping": () =>
    import("./net/RvlcMapping.svelte"),
  "recyclerview-to-lazycolumn-key": () => import("./net/RvlcKey.svelte"),
  "recyclerview-to-lazycolumn-interop": () =>
    import("./net/RvlcInterop.svelte"),
  "recyclerview-to-lazycolumn-androidview": () =>
    import("./net/RvlcAndroidView.svelte"),
  "server-driven-ui-flow": () => import("./net/SduiFlow.svelte"),
  "server-driven-ui-tree": () => import("./net/SduiTree.svelte"),
  "server-driven-ui-key": () => import("./net/SduiKey.svelte"),
  "server-driven-ui-cache": () => import("./net/SduiCache.svelte"),
  "service-to-workmanager-alarmmanager-limits": () =>
    import("./net/S2wmLimits.svelte"),
  "service-to-workmanager-alarmmanager-doze": () =>
    import("./net/S2wmDoze.svelte"),
  "service-to-workmanager-alarmmanager-bg-service": () =>
    import("./net/S2wmBgService.svelte"),
  "service-to-workmanager-alarmmanager-exact-alarm": () =>
    import("./net/S2wmExactAlarm.svelte"),
  "service-to-workmanager-alarmmanager-workmanager": () =>
    import("./net/S2wmWork.svelte"),
  "service-to-workmanager-alarmmanager-choice": () =>
    import("./net/S2wmChoice.svelte"),
  "android-biometric-ios-faceid-boolean": () =>
    import("./net/BioidBoolean.svelte"),
  "android-biometric-ios-faceid-strength": () =>
    import("./net/BioidStrength.svelte"),
  "android-biometric-ios-faceid-key-invalidation": () =>
    import("./net/BioidKeyInvalidate.svelte"),
  "android-biometric-ios-faceid-server-verify": () =>
    import("./net/BioidServerVerify.svelte"),
  "android-biometric-ios-faceid-ios-flags": () =>
    import("./net/BioidIosFlags.svelte"),
  "declarative-ui-imperative-vs-declarative": () =>
    import("./net/DuiImperative.svelte"),
  "declarative-ui-pipeline": () => import("./net/DuiPipeline.svelte"),
  "declarative-ui-web-update": () => import("./net/DuiWeb.svelte"),
  "declarative-ui-mobile-scope": () => import("./net/DuiMobile.svelte"),
  "declarative-ui-render-path": () => import("./net/DuiRender.svelte"),
  "declarative-ui-list-identity": () => import("./net/DuiIdentity.svelte"),
  "react-native-flutter-cmp-rendering": () => import("./net/RnfcRender.svelte"),
  "react-native-flutter-cmp-bridge": () => import("./net/RnfcBridge.svelte"),
  "react-native-flutter-cmp-impeller": () =>
    import("./net/RnfcImpeller.svelte"),
  "react-native-flutter-cmp-native-call": () =>
    import("./net/RnfcInterop.svelte"),
  "react-native-flutter-cmp-share-scope": () =>
    import("./net/RnfcShare.svelte"),
  "flutter-search-favorites-build-order": () =>
    import("./net/FsfmBuild.svelte"),
  "flutter-search-favorites-packages": () =>
    import("./net/FsfmPackages.svelte"),
  "flutter-search-favorites-search-flow": () =>
    import("./net/FsfmSearch.svelte"),
  "flutter-search-favorites-favorite-stream": () =>
    import("./net/FsfmFavStream.svelte"),
  "flutter-search-favorites-drift-upsert": () =>
    import("./net/FsfmUpsert.svelte"),
  "flutter-search-favorites-home-widget": () =>
    import("./net/FsfmWidget.svelte"),
  "solid-in-teddreader-dip": () => import("./net/SolidtrDip.svelte"),
  "solid-in-teddreader-srp": () => import("./net/SolidtrSrp.svelte"),
  "solid-in-teddreader-ocp": () => import("./net/SolidtrOcp.svelte"),
  "solid-in-teddreader-lsp": () => import("./net/SolidtrLsp.svelte"),
  "solid-in-teddreader-isp": () => import("./net/SolidtrIsp.svelte"),
  "teddreader-compose-multiplatform-modules": () =>
    import("./net/TrcmpModules.svelte"),
  "teddreader-compose-multiplatform-expect-actual": () =>
    import("./net/TrcmpExpectActual.svelte"),
  "teddreader-compose-multiplatform-pipeline": () =>
    import("./net/TrcmpPipeline.svelte"),
  "teddreader-compose-multiplatform-state-flow": () =>
    import("./net/TrcmpStateFlow.svelte"),
  "teddreader-compose-multiplatform-recompose": () =>
    import("./net/TrcmpRecompose.svelte"),
  "teddreader-compose-multiplatform-stability": () =>
    import("./net/TrcmpStability.svelte"),
  "dart-freezed-codegen-flow": () => import("./net/DfrzCodegen.svelte"),
  "dart-freezed-copy-equality": () => import("./net/DfrzCopy.svelte"),
  "dart-freezed-deep-copywith": () => import("./net/DfrzDeepCopy.svelte"),
  "dart-freezed-union-sealed": () => import("./net/DfrzUnion.svelte"),
  "dart-sealed-check": () => import("./net/DsealCheck.svelte"),
  "dart-sealed-wildcard": () => import("./net/DsealWildcard.svelte"),
  "dart-sealed-guard": () => import("./net/DsealGuard.svelte"),
  "dart-sealed-record": () => import("./net/DsealRecord.svelte"),
  "dart-sealed-modifier": () => import("./net/DsealModifier.svelte"),
  "anthropic-scion-git-load": () => import("./net/ScionGitLoad.svelte"),
  "anthropic-scion-changeset": () => import("./net/ScionChangeset.svelte"),
  "anthropic-scion-fetch": () => import("./net/ScionFetch.svelte"),
  "anthropic-scion-tiers": () => import("./net/ScionTiers.svelte"),
  "anthropic-scion-partial-sparse": () => import("./net/ScionPartial.svelte"),
  "hash-table-bucket-index": () => import("./net/HashtBucketIndex.svelte"),
  "hash-table-mutable-key": () => import("./net/HashtMutableKey.svelte"),
  "hash-table-treeify": () => import("./net/HashtTreeify.svelte"),
  "heap-priority-queue-array-index": () =>
    import("./net/HeapqArrayIndex.svelte"),
  "heap-priority-queue-heapify": () => import("./net/HeapqHeapify.svelte"),
  "heap-priority-queue-topk": () => import("./net/HeapqTopk.svelte"),
  "linked-list-index": () => import("./net/LlistIndex.svelte"),
  "linked-list-types": () => import("./net/LlistTypes.svelte"),
  "linked-list-cache": () => import("./net/LlistCache.svelte"),
  "linked-list-get-loop": () => import("./net/LlistGetLoop.svelte"),
  "stack-and-queue-array-head": () => import("./net/StqDrift.svelte"),
  "stack-and-queue-brackets": () => import("./net/StqBrackets.svelte"),
  "stack-and-queue-undo-redo": () => import("./net/StqUndo.svelte"),
  "stack-and-queue-bfs": () => import("./net/StqBfs.svelte"),
  "tree-binary-kinds": () => import("./net/TreesKinds.svelte"),
  "tree-terms": () => import("./net/TreesTerms.svelte"),
  "tree-bst-delete": () => import("./net/TreesDelete.svelte"),
  "tree-level-order": () => import("./net/TreesLevel.svelte"),
  "tree-skewed": () => import("./net/TreesSkew.svelte"),
  "search-algorithms-bounds": () => import("./net/SrchBounds.svelte"),
  "sorting-algorithms-stability": () => import("./net/SortgStable.svelte"),
  "memory-layout": () => import("./net/MemlAddress.svelte"),
  "memory-layout-heap-fragmentation": () => import("./net/MemlFrag.svelte"),
  "memory-layout-jvm-placement": () => import("./net/MemlJvm.svelte"),
  "memory-layout-gc-leak": () => import("./net/MemlLeak.svelte"),
  "process-and-thread-memory": () => import("./net/ProctShared.svelte"),
  "process-and-thread-switch": () => import("./net/ProctSwitch.svelte"),
  "process-and-thread-deadlock": () => import("./net/ProctDeadlock.svelte"),
  "process-and-thread-android": () => import("./net/ProctAndroid.svelte"),
  "process-and-thread-semaphore": () => import("./net/ProctSemaphore.svelte"),
  "virtual-memory-and-paging-translation": () =>
    import("./net/VmpgTranslation.svelte"),
  "virtual-memory-and-paging-multilevel": () =>
    import("./net/VmpgMultilevel.svelte"),
  "virtual-memory-and-paging-fault": () => import("./net/VmpgFault.svelte"),
  "virtual-memory-and-paging-lmkd": () => import("./net/VmpgLmkd.svelte"),
  "git-alternatives-sapling-jujutsu-working-copy": () =>
    import("./net/GsjWorkingCopy.svelte"),
  "git-alternatives-sapling-jujutsu-auto-rebase": () =>
    import("./net/GsjAutoRebase.svelte"),
  "git-alternatives-sapling-jujutsu-operation-log": () =>
    import("./net/GsjOpLog.svelte"),
  "git-alternatives-sapling-jujutsu-conflict": () =>
    import("./net/GsjConflict.svelte"),
  "git-alternatives-sapling-jujutsu-stacks": () =>
    import("./net/GsjStacks.svelte"),
  "git-merge-vs-rebase-graph": () => import("./net/GmvrGraph.svelte"),
  "git-merge-vs-rebase-interactive": () => import("./net/GmvrRebaseI.svelte"),
  "git-merge-vs-rebase-update-refs": () =>
    import("./net/GmvrUpdateRefs.svelte"),
  "git-merge-vs-rebase-conflict": () => import("./net/GmvrConflict.svelte"),
  "git-merge-vs-rebase-force-lease": () => import("./net/GmvrLease.svelte"),
  "git-merge-vs-rebase-revert": () => import("./net/GmvrRevert.svelte"),
  "gitflow-timeline": () => import("./net/GflTimeline.svelte"),
  "gitflow-branches": () => import("./net/GflBranches.svelte"),
  "gitflow-no-ff": () => import("./net/GflNoFf.svelte"),
  "gitflow-release": () => import("./net/GflRelease.svelte"),
  "gitflow-hotfix": () => import("./net/GflHotfix.svelte"),
  "gitflow-flows": () => import("./net/GflFlows.svelte"),
  "laravel-and-server-driven-ui-livewire-snapshot": () =>
    import("./net/LsduSnapshot.svelte"),
  "laravel-and-server-driven-ui-http-pieces": () =>
    import("./net/LsduPieces.svelte"),
  "laravel-and-server-driven-ui-connected": () =>
    import("./net/LsduConnected.svelte"),
  "laravel-and-server-driven-ui-counter-trips": () =>
    import("./net/LsduCounter.svelte"),
  "laravel-and-server-driven-ui-blazor-modes": () =>
    import("./net/LsduBlazorModes.svelte"),
  "react-vue-svelte-rendering": () => import("./net/RvsCompare.svelte"),
  "react-vue-svelte-compiler": () => import("./net/RvsCompiler.svelte"),
  "react-vue-svelte-zoneless": () => import("./net/RvsZoneless.svelte"),
  "react-vue-svelte-reactivity": () => import("./net/RvsReactivity.svelte"),
  "vercel-frontend-cloud-deploy": () => import("./net/VfcDeploy.svelte"),
  "vercel-frontend-cloud-request": () => import("./net/VfcRequest.svelte"),
  "vercel-frontend-cloud-fluid": () => import("./net/VfcFluid.svelte"),
  "vercel-frontend-cloud-storage": () => import("./net/VfcStorage.svelte"),
  "what-is-spa-flow": () => import("./net/SpaMpaFlow.svelte"),
  "what-is-spa-router": () => import("./net/SpaRouter.svelte"),
  "what-is-spa-first-paint": () => import("./net/SpaFirstPaint.svelte"),
};
