---
layout: single
title: "nav2.yaml [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

Nav2의 모든 노드가 쓰는 설정 파일입니다. 공식 기본 파일을 복사해 필요한 값만 바꿨습니다. 전체는 500줄이 넘어, 여기에는 **주행 성격을 정하는 12개 항목과 그 주변만** 옮겼습니다. 주석의 `[1]`~`[12]`가 그 항목입니다.

## 먼저 볼 곳

| 묶음 | 번호 | 정하는 것 | 자세한 글 |
|---|---|---|---|
| 내 위치 | 1~3 | 시작 위치, 파티클 수, 갱신 조건 | [AMCL](/robot/amcl/) |
| 몸집과 여유 | 4~7 | 몸체 모양, 벽에서 떨어지는 정도 | [Costmap](/robot/costmap/) |
| 운전과 도착 | 8~12 | 속도, 바라보는 거리, 도착 기준, 감속 | [Planner와 Controller](/robot/planner_controller/) |

값을 조절할 때는 한 번에 하나만 바꾸고 결과를 적습니다. 두 개를 함께 바꾸면 무엇 때문에 달라졌는지 알 수 없습니다.

## 핵심 코드

```yaml
# =============================================================================
# [설정 파일 읽는 법]
#
# 노드 이름:              설정을 받을 노드
#   ros__parameters:      아래 값이 ROS 2 파라미터라는 표시 (밑줄 두 개)
#     이름: 값            파라미터 하나
#
# plugin  : 그 역할을 실제로 맡을 부품(클래스)의 이름. 이 줄만 바꾸면 방식이 바뀜
# plugins : costmap에 차례로 쌓을 층(layer)의 목록
#   - static_layer    : 저장한 지도의 벽
#   - obstacle_layer  : 라이다로 지금 본 장애물
#   - inflation_layer : 장애물 주변에 퍼뜨린 비용
# =============================================================================
amcl:  # 위치 추정 노드
  ros__parameters:  # 파라미터 시작
    min_particles: 500  # [2] 파티클 최소 개수
    max_particles: 2000  # [2] 파티클 최대 개수
    update_min_d: 0.25  # [3] 0.25 m 넘게 움직이면 갱신
    update_min_a: 0.2  # [3] 0.2 rad(약 11°) 넘게 돌면 갱신
    set_initial_pose: true  # [1] 아래 위치에서 시작한다고 알려 줌
    initial_pose:  # [1] 시작 위치. 로봇이 생성되는 곳과 같아야 함
      x: 0.0  # x 좌표(m)
      y: 0.0  # y 좌표(m)
      z: 0.0  # 높이(m)
      yaw: 0.0  # 방향(rad)

controller_server:  # 경로를 따라갈 속도를 계산하는 노드
  ros__parameters:  # 파라미터 시작
    controller_frequency: 20.0  # 1초에 20번 계산
    general_goal_checker:  # 도착했는지 판정하는 부품
      plugin: "nav2_controller::SimpleGoalChecker"  # 거리와 각도로 판정
      xy_goal_tolerance: 0.15  # [11] 0.15 m 안이면 도착
      yaw_goal_tolerance: 0.15  # [11] 0.15 rad(약 8.6°) 안이면 도착
    FollowPath:  # 경로를 따라가는 부품
      plugin: "nav2_regulated_pure_pursuit_controller::RegulatedPurePursuitController"  # [8] RPP를 씀
      max_linear_vel: 0.4  # [9] 최고 0.4 m/s. 안전 게이트 한계 0.6보다 낮게
      lookahead_dist: 0.5  # [10] 경로 위 0.5 m 앞을 쫓아감

local_costmap:  # 지역 costmap (바깥 이름은 네임스페이스)
  local_costmap:  # 노드 이름
    ros__parameters:  # 파라미터 시작
      update_frequency: 5.0  # 1초에 5번 갱신
      rolling_window: true  # 로봇을 따라 움직이는 창
      width: 3  # 가로 3 m
      height: 3  # 세로 3 m
      footprint: "[[0.27, 0.19], [0.27, -0.19], [-0.13, -0.19], [-0.13, 0.19]]"  # [4] 몸체 네 꼭짓점(m). 앞이 긺
      plugins: ["obstacle_layer", "inflation_layer"]  # [7] 라이다 장애물 + 비용 퍼뜨리기
      inflation_layer:  # 비용을 퍼뜨리는 층
        plugin: "nav2_costmap_2d::InflationLayer"  # 층의 종류
        cost_scaling_factor: 3.0  # [6] 비용이 줄어드는 속도. 크면 벽에 더 붙음
        inflation_radius: 0.70  # [5] 장애물에서 0.70 m까지 비용을 퍼뜨림

global_costmap:  # 전역 costmap (바깥 이름은 네임스페이스)
  global_costmap:  # 노드 이름
    ros__parameters:  # 파라미터 시작
      update_frequency: 1.0  # 1초에 1번 갱신
      footprint: "[[0.27, 0.19], [0.27, -0.19], [-0.13, -0.19], [-0.13, 0.19]]"  # [4] 지역 costmap과 같은 몸체
      plugins: ["static_layer", "obstacle_layer", "inflation_layer"]  # 저장한 지도 + 라이다 장애물 + 비용 퍼뜨리기
      inflation_layer:  # 비용을 퍼뜨리는 층
        plugin: "nav2_costmap_2d::InflationLayer"  # 층의 종류
        cost_scaling_factor: 3.0  # [6] 지역 costmap과 같은 값
        inflation_radius: 0.70  # [5] 지역 costmap과 같은 값

collision_monitor:  # 마지막으로 충돌을 살피는 노드
  ros__parameters:  # 파라미터 시작
    cmd_vel_in_topic: "cmd_vel_smoothed"  # 받는 속도
    cmd_vel_out_topic: "cmd_vel"  # 내보내는 속도. 안전 게이트로 이어짐
    FootprintApproach:  # 몸체 모양으로 충돌을 예측하는 규칙
      action_type: "approach"  # 충돌까지 남은 시간을 지키도록 감속
      time_before_collision: 1.2  # [12] 1.2초 안에 부딪힐 것 같으면 감속
```

## 이어지는 글

- [Planner와 Controller](/robot/planner_controller/) · 개념 → 코드: 제어기 종류와 속도, 도착 기준을 정함
- [Costmap과 Inflation](/robot/costmap/) · 개념 → 코드: 몸체 모양과 여유 폭을 정함
- [nav2.launch.py](/robot/nav2_launch_code/) · 설정: Nav2 실행에 설정값을 넘김
