---
layout: single
title: "Planner와 Controller [개념]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

**한 줄 요약:** Planner는 목적지까지의 길을 그리고, Controller는 그 길을 따라갈 속도를 계산하며, Behavior Tree는 막혔을 때 다시 시도할 순서를 정합니다.

## 직관

내비게이션은 지도에 파란 선을 그려 줄 뿐, 핸들을 돌리지는 않습니다. 운전자는 파란 선에서 조금 앞쪽을 바라보며 핸들과 액셀을 조절합니다. 바로 발밑을 보면 차가 비틀거리고, 너무 먼 곳을 보면 모퉁이를 가로지르게 됩니다.

길이 막히면 조수가 적어 둔 순서를 꺼냅니다. "지도를 다시 확인하고, 둘러보고, 잠깐 기다리고, 조금 물러나 보자."

## 조금 더 깊게

파란 선을 그리는 쪽이 Planner(전역 경로 계획기), 운전자가 Controller(경로 추종 제어기), 조수의 순서표가 Behavior Tree(행동 트리)입니다.

### Planner: NavFn

NavFn은 [전역 costmap](/robot/costmap/)에서 비용의 합이 가장 작은 길을 찾습니다. 다익스트라(Dijkstra)와 A* 중에서 고를 수 있고, 이 프로젝트는 다익스트라를 씁니다.

### Controller: RPP

RPP(Regulated Pure Pursuit)는 경로에서 일정 거리 앞의 한 점을 쫓아갑니다. 그 거리가 `lookahead_dist`입니다. 점을 향해 가려면 얼마나 휘어야 하는지(곡률) 구해 속도로 바꾸고, 급한 커브나 장애물 근처에서는 스스로 느려집니다.

RPP는 장애물을 **옆으로 피하지 않습니다**. 경로를 충실히 따라가다가 곧 부딪힐 것 같으면 멈춥니다. 돌아가는 길은 Planner가 새로 그려야 합니다.

### 실패했을 때 증상이 다르다

| | Planner 실패 | Controller 실패 |
|---|---|---|
| 보이는 모습 | 경로 선이 아예 안 나옴 | 선은 있는데 떨거나 못 따라감 |
| 먼저 볼 곳 | 목표점이 벽 안인지, 통로가 몸체보다 좁은지 | `lookahead_dist`, 속도, 지역 costmap |

### Behavior Tree: 막히면 어떻게 할까

`bt_navigator`는 평소에 1초마다 새 경로가 필요한지 확인하며 주행을 이어 갑니다. 실패하면 먼저 관련 costmap을 지우고 다시 해 봅니다. 그래도 안 되면 기본 트리는 다음 순서로 복구 동작을 하나씩 시도하고, 그때마다 주행을 다시 해 봅니다.

1. 지역과 전역 costmap 지우기
2. 제자리에서 90° 회전
3. 5초 기다리기
4. 0.30 m 후진

## 프로젝트에서의 역할

| 설정 | 값 | 뜻 |
|---|---|---|
| `FollowPath.plugin` | RPP | 원리가 단순하고 가벼운 제어기 |
| `max_linear_vel` | 0.4 m/s | 안전 게이트의 한계 0.6 m/s보다 낮게 |
| `lookahead_dist` | 0.5 m | 짧으면 흔들리고, 길면 모퉁이를 자름 |
| `xy_goal_tolerance`, `yaw_goal_tolerance` | 0.15 m, 0.15 rad | 도착으로 인정하는 오차 (기본값 0.25) |
| `time_before_collision` | 1.2초 | 이 시간 안에 부딪힐 것 같으면 감속 |

`max_linear_vel`은 오래된 자료에 `desired_linear_vel`로 나옵니다. Nav2 1.5.2에서는 이름이 바뀌었습니다. `time_before_collision`은 RPP가 아니라 그 뒤에서 속도를 한 번 더 살피는 `collision_monitor`의 설정입니다.

## 이어지는 글

- [Nav2 자율주행](/robot/nav2/) · 구성: 길 짜기와 따라가기를 두 서버가 나눠 맡음
- [Costmap과 Inflation](/robot/costmap/) · 데이터 전달: 비용을 보고 길과 속도를 정함
- [nav2.yaml](/robot/nav2_yaml_code/) · 개념 → 코드: 제어기 종류와 속도, 도착 기준을 정함
