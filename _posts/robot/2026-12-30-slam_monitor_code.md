---
layout: single
title: "slam_monitor.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

1초마다 로봇 위치를 `map` 기준과 `odom` 기준으로 조회해 **SLAM의 보정량(`map → odom`)을 계산하고 화면과 CSV 파일에 남깁니다.** 개념은 [SLAM과 map→odom](/robot/slam_map_odom/), [TF 좌표 트리](/robot/tf_tree/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`math.atan2`](https://docs.python.org/3/library/math.html#math.atan2) | 두 값의 부호까지 보고 각도를 구함 | 사인 쪽 값, 코사인 쪽 값 | -π~π 라디안 |
| [`float`](https://docs.python.org/3/library/functions.html#float) | 값을 소수로 변환 | `t.x`, `t.y` | 소수 |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스(`Node`)의 메서드를 부르게 해 줌 | 없음 | 부모 쪽으로 연결하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node) | ROS 2 노드로 초기화 | `'slam_monitor'`: 노드 이름 | 없음 |
| [`tf2_ros.Buffer`](https://docs.ros.org/en/lyrical/p/tf2_ros_py/tf2_ros.buffer.html#tf2_ros.buffer.Buffer) | 받은 좌표 변환을 보관하고 조회하게 함 | 없음 | `Buffer` 객체 |
| [`tf2_ros.TransformListener`](https://docs.ros.org/en/lyrical/p/tf2_ros_py/tf2_ros.transform_listener.html#tf2_ros.transform_listener.TransformListener) | `/tf`, `/tf_static`을 받아 버퍼에 넣음 | 저장할 버퍼, 구독에 쓸 노드(`self`) | `TransformListener` 객체 |
| [`Path.parent`](https://docs.python.org/3/library/pathlib.html#pathlib.PurePath.parent) | 파일이 들어 있는 폴더를 나타내는 속성 | 없음 | `Path` 객체 |
| [`Path.mkdir`](https://docs.python.org/3/library/pathlib.html#pathlib.Path.mkdir) | 폴더를 만듦 | `parents=True`: 중간 폴더도 만듦, `exist_ok=True`: 이미 있어도 됨 | 없음 |
| [`Path.open`](https://docs.python.org/3/library/pathlib.html#pathlib.Path.open) | 경로의 파일을 엶 | `'w'`: 새로 쓰기, `newline=''`: 줄바꿈은 csv에 맡김, `encoding='utf-8'` | 파일 객체 |
| [`csv.writer`](https://docs.python.org/3/library/csv.html#csv.writer) | CSV 형식으로 쓰는 도구를 만듦 | 쓸 파일 | writer 객체 |
| [`writerow`](https://docs.python.org/3/library/csv.html#csv.csvwriter.writerow) | CSV에 한 줄을 씀 | 한 줄에 넣을 값 목록 | 파일 `write`의 반환값 (여기서는 안 씀) |
| [`create_timer`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.create_timer) | 일정한 간격으로 함수를 부르는 타이머를 만듦 | `1.0`: 간격(초), 부를 함수 | `Timer` 객체 |
| [`lookup_transform`](https://docs.ros.org/en/lyrical/p/tf2_ros_py/tf2_ros.buffer.html#tf2_ros.buffer.Buffer.lookup_transform) | 두 좌표계 사이의 변환을 조회 | 기준 좌표계, 대상 좌표계, 시각 | `TransformStamped` 메시지 |
| [`Time`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.time.html#rclpy.time.Time) | 시각 객체를 만듦 | 없음: 시각 0. TF 조회에서는 "가장 최신" | `Time` 객체 |
| [`Time.from_msg`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.time.html#rclpy.time.Time.from_msg) | 메시지의 시각을 `Time`으로 변환 | `tf_mb.header.stamp` | `Time` 객체 |
| [`get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 도구를 가져옴 | 없음 | 로거 객체 |
| [`info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | 일반 알림을 로그로 출력 | 출력할 글 | `bool` (여기서는 안 씀) |
| [`math.degrees`](https://docs.python.org/3/library/math.html#math.degrees) | 라디안을 도(°)로 변환 | `yaw` | 도 단위 소수 |
| [`flush`](https://docs.python.org/3/library/io.html#io.IOBase.flush) | 임시 보관 중인 내용을 파일로 내보냄 | 없음 | 없음 |
| [`close`](https://docs.python.org/3/library/io.html#io.IOBase.close) | 파일을 닫음 | 없음 | 없음 |
| [`argparse.ArgumentParser`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser) | 명령줄 옵션 해석기를 만듦 | `description`: 도움말 설명 | 해석기 객체 |
| [`add_argument`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser.add_argument) | 받을 명령줄 옵션을 등록 | `'--csv'`: 이름, `type=Path`: 변환, `default=None`: 기본값, `help`: 도움말 | `Action` 객체 (여기서는 안 씀) |
| [`parse_known_args`](https://docs.python.org/3/library/argparse.html#argparse.ArgumentParser.parse_known_args) | 아는 옵션만 해석하고 나머지는 남겨 둠 | 없음: 실제 명령줄을 읽음 | (해석한 옵션, 나머지 목록) |
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 쓸 준비를 함 | `args`: ROS에 넘길 옵션 | `with` 문에도 쓸 수 있는 관리 객체 (여기서는 안 씀) |
| [`rclpy.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin) | 종료될 때까지 콜백을 계속 처리 | `node`: 콜백을 처리할 노드 | 없음 |
| [`destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 구독·발행·타이머를 정리 | 없음 | 없음 |
| [`rclpy.ok`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.utilities.html#rclpy.utilities.ok) | ROS가 켜져 있고 종료되지 않았는지 확인 | 없음 | `True` 또는 `False` |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 끝냄 | 없음 | 없음 |

`tf2_ros.TransformException`은 TF 조회가 실패했을 때 나는 오류들의 공통 이름입니다. 이 오류를 잡아 두면 SLAM이 켜지기 전에도 노드가 멈추지 않습니다.

## 전체 코드

```python
"""Monitor SLAM correction (map -> odom) by querying TF and computing via se2."""  # 파일 설명: 좌표 변환을 조회해 SLAM의 보정량을 지켜보는 노드
import argparse  # 명령줄 옵션을 읽는 도구
import csv  # CSV(쉼표로 나눈 표) 파일을 쓰는 도구
import math  # 각도 계산에 사용
from pathlib import Path  # 파일 경로를 다루는 도구
from typing import Optional  # 타입 표시용. "없을 수도 있음"을 나타냄

import rclpy  # ROS 2 파이썬 라이브러리
from rclpy.node import Node  # 노드를 만들 때 바탕이 되는 클래스
from rclpy.time import Time  # ROS의 시각을 다루는 클래스
import tf2_ros  # 좌표 변환(TF)을 받고 조회하는 라이브러리

from guide_robot_mapping import se2  # 자세를 합치고 뒤집는 계산은 se2.py에서 가져옴


def _tf_to_pose2d(tf_msg) -> se2.Pose2D:  # 3차원 위치·자세 메시지를 2차원 지도에서 쓸 (x, y, 바라보는 방향) 세 숫자로 줄여 주는 함수
    """Convert a TransformStamped message to a 2D pose (x, y, yaw_rad)."""  # 함수 설명: 변환 메시지를 (x, y, 방향)으로 바꿈
    t = tf_msg.transform.translation  # 위치 부분 (x, y, z)
    q = tf_msg.transform.rotation  # 자세 부분. 네 숫자로 방향을 나타내는 쿼터니언
    yaw = math.atan2(  # 네 숫자에서 수평 방향 각도 하나만 뽑음
        2.0 * (q.w * q.z + q.x * q.y),  # 방향의 사인에 해당하는 값
        1.0 - 2.0 * (q.y * q.y + q.z * q.z),  # 방향의 코사인에 해당하는 값
    )  # 각도 계산 끝
    return (float(t.x), float(t.y), yaw)  # 높이는 버리고 x, y, 방향만 돌려줌


class SlamMonitor(Node):  # SLAM 보정량을 지켜보는 노드
    def __init__(self, csv_path: Optional[Path] = None) -> None:  # 준비 작업. csv_path를 안 주면 파일 기록 안 함
        super().__init__('slam_monitor')  # slam_monitor라는 이름으로 노드 등록
        self._tf_buffer = tf2_ros.Buffer()  # tf 메시지 저장
        self._tf_listener = tf2_ros.TransformListener(self._tf_buffer, self)  # tf 메시지 듣고 buffer에 저장하기
        self._csv_path = csv_path  # CSV 파일 경로를 기억
        self._csv_file = None  # 열린 파일을 담을 자리. 아직 없음
        self._csv_writer = None  # CSV 쓰기 도구를 담을 자리. 아직 없음

        if self._csv_path is not None:  # CSV 경로를 받았으면
            self._csv_path.parent.mkdir(parents=True, exist_ok=True)  # 저장할 폴더를 만듦. 이미 있으면 그대로 둠
            self._csv_file = self._csv_path.open('w', newline='', encoding='utf-8')  # 파일을 새로 쓰기용으로 엶
            self._csv_writer = csv.writer(self._csv_file)  # 그 파일에 쓰는 CSV 도구를 만듦
            self._csv_writer.writerow(['sim_time_s', 'x_m', 'y_m', 'yaw_deg'])  # 첫 줄에 열 이름을 씀: 시각, x, y, 각도

        self.create_timer(1.0, self._on_timer)  # 1초마다 _on_timer 실행

    def _on_timer(self) -> None:  # 타이머가 부르는 함수. 돌려주는 값 없음
        try:  # 실패할 수 있는 코드를 시도
            tf_mb = self._tf_buffer.lookup_transform(  # map 기준 로봇의 위치·방향을 조회
                'map', 'base_footprint', Time()  # 기준, 대상(바닥에 투영한 로봇 중심), 최신
            )  # 조회 끝
            stamp = Time.from_msg(tf_mb.header.stamp)  # 그 값의 시각을 Time 객체로 변환
            tf_ob = self._tf_buffer.lookup_transform(  # odom 기준 로봇의 위치·방향을 조회
                'odom', 'base_footprint', stamp  # 위와 같은 시각의 값
            )  # 조회 끝
        except tf2_ros.TransformException as exc:  # TF 조회가 실패하면 오류를 exc에 담음
            self.get_logger().info(f'TF 대기 중: {exc}')  # 이유를 화면에 출력
            return  # 이번 차례는 끝냄

        map_to_base = _tf_to_pose2d(tf_mb)  # 지도 기준 값을 (x, y, yaw)로 변환
        odom_to_base = _tf_to_pose2d(tf_ob)  # 주행기록 기준 값도 변환
        x, y, yaw = se2.compose(map_to_base, se2.inverse(odom_to_base))  # (map→base)+(base→odom) = map→odom
        yaw_deg = math.degrees(yaw)  # 라디안을 도(°)로 변환
        sim_time_s = (  # 시각을 초 단위 숫자 하나로 만듦
            tf_mb.header.stamp.sec + tf_mb.header.stamp.nanosec * 1e-9  # 초 + 나노초×0.000000001
        )  # 계산 끝

        self.get_logger().info(  # 결과를 화면에 출력
            f't={sim_time_s:6.1f}s | map->odom: x={x:+.3f}m, y={y:+.3f}m, yaw={yaw_deg:+.2f}deg'  # 6.1f: 최소 6칸, 소수 1자리 / +: 양수에도 부호 / .3f, .2f: 소수 3, 2자리
        )  # 출력 끝
        if self._csv_writer is not None:  # CSV 기록을 켠 경우에만
            self._csv_writer.writerow(  # 한 줄 쓰기
                [f'{sim_time_s:.3f}', f'{x:.4f}', f'{y:.4f}', f'{yaw_deg:.2f}']  # 시각, x, y, 각도
            )  # 쓰기 끝
            self._csv_file.flush()  # 임시 보관 중인 내용을 바로 파일로 내보냄

    def close(self) -> None:  # 마무리 함수
        if self._csv_file is not None:  # 열린 파일이 있으면
            self._csv_file.close()  # 닫고
            self._csv_file = None  # 다시 닫지 않도록 비움


def main(args=None) -> None:  # 프로그램 시작 함수. args를 안 주면 None
    parser = argparse.ArgumentParser(description='Monitor map -> odom SLAM correction.')  # 명령줄 옵션 해석기 생성 (도움말 설명 포함)
    parser.add_argument('--csv', type=Path, default=None, help='Optional CSV output path')  # --csv 옵션 등록: Path로 변환, 없으면 None
    cli_args, ros_args = parser.parse_known_args()  # 아는 옵션(--csv)과 나머지(ROS용)를 나눔

    rclpy.init(args=ros_args if args is None else args)  # ROS 시작. args가 없으면 나머지 옵션을 전달
    node = SlamMonitor(csv_path=cli_args.csv)  # 감시 노드 생성 (__init__ 실행, 타이머 등록)
    try:  # 실행을 시도
        rclpy.spin(node)  # 계속 돌며 TF 수신과 타이머 콜백을 처리
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감
    finally:  # 어떻게 끝나든 반드시 실행
        node.close()  # CSV 파일 닫기
        node.destroy_node()  # 노드 제거
        if rclpy.ok():  # ROS가 아직 켜져 있으면
            rclpy.shutdown()  # 종료 (이미 꺼진 걸 또 끄는 오류 방지)
```

## 이어지는 글

- [TF 좌표 트리](/robot/tf_tree/) · 개념 → 코드: 코드에서 좌표 변환을 조회
- [rosbag과 오도메트리 왜곡 실험](/robot/rosbag_experiment/) · 개념 → 코드: SLAM이 얼마나 보정했는지 기록
- [se2.py](/robot/se2_code/) · 호출: 두 좌표 변환으로 보정량을 계산
