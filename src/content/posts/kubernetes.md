---
title: "Kubernetes 는 컨테이너를 돌리는 도구가 아니라 원하는 상태를 맞추는 도구였습니다"
description: "Kubernetes 가 왜 필요한지, 컨트롤 플레인과 노드의 구조, 선언형 모델과 조정 루프, Deployment 와 Service 같은 핵심 오브젝트, Spring Boot 앱용 매니페스트 예제, 관리형 서비스와 쓰지 않아도 되는 경우까지 안드로이드 개발자의 시점으로 정리했습니다."
pubDatetime: 2026-11-28T21:20:00+09:00
category: server
tags:
  - Kubernetes
  - 컨테이너
  - 오케스트레이션
  - DevOps
  - 클라우드
---

안드로이드 앱을 만들다가 서버를 직접 배포하게 되면 컨테이너까지는 금방 익숙해집니다. Dockerfile 을 쓰고 `docker run` 으로 띄우면 끝이니까요. 문제는 그다음입니다. 서버가 죽으면 누가 다시 띄우는지, 트래픽이 몰리면 몇 대로 늘리는지, 새 버전을 올리는 동안 요청이 끊기지 않게 하려면 어떻게 하는지를 직접 풀어야 합니다. Kubernetes 는 이 질문들의 답을 모아 둔 시스템입니다. 컨테이너를 만드는 법은 [Docker 글](/posts/docker/)에 적었고, 이 글은 그 컨테이너를 여러 대 굴릴 때를 다룹니다.

## 오케스트레이션이 해 주는 일

서버 한 대에 컨테이너 한두 개면 필요 없지만, 서버가 여러 대, 컨테이너가 수십 개가 되면 사람의 판단을 코드로 넘겨야 합니다. 맡는 일은 크게 네 가지입니다.

- **스케줄링**: 요청한 CPU 와 메모리를 기준으로 컨테이너를 올릴 노드를 정합니다.
- **자가 복구**: 컨테이너나 노드가 죽으면 다른 곳에 다시 만들고 헬스 체크에 실패하면 재시작합니다.
- **확장**: 복제본 수를 직접 바꾸거나 부하에 따라 자동으로 바꿉니다.
- **롤아웃**: 새 버전으로 천천히 교체하고 문제가 생기면 되돌립니다.

서비스 디스커버리, 로드 밸런싱, 설정과 시크릿 주입, 스토리지 연결도 같은 틀에서 처리합니다. 서버가 한두 대일 때 shell 스크립트와 systemd 로 하던 일을 선언 하나로 바꿔 주는 셈입니다.

## 구조: 컨트롤 플레인과 노드

클러스터는 컨트롤 플레인과 워커 노드로 나뉩니다. 공식 문서의 구성 요소 설명을 기준으로 보면 이렇습니다.

| 위치          | 구성 요소               | 하는 일                                                |
| ------------- | ----------------------- | ------------------------------------------------------ |
| 컨트롤 플레인 | kube-apiserver          | Kubernetes HTTP API 를 노출하는 서버                   |
| 컨트롤 플레인 | etcd                    | API 서버가 쓰는 데이터를 담는 일관성 있는 키-값 저장소 |
| 컨트롤 플레인 | kube-scheduler          | 아직 노드에 배정되지 않은 Pod 를 적절한 노드에 배정    |
| 컨트롤 플레인 | kube-controller-manager | API 동작을 실제로 구현하는 컨트롤러들을 실행           |
| 노드          | kubelet                 | Pod 와 그 안의 컨테이너가 실행되고 있도록 보장         |
| 노드          | kube-proxy              | Service 용 네트워크 규칙을 노드에 유지 (선택 사항)     |
| 노드          | 컨테이너 런타임         | 컨테이너를 실제로 실행하는 소프트웨어                  |

클라우드 사업자와 연동하는 cloud-controller-manager 도 선택 구성 요소입니다.

