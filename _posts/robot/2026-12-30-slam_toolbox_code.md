---
layout: single
title: "slam_toolbox.yaml [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

slam_toolbox가 지도를 만들 때 쓰는 좌표 이름, 지도 해상도, 스캔을 맞추는 기준을 정합니다. 적어 둔 값 중 공식 예시 설정과 다른 것은 LiDAR 거리 범위 두 개뿐이며, 우리 센서에 맞춘 값입니다. 개념은 [SLAM과 map→odom](/robot/slam_map_odom/), [스캔 매칭](/robot/scan_matching/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. 대신 알아 둘 설정 키를 정리합니다. 뜻은 [slam_toolbox README](https://github.com/SteveMacenski/slam_toolbox#configuration)를 기준으로 했습니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| `solver_plugin` | 스캔들의 위치를 한꺼번에 맞추는 계산기 | `solver_plugins::CeresSolver` |
| `mode` | 지도 만들기 또는 위치 찾기 | `mapping` |
| `odom_frame`, `map_frame`, `base_frame` | TF에서 쓸 좌표 이름 | `odom`, `map`, `base_footprint` |
| `scan_topic` | LiDAR 토픽. `/`로 시작하는 전체 이름으로 적음 | `/scan` |
| `transform_publish_period` | map→odom을 보내는 간격. 0이면 보내지 않음 | 0.02초 |
| `map_update_interval` | 지도를 갱신하는 간격 | 5.0초 |
| `resolution` | 지도 한 칸의 크기 | 0.05 m |
| `min_laser_range`, `max_laser_range` | 지도를 그릴 때 쓸 거리 범위 | 0.12 m, 12.0 m (공식 예시는 0, 20) |
| `minimum_travel_distance`, `minimum_travel_heading` | 새 스캔을 처리하기 전에 움직여야 할 거리와 각도 | 0.5 m, 0.5 rad |
| `use_scan_matching` | 스캔을 맞춰 보며 오도메트리 위치를 보정할지 | `true` |
| `do_loop_closing` | 왔던 곳에 돌아왔을 때 쌓인 오차를 고칠지 | `true` |
| `loop_search_maximum_distance` | 왔던 곳인지 찾아볼 거리 | 3.0 m |

`ceres_`로 시작하는 값은 계산기 내부의 풀이 방법이라 공식 예시 그대로 두었습니다. 각 방법의 자세한 설명은 [Ceres Solver 문서](http://ceres-solver.org/nnls_solving.html)에 있습니다.

## 전체 코드

```yaml
slam_toolbox:  # 설정을 받을 노드 이름
  ros__parameters:  # 아래가 ROS 2 파라미터라는 표시
    solver_plugin: solver_plugins::CeresSolver  # 위치들을 한꺼번에 맞추는 계산기로 Ceres를 씀
    ceres_linear_solver: SPARSE_NORMAL_CHOLESKY  # Ceres 안에서 연립방정식을 푸는 방법
    ceres_preconditioner: SCHUR_JACOBI  # 계산을 빨리 끝내도록 돕는 전처리 방법
    ceres_trust_strategy: LEVENBERG_MARQUARDT  # 답을 조금씩 고쳐 가는 방법
    ceres_dogleg_type: TRADITIONAL_DOGLEG  # 위의 값이 DOGLEG일 때만 쓰는 세부 방법
    ceres_loss_function: None  # 튀는 값을 약하게 보는 처리. 쓰지 않음

    odom_frame: odom  # 바퀴로 잰 위치의 기준 좌표
    map_frame: map  # 지도의 기준 좌표
    base_frame: base_footprint  # 로봇의 기준 좌표. 로봇 아래 바닥점
    scan_topic: /scan  # LiDAR 측정값을 받을 토픽
    use_map_saver: true  # 지도 저장 기능을 켬
    mode: mapping  # 지도 만들기 모드

    debug_logging: false  # 자세한 기록은 끔
    throttle_scans: 1  # 측정값을 몇 개마다 하나 쓸지. 1은 모두
    transform_publish_period: 0.02  # map → odom을 0.02초마다 보냄
    map_update_interval: 5.0  # 지도를 5초마다 갱신
    resolution: 0.05  # 지도 한 칸은 0.05 m
    min_laser_range: 0.12  # 지도에 쓸 최소 거리. 우리 LiDAR에 맞춤
    max_laser_range: 12.0  # 지도에 쓸 최대 거리. 우리 LiDAR에 맞춤
    minimum_time_interval: 0.5  # 처리할 측정값 사이의 최소 간격 0.5초
    transform_timeout: 0.2  # 좌표 변환을 기다리는 시간 0.2초
    tf_buffer_duration: 30.0  # 좌표 변환을 30초 동안 보관
    stack_size_to_use: 40000000  # 큰 지도를 파일로 저장할 때 쓸 메모리(바이트)
    enable_interactive_mode: true  # 지도를 손으로 고치는 모드를 쓸 수 있게 함

    use_scan_matching: true  # 스캔끼리 겹쳐 보며 위치를 보정
    use_scan_barycenter: true  # 스캔 사이 거리를 측정점들의 중심으로 잼
    minimum_travel_distance: 0.5  # 약 0.5 m 움직여야 새 스캔을 처리
    minimum_travel_heading: 0.5  # 0.5 rad(약 29도) 넘게 돌았는지도 봄. 제자리 회전만으로는 부족함
    scan_buffer_size: 10  # 최근 스캔 10개를 묶어 비교에 씀
    scan_buffer_maximum_scan_distance: 10.0  # 묶음의 처음과 끝 스캔 사이 최대 거리 10 m
    link_match_minimum_response_fine: 0.1  # 스캔을 이을 때 필요한 최소 일치 점수
    link_scan_maximum_distance: 1.5  # 이어 줄 스캔 사이의 최대 거리 1.5 m
    loop_search_maximum_distance: 3.0  # 왔던 곳인지 찾아볼 범위 3 m
    do_loop_closing: true  # 왔던 곳에 돌아오면 쌓인 오차를 고침
    loop_match_minimum_chain_size: 10  # 왔던 곳을 찾을 때 필요한 최소 스캔 묶음 길이
    loop_match_maximum_variance_coarse: 3.0  # 대강 맞출 때 허용하는 최대 흩어짐(분산)
    loop_match_minimum_response_coarse: 0.35  # 대강 맞출 때 필요한 최소 일치 점수
    loop_match_minimum_response_fine: 0.45  # 자세히 맞출 때 필요한 최소 일치 점수
```

## 이어지는 글

- [SLAM과 map→odom](/robot/slam_map_odom/) · 개념 → 코드: 지도를 만들 때 쓰는 좌표 이름과 옵션
- [slam.launch.py](/robot/slam_launch_code/) · 설정: SLAM 실행에 설정값을 넘김
