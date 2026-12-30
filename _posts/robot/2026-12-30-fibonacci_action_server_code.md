---
layout: single
title: "fibonacci_action_server.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

목표로 받은 개수만큼 피보나치 수열을 1초에 한 항씩 계산하며 진행 상황을 알립니다. 도중에 취소 요청이 오면 그때까지의 수열을 돌려줍니다. 개념은 [Action](/robot/action/)과 [Callback과 Executor](/robot/executor/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | `args=args`: 명령줄 인자. `None`이면 실행할 때 받은 인자를 사용 | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `fibonacci_action_server` | 없음 |
| [`ActionServer`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ActionServer) | 목표를 받아 실행하는 액션 서버를 만듦 | 노드, 타입 `Fibonacci`, 이름 `fibonacci`, 실행 콜백, `cancel_callback`: 취소 콜백, `callback_group`: 콜백 그룹 | 액션 서버 객체 |
| [`ReentrantCallbackGroup`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.callback_groups.html#rclpy.callback_groups.ReentrantCallbackGroup) | 콜백을 제한 없이 동시에 실행하게 하는 그룹을 만듦 | 없음 | 콜백 그룹 객체 |
| [`CancelResponse.ACCEPT`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.CancelResponse) | 취소를 받아들인다는 뜻의 값 | 없음 | 열거형 값 |
| [`ServerGoalHandle.request`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ServerGoalHandle.request) | 클라이언트가 보낸 목표를 읽는 속성 | 없음 | 목표 메시지 (`order` 포함) |
| [`Fibonacci.Feedback`](https://docs.ros.org/en/jazzy/p/example_interfaces/action/Fibonacci.html) | 진행 상황 메시지를 만듦 | 없음 | 빈 메시지 객체 |
| [`ServerGoalHandle.publish_feedback`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ServerGoalHandle.publish_feedback) | 진행 상황을 클라이언트에 보냄 | 수열을 담은 `feedback` | 없음 |
| [`range`](https://docs.python.org/3/library/stdtypes.html#range) | 정해진 횟수만큼 반복할 숫자를 만듦 | `order - 2` | `range` 객체 |
| [`ServerGoalHandle.is_cancel_requested`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ServerGoalHandle.is_cancel_requested) | 취소 요청이 받아들여졌는지 읽는 속성 | 없음 | 취소 중이면 `True` |
| [`ServerGoalHandle.canceled`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ServerGoalHandle.canceled) | 목표를 취소됨 상태로 바꿈 | 없음 | 없음 |
| [`ServerGoalHandle.succeed`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ServerGoalHandle.succeed) | 목표를 성공 상태로 바꿈 | 없음 | 없음 |
| [`Fibonacci.Result`](https://docs.ros.org/en/jazzy/p/example_interfaces/action/Fibonacci.html) | 최종 결과 메시지를 만듦 | 없음 | 빈 메시지 객체 |
| [`list.append`](https://docs.python.org/3/tutorial/datastructures.html) | 목록 끝에 값을 하나 붙임 | 마지막 두 항의 합 | 없음 |
| [`time.sleep`](https://docs.python.org/3/library/time.html#time.sleep) | 현재 스레드를 잠시 멈춤 | `1.0`초 | 없음 |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 취소 안내, 현재 수열 | 따로 쓰지 않음 |
| [`MultiThreadedExecutor`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.executors.html#rclpy.executors.MultiThreadedExecutor) | 여러 스레드로 콜백을 처리하는 실행기를 만듦 | `num_threads=2`: 스레드 2개 | 실행기 객체 |
| [`Executor.add_node`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.executors.html#rclpy.executors.Executor.add_node) | 실행기에 노드를 맡김 | 서버 노드 | 추가되면 `True` |
| [`Executor.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.executors.html#rclpy.executors.Executor.spin) | 종료될 때까지 콜백을 처리 | 없음 | 없음 |
| [`MultiThreadedExecutor.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.executors.html#rclpy.executors.MultiThreadedExecutor.shutdown) | 실행기를 멈추고 남은 콜백을 기다림 | 없음 (끝까지 기다림) | 모두 끝나면 `True` |
| [`ActionServer.destroy`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.server.html#rclpy.action.server.ActionServer.destroy) | 액션 서버 자원을 정리 | 없음 | 없음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.ok`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.utilities.html#rclpy.utilities.ok) | ROS 2가 아직 켜져 있는지 확인 | 없음 | 켜져 있으면 `True` |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

실행 콜백은 `time.sleep`으로 스레드 하나를 계속 차지합니다. 취소 요청을 다른 스레드가 바로 받도록 콜백 그룹과 실행기를 함께 바꿉니다.

## 전체 코드

```python
import time  # 1초 쉬기에 사용
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from rclpy.action import ActionServer  # 액션 서버 클래스
from example_interfaces.action import Fibonacci  # 피보나치 액션 타입 (목표·결과·피드백)
from rclpy.action import ActionServer, CancelResponse  # 액션 서버(위와 중복)와 취소 응답 값
from rclpy.executors import MultiThreadedExecutor  # 여러 스레드로 콜백을 처리하는 실행기
from rclpy.callback_groups import ReentrantCallbackGroup  # 콜백을 동시에 실행하게 하는 그룹


class FibonacciActionServer(Node):  # 피보나치 수열을 계산하는 액션 서버 노드
    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__("fibonacci_action_server")  # 노드 이름을 fibonacci_action_server로 정함

        self.action_server = ActionServer(  # 액션 서버를 만듦
            self,  # 이 노드에 붙임
            Fibonacci,  # 액션 타입
            'fibonacci',  # 액션 이름. 클라이언트와 같아야 함
            self.execute_callback,  # 목표를 받으면 실행할 함수
            cancel_callback=self.cancel_callback,  # 취소 요청이 오면 부를 함수
            callback_group=ReentrantCallbackGroup()  # 계산 중에도 취소 콜백이 돌 수 있게 함
        )  # 액션 서버 만들기 끝

    def cancel_callback(self, goal_handle):  # 취소 요청이 오면 실행
        self.get_logger().info("Cancel request received.")  # 취소 요청을 받았다고 출력
        return CancelResponse.ACCEPT  # 취소를 항상 받아들임

    def execute_callback(self, goal_handle):  # 목표 하나를 처음부터 끝까지 실행
        order = goal_handle.request.order  # 목표에서 만들 항의 개수를 꺼냄

        feedback = Fibonacci.Feedback()  # 진행 상황을 담을 메시지
        sequence = [0, 1]  # 수열의 처음 두 항
        feedback.sequence = sequence  # 현재 수열을 피드백에 넣음
        goal_handle.publish_feedback(feedback)  # 첫 피드백을 보냄

        for i in range(order - 2):  # 두 항은 이미 있으니 나머지 개수만큼 반복
            if goal_handle.is_cancel_requested:  # 취소가 받아들여졌으면
                goal_handle.canceled()  # 목표를 취소됨 상태로 바꿈
                self.get_logger().info('Goal canceled')  # 취소했다고 출력

                result = Fibonacci.Result()  # 결과 메시지를 만듦

                result.sequence = sequence  # 지금까지 계산한 수열을 넣음

                return result  # 부분 결과를 돌려주고 끝냄

            sequence.append(sequence[-1] + sequence[-2])  # 마지막 두 항을 더해 새 항을 붙임

            feedback.sequence = sequence  # 늘어난 수열을 피드백에 넣음

            goal_handle.publish_feedback(feedback)  # 진행 상황을 보냄

            self.get_logger().info(f'Feedback: {feedback.sequence}')  # 현재 수열을 화면에 출력

            time.sleep(1.0)  # 1초 쉼. 오래 걸리는 작업을 흉내 냄

        goal_handle.succeed()  # 목표를 성공 상태로 바꿈

        result = Fibonacci.Result()  # 결과 메시지를 만듦
        result.sequence = sequence  # 완성된 수열을 넣음

        return result  # 최종 결과를 돌려줌


def main(args=None):  # 프로그램 시작 함수. args를 안 주면 None
    rclpy.init(args=args)  # ROS 2 통신 시작
    node = FibonacciActionServer()  # 서버 노드를 만듦

    executor = MultiThreadedExecutor(num_threads=2)  # 스레드 2개짜리 실행기: 계산용과 취소 처리용
    executor.add_node(node)  # 실행기에 노드를 맡김

    try:  # 끝날 때 정리할 수 있게 감쌈
        executor.spin()  # 계속 돌며 목표와 취소 요청을 처리
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감
    finally:  # 어떻게 끝나든 반드시 실행
        executor.shutdown()  # 실행기를 멈추고 남은 콜백을 기다림
        node.action_server.destroy()  # 노드보다 먼저 액션 서버를 정리
        node.destroy_node()  # 노드와 통신 자원을 정리
        if rclpy.ok():  # ROS가 아직 켜져 있으면
            rclpy.shutdown()  # 종료 (이미 꺼진 걸 또 끄는 오류 방지)


if __name__ == '__main__':  # 이 파일을 직접 실행했을 때만
    main()  # 시작 함수를 부름
```

## 이어지는 글

- [Action](/robot/action/) · 개념 → 코드: 진행 상황을 알리고 취소할 수 있는 긴 작업
- [Callback과 Executor](/robot/executor/) · 개념 → 코드: 계산 중에도 취소를 받으려고 스레드 두 개를 씀
- [fibonacci_action_client.py](/robot/fibonacci_action_client_code/) · 목표·취소: 목표를 보내고 2초 안에 안 끝나면 취소