![kubectl apply 가 apiserver 와 etcd 에 저장되고 scheduler 가 노드를 배정하면 kubelet 이 CRI 로 컨테이너 런타임에 요청해 Pod 를 띄우며, 컴포넌트들이 모두 apiserver 만 바라보는 과정을 보여 주는 애니메이션](@/assets/images/kubernetes-control-plane-flow.gif)

> `kubectl apply` 로 오브젝트가 etcd 에 저장되면 나머지 컴포넌트는 apiserver 를 감시하다가 자기 일을 합니다. 컴포넌트끼리는 직접 대화하지 않고 etcd 에는 apiserver 만 접근합니다.

### 컨테이너 런타임과 dockershim

kubelet 은 컨테이너 런타임과 CRI(Container Runtime Interface)로 통신합니다. 그래서 containerd 나 CRI-O 처럼 CRI 를 구현한 런타임이면 꽂을 수 있습니다. 예전에는 kubelet 안에 Docker 를 부르는 dockershim 어댑터가 있었는데, 이 코드는 2022년 5월 3일의 1.24 에서 제거되었습니다.

"Docker 로 만든 이미지는 못 쓰나요" 하는 걱정이 많았지만 영향받는 것은 노드의 런타임이지 이미지가 아닙니다. Docker 로 빌드한 이미지는 OCI 이미지라서 containerd 에서도 그대로 돌아갑니다. 달라진 건 노드에서 `docker ps` 대신 `crictl` 을 쓰는 정도입니다.

## 선언형 모델과 조정 루프

가장 먼저 바꿔야 하는 생각은 "명령"이 아니라 "상태"를 적는다는 점입니다. "컨테이너를 세 개 띄워라"가 아니라 "이 앱의 복제본은 세 개여야 한다"를 YAML 로 선언합니다. 그러면 컨트롤러가 현재 상태를 관측하고 선언과 다르면 차이를 메우는 동작을 반복합니다. 이것이 조정 루프(reconciliation loop)입니다.

![복제본 3으로 선언한 Deployment 에서 Pod 가 죽으면 컨트롤러가 하나 새로 만들고 수동으로 Pod 를 더 만들면 하나를 지우는 조정 루프를 보여 주는 애니메이션](@/assets/images/kubernetes-reconcile-loop.gif)

> 루프가 차이를 메우므로 **수동으로 만진 것은 결국 원래대로 돌아갑니다**. 관측한 Pod 가 2개면 하나 만들고 4개면 하나 지웁니다.

안드로이드 개발자에게는 Compose 의 상태 기반 UI 와 닮았습니다. UI 를 직접 조작하는 대신 상태를 바꾸면 프레임워크가 화면을 맞추듯, 서버 인프라를 직접 조작하는 대신 선언을 바꾸면 클러스터가 현실을 맞춥니다.

## 핵심 오브젝트

### Pod, ReplicaSet, Deployment

Pod 는 배포의 최소 단위로, 컨테이너 하나 이상과 공유 네트워크, 스토리지를 묶은 것입니다. 보통은 컨테이너 하나가 들어갑니다. Pod 는 언제든 교체되는 일회용입니다.

Pod 는 Deployment 로 만듭니다. 공식 문서 표현으로 Deployment 는 Pod 와 ReplicaSet 에 대한 선언적 업데이트를 제공합니다.

![Deployment 의 Pod 템플릿을 바꾸면 새 ReplicaSet 이 만들어지고 maxSurge 1, maxUnavailable 0 으로 Pod 가 하나씩 교체되며 rollout undo 로 이전 ReplicaSet 으로 되돌리는 과정을 보여 주는 애니메이션](@/assets/images/kubernetes-rolling-update.gif)

> 문서는 Deployment 가 소유한 ReplicaSet 을 직접 건드리지 말라고 경고합니다. 롤백은 `kubectl rollout undo` 한 줄입니다.

### Service

