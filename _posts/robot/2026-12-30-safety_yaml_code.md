---
layout: single
title: "safety.yaml [코드]"
categories: Robot
tag: [ROS2, Safety]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

안전 게이트 노드가 쓸 시간 제한과 속도 상한을 정합니다. 코드를 고치지 않고 이 파일만 바꿔 값을 조절할 수 있습니다. 개념은 [안전 게이트](/robot/safety_gate/), [Parameter](/robot/parameter/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. 대신 설정 키를 정리합니다. 파일 형식은 [ROS 2 파라미터 문서](https://docs.ros.org/en/jazzy/How-To-Guides/Node-arguments.html)를 따릅니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| `cmd_vel_gate` | 설정을 받을 노드 이름 | [cmd_vel_gate.py](/robot/cmd_vel_gate_code/)의 노드 |
| `ros__parameters` | 아래 값이 파라미터라는 표시. 밑줄이 두 개 | 파라미터 4개 |
| `timeout_s` | 명령이 이 시간 넘게 끊기면 정지 | 0.5초 |
| `rate_hz` | 1초에 검사하고 내보내는 횟수 | 20번 |
| `max_linear_mps` | 앞뒤 속도 상한 | 0.6 m/s |
| `max_angular_radps` | 회전 속도 상한 | 1.5 rad/s |

## 전체 코드

```yaml
cmd_vel_gate:  # 설정을 받을 노드 이름
  ros__parameters:  # 아래가 ROS 2 파라미터라는 표시
    timeout_s: 0.5  # 0.5초 넘게 명령이 없으면 정지
    rate_hz: 20.0  # 1초에 20번 검사하고 내보냄
    max_linear_mps: 0.6  # 앞뒤 속도 최대 0.6 m/s
    max_angular_radps: 1.5  # 회전 속도 최대 1.5 rad/s
```

## 이어지는 글

- [cmd_vel_gate.py](/robot/cmd_vel_gate_code/) · 설정: 시간 초과와 속도 상한 값을 게이트에 넘김
