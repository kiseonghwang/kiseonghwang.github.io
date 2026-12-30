---
layout: single
title: "fibonacci_action_client.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

피보나치 항 10개를 목표로 보내고, 2초 안에 끝나지 않으면 취소를 요청한 뒤 최종 상태와 결과를 출력합니다. 개념은 [Action](/robot/action/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | `args=args`: 명령줄 인자. `None`이면 실행할 때 받은 인자를 사용 | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `fibonacci_action_client` | 없음 |
| [`ActionClient`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ActionClient) | 액션 서버에 목표를 보낼 클라이언트를 만듦 | 노드, 타입 `Fibonacci`, 이름 `fibonacci` | 액션 클라이언트 객체 |
| [`ActionClient.wait_for_server`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ActionClient.wait_for_server) | 액션 서버가 준비될 때까지 기다림 | 없음 (제한 없이 기다림) | 준비되면 `True` (여기서는 안 씀) |
| [`Fibonacci.Goal`](https://docs.ros.org/en/jazzy/p/example_interfaces/action/Fibonacci.html) | 목표 메시지를 만듦 | 없음 | 빈 메시지 객체 |
| [`ActionClient.send_goal_async`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ActionClient.send_goal_async) | 목표를 보내고 답을 기다리지 않음 | 목표, `feedback_callback`: 진행 상황이 올 때 부를 함수 | 목표 핸들이 담길 `Future` |
| [`rclpy.spin_until_future_complete`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin_until_future_complete) | Future가 끝날 때까지 콜백을 처리 | 노드, 기다릴 `Future`, `timeout_sec=2.0`: 최대 2초 (한 번만 사용) | 없음 (결과는 Future에서 읽음) |
| [`Future.result`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.task.html#rclpy.task.Future.result) | 끝난 작업의 결과를 꺼냄 | 없음 | 목표 핸들, 취소 응답, 최종 응답 중 하나 |
| [`Future.done`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.task.html#rclpy.task.Future.done) | 작업이 끝났는지 확인 | 없음 | 끝났으면 `True` |
| [`ClientGoalHandle.accepted`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ClientGoalHandle.accepted) | 서버가 목표를 받아들였는지 읽는 속성 | 없음 | 수락이면 `True` |
| [`ClientGoalHandle.get_result_async`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ClientGoalHandle.get_result_async) | 최종 결과를 요청하고 기다리지 않음 | 없음 | 최종 응답이 담길 `Future` |
| [`ClientGoalHandle.cancel_goal_async`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.action.client.html#rclpy.action.client.ClientGoalHandle.cancel_goal_async) | 목표 취소를 요청하고 기다리지 않음 | 없음 | 취소 응답이 담길 `Future` |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 진행 상황, 수락 여부, 상태, 결과 | 따로 쓰지 않음 |
| [`logger.warning`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.warning) | WARN 등급 로그를 남김 | 취소 거절 문구 | 따로 쓰지 않음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.ok`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.utilities.html#rclpy.utilities.ok) | ROS 2가 아직 켜져 있는지 확인 | 없음 | 켜져 있으면 `True` |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

취소 응답의 [`goals_canceling`](https://docs.ros.org/en/lyrical/p/action_msgs/srv/CancelGoal.html)은 취소를 받아들인 목표의 목록입니다. 최종 [`status`](https://docs.ros.org/en/lyrical/p/action_msgs/msg/GoalStatus.html)는 성공이면 4, 취소면 5입니다. 서버가 취소를 받아들이면 여기서는 5와 그때까지 계산한 수열이 나옵니다.

## 전체 코드

```python
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from rclpy.action import ActionClient  # 액션 서버에 목표를 보내는 클래스
from example_interfaces.action import Fibonacci  # 피보나치 액션 타입 (목표·결과·피드백)


class FibonacciActionClient(Node):  # 목표를 보내고 진행 상황을 받는 노드

    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__("fibonacci_action_client")  # 노드 이름을 fibonacci_action_client로 정함

        self.action_client = ActionClient(  # 액션 클라이언트를 만듦
            self,  # 이 노드에 붙여 콜백이 함께 처리되게 함
            Fibonacci,  # 액션 타입. 서버와 같아야 통신됨
            'fibonacci'  # 액션 이름. 이것도 서버와 같아야 함
        )  # 액션 클라이언트 만들기 끝

    def send_goal(self, order: int):  # 목표를 보내는 함수. order는 만들 항의 개수
        self.action_client.wait_for_server()  # 서버가 준비될 때까지 기다림. 먼저 보내면 받을 곳이 없음

        goal = Fibonacci.Goal()  # 빈 목표 메시지를 만듦
        goal.order = order  # 만들 항의 개수를 넣음

        future = self.action_client.send_goal_async(  # 목표를 보냄. 답을 기다리지 않고 바로 넘어감
            goal,  # 보낼 목표
            feedback_callback=self.feedback_callback  # 진행 상황이 올 때마다 부를 함수
        )  # 목표 보내기 끝

        return future  # 수락 여부가 담길 첫 번째 Future를 돌려줌

    def feedback_callback(self, feedback_msg):  # 서버가 진행 상황을 보낼 때마다 실행
        feedback = feedback_msg.feedback  # 목표 ID 등을 뺀 실제 피드백만 꺼냄

        self.get_logger().info(  # 진행 상황을 화면에 출력
            f"Feedback: {feedback.sequence}"  # 지금까지 계산된 수열
        )  # 출력 끝


def main(args=None):  # 프로그램 시작 함수. args를 안 주면 None
    rclpy.init(args=args)  # ROS 2 통신 시작
    node = FibonacciActionClient()  # 클라이언트 노드를 만듦

    try:  # 끝날 때 정리할 수 있게 감쌈

        send_goal_future = node.send_goal(10)  # 항 10개를 목표로 보냄. 2초보다 오래 걸려 취소를 시험하기 좋음

        rclpy.spin_until_future_complete(node, send_goal_future)  # 서버가 목표를 수락하거나 거절할 때까지 기다림

        goal_handle = send_goal_future.result()  # 목표 핸들을 꺼냄. 결과 요청과 취소에 씀

        if not goal_handle.accepted:  # 서버가 목표를 거절했으면
            node.get_logger().info('Goal rejected :(')  # 거절됐다고 출력
            return  # 기다릴 결과가 없으니 끝냄. finally는 실행됨

        node.get_logger().info('Goal accepted :)')  # 수락됐다고 출력


        result_future = goal_handle.get_result_async()  # 최종 결과가 담길 두 번째 Future를 받음. 수락과 완료는 별개

        rclpy.spin_until_future_complete(  # 결과를 기다리는 동안 피드백도 처리
            node, result_future, timeout_sec=2.0  # 최대 2초만 기다림. 못 끝내도 오류 없이 넘어감
        )  # 2초 대기 끝

        if not result_future.done():  # 2초가 지나도 작업이 안 끝났으면
            cancel_future = goal_handle.cancel_goal_async()  # 취소를 요청하고 답이 담길 Future를 받음

            rclpy.spin_until_future_complete(node, cancel_future)  # 취소 요청의 답이 올 때까지 기다림

            cancel_response = cancel_future.result()  # 취소 응답을 꺼냄

            if cancel_response.goals_canceling:  # 취소를 받아들인 목표가 하나라도 있으면
                node.get_logger().info("Cancel accepted.")  # 취소가 수락됐다고 출력. 아직 끝난 것은 아님
            else:  # 목록이 비어 있으면
                node.get_logger().warning("Cancel rejected.")  # 취소가 거절됐다고 경고

        rclpy.spin_until_future_complete(node, result_future)  # 작업이 실제로 끝날 때까지 기다림. 취소돼도 결과는 옴

        response = result_future.result()  # 최종 응답을 꺼냄. 상태와 결과가 함께 들어 있음
        status = response.status  # 끝난 상태 번호 (4 성공, 5 취소)
        result = response.result  # 수열이 담긴 결과

        node.get_logger().info(f'Status: {status}')  # 상태 번호를 화면에 출력
        node.get_logger().info(f'Result: {result.sequence}')  # 수열을 출력. 취소됐으면 그때까지 계산한 부분만

    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감

    finally:  # 거절·취소·완료 등 어떻게 끝나든 반드시 실행
        node.destroy_node()  # 노드와 통신 자원을 정리
        if rclpy.ok():  # ROS가 아직 켜져 있으면
            rclpy.shutdown()  # 종료 (이미 꺼진 걸 또 끄는 오류 방지)


if __name__ == '__main__':  # 이 파일을 직접 실행했을 때만
    main()  # 시작 함수를 부름
```

## 이어지는 글

- [fibonacci_action_server.py](/robot/fibonacci_action_server_code/) · 목표·취소: 목표를 보내고 2초 안에 안 끝나면 취소