Service 가 Pod 앞단의 고정 주소 역할을 합니다. 타입은 ClusterIP(기본값), NodePort, LoadBalancer 를 주로 씁니다.

![Service 가 라벨 셀렉터로 Pod 들을 묶어 고정된 이름과 가상 IP 를 주고 ClusterIP, NodePort, LoadBalancer 가 노출 범위가 다른 과정을 보여 주는 애니메이션](@/assets/images/kubernetes-service-types.gif)

> Pod IP 가 바뀌어도 호출하는 쪽은 Service 이름만 알면 됩니다. 앱 설정에는 `서비스이름.네임스페이스` DNS 이름을 씁니다.

### Ingress 와 Gateway API

호스트나 경로에 따라 HTTP 요청을 여러 Service 로 나누려면 Ingress 를 써 왔습니다. Ingress 는 1.19 부터 stable 이지만 공식 문서는 이 API 가 동결(frozen)되었다고 밝힙니다. 제거 계획은 없어도 더 이상 개발되지 않으며 새 기능은 들어오지 않고, Kubernetes 프로젝트는 Gateway 를 쓰라고 권합니다.

Gateway API 가 후속입니다. 인프라 담당의 GatewayClass 와 Gateway, 앱 개발자의 HTTPRoute 로 역할을 나눈 구조이고, v1.0 GA 는 2023년 10월 31일입니다. 새로 구축한다면 Gateway API 를 먼저 볼 만하지만 이미 Ingress 로 돌아가는 클러스터를 서둘러 옮길 이유는 없습니다.

### ConfigMap 과 Secret

설정은 이미지에 굽지 않고 ConfigMap 으로 분리해 환경 변수나 파일로 주입하고, 비밀번호나 토큰은 Secret 에 둡니다. 다만 Secret 의 기본 저장 방식은 암호화가 아니라 base64 인코딩이라서 etcd 암호화와 RBAC 로 접근을 좁히지 않으면 보호가 되지 않습니다. 운영에서는 클라우드 시크릿 매니저 연동을 많이 씁니다.

### StatefulSet, DaemonSet, Job, CronJob

Deployment 의 Pod 는 서로 구분이 안 되는 복제본입니다. 그렇지 않은 경우를 위한 오브젝트들이 따로 있습니다.

![Deployment, StatefulSet, DaemonSet, Job, CronJob 을 관리 대상, Pod 정체성, 저장소, 확장 방식, 주된 용도로 비교한 표](@/assets/images/kubernetes-matrix.png)

StatefulSet 은 Pod 에 고정된 이름과 순번, 전용 볼륨을 줍니다. DB 나 메시지 브로커처럼 정체성이 있는 것에 쓰는데, DB 를 Kubernetes 안에서 직접 운영하는 건 만만치 않아서 저는 DB 는 관리형 서비스에 맡기고 클러스터에는 무상태 앱만 올립니다. DaemonSet 은 로그 수집기처럼 노드마다 하나씩 떠야 하는 것에, Job 과 CronJob 은 일회성 작업과 주기 배치에 씁니다.

### HPA

HorizontalPodAutoscaler 는 지표를 보고 복제본 수를 자동 조절하며 계산식은 `desiredReplicas = ceil[currentReplicas × (현재 지표값 / 목표 지표값)]` 입니다.

![HPA 가 Metrics Server 의 CPU 지표를 15초 간격으로 보고 desiredReplicas 공식으로 복제본을 늘리고 줄이며 requests 가 없으면 동작하지 않는 과정을 보여 주는 애니메이션](@/assets/images/kubernetes-hpa.gif)

> CPU 사용률 목표에는 Metrics Server 와 CPU requests 가 필요하고, requests 가 없는 컨테이너가 있으면 HPA 는 그 지표에 동작하지 않습니다. 컨트롤러는 기본적으로 15초 간격으로 지표를 확인합니다.

## 프로브와 리소스 설정

