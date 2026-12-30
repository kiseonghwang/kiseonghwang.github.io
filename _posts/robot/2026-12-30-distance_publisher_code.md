---
layout: single
title: "distance_publisher.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

0.5초마다 0.1~5.0 m 사이의 난수를 만들어 `distance` 토픽으로 내보냅니다. 실제 거리 센서 대신 쓰는 가짜 데이터 생성기입니다. 개념은 [Node](/robot/node/)와 [Topic](/robot/topic/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | 없음 (명령줄 인자를 알아서 사용) | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `distance_publisher` | 없음 |
| [`Node.create_publisher`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.create_publisher) | 토픽으로 메시지를 보낼 발행기를 만듦 | 메시지 타입 `Float32`, 토픽 이름 `distance`, 큐 깊이 `10` | 발행기(`Publisher`) |
| [`Node.create_timer`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.create_timer) | 정한 주기마다 콜백을 부르는 타이머를 만듦 | 주기 `0.5`초, 부를 함수 `self.timer_callback` | 타이머(`Timer`) |
| [`Float32`](https://docs.ros.org/en/lyrical/p/std_msgs/msg/Float32.html) | 실수 하나(`data`)를 담는 메시지를 만듦 | 없음 | 빈 메시지 객체 |
| [`random.uniform`](https://docs.python.org/3/library/random.html#random.uniform) | 두 수 사이의 난수를 만듦 | `0.1`, `5.0` | 실수 난수 |
| [`Publisher.publish`](https://docs.ros.org/en/lyrical/p/rclpy/api/topics.html#rclpy.publisher.Publisher.publish) | 메시지를 토픽으로 보냄 | 거리 값을 담은 `msg` | 없음 |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 발행한 거리를 담은 문자열 | 따로 쓰지 않음 |
| [`rclpy.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin) | 종료될 때까지 콜백을 계속 처리 | 실행할 노드 | 없음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.ok`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.utilities.html#rclpy.utilities.ok) | ROS 2가 아직 켜져 있는지 확인 | 없음 | 켜져 있으면 `True` |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

`create_timer`에는 괄호 없이 함수 이름만 넘깁니다. 괄호를 붙이면 등록하는 것이 아니라 그 자리에서 실행됩니다. `time`은 불러오기만 하고 쓰지 않습니다.

## 전체 코드

```python
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from std_msgs.msg import Float32  # 실수 하나를 담는 메시지 타입
import time  # 시간 도구. 지금 코드에서는 쓰지 않음

import random  # 난수를 만드는 도구

class DistancePublisher(Node):  # 거리 값을 내보내는 노드
    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__('distance_publisher')  # 노드 이름을 distance_publisher로 정함

        self.pub = self.create_publisher(  # 토픽으로 값을 보낼 발행기를 만듦
            Float32,  # 보낼 메시지 타입: 실수 하나
            'distance',  # 토픽 이름
            10  # 큐 깊이. 최근 메시지를 10개까지 보관
        )  # 발행기 만들기 끝

        self.timer = self.create_timer(  # 일정 시간마다 함수를 부르는 타이머
            0.5,  # 주기 0.5초 (1초에 두 번)
            self.timer_callback  # 부를 함수. 괄호 없이 이름만 넘김
        )  # 타이머 등록 끝

    def timer_callback(self):  # 0.5초마다 타이머가 부르는 함수
        msg = Float32()  # 빈 메시지를 만듦
        msg.data = random.uniform(0.1, 5.0)  # 0.1~5.0 m 사이의 난수를 거리로 넣음
        self.pub.publish(msg)  # 메시지를 토픽으로 보냄
        self.get_logger().info(f'Distance published: {msg.data:.2f} m')  # 보낸 거리를 소수 2자리로 화면에 출력
        pass  # 아무 일도 안 함. 없어도 됨


def main():  # 프로그램 시작 함수
    rclpy.init()  # ROS 2 통신 시작
    node = DistancePublisher()  # 노드를 만듦 (발행기와 타이머도 함께 준비)
    try:  # 끝날 때 정리할 수 있게 감쌈
        rclpy.spin(node)  # 계속 돌며 타이머 콜백을 처리
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감
    finally:  # 어떻게 끝나든 반드시 실행
        node.destroy_node()  # 노드와 통신 자원을 정리
        if rclpy.ok():  # ROS가 아직 켜져 있으면
            rclpy.shutdown()  # 종료 (이미 꺼진 걸 또 끄는 오류 방지)


if __name__ == '__main__':  # 이 파일을 직접 실행했을 때만
    main()  # 시작 함수를 부름
```

## 이어지는 글

- [Node](/robot/node/) · 개념 → 코드: Node 개념을 거리 값을 내보내는 Python 노드로 구현
- [distance_subscriber.py](/robot/distance_subscriber_code/) · 데이터 전달: /distance 토픽의 거리 값을 구독자가 받아 판단
