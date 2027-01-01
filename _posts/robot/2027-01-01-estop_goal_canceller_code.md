---
layout: single
title: "estop_goal_canceller.py [코드]"
categories: Robot
tag: [ROS2, Safety]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

비상정지(E-stop)가 눌리면 Nav2의 목표를 취소해, 해제한 뒤 로봇이 스스로 다시 출발하지 않게 하는 노드입니다. 왜 필요한지는 [E-stop 시 목표 취소](/robot/estop_goal_cancel/)에 있습니다.

**주의:** 아래 코드는 현재 저장소의 코드이며, 그대로 실행하면 노드가 시작하자마자 멈춥니다. 원인과 고치는 방법은 [이름이 겹쳐 생긴 문제](#이름이-겹쳐-생긴-문제)에 적었습니다.

## 먼저 볼 곳

- `should_cancel`: 지금 취소할지 정하는 규칙입니다. ROS를 쓰지 않는 순수 함수라 시뮬레이션 없이 시험할 수 있습니다.
- `_on_estop`과 `_on_timer`: 앞쪽은 눌리거나 풀린 **순간**을, 뒤쪽은 누르고 있는 **동안**을 맡습니다.
- `_cancel_all`: 빈 요청을 보내 모든 목표를 취소합니다. 응답을 기다리지 않습니다.

## 전체 코드

```python
# =============================================================================
# [라이브러리와 함수 설명]
#
# typing (타입 힌트: 값의 종류를 표시할 뿐, 실행 중에 검사하지는 않음)
#   - List[X]      : X들이 담긴 리스트
#   - Optional[X]  : X 또는 None
#
# action_msgs.srv (ROS 2 액션의 공통 서비스 정의)
#   - CancelGoal           : 액션 목표 취소 서비스 타입
#   - CancelGoal.Request() : 취소 요청 객체. 기본값(빈 UUID, 시각 0)이면 모든 목표를 취소
#
# rclpy (ROS 2의 파이썬 클라이언트 라이브러리)
#   - rclpy.init()     : ROS 2 통신 초기화
#   - rclpy.spin(node) : 노드를 계속 돌리며 콜백(구독, 타이머 등)을 실행
#   - rclpy.shutdown() : ROS 2 통신 종료
#
# rclpy.node.Node (ROS 2 노드의 기본 클래스)
#   - declare_parameter()   : 설정값(파라미터)을 이름과 기본값으로 등록
#   - get_parameter()       : 등록한 파라미터 읽기
#   - create_client()       : 서비스를 요청하는 클라이언트 생성
#   - create_subscription() : 토픽을 받는 구독자 생성
#   - create_timer()        : 일정 주기로 함수를 호출하는 타이머 생성
#   - get_clock().now()     : ROS 시계의 현재 시각
#   - get_logger()          : 로그 출력 객체 (info, warning 등)
#   - destroy_node()        : 노드와 그 자원 정리
#
# 클라이언트 객체 (create_client의 반환값)
#   - service_is_ready() : 상대 서비스가 떠 있는지 기다리지 않고 확인
#   - call_async()       : 응답을 기다리지 않고 요청 전송 (비동기)
#
# rclpy.qos (QoS: 메시지 전달 품질 설정)
#   - QoSProfile        : QoS 설정 묶음. depth는 보관할 메시지 수
#   - ReliabilityPolicy : RELIABLE은 유실되면 재전송
#   - DurabilityPolicy  : TRANSIENT_LOCAL은 늦게 접속한 구독자도 마지막 값을 받음
#                         (발행자도 TRANSIENT_LOCAL이어야 함)
#
# std_msgs.msg
#   - Bool : True/False 값 하나(data)를 담는 메시지
# =============================================================================
"""Cancel active Nav2 action goals whenever E-stop is asserted (E8, R13)."""  # 모듈 설명: E-stop(비상 정지)이 걸리면 Nav2 목표를 취소
from typing import List, Optional  # 타입 힌트용 List, Optional 가져오기

from action_msgs.srv import CancelGoal  # 액션 목표 취소 서비스 타입
import rclpy  # ROS 2 파이썬 라이브러리
from rclpy.node import Node  # 노드 기본 클래스
from rclpy.qos import DurabilityPolicy, QoSProfile, ReliabilityPolicy  # QoS 설정 도구
from std_msgs.msg import Bool  # /estop 토픽의 메시지 타입


DEFAULT_ACTION_NAMES: List[str] = [  # 기본으로 취소할 Nav2 액션 이름 목록
    'navigate_to_pose',  # 목표 지점 하나로 이동
    'navigate_through_poses',  # 여러 지점을 거쳐 이동
    'follow_waypoints',  # 경유점(waypoint)을 차례로 방문
]  # 목록 끝


# [★5 핵심] E-stop 상태 전이와 경과 시간만으로 "지금 취소 요청을 보낼지" 판단하는 순수 함수.
# ROS 노드와 분리해 두어야 시뮬레이션 없이도 모든 경계 조건을 pytest로 즉시 검증할 수 있다.
def should_cancel(  # 취소 요청을 보낼지 판단하는 함수
    was_estop: bool,  # 직전의 E-stop 상태
    is_estop: bool,  # 현재의 E-stop 상태
    since_last_s: Optional[float],  # 마지막 취소 후 지난 시간(초), 취소한 적 없으면 None
    period_s: float,  # 반복 취소 간격(초)
) -> bool:  # 결과는 True(취소) 또는 False
    """Return True if Nav2 goals should be canceled now."""  # 함수 설명: 지금 취소해야 하면 True
    # 1) E-stop이 방금 눌린 순간: 즉시 진행 중인 목표를 없애야 한다.
    if not was_estop and is_estop:  # 꺼짐 → 켜짐
        return True  # 취소
    # 2) E-stop이 방금 해제된 순간: 직전에 들어왔을 수 있는 잔여 목표를 한 번 더 정리해
    #    해제 후 복구 동작으로 로봇이 스스로 재출발하는 문제(R13)를 차단한다.
    if was_estop and not is_estop:  # 켜짐 → 꺼짐
        return True  # 취소
    # 3) E-stop이 계속 켜져 있는 동안: 그 사이에 새 목표가 들어와도 실행되지 않게 period_s마다 반복 취소.
    if was_estop and is_estop:  # 켜짐 → 켜짐
        if since_last_s is None:  # 아직 취소한 적이 없으면
            return True  # 바로 취소
        return since_last_s >= period_s  # 간격이 지났을 때만 취소
    # 4) 평상시(False -> False): 취소하지 않는다.
    return False  # 취소 안 함


class EstopGoalCanceller(Node):  # Node를 상속한 취소 노드
    """Subscribes to /estop and cancels active Nav2 goals without blocking."""  # 클래스 설명: /estop을 받아 멈춤(blocking) 없이 목표 취소

    def __init__(self) -> None:  # 생성자: 노드 초기 설정
        super().__init__('estop_goal_canceller')  # 부모 Node를 이 이름으로 초기화

        self.declare_parameter('action_names', DEFAULT_ACTION_NAMES)  # 취소 대상 액션 이름 파라미터
        self.declare_parameter('cancel_period_s', 0.5)  # 반복 취소 간격 파라미터(0.5초)
        self.declare_parameter('check_rate_hz', 10.0)  # 타이머 확인 빈도 파라미터(초당 10번)

        action_names = list(self.get_parameter('action_names').value)  # 액션 이름을 리스트로 읽기
        self._period_s = float(self.get_parameter('cancel_period_s').value)  # 간격을 실수로 저장
        check_rate_hz = float(self.get_parameter('check_rate_hz').value)  # 확인 빈도를 실수로 읽기

        self._was_estop: bool = False  # 직전 E-stop 상태, 처음엔 꺼짐
        self._is_estop: bool = False  # 현재 E-stop 상태, 처음엔 꺼짐
        self._last_cancel_ns: Optional[int] = None  # 마지막 취소 시각(나노초), 아직 없음

        # 각 Action의 표준 취소 서비스(<이름>/_action/cancel_goal)에 빈 요청을 보내면 "모든 목표 취소"가 된다.
        # [주의] self._clients는 rclpy Node가 내부에서 쓰는 이름이라, 여기서 덮어쓰면 충돌한다.
        self._clients = {  # {액션 이름: 클라이언트} 딕셔너리
            name: self.create_client(CancelGoal, f'/{name}/_action/cancel_goal')  # 액션별 취소 서비스 클라이언트 생성
            for name in action_names  # 모든 액션 이름에 대해 반복
        }  # 딕셔너리 끝

        # cmd_vel_gate와 동일하게 TRANSIENT_LOCAL + 기본 VOLATILE 이중 구독으로
        # 어느 QoS로 발행된 /estop도 놓치지 않는다 (R10).
        estop_qos = QoSProfile(  # 첫 번째 구독에 쓸 QoS 설정
            depth=1,  # 최신 메시지 1개만 보관
            reliability=ReliabilityPolicy.RELIABLE,  # 유실 시 재전송
            durability=DurabilityPolicy.TRANSIENT_LOCAL,  # 구독 전에 발행된 마지막 값도 수신
        )  # QoS 설정 끝
        self.create_subscription(Bool, '/estop', self._on_estop, estop_qos)  # TRANSIENT_LOCAL 구독
        self.create_subscription(Bool, '/estop', self._on_estop, 10)  # 기본(VOLATILE) 구독, 큐 크기 10

        self.create_timer(1.0 / check_rate_hz, self._on_timer)  # 0.1초(기본값)마다 _on_timer 호출

    def _since_last_s(self, now_ns: int) -> Optional[float]:  # 마지막 취소 후 지난 시간 계산
        if self._last_cancel_ns is None:  # 취소한 적이 없으면
            return None  # None 반환
        return (now_ns - self._last_cancel_ns) / 1e9  # 나노초 차이를 초로 변환

    def _on_estop(self, msg: Bool) -> None:  # /estop 메시지를 받을 때마다 실행
        new_estop = bool(msg.data)  # 새 E-stop 상태
        now_ns = self.get_clock().now().nanoseconds  # 현재 시각(나노초)
        if should_cancel(self._was_estop, new_estop, self._since_last_s(now_ns), self._period_s):  # 취소해야 하는지 판단
            self._cancel_all(reason=f'estop {self._was_estop}->{new_estop}')  # 상태 변화를 사유로 적고 취소
            self._last_cancel_ns = now_ns  # 취소 시각 기록
        self._was_estop = new_estop  # 다음 비교를 위해 직전 상태 갱신
        self._is_estop = new_estop  # 현재 상태 갱신

    def _on_timer(self) -> None:  # 타이머가 주기적으로 실행
        if not self._is_estop:  # E-stop이 꺼져 있으면
            return  # 아무것도 안 함
        now_ns = self.get_clock().now().nanoseconds  # 현재 시각(나노초)
        if should_cancel(True, True, self._since_last_s(now_ns), self._period_s):  # 반복 취소 간격이 지났는지 판단
            self._cancel_all(reason='estop held periodic cancel')  # 주기적 취소 실행
            self._last_cancel_ns = now_ns  # 취소 시각 기록

    # [★5 핵심] 콜백 안에서 응답을 기다리며 멈추면(spin_until_future_complete) 다음 /estop이나
    # 타이머 처리가 막히므로 반드시 비동기(call_async)로만 요청한다.
    def _cancel_all(self, reason: str) -> None:  # 모든 액션에 취소 요청 전송
        req = CancelGoal.Request()  # 빈 UUID + stamp 0 = 해당 Action의 모든 활성 목표 취소
        for name, client in self._clients.items():  # 액션별 클라이언트를 하나씩 꺼냄
            if not client.service_is_ready():  # 서비스가 아직 준비되지 않았으면
                self.get_logger().warning(  # 경고 로그 출력
                    f'[{reason}] /{name}/_action/cancel_goal 서비스 미준비 — 건너뜀'  # 경고 내용
                )  # 경고 호출 끝
                continue  # 이 액션은 건너뛰고 다음으로
            client.call_async(req)  # 응답을 기다리지 않고 취소 요청
        self.get_logger().info(f'Nav2 목표 취소 요청 전송 ({reason})')  # 정보 로그(전부 건너뛰어도 출력됨)


def main(args=None) -> None:  # 프로그램 시작 함수
    rclpy.init(args=args)  # ROS 2 초기화
    node = EstopGoalCanceller()  # 노드 생성
    try:  # 종료 처리를 위한 예외 블록 시작
        rclpy.spin(node)  # 종료될 때까지 콜백 실행
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        pass  # 오류 없이 넘어감
    finally:  # 어떤 경우든 마지막에 실행
        node.destroy_node()  # 노드 정리
        rclpy.shutdown()  # ROS 2 종료
```

## 이름이 겹쳐 생긴 문제

`self._clients`는 부모 클래스 `Node`가 서비스 클라이언트 목록을 보관하는 이름입니다. 여기에 딕셔너리를 넣으면 목록이 사라집니다. `spin`은 이 목록에서 클라이언트를 하나씩 꺼내 확인하는데, 딕셔너리에서는 클라이언트 대신 `'navigate_to_pose'` 같은 글자가 나옵니다. 그래서 노드가 다음 오류로 끝납니다.

```text
AttributeError: 'str' object has no attribute '_executor_event'
```

이어서 노드를 정리하는 `destroy_node()`도 같은 목록을 쓰다가 실패합니다. 그래서 터미널의 마지막 줄에는 `KeyError: 0`이 보입니다. 진짜 원인은 그 위에 있는 첫 번째 오류입니다.

가짜 취소 서비스를 만들어 비상정지를 2초 동안 눌렀다 풀어 보았습니다.

| 코드 | 노드 | 받은 취소 요청 |
|---|---|---|
| 지금 코드 | 오류로 끝남 | 0번 |
| 이름을 바꾼 코드 | 계속 동작 | 5번 |

고치는 방법은 이름을 겹치지 않게 바꾸는 것입니다. 쓰는 곳 두 군데를 함께 바꿉니다.

```python
self._cancel_clients = {  # Node가 쓰지 않는 이름
    name: self.create_client(CancelGoal, f'/{name}/_action/cancel_goal')
    for name in action_names
}

for name, client in self._cancel_clients.items():  # _cancel_all 안에서도 같은 이름으로
```

`should_cancel`의 단위 테스트는 이 문제를 찾지 못합니다. 노드를 만들지 않고 함수만 시험하기 때문입니다. 규칙이 맞는 것과 노드가 실제로 도는 것은 따로 확인해야 합니다.

## 이어지는 글

- [E-stop 시 목표 취소](/robot/estop_goal_cancel/) · 개념 → 코드: 취소할 때를 정하고 Nav2에 취소를 요청
- [nav2.launch.py](/robot/nav2_launch_code/) · 실행: Nav2와 함께 항상 켬
