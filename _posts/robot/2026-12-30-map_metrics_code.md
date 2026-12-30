---
layout: single
title: "map_metrics.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

만든 지도를 실제 방(`test_room.sdf`)의 치수와 비교해 **벽 오차, 방 크기, 빈 공간을 채운 비율**을 숫자로 계산합니다. 개념은 [점유 격자](/robot/occupancy_grid/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`dataclasses.dataclass`](https://docs.python.org/3/library/dataclasses.html) | 필드 선언만으로 `__init__` 등을 만드는 데코레이터 | `frozen=True`: 만든 뒤 필드 변경 금지 | 처리된 클래스 |
| [`max`](https://docs.python.org/3/library/functions.html#max) | 가장 큰 값 고르기 | 상자를 벗어난 거리 후보 셋, 좌표 목록 | 가장 큰 값 |
| [`min`](https://docs.python.org/3/library/functions.html#min) | 가장 작은 값 고르기 | 상자별 거리, 좌표 목록 | 가장 작은 값 |
| [`math.hypot`](https://docs.python.org/3/library/math.html#math.hypot) | 가로·세로로 직선 거리를 구함 (피타고라스) | `dx`, `dy` | 거리(소수) |
| [`np.where`](https://numpy.org/doc/stable/reference/generated/numpy.where.html) | 조건에 맞는 칸의 번호를 찾음 | 밝기 조건 (예: `gmap.data <= 50`) | (행 번호 배열, 열 번호 배열) |
| [`len`](https://docs.python.org/3/library/functions.html#len) | 개수 세기 | `rows`: 찾은 칸의 행 번호 | 정수 |
| [`float`](https://docs.python.org/3/library/functions.html#float) | 값을 소수로 변환 | NumPy 숫자, 개수, `'nan'`(숫자 아님) | 소수 |
| [`zip`](https://docs.python.org/3/library/functions.html#zip) | 두 목록을 짝지어 하나씩 꺼냄 | `rows`, `cols` | (행, 열) 짝을 주는 반복자 |
| [`int`](https://docs.python.org/3/library/functions.html#int) | 값을 정수로 변환 | 행·열 번호, 배열 크기 | 정수 |
| [`append`](https://docs.python.org/3/library/stdtypes.html#sequence.append) | 목록 끝에 값을 더함 | 거리나 좌표 | 없음 |
| [`np.asarray`](https://numpy.org/doc/stable/reference/generated/numpy.asarray.html) | 목록을 숫자 배열로 바꿈 | `errors`, `dtype=float`: 소수 | NumPy 배열 |
| [`np.mean`](https://numpy.org/doc/stable/reference/generated/numpy.mean.html) | 평균 계산 | `arr`: 거리 배열 | 평균값 |
| [`np.percentile`](https://numpy.org/doc/stable/reference/generated/numpy.percentile.html) | 작은 값부터 줄 세워 그 % 위치의 값을 구함 | `arr`, `95` | 95% 위치의 값 |
| [`ndarray.size`](https://numpy.org/doc/stable/reference/generated/numpy.ndarray.size.html) | 배열에 든 값의 개수를 나타내는 속성 | 없음 | 정수 |
| [`range`](https://docs.python.org/3/library/functions.html#func-range) | 0부터 차례로 번호를 만듦 | 지도의 줄 수, 칸 수 | 번호 묶음 |
| [`any`](https://docs.python.org/3/library/functions.html#any) | 하나라도 참인지 확인 | 칸이 각 장애물 안에 있는지 | `True` 또는 `False` |

타입 표시 [`Sequence`](https://docs.python.org/3/library/typing.html#typing.Sequence)는 "순서 있는 묶음", [`Dict[str, float]`](https://docs.python.org/3/library/typing.html#typing.Dict)는 "이름으로 숫자를 찾는 묶음"을 뜻합니다.

## 전체 코드

```python
# 파일 설명: 실제 방 치수를 정답으로 놓고 지도의 정확도를 계산
"""Map accuracy metrics against test_room.sdf ground truth.
"""
from dataclasses import dataclass  # 값 묶음 클래스를 짧게 만드는 도구
import math  # 직선 거리 계산에 사용
from typing import Dict, Sequence, Tuple  # 타입 표시용

import numpy as np  # 숫자 배열 라이브러리

from guide_robot_mapping.grid_map import GridMap  # 칸 번호를 좌표로 바꾸는 지도 클래스


@dataclass(frozen=True)  # 만든 뒤 못 바꾸게 고정
class Box2D:  # 위에서 본 직사각형 하나 (벽이나 상자)
    """Axis-aligned 2D rectangle [xmin, xmax] x [ymin, ymax] in meters."""  # 클래스 설명: 기울지 않은 직사각형. 단위는 미터

    xmin: float  # 왼쪽 끝 x
    xmax: float  # 오른쪽 끝 x
    ymin: float  # 아래쪽 끝 y
    ymax: float  # 위쪽 끝 y


TEST_ROOM_BOXES: Tuple[Box2D, ...] = (  # 정답으로 쓸 실제 벽 4개와 상자 2개
    Box2D(-4.05, 4.05, 2.95, 3.05),  # 북쪽 벽
    Box2D(-4.05, 4.05, -3.05, -2.95),  # 남쪽 벽
    Box2D(3.95, 4.05, -3.00, 3.00),  # 동쪽 벽
    Box2D(-4.05, -3.95, -3.00, 3.00),  # 서쪽 벽
    Box2D(1.75, 2.25, 0.75, 1.25),  # 상자 A
    Box2D(-1.90, -1.10, -1.40, -1.00),  # 상자 B
)  # 정답 목록 끝

TEST_ROOM_INNER = Box2D(-3.95, 3.95, -2.95, 2.95)  # 벽 안쪽의 방 범위 (7.9 × 5.9 m)
TEST_ROOM_OBSTACLES: Tuple[Box2D, ...] = TEST_ROOM_BOXES[4:]  # 앞의 벽 4개를 뺀 상자 2개

OCCUPIED_MAX_PIXEL = 50  # 밝기가 50 이하면 벽으로 봄
FREE_MIN_PIXEL = 250  # 밝기가 250 이상이면 빈 공간으로 봄


def distance_to_box(x: float, y: float, box: Box2D) -> float:  # 점에서 직사각형까지의 가장 짧은 거리
    """Return shortest Euclidean distance from point (x, y) to box (0.0 if inside)."""  # 함수 설명: 점이 상자 안에 있으면 0
    dx = max(box.xmin - x, 0.0, x - box.xmax)  # 왼쪽이나 오른쪽으로 벗어난 거리. 안 벗어나면 0
    dy = max(box.ymin - y, 0.0, y - box.ymax)  # 아래나 위로 벗어난 거리. 안 벗어나면 0
    return math.hypot(dx, dy)  # 가로·세로 거리로 직선 거리를 구함


def wall_error_stats(  # 지도 벽이 실제 벽에서 얼마나 어긋났는지 계산
    gmap: GridMap,  # 채점할 지도
    boxes: Sequence[Box2D] = TEST_ROOM_BOXES,  # 비교할 실제 벽·상자
) -> Tuple[float, float, int]:  # (평균, 95% 값, 벽 칸 수)를 돌려줌
    """Compute (mean_m, p95_m, occupied_count) from occupied cells to nearest box."""  # 함수 설명: 벽으로 표시된 칸마다 가장 가까운 실제 벽·상자까지 잼
    rows, cols = np.where(gmap.data <= OCCUPIED_MAX_PIXEL)  # 벽으로 표시된 칸을 모두 찾음
    if len(rows) == 0:  # 벽 칸이 하나도 없으면
        return float('nan'), float('nan'), 0  # 오차를 계산할 수 없어 NaN과 0을 돌려줌

    errors = []  # 칸마다 잰 오차를 모을 목록
    for r, c in zip(rows, cols):  # 벽 칸을 하나씩 꺼냄
        x, y = gmap.cell_to_world(int(r), int(c))  # 칸 번호를 실제 좌표로 바꿈
        errors.append(min(distance_to_box(x, y, b) for b in boxes))  # 가장 가까운 벽·상자까지의 거리를 추가

    arr = np.asarray(errors, dtype=float)  # 목록을 숫자 배열로 바꿈
    return float(np.mean(arr)), float(np.percentile(arr, 95)), int(arr.size)  # 평균, 95% 값, 칸 수를 돌려줌


def room_dimensions(gmap: GridMap) -> Tuple[float, float]:  # 지도에서 방의 가로·세로를 잼
    """Estimate inner room (width_x_m, height_y_m) from free cells."""  # 함수 설명: 빈 칸이 퍼진 범위로 방 크기를 구함
    rows, cols = np.where(gmap.data >= FREE_MIN_PIXEL)  # 빈 공간으로 표시된 칸을 모두 찾음
    if len(rows) == 0:  # 빈 칸이 하나도 없으면
        return 0.0, 0.0  # 크기를 0으로 돌려줌

    xs = []  # x 좌표를 모을 목록
    ys = []  # y 좌표를 모을 목록
    for r, c in zip(rows, cols):  # 빈 칸을 하나씩 꺼냄
        x, y = gmap.cell_to_world(int(r), int(c))  # 칸 번호를 실제 좌표로 바꿈
        xs.append(x)  # x 추가
        ys.append(y)  # y 추가

    width_x = (max(xs) - min(xs)) + gmap.resolution  # 양 끝 칸 가운데 사이의 거리에 칸 하나 크기를 더함
    height_y = (max(ys) - min(ys)) + gmap.resolution  # 세로도 같은 방법
    return float(width_x), float(height_y)  # 가로, 세로(m)를 돌려줌


def free_coverage(  # 실제 빈 공간을 지도가 얼마나 채웠는지 계산
    gmap: GridMap,  # 채점할 지도
    inner: Box2D = TEST_ROOM_INNER,  # 방 안쪽 범위
    obstacles: Sequence[Box2D] = TEST_ROOM_OBSTACLES,  # 방 안의 상자들
) -> float:  # 0~1 사이 비율을 돌려줌
    """Return fraction [0.0, 1.0] of true free space marked as free in the map."""  # 함수 설명: 실제 빈 곳 중 지도에도 비었다고 나온 비율
    total_free = 0  # 실제로 비어 있는 칸 수
    marked_free = 0  # 그중 지도도 비었다고 표시한 칸 수

    for r in range(gmap.height):  # 모든 줄을 차례로
        for c in range(gmap.width):  # 그 줄의 모든 칸을 차례로
            x, y = gmap.cell_to_world(r, c)  # 칸 번호를 실제 좌표로 바꿈
            if not (inner.xmin < x < inner.xmax and inner.ymin < y < inner.ymax):  # 방 안쪽이 아니면
                continue  # 건너뜀
            in_obstacle = any(  # 상자 하나에라도 들어가는지
                b.xmin <= x <= b.xmax and b.ymin <= y <= b.ymax for b in obstacles  # 상자의 가로·세로 범위 안인지 확인
            )  # 확인 끝
            if in_obstacle:  # 상자 안이면
                continue  # 빈 공간이 아니므로 건너뜀
            total_free += 1  # 실제 빈 칸으로 셈
            if gmap.data[r, c] >= FREE_MIN_PIXEL:  # 지도에도 비었다고 나왔으면
                marked_free += 1  # 맞힌 칸으로 셈

    return (marked_free / total_free) if total_free > 0 else 0.0  # 비율 계산. 빈 칸이 없으면 0


def evaluate_test_room(gmap: GridMap) -> Dict[str, float]:  # 세 가지 채점을 한꺼번에 실행
    """Run E4, E5, E6 metrics on a test_room map."""  # 함수 설명: E4(벽), E5(크기), E6(빈 공간) 지표를 계산
    mean_err, p95_err, occ_count = wall_error_stats(gmap)  # 벽 오차
    width_x, height_y = room_dimensions(gmap)  # 방 크기
    coverage = free_coverage(gmap)  # 빈 공간 비율
    return {  # 이름을 붙여 묶어서 돌려줌
        'wall_mean_m': mean_err,  # 벽 오차 평균(m)
        'wall_p95_m': p95_err,  # 벽 오차 95% 값(m)
        'occupied_cells': float(occ_count),  # 벽 칸 수
        'room_width_m': width_x,  # 방 가로(m)
        'room_height_m': height_y,  # 방 세로(m)
        'free_coverage_pct': coverage * 100.0,  # 빈 공간 비율(%)
    }  # 묶기 끝
```

## 이어지는 글

- [grid_map.py](/robot/grid_map_code/) · 호출: 지도 칸을 좌표로 바꿔 벽 오차를 계산
- [evaluate_map.py](/robot/evaluate_map_code/) · 호출: 채점 함수로 지도 결과표를 출력
- [test_map_metrics.py](/robot/test_map_metrics_code/) · 시험: 상자까지의 거리 계산이 맞는지 확인