배포가 무중단이 되려면 앱이 "준비됐는지"를 클러스터가 알아야 합니다. 이를 위한 것이 프로브이고, readiness, liveness, startup 세 가지입니다.

![startup 프로브가 기동을 기다리는 동안 liveness 와 readiness 를 미루고 readiness 실패는 Service 대상에서만 빼며 liveness 실패는 컨테이너를 재시작하는 과정을 보여 주는 애니메이션](@/assets/images/kubernetes-probes.gif)

> **readiness** 실패는 Service 대상에서만 빼고 **liveness** 실패는 컨테이너를 재시작합니다. liveness 에 DB 확인을 넣으면 DB 장애 때 모든 Pod 가 한꺼번에 재시작되므로 외부 상태 확인은 readiness 에 둡니다.

리소스는 requests 와 limits 로 지정합니다. requests 는 스케줄러가 노드를 고를 때 쓰는 보장량, limits 는 상한이고, 메모리가 limit 을 넘으면 OOMKilled 입니다. JVM 은 메모리 제한을 인식해 힙 크기를 정하지만 힙 외 메모리도 있어서 `limits.memory` 를 힙 크기와 같게 잡으면 죽기 쉽습니다. 여유를 넉넉히 두세요.

## Spring Boot 앱 배포 예제

이미지 `registry.example.com/orders-api:1.0.0` 의 Deployment, Service, HPA 예제입니다. Spring Boot 는 Kubernetes 에서 실행되면 liveness, readiness 프로브를 자동으로 켜 주고, 아니면 `management.endpoint.health.probes.enabled=true` 로 켭니다. 예제는 그 프로브 엔드포인트와 우아한 종료 설정(`server.shutdown=graceful`)을 전제로 합니다.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orders-api
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  template:
    metadata:
      labels:
        app: orders-api
    spec:
      containers:
        - name: app
          image: registry.example.com/orders-api:1.0.0
          ports:
            - containerPort: 8080
          envFrom:
            - configMapRef:
                name: orders-api-config
            - secretRef:
                name: orders-api-secret
          resources:
            requests:
              cpu: 250m
              memory: 512Mi
            limits:
              memory: 768Mi
          startupProbe:
            httpGet:
              path: /actuator/health/liveness
              port: 8080
            periodSeconds: 5
            failureThreshold: 30
          livenessProbe:
            httpGet:
              path: /actuator/health/liveness
              port: 8080
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /actuator/health/readiness
              port: 8080
            periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: orders-api
spec:
  selector:
    app: orders-api
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: orders-api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: orders-api
  minReplicas: 2
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

예제에서 CPU limit 은 일부러 두지 않았는데, CPU 상한은 JVM 기동 때 스로틀링으로 느려지는 원인이 되기도 해서 requests 만 지정하는 구성을 많이 씁니다. 이건 팀마다 의견이 갈리니 환경에 맞게 정하면 됩니다. HPA 의 70% 는 `requests.cpu` 250m 기준이라 실제 사용량과 동떨어지면 확장 시점도 엉뚱해집니다.

적용과 확인은 이렇게 합니다.

```bash
kubectl apply -f orders-api.yaml
kubectl rollout status deployment/orders-api
kubectl get pods -l app=orders-api
kubectl rollout undo deployment/orders-api
```

## 네임스페이스와 RBAC

네임스페이스는 클러스터 하나를 논리적으로 나누는 단위로, 환경(dev, staging)이나 팀별 구분, 이름 충돌 방지, 리소스 쿼터에 씁니다. 여러 팀이 쓰면 접근 통제는 RBAC 로 합니다. Role 이 "어떤 리소스에 어떤 동작을 허용하는지"를 정의하고, RoleBinding 이 그 권한을 사용자나 ServiceAccount 에 연결합니다. CI 계정에는 해당 네임스페이스의 Deployment 갱신 권한만 주는 식으로 최소 권한을 지킵니다. 네임스페이스는 보안 경계보다 관리 경계에 가깝습니다. 네트워크 격리는 NetworkPolicy 를 따로 걸어야 합니다.

