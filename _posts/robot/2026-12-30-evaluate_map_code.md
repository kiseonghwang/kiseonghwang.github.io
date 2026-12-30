---
layout: single
title: "evaluate_map.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

저장된 지도 파일을 읽어 채점하고 **기준을 통과했는지 표로 출력하는 실행 프로그램**입니다. 이 채점을 쓴 실험은 [rosbag과 오도메트리 왜곡 실험](/robot/rosbag_experiment/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`argparse.ArgumentParser`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser) | 명령줄 옵션 해석기를 만듦 | `description`: 도움말 설명 | 해석기 객체 |
| [`add_argument`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser.add_argument) | 받을 명령줄 인자를 등록 | `'map_yaml'`: 꼭 필요한 인자, `type=Path`: 변환, `help`: 도움말 | `Action` 객체 (여기서는 안 씀) |
| [`parse_args`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser.parse_args) | 명령줄 인자를 해석 | 없음: 실제 명령줄을 읽음 | 인자 값이 든 객체 |
| [`abs`](https://docs.python.org/3/library/functions.html#abs) | 부호를 뗀 크기 구하기 | 잰 크기 - 기준 크기 | 0 이상의 값 |
| [`print`](https://docs.python.org/3/library/functions.html#print) | 글을 화면에 출력 | 표의 한 줄 | 없음 |
| [`int`](https://docs.python.org/3/library/functions.html#int) | 값을 정수로 변환 | 벽 칸 수 | 정수 |
| [`sys.exit`](https://docs.python.org/3/library/sys.html#sys.exit) | 프로그램을 끝냄 | `1`: 실패를 알리는 번호 | 돌아오지 않음 |

## 전체 코드

```python
"""CLI entry point to evaluate a saved test_room map against M2a E4-E6 criteria."""  # 파일 설명: 저장된 지도를 기준 E4~E6으로 채점하는 프로그램
import argparse  # 명령줄 옵션을 읽는 도구
from pathlib import Path  # 파일 경로를 다루는 도구
import sys  # 프로그램 종료에 사용

from guide_robot_mapping.grid_map import load_map  # 지도 파일을 읽는 함수
from guide_robot_mapping.map_metrics import evaluate_test_room  # 지도를 채점하는 함수


def main() -> None:  # 프로그램 시작 함수
    parser = argparse.ArgumentParser(description='Evaluate a saved test_room map (E4-E6).')  # 명령줄 옵션 해석기 생성
    parser.add_argument('map_yaml', type=Path, help='Path to saved map .yaml file')  # 지도 파일 경로를 꼭 받도록 등록
    args = parser.parse_args()  # 입력된 값을 읽음

    gmap = load_map(args.map_yaml)  # 지도 읽기
    metrics = evaluate_test_room(gmap)  # 채점하기

    e4_ok = metrics['wall_mean_m'] <= 0.05 and metrics['wall_p95_m'] <= 0.10  # E4: 벽 오차 평균 0.05 m, 95% 값 0.10 m 이하인지
    e5_ok = (  # E5: 방 크기가 맞는지
        abs(metrics['room_width_m'] - 7.90) <= 0.10  # 가로가 7.90 m에서 0.10 m 안쪽 차이인지
        and abs(metrics['room_height_m'] - 5.90) <= 0.10  # 세로가 5.90 m에서 0.10 m 안쪽 차이인지
    )  # E5 끝
    e6_ok = metrics['free_coverage_pct'] >= 95.0  # E6: 빈 공간을 95% 이상 채웠는지

    print('\n| ID | 결과 | 측정값 | 기준 |')  # 표의 제목 줄 출력
    print('|---|---|---|---|')  # 제목과 내용을 나누는 줄 출력
    print(  # E4 결과 출력
        f"| E4 | {'✅' if e4_ok else '❌'} "  # 통과 여부 표시
        f"| 평균 {metrics['wall_mean_m']:.3f} m, 95% {metrics['wall_p95_m']:.3f} m "  # 평균과 95% 값
        f"(점유 {int(metrics['occupied_cells'])}칸) | 평균 ≤ 0.05 m, 95% ≤ 0.10 m |"  # 벽 칸 수와 기준
    )  # 출력 끝
    print(  # E5 결과 출력
        f"| E5 | {'✅' if e5_ok else '❌'} "  # 통과 여부 표시
        f"| {metrics['room_width_m']:.2f} × {metrics['room_height_m']:.2f} m "  # 잰 가로 × 세로
        f"| 7.90 × 5.90 m (±0.10 m) |"  # 기준 크기
    )  # 출력 끝
    print(  # E6 결과 출력
        f"| E6 | {'✅' if e6_ok else '❌'} "  # 통과 여부 표시
        f"| {metrics['free_coverage_pct']:.1f} % | ≥ 95.0 % |"  # 채운 비율과 기준
    )  # 출력 끝

    if not (e4_ok and e5_ok and e6_ok):  # 하나라도 통과하지 못하면
        sys.exit(1)  # 실패로 끝냄


if __name__ == '__main__':  # 이 파일을 직접 실행했을 때만
    main()  # main 실행
```

## 이어지는 글

- [map_metrics.py](/robot/map_metrics_code/) · 호출: 채점 함수로 지도 결과표를 출력
