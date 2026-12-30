---
layout: single
title: "guide_mode_server.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

`set_guide_mode` 서비스를 열고, 요청받은 값으로 안내 모드를 켜거나 끈 뒤 결과를 답합니다. 개념은 [Service](/robot/service/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 시작 | `args=args`: 명령줄 인자. `None`이면 실행할 때 받은 인자를 사용 | `InitContextManager` 객체 (여기서는 안 씀) |
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스의 메서드를 부를 수 있게 함 | 없음 (`__init__` 호출에 사용) | 부모 메서드에 접근하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node) | ROS 2 노드를 초기화 | 노드 이름 `guide_mode_server` | 없음 |
| [`Node.create_service`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.create_service) | 요청을 받아 콜백을 부르는 서비스 서버를 만듦 | 서비스 타입 `SetBool`, 이름 `set_guide_mode`, 콜백 | 서비스 객체(`Service`, 여기서는 안 씀) |
| [`Node.get_logger`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_logger) | 노드의 로그 출력 도구를 가져옴 | 없음 | 로거 객체 |
| [`logger.info`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.impl.rcutils_logger.html#rclpy.impl.rcutils_logger.RcutilsLogger.info) | INFO 등급 로그를 남김 | 요청 값과 응답 문구 | 따로 쓰지 않음 |
| [`rclpy.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin) | 종료될 때까지 콜백을 계속 처리 | 실행할 노드 | 없음 |
| [`Node.destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 통신 자원을 정리 | 없음 | 없음 |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 종료 | 없음 | 없음 |

[`SetBool`](https://docs.ros.org/en/lyrical/p/std_srvs/srv/SetBool.html)의 요청에는 `data`(참·거짓), 응답에는 `success`와 `message`가 있습니다. `success`는 요청을 잘 처리했다는 뜻이라, 끄기 요청에도 `True`입니다.

## 전체 코드

```python
import rclpy  # ROS 2를 Python에서 쓰는 도구
from rclpy.node import Node  # 노드의 바탕이 되는 클래스
from std_srvs.srv import SetBool  # 참·거짓 하나를 보내는 서비스 타입


class GuideModeServer(Node):  # 안내 모드 요청에 답하는 노드

    def __init__(self):  # 노드를 만들 때 한 번 실행
        super().__init__("guide_mode_server")  # 노드 이름을 guide_mode_server로 정함
        self.guide_mode = False  # 안내 모드 상태. 처음에는 꺼짐
        self.create_service(SetBool, "set_guide_mode", self.service_callback)  # 서비스를 엶: 타입, 이름, 요청이 오면 부를 함수


    def service_callback(self, request, response):  # 요청이 오면 실행. 빈 응답도 함께 받음
        self.guide_mode = request.data  # 요청 값(켜기 True, 끄기 False)을 상태로 저장

        response.success = True  # 요청을 잘 처리했다는 표시. 끄기 요청도 True
        if self.guide_mode:  # 켜는 요청이었으면
            response.message = "안내 모드가 활성화되었습니다."  # 켜졌다는 문구를 응답에 넣음
        else:  # 끄는 요청이었으면
            response.message = "안내 모드가 비활성화되었습니다."  # 꺼졌다는 문구를 응답에 넣음

        self.get_logger().info(f"요청 수신: {request.data} -> {response.message}")  # 받은 값과 응답 문구를 화면에 출력

        return response  # 채운 응답을 돌려주면 클라이언트로 전달됨


def main(args=None):  # 프로그램 시작 함수. args를 안 주면 None
    rclpy.init(args=args)  # ROS 2 통신 시작
    node = GuideModeServer()  # 서버 노드를 만듦

    try:  # 끝날 때 정리할 수 있게 감쌈
        rclpy.spin(node)  # 계속 돌며 요청이 오면 콜백을 처리
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감
    finally:  # 어떻게 끝나든 반드시 실행
        node.destroy_node()  # 노드와 통신 자원을 정리
        rclpy.shutdown()  # ROS 2 종료. 이미 꺼졌는지는 확인하지 않음


if __name__ == '__main__':  # 이 파일을 직접 실행했을 때만
    main()  # 시작 함수를 부름
```

## 이어지는 글

- [Service](/robot/service/) · 개념 → 코드: 안내 모드를 켜고 끄는 요청에 응답
- [guide_mode_client.py](/robot/guide_mode_client_code/) · 요청·응답: 켜기 요청을 보내고 결과를 받음
