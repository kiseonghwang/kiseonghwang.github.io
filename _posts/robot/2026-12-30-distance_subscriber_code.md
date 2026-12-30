---
layout: single
title: "distance_subscriber.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

`/distance` 토픽의 거리를 받아 기준보다 가까우면 경고, 아니면 통과 로그를 남깁니다. 로그만 남길 뿐 로봇을 멈추지는 않습니다. 개념은 [Topic](/robot/topic/)과 [Parameter](/robot/parameter/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | 없음 (명령줄 인자를 알아서 사용) | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `distance_subscriber` | 없음 |
| [`Node.declare_parameter`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.declare_parameter) | 실행할 때 바꿀 수 있는 설정값을 선언 | 이름 `obstacle_distance`, 기본값 `0.5` | `Parameter` 객체 (여기서는 안 씀) |
| [`Node.create_subscription`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.create_subscription) | 토픽을 받아 콜백을 부르는 구독을 만듦 | 메시지 타입 `Float32`, 토픽 `/distance`, 콜백, 큐 깊이 `10` | 구독 객체(`Subscription`) |
| [`Node.get_parameter`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_parameter) | 선언한 설정값을 이름으로 찾음 | `obstacle_distance` | `Parameter` 객체 |
| [`Parameter.value`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.parameter.html#rclpy.parameter.Parameter.value) | 설정값 객체에서 실제 값을 읽는 속성 | 없음 | 현재 기준 거리(실수) |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.warning`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.warning) | WARN 등급 로그를 남김 | 장애물 경고 문자열 | 따로 쓰지 않음 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 통과 문자열 | 따로 쓰지 않음 |
| [`rclpy.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin) | 종료될 때까지 콜백을 계속 처리 | 실행할 노드 | 없음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.ok`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.utilities.html#rclpy.utilities.ok) | ROS 2가 아직 켜져 있는지 확인 | 없음 | 켜져 있으면 `True` |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

비교에는 원래 값을 쓰고 로그에는 소수 2자리로 반올림한 값을 씁니다. 그래서 기준이 0.5일 때 0.499 m는 `0.50 m`로 찍히면서도 경고가 됩니다.

## 전체 코드

```python
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from std_msgs.msg import Float32  # 실수 하나를 담는 메시지 타입


class DistanceSubscriber(Node):  # 거리 값을 받아 판단하는 노드

    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__('distance_subscriber')  # 노드 이름을 distance_subscriber로 정함

        self.declare_parameter('obstacle_distance', 0.5)  # 경고 기준 거리를 설정값으로 선언. 기본 0.5 m

        self.subscription = self.create_subscription(  # 토픽을 받을 구독을 만듦
            Float32,  # 받을 메시지 타입: 실수 하나
            '/distance',  # 받을 토픽 이름
            self.listener_callback,  # 메시지가 올 때마다 부를 함수
            10  # 큐 깊이. 최근 메시지를 10개까지 보관
        )  # 구독 만들기 끝

    def listener_callback(self, msg):  # 거리 메시지가 도착하면 실행
        distance = msg.data  # 메시지에서 거리(m)를 꺼냄

        if distance < self.get_parameter('obstacle_distance').value:  # 기준보다 가까우면. 기준은 매번 새로 읽음
            self.get_logger().warning(  # 경고 로그를 남김
                f"Obstacle detected! Distance: {distance:.2f} m"  # 장애물 감지 + 거리(소수 2자리)
            )  # 경고 출력 끝
        else:  # 기준과 같거나 더 멀면
            self.get_logger().info(  # 일반 로그를 남김
                f"Path clear. Distance: {distance:.2f} m"  # 통과 가능 + 거리(소수 2자리)
            )  # 로그 출력 끝

def main(args=None):  # 프로그램 시작 함수. args는 받기만 하고 안 씀
    rclpy.init()  # ROS 2 통신 시작
    node = DistanceSubscriber()  # 노드를 만듦 (설정값과 구독도 함께 준비)
    try:  # 끝날 때 정리할 수 있게 감쌈
        rclpy.spin(node)  # 계속 돌며 메시지가 오면 콜백을 처리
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

- [Topic](/robot/topic/) · 개념 → 코드: 토픽으로 온 거리를 받아 장애물 경고를 냄
- [Parameter](/robot/parameter/) · 개념 → 코드: 경고 기준 거리를 실행 중에 바꿈
- [distance_publisher.py](/robot/distance_publisher_code/) · 데이터 전달: /distance 토픽의 거리 값을 구독자가 받아 판단
