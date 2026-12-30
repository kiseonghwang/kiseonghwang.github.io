---
layout: single
title: "cmd_vel_gate.py [코드]"
categories: Robot
tag: [ROS2, Safety]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

들어온 속도 명령(`/cmd_vel`)을 검사해 **안전한 속도만 `/cmd_vel_safe`로 다시 발행하는 ROS 2 노드**입니다. 판단은 `gate_logic.py`에 맡기고, 여기서는 메시지를 받고 시간을 재고 결과를 내보냅니다. 개념은 [안전 게이트](/robot/safety_gate/)와 [QoS](/robot/qos/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`super`](https://docs.python.org/3/library/functions.html#super) | 부모 클래스(`Node`)의 메서드를 부르게 해 줌 | 없음 | 부모 쪽으로 연결하는 객체 |
| [`Node.__init__`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node) | ROS 2 노드로 초기화 | `'cmd_vel_gate'`: 노드 이름 | 없음 |
| [`declare_parameter`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.declare_parameter) | 설정값(파라미터)의 이름과 기본값을 등록 | 이름, 기본값 (예: `'timeout_s'`, `0.5`) | `Parameter` 객체 |
| [`get_parameter`](https://docs.ros.org/en/lyrical/p/rclpy/api/node.html#rclpy.node.Node.get_parameter) | 등록한 파라미터를 읽음 | 파라미터 이름 | `Parameter` 객체 |
| [`Parameter.value`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.parameter.html#rclpy.parameter.Parameter.value) | 파라미터에 든 값을 꺼내는 속성 | 없음 | 저장된 값 |
| [`float`](https://docs.python.org/3/library/functions.html#float) | 값을 소수로 변환 | 파라미터 값 | 소수 |
| [`create_subscription`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.create_subscription) | 토픽을 구독하고 메시지가 오면 함수를 부르게 함 | 메시지 타입, 토픽 이름, 부를 함수, QoS(숫자 `10`은 보관 개수) | `Subscription` 객체 |
| [`QoSProfile`](https://docs.ros.org/en/lyrical/ROS-Framework/interfaces/topics/About-Quality-of-Service-Settings.html) | 통신 품질 규칙을 묶음 | `depth=1`: 1개 보관, `reliability`: 전달 보장, `durability`: 늦게 연결돼도 마지막 값 받기 | QoS 설정 객체 |
| [`create_publisher`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.create_publisher) | 토픽에 메시지를 보낼 발행자를 만듦 | 메시지 타입, 토픽 이름, QoS(`10`) | `Publisher` 객체 |
| [`create_timer`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.create_timer) | 일정한 간격으로 함수를 부르는 타이머를 만듦 | `1.0 / rate_hz`: 간격(초), 부를 함수 | `Timer` 객체 |
| [`get_clock`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.get_clock) | 노드가 쓰는 시계를 가져옴 | 없음 | `Clock` 객체 |
| [`Clock.now`](https://github.com/ros2/rclpy/blob/lyrical/rclpy/rclpy/clock.py) | 시계의 현재 시각을 읽음 | 없음 | `Time` 객체 |
| [`Time.nanoseconds`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.time.html#rclpy.time.Time.nanoseconds) | 시각을 나노초로 나타낸 속성 | 없음 | 정수 |
| [`Time.to_msg`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.time.html#rclpy.time.Time.to_msg) | 시각을 메시지에 넣을 형식으로 변환 | 없음 | `builtin_interfaces.msg.Time` |
| [`TwistStamped`](https://docs.ros.org/en/lyrical/p/geometry_msgs/msg/TwistStamped.html) | 시각이 붙은 속도 메시지를 만듦 | 없음 (만든 뒤 값을 채움) | 빈 메시지 객체 |
| [`String`](https://docs.ros.org/en/lyrical/p/std_msgs/msg/String.html) | 글자 메시지를 만듦 | 없음 (만든 뒤 값을 채움) | 빈 메시지 객체 |
| [`bool`](https://docs.python.org/3/library/functions.html#bool) | 값을 참·거짓으로 변환 | `msg.data`: 비상정지 신호 | `True` 또는 `False` |
| [`publish`](https://docs.ros.org/en/lyrical/p/rclpy/api/topics.html#rclpy.publisher.Publisher.publish) | 메시지를 토픽으로 보냄 | 보낼 메시지 | 없음 |
| [`hasattr`](https://docs.python.org/3/library/functions.html#hasattr) | 객체에 그 이름의 속성이 있는지 확인 | `state`, `'value'` | `True` 또는 `False` |
| [`str`](https://docs.python.org/3/library/functions.html#func-str) | 값을 글자로 변환 | `state`: 상태 이름 | 문자열 |
| [`rclpy.init`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.init) | ROS 2 통신을 쓸 준비를 함 | `args`: 실행 옵션 | `with` 문에도 쓸 수 있는 관리 객체 (여기서는 안 씀) |
| [`rclpy.spin`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.spin) | 종료될 때까지 콜백을 계속 처리 | `node`: 콜백을 처리할 노드 | 없음 |
| [`destroy_node`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.node.html#rclpy.node.Node.destroy_node) | 노드와 노드가 만든 구독·발행·타이머를 정리 | 없음 | 없음 |
| [`rclpy.shutdown`](https://docs.ros.org/en/lyrical/p/rclpy/rclpy.html#rclpy.shutdown) | ROS 2 통신을 끝냄 | 없음 | 없음 |

`ReliabilityPolicy.RELIABLE`은 "전달을 보장", `DurabilityPolicy.TRANSIENT_LOCAL`은 "늦게 연결된 구독자에게도 보관한 값을 전달"이라는 QoS 선택지입니다. `Optional[X]`는 "`X` 또는 `None`"을 뜻하는 타입 표시입니다.

## 전체 코드

```python
"""ROS 2 safety gate node: /cmd_vel -> cmd_vel_gate -> /cmd_vel_safe."""  # 파일 설명: 속도 명령을 검사해 안전한 것만 내보내는 노드
from typing import Optional  # 타입 표시용. "없을 수도 있음"을 나타냄

from geometry_msgs.msg import TwistStamped  # 시각이 붙은 속도 메시지
import rclpy  # ROS 2 파이썬 라이브러리
from rclpy.node import Node  # 노드를 만들 때 바탕이 되는 클래스
from rclpy.qos import DurabilityPolicy, QoSProfile, ReliabilityPolicy  # 통신 품질(QoS)을 정하는 도구들
from std_msgs.msg import Bool, String  # 참·거짓 메시지와 글자 메시지

from guide_robot_safety.gate_logic import GateLimits, TwistCmd, compute, update_rearm  # 판단 규칙은 gate_logic.py에서 가져옴. 노드는 통신만 맡음


class CmdVelGate(Node):  # 안전 게이트 노드
    def __init__(self) -> None:  # 노드가 만들어질 때 한 번 실행. 준비 작업
        super().__init__('cmd_vel_gate')  # cmd_vel_gate라는 이름으로 노드 등록

        self.declare_parameter('timeout_s', 0.5)  # 명령이 끊겼다고 볼 시간(초). 설정 파일에서 바꿀 수 있음
        self.declare_parameter('rate_hz', 20.0)  # 1초에 몇 번 내보낼지
        self.declare_parameter('max_linear_mps', 0.6)  # 앞뒤 속도 상한(m/s)
        self.declare_parameter('max_angular_radps', 1.5)  # 회전 속도 상한(rad/s)

        self._limits = GateLimits(  # 읽은 설정값을 한계값 묶음 하나로 만듦
            timeout_s=float(self.get_parameter('timeout_s').value),  # 끊김 기준 시간
            max_linear_mps=float(self.get_parameter('max_linear_mps').value),  # 앞뒤 속도 상한
            max_angular_radps=float(self.get_parameter('max_angular_radps').value),  # 회전 속도 상한
        )  # 한계값 묶음 끝
        rate_hz = float(self.get_parameter('rate_hz').value)  # 발행 횟수도 설정값에서 읽음

        self._last_cmd: Optional[TwistCmd] = None  # 마지막으로 통과한 명령. 아직 없어서 None
        self._last_rx_ns: Optional[int] = None  # 마지막으로 명령을 받은 시각(나노초)
        self._estop: bool = False  # 비상정지가 눌렸는지. 처음엔 안 눌림
        self._last_state: Optional[str] = None  # 마지막으로 알린 상태. 바뀔 때만 알리려고 기억
        self._waiting_rearm: bool = False  # 비상정지를 푼 뒤 재출발을 기다리는 중인지

        self.create_subscription(TwistStamped, '/cmd_vel', self._on_cmd_vel, 10)  # 속도 명령을 받으면 _on_cmd_vel 실행. 10은 보관 개수
        estop_qos = QoSProfile(  # 비상정지를 받을 때 쓸 통신 규칙
            depth=1,  # 가장 최근 값 1개만 보관
            reliability=ReliabilityPolicy.RELIABLE,  # 빠지지 않게 전달을 보장
            durability=DurabilityPolicy.TRANSIENT_LOCAL,  # 늦게 연결돼도 마지막 비상정지 값을 받음
        )  # 통신 규칙 끝
        self.create_subscription(Bool, '/estop', self._on_estop, estop_qos)  # 위 규칙으로 비상정지 구독
        self.create_subscription(Bool, '/estop', self._on_estop, 10)  # 기본 규칙으로 한 번 더 구독. 기본 설정으로 보낸 비상정지도 놓치지 않으려는 것

        self._safe_pub = self.create_publisher(TwistStamped, '/cmd_vel_safe', 10)  # 검사를 마친 속도를 내보낼 통로
        self._state_pub = self.create_publisher(String, '/safety/state', 10)  # 게이트 상태를 알릴 통로

        self.create_timer(1.0 / rate_hz, self._on_timer)  # 1/20초마다 _on_timer 실행 (기본값 기준)

    def _on_cmd_vel(self, msg: TwistStamped) -> None:  # 속도 명령이 올 때마다 부르는 함수
        now_ns = self.get_clock().now().nanoseconds  # 지금 시각(나노초). 메시지 속 시각이 아니라 게이트가 받은 시각을 씀
        if self._last_rx_ns is None:  # 처음 받은 명령이면
            gap_s = None  # 비교할 직전 명령이 없어 간격도 없음
        else:  # 전에 받은 적이 있으면
            gap_s = (now_ns - self._last_rx_ns) / 1e9  # 직전 명령과의 간격을 초로 계산
        self._last_rx_ns = now_ns  # 받은 시각 갱신. 버릴 명령이어도 갱신해야 대기가 저절로 안 풀림

        is_zero = msg.twist.linear.x == 0.0 and msg.twist.angular.z == 0.0  # 앞뒤·회전 속도가 모두 0인 정지 명령인지
        self._waiting_rearm = update_rearm(  # 재출발을 더 기다릴지 판단
            self._waiting_rearm, is_zero, gap_s, self._limits.timeout_s)  # 대기 여부, 정지 명령 여부, 간격, 끊김 기준을 넘김
        if self._waiting_rearm:  # 아직 기다려야 하면
            return  # 이 명령은 저장하지 않고 버림

        self._last_cmd = TwistCmd(  # 통과한 명령을 저장. 내보내는 일은 타이머가 함
            linear_x=msg.twist.linear.x,  # 앞뒤 속도
            angular_z=msg.twist.angular.z,  # 회전 속도
        )  # 저장 끝

    def _on_estop(self, msg: Bool) -> None:  # 비상정지 신호가 올 때마다 부르는 함수
        new_estop = bool(msg.data)  # 새 신호. True면 정지, False면 해제
        if self._estop and not new_estop:  # 눌려 있다가 방금 풀렸으면 (같은 신호가 두 번 와도 한 번만 반응)
            self._last_cmd = None  # 예전 명령을 지움. 풀자마자 움직이는 것 방지
            self._waiting_rearm = True  # 재출발 대기 시작
        self._estop = new_estop  # 현재 비상정지 상태를 저장

    def _on_timer(self) -> None:  # 타이머가 부르는 함수. 명령이 안 와도 계속 실행됨
        now = self.get_clock().now()  # 지금 시각
        if self._last_rx_ns is None:  # 명령을 받은 적이 없으면
            age_s = None  # 지난 시간도 없음
        else:  # 받은 적이 있으면
            age_s = (now.nanoseconds - self._last_rx_ns) / 1e9  # 마지막 명령을 받고 지난 시간(초)

        out, state = compute(self._last_cmd, age_s, self._estop, self._limits)  # 내보낼 속도와 상태를 판단 함수에서 받음

        safe_msg = TwistStamped()  # 내보낼 빈 메시지를 만듦
        safe_msg.header.stamp = now.to_msg()  # 현재 시각을 적음
        safe_msg.twist.linear.x = out.linear_x  # 검사를 마친 앞뒤 속도
        safe_msg.twist.angular.z = out.angular_z  # 검사를 마친 회전 속도
        self._safe_pub.publish(safe_msg)  # 발행. 정지할 때도 0을 보내야 바퀴가 마지막 속도로 계속 돌지 않음

        state_str = state.value if hasattr(state, 'value') else str(state)  # 상태를 글자로 맞춤
        if state_str != self._last_state:  # 상태가 지난번과 달라졌을 때만
            state_msg = String()  # 빈 글자 메시지를 만듦
            state_msg.data = state_str  # 상태 이름을 넣음
            self._state_pub.publish(state_msg)  # 상태를 알림
            self._last_state = state_str  # 다음 비교를 위해 기억


def main(args=None) -> None:  # 프로그램 시작 함수. args를 안 주면 None
    rclpy.init(args=args)  # ROS 시작
    node = CmdVelGate()  # 게이트 노드 생성 (구독·발행·타이머 준비)
    try:  # 실행을 시도
        rclpy.spin(node)  # 계속 돌며 메시지와 타이머를 처리
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 출력 없이 넘어감
    finally:  # 어떻게 끝나든 반드시 실행
        node.destroy_node()  # 노드 제거
        rclpy.shutdown()  # ROS 종료
```

## 이어지는 글

- [QoS](/robot/qos/) · 개념 → 코드: 기본 설정으로 보낸 비상정지도 받도록 두 번 구독
- [sim.launch.py](/robot/sim_launch_code/) · 실행: 시뮬레이션과 함께 안전 게이트를 켬
- [gate_logic.py](/robot/gate_logic_code/) · 호출: 노드가 판단 함수를 주기마다 사용
- [Gazebo 브리지](/robot/gazebo_bridge/) · 데이터 전달: 확인된 속도(/cmd_vel_safe)만 브리지를 거쳐 Gazebo로 감
- [safety.yaml](/robot/safety_yaml_code/) · 설정: 시간 초과와 속도 상한 값을 게이트에 넘김
- verify_m1.py · 검증: 시간 초과·비상정지 동작을 자동으로 측정
