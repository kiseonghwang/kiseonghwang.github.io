---
layout: single
title: "guide_mode_client.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

서버가 준비될 때까지 기다렸다가 안내 모드를 켜 달라는 요청을 한 번 보내고, 응답을 출력한 뒤 끝납니다. 개념은 [Service](/robot/service/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | `args=args`: 명령줄 인자. `None`이면 실행할 때 받은 인자를 사용 | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `guide_mode_client` | 없음 |
| [`Node.create_client`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.create_client) | 서비스에 요청을 보낼 클라이언트를 만듦 | 서비스 타입 `SetBool`, 이름 `set_guide_mode` | 클라이언트(`Client`) |
| [`Client.wait_for_service`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.client.html#rclpy.client.Client.wait_for_service) | 서버가 준비될 때까지 기다림 | `timeout_sec=1.0`: 최대 1초 | 준비되면 `True`, 시간이 지나면 `False` |
| [`SetBool.Request`](https://docs.ros.org/en/lyrical/p/std_srvs/srv/SetBool.html) | 요청 메시지를 만듦 | 없음 | 빈 메시지 객체 |
| [`Client.call_async`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.client.html#rclpy.client.Client.call_async) | 요청을 보내고 응답을 기다리지 않음 | `data`를 채운 요청 | 나중에 응답이 담길 `Future` |
| [`rclpy.spin_until_future_complete`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin_until_future_complete) | Future가 끝날 때까지 콜백을 처리 | 노드, 응답 `Future` | 없음 (결과는 Future에서 읽음) |
| [`Future.result`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.task.html#rclpy.task.Future.result) | 끝난 작업의 결과를 꺼냄 | 없음 | 서비스 응답. 결과가 없으면 `None` |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 대기 안내, 응답 내용 | 따로 쓰지 않음 |
| [`logger.error`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.error) | ERROR 등급 로그를 남김 | 실패 문구 | 따로 쓰지 않음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

응답이 왔는지(`response is not None`)와 요청이 성공했는지(`response.success`)는 서로 다른 확인입니다.

## 전체 코드

```python
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from std_srvs.srv import SetBool  # 참·거짓 하나를 보내는 서비스 타입


class GuideModeClient(Node):  # 안내 모드를 요청하는 노드

    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__("guide_mode_client")  # 노드 이름을 guide_mode_client로 정함

        self.client = self.create_client(SetBool, "set_guide_mode")  # 요청을 보낼 클라이언트. 타입과 이름은 서버와 같게
        while not self.client.wait_for_service(timeout_sec=1.0):  # 서버가 준비될 때까지 1초씩 반복해서 기다림
            self.get_logger().info("Waiting for service...")  # 기다리는 중이라고 화면에 출력

    def send_request(self, enable: bool):  # 켜기·끄기 요청을 보내는 함수
        request = SetBool.Request()  # 빈 요청을 만듦
        request.data = enable  # 켤지(True) 끌지(False) 넣음
        future = self.client.call_async(request)  # 요청을 보내고 응답이 담길 Future를 받음
        return future  # Future를 돌려줌


def main(args=None):  # 프로그램 시작 함수. args를 안 주면 None
    rclpy.init(args=args)  # ROS 2 통신 시작
    node = GuideModeClient()  # 노드를 만듦. 서버가 없으면 여기서 기다림

    future = node.send_request(True)  # 안내 모드 켜기 요청을 보냄
    rclpy.spin_until_future_complete(node, future)  # 응답이 올 때까지 기다림
    response = future.result()  # 도착한 응답을 꺼냄
    if response is not None:  # 응답이 있으면
        node.get_logger().info(  # 결과를 화면에 출력
            f"Success: {response.success}, Message: {response.message}"  # 성공 여부와 서버가 보낸 문구
        )  # 출력 끝
    else:  # 응답이 없으면
        node.get_logger().error("Service call failed")  # 호출 실패를 오류 로그로 남김

    node.destroy_node()  # 노드와 통신 자원을 정리
    rclpy.shutdown()  # ROS 2 종료


if __name__ == "__main__":  # 이 파일을 직접 실행했을 때만
    main()  # 시작 함수를 부름
```

## 이어지는 글

- [guide_mode_server.py](/robot/guide_mode_server_code/) · 요청·응답: 켜기 요청을 보내고 결과를 받음
