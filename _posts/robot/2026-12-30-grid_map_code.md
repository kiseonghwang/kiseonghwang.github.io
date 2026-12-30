---
layout: single
title: "grid_map.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

저장된 지도 파일(`.yaml` 설명서와 `.pgm` 그림)을 읽고, **지도 칸 번호와 실제 좌표(m)를 서로 바꿉니다.** 개념은 [점유 격자](/robot/occupancy_grid/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`dataclasses.dataclass`](https://docs.python.org/3/library/dataclasses.html) | 필드 선언만으로 `__init__` 등을 만드는 데코레이터 | `frozen=True`: 만든 뒤 필드 변경 금지 | 처리된 클래스 |
| [`property`](https://docs.python.org/3/library/functions.html#property) | 함수를 괄호 없이 값처럼 읽게 하는 데코레이터 | 바로 아래의 `height`, `width` 함수 | 속성 객체 |
| [`ndarray.shape`](https://numpy.org/doc/stable/reference/generated/numpy.ndarray.shape.html) | 배열의 크기를 나타내는 속성 | `[0]`: 줄 수, `[1]`: 칸 수 | (줄 수, 칸 수) |
| [`int`](https://docs.python.org/3/library/functions.html#int) | 값을 정수로 변환 | 배열의 줄 수나 칸 수 | 정수 |
| [`math.floor`](https://docs.python.org/3/library/math.html#math.floor) | 그 값보다 크지 않은 가장 큰 정수로 내림 | 원점에서 떨어진 칸 수(소수) | 정수 |
| [`Path`](https://docs.python.org/3/library/pathlib.html#pathlib.Path) | 글자를 파일 경로 객체로 만듦 | `yaml_path`, `meta['image']` | `Path` 객체 |
| [`Path.open`](https://docs.python.org/3/library/pathlib.html#pathlib.Path.open) | 경로의 파일을 엶 | `'r'`: 읽기, `encoding='utf-8'` | 파일 객체 |
| [`yaml.safe_load`](https://pyyaml.org/wiki/PyYAMLDocumentation) | YAML 글을 안전한 기본 자료형으로만 읽음 | `f`: 열린 파일 | 여기서는 딕셔너리 |
| [`is_absolute`](https://docs.python.org/3/library/pathlib.html#pathlib.PurePath.is_absolute) | 맨 위 폴더부터 적은 절대 경로인지 확인 | 없음 | `True` 또는 `False` |
| [`Path.parent`](https://docs.python.org/3/library/pathlib.html#pathlib.PurePath.parent) | 파일이 들어 있는 폴더를 나타내는 속성 | 없음 | `Path` 객체 |
| [`Image.open`](https://pillow.readthedocs.io/en/stable/reference/Image.html#PIL.Image.open) | 그림 파일을 엶 | `img_path`: 그림 경로 | 이미지 객체 |
| [`Image.convert`](https://pillow.readthedocs.io/en/stable/reference/Image.html#PIL.Image.Image.convert) | 그림의 색 형식을 바꿈 | `'L'`: 흑백 밝기 한 가지 | 바뀐 이미지 객체 |
| [`np.asarray`](https://numpy.org/doc/stable/reference/generated/numpy.asarray.html) | 자료를 숫자 배열로 바꿈 | 이미지, `dtype=np.uint8`: 0~255 정수 | NumPy 배열 |
| [`float`](https://docs.python.org/3/library/functions.html#float) | 값을 소수로 변환 | 설명서에서 읽은 숫자 | 소수 |

타입 표시 [`Union[str, Path]`](https://docs.python.org/3/library/typing.html#typing.Union)는 "둘 중 하나", `Optional[...]`은 "없으면 `None`"을 뜻합니다.

## 전체 코드

```python
# 파일 설명: 지도 파일을 읽고 칸 번호와 실제 좌표를 서로 바꿈
"""Occupancy grid map loader and cell <-> world coordinate conversions.
"""
from dataclasses import dataclass  # 값 묶음 클래스를 짧게 만드는 도구
import math  # 내림 계산에 사용
from pathlib import Path  # 파일 경로를 다루는 도구
from typing import Optional, Tuple, Union  # 타입 표시용. Union은 "둘 중 하나"라는 뜻

import numpy as np  # 숫자 배열 라이브러리
from PIL import Image  # 그림 파일을 여는 라이브러리(Pillow)
import yaml  # YAML 설정 파일을 읽는 라이브러리


@dataclass(frozen=True)  # 만든 뒤 항목을 다른 값으로 바꿔 넣지 못하게 고정 (배열 속 칸 값까지 막지는 않음)
class GridMap:  # 지도 한 장. 그림과 위치 정보를 함께 보관
    """2D occupancy grid loaded from nav2_map_server yaml + pgm files."""  # 클래스 설명: 저장된 yaml·pgm 파일에서 읽은 2차원 지도

    data: np.ndarray  # 칸마다 밝기(0~255)가 든 배열. 0번 줄이 그림의 맨 위
    resolution: float  # 칸 한 변의 실제 길이(m)
    origin_x: float  # 지도 왼쪽 아래 모서리의 x 좌표(m)
    origin_y: float  # 지도 왼쪽 아래 모서리의 y 좌표(m)

    @property  # 괄호 없이 gmap.height로 읽게 함
    def height(self) -> int:  # 지도의 세로 칸 수
        return int(self.data.shape[0])  # 배열의 줄 수를 돌려줌

    @property  # 괄호 없이 gmap.width로 읽게 함
    def width(self) -> int:  # 지도의 가로 칸 수
        return int(self.data.shape[1])  # 배열의 칸 수를 돌려줌

    def cell_to_world(self, row: int, col: int) -> Tuple[float, float]:  # 칸 번호(줄, 칸)를 실제 좌표로 바꿈
        """Return world (x, y) of the center of cell (row, col)."""  # 함수 설명: 칸 한가운데의 좌표를 돌려줌
        x = self.origin_x + (col + 0.5) * self.resolution  # 왼쪽 끝에서 col칸 간 곳. 0.5는 칸의 가운데를 가리키려고 더함
        y = self.origin_y + (self.height - 1 - row + 0.5) * self.resolution  # 그림은 위에서부터, y는 아래에서부터 세므로 줄 번호를 뒤집음
        return (x, y)  # 실제 좌표(m)를 돌려줌

    def world_to_cell(self, x: float, y: float) -> Optional[Tuple[int, int]]:  # 실제 좌표를 칸 번호로 바꿈. 지도 밖이면 None
        """Return (row, col) containing world point (x, y), or None if out of bounds."""  # 함수 설명: 그 점이 들어 있는 칸을 찾음
        col = math.floor((x - self.origin_x) / self.resolution)  # 왼쪽 끝에서 몇 번째 칸인지. int()는 -0.3도 0으로 만들어 내림을 씀
        row = self.height - 1 - math.floor((y - self.origin_y) / self.resolution)  # 아래에서 몇 번째인지 구한 뒤 위에서 센 번호로 뒤집음
        if 0 <= row < self.height and 0 <= col < self.width:  # 줄과 칸이 모두 지도 안이면
            return (row, col)  # 칸 번호를 돌려줌
        return None  # 지도 밖이라 칸이 없음


def load_map(yaml_path: Union[str, Path]) -> GridMap:  # 지도 파일을 읽어 GridMap으로 만드는 함수
    """Load map metadata from yaml_path and pixel array from the referenced pgm image."""  # 함수 설명: 설명서(yaml)와 그림(pgm)을 함께 읽음
    path = Path(yaml_path)  # 글자로 받은 경로도 Path로 통일
    with path.open('r', encoding='utf-8') as f:  # 설명서 파일을 읽기용으로 엶. 다 쓰면 자동으로 닫힘
        meta = yaml.safe_load(f)  # 내용을 이름-값 묶음으로 읽음

    img_path = Path(meta['image'])  # 설명서에 적힌 그림 파일 경로
    if not img_path.is_absolute():  # 전체 경로가 아니면
        img_path = path.parent / img_path  # 설명서가 있는 폴더를 기준으로 찾음. 어디서 실행해도 되게 함

    data = np.asarray(Image.open(img_path).convert('L'), dtype=np.uint8)  # 그림을 흑백으로 바꿔 0~255 숫자 배열로 만듦
    origin = meta['origin']  # 지도 원점 [x, y, 방향]
    return GridMap(  # 읽은 값을 지도 하나로 묶어 돌려줌
        data=data,  # 밝기 배열
        resolution=float(meta['resolution']),  # 칸 크기(m)
        origin_x=float(origin[0]),  # 원점 x
        origin_y=float(origin[1]),  # 원점 y. 방향 값은 여기서 쓰지 않음
    )  # 묶기 끝
```

## 이어지는 글

- [점유 격자](/robot/occupancy_grid/) · 개념 → 코드: 지도 파일의 칸과 실제 좌표를 변환
- [map_metrics.py](/robot/map_metrics_code/) · 호출: 지도 칸을 좌표로 바꿔 벽 오차를 계산
