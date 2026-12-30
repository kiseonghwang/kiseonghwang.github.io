---
layout: single
title: "test_map_metrics.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

`map_metrics.py`의 `distance_to_box`가 거리를 맞게 재는지 시험합니다. **점이 상자 안에 있을 때, 테두리 위에 있을 때, 옆·아래에 있을 때, 모서리 바깥에 있을 때**를 확인합니다. 개념은 [점유 격자](/robot/occupancy_grid/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`pytest.approx`](https://docs.pytest.org/en/stable/reference/reference.html#pytest-approx) | 소수 계산의 아주 작은 오차를 허용하고 비교하게 해 줌 | 기대하는 거리 | `==`로 비교할 수 있는 기대값 객체 |
| [`math.hypot`](https://docs.python.org/3/library/math.html#math.hypot) | 가로·세로로 직선 거리를 구함 (피타고라스) | `3.0`, `4.0` | `5.0` |

이름이 `test_`로 시작하는 함수는 pytest가 찾아 실행하고, `assert` 뒤의 조건이 거짓이면 실패로 알려 줍니다.

## 전체 코드

```python
"""Unit tests for distance_to_box in map_metrics.py (C3)."""  # 파일 설명: 점과 상자 사이 거리 계산 테스트
import math  # 직선 거리 계산에 사용

import pytest  # 테스트 도구

from guide_robot_mapping.map_metrics import Box2D, distance_to_box  # 시험할 상자 클래스와 거리 함수


def test_distance_to_box_inside_and_on_edge() -> None:  # 점이 상자 안이나 테두리에 있는 경우
    box = Box2D(0.0, 2.0, 0.0, 1.0)  # 가로 2 m, 세로 1 m 상자
    assert distance_to_box(1.0, 0.5, box) == pytest.approx(0.0)  # 한가운데 점은 거리 0
    assert distance_to_box(0.0, 0.5, box) == pytest.approx(0.0)  # 왼쪽 테두리 위의 점도 거리 0


def test_distance_to_box_sides_and_corner() -> None:  # 점이 상자 바깥에 있는 경우
    box = Box2D(0.0, 2.0, 0.0, 1.0)  # 같은 크기의 상자
    assert distance_to_box(3.5, 0.5, box) == pytest.approx(1.5)  # 오른쪽으로 1.5 m 떨어짐
    assert distance_to_box(1.0, -2.0, box) == pytest.approx(2.0)  # 아래로 2 m 떨어짐
    assert distance_to_box(5.0, 5.0, box) == pytest.approx(math.hypot(3.0, 4.0))  # 모서리에서 가로 3, 세로 4 떨어져 거리 5
```

## 이어지는 글

- [map_metrics.py](/robot/map_metrics_code/) · 시험: 상자까지의 거리 계산이 맞는지 확인