## 관리형 서비스

컨트롤 플레인을 직접 설치하고 업그레이드하는 일은 피하는 게 현실적입니다. 클라우드 3사가 모두 관리형을 제공합니다. AWS 는 EKS, Azure 는 AKS, Google Cloud 는 GKE 입니다. 컨트롤 플레인 운영은 사업자가 맡고 사용자는 워커 노드와 워크로드를 다룹니다.

GKE 의 Autopilot 모드는 노드와 인프라 관리까지 Google 이 맡고, 일반 워크로드는 Pod 단위로 과금해 노드 크기와 개수를 고민할 부담이 줄어듭니다.

## Kubernetes 가 과한 경우

서비스가 두세 개이고 팀이 작다면 Kubernetes 는 과합니다. 클러스터 업그레이드, 애드온 관리, 네트워크와 보안 설정, 장애 때 읽어야 하는 YAML 과 이벤트까지 운영 지식이 꽤 필요하고, 그 비용을 감수할 만큼 얻는 게 있어야 합니다.

- 컨테이너 하나에 HTTPS 만 붙이면 되는 서비스는 Cloud Run, Azure Container Apps, Heroku 류의 PaaS 로 충분합니다.
- AWS 에 머문다면 ECS 가 훨씬 단순하고 핵심 기능은 대부분 갖고 있습니다.
- 서비스가 많고 팀이 여럿이고 배포 패턴이 다양하며 멀티 클라우드나 온프레미스 이식성이 필요하면 그때 Kubernetes 가 값을 합니다.

서비스를 나눌 필요가 먼저인지는 [모놀리스와 마이크로서비스](/posts/monolith-vs-microservices/) 글에서 다뤘습니다. 서비스가 하나뿐인데 Kubernetes 부터 도입하면 순서가 뒤집힌 겁니다.

## 릴리스 주기와 버전

Kubernetes 는 SemVer(x.y.z)를 따르고 릴리스 브랜치는 가장 최근 minor 세 개에 대해 유지되며, 1.19 이후 버전은 대략 1년 동안 패치를 받습니다. 지원 중인 버전은 이렇습니다.

| minor | 최신 패치            | 지원 종료  |
| ----- | -------------------- | ---------- |
| 1.37  | 1.37.1 (2026-09-15)  | 2027-10-28 |
| 1.36  | 1.36.5 (2026-09-15)  | 2027-06-28 |
| 1.35  | 1.35.9 (2026-09-15)  | 2027-02-28 |
| 1.34  | 1.34.12 (2026-09-15) | 2026-10-27 |

가장 최신 minor 는 1.37 입니다. 지원 기간이 1년 남짓이라 직접 운영하는 클러스터는 업그레이드를 꾸준히 따라가야 하고, 이 부담이 관리형을 고르는 이유가 됩니다. 관리형은 사업자의 지원 버전을 문서로 확인해야 합니다.

## 참고 자료

- [Kubernetes: Releases](https://kubernetes.io/releases/)
- [Kubernetes: Cluster Architecture / Components](https://kubernetes.io/docs/concepts/overview/components/)
- [Kubernetes: Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/)
- [Kubernetes Blog: Gateway API v1.0 GA](https://kubernetes.io/blog/2023/10/31/gateway-api-ga/)
- [Kubernetes Blog: Dockershim Removal FAQ](https://kubernetes.io/blog/2022/02/17/dockershim-faq/)
- [Kubernetes Blog: Kubernetes v1.24 Release Announcement](https://kubernetes.io/blog/2022/05/03/kubernetes-1-24-release-announcement/)
- [Kubernetes: Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
- [Kubernetes: Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)
- [Kubernetes: Configure Liveness, Readiness and Startup Probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
- [Google Kubernetes Engine: Autopilot overview](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/autopilot-overview)
