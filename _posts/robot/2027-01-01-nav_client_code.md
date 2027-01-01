---
layout: single
title: "nav_client.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

Nav2에 "이 지점으로 가라"는 목표를 보내고 진행 상황과 결과를 받는 클래스입니다. 터미널에서 목표 하나를 보내는 도구로도 씁니다. 개념은 [Action](/robot/action/)과 [Nav2 자율주행](/robot/nav2/)에 있습니다.

```bash
ros2 run guide_robot_navigation nav_client --x 3 --y -2 --yaw-deg 0
```

## 먼저 볼 곳

### 상태는 이렇게 바뀐다

```text
IDLE → SENDING → ACTIVE → SUCCEEDED (4)
          │              → CANCELED  (5)
          │              → ABORTED   (6)
          └→ REJECTED (서버가 목표를 거절)
```

괄호 안은 [Action](/robot/action/)의 결과 코드입니다.

### 번호표로 늦은 소식을 거른다

A로 가던 중에 목표를 B로 바꿨다고 해 봅시다. 뒤늦게 A의 "취소됨"이 도착하면, B로 잘 가고 있는데도 상태가 `CANCELED`로 바뀝니다.

그래서 목표를 보낼 때마다 번호표 `_goal_seq`를 1씩 올립니다. 응답을 받는 함수는 모두 첫 줄에서 번호를 비교하고, 지금 번호와 다르면 버립니다.

### 안에서 spin을 돌리지 않는다

이 클래스는 혼자 도는 프로그램이 아니라, 앞으로 만들 안내 행동 노드가 가져다 쓸 부품입니다. 부품이 `spin`을 붙잡고 있으면 그 노드의 다른 구독과 타이머가 처리되지 못합니다. 그래서 노드를 밖에서 받고, 콜백 실행도 바깥의 [Executor](/robot/executor/)에 맡깁니다. 직접 돌리는 곳은 터미널용 `main()`뿐입니다.

### 방향은 쿼터니언으로

ROS는 방향을 쿼터니언(quaternion)이라는 숫자 네 개로 적습니다. 평면에서는 z축으로만 돌기 때문에 두 개만 계산하면 됩니다.

| yaw | z = sin(yaw/2) | w = cos(yaw/2) |
|---|---|---|
| 0° | 0 | 1 |
| 90° | 0.7071 | 0.7071 |
| 180° | 1 | 0 |

## 전체 코드

```python
# =============================================================================
# [라이브러리와 함수 설명]
#
# argparse (터미널에서 입력한 옵션을 해석)
#   - ArgumentParser()   : 해석기 생성
#   - add_argument()     : 받을 옵션 등록
#   - parse_known_args() : 아는 옵션만 해석하고 나머지는 따로 반환
#
# enum
#   - Enum : 정해진 값들 중 하나만 갖는 자료형(열거형)
#
# math
#   - sin(), cos() : 삼각함수 (입력은 라디안)
#   - radians()    : 도(degree)를 라디안으로 변환
#
# time
#   - monotonic() : 뒤로 가지 않는 실제 시간(초). 제한 시간을 잴 때 사용
#
# typing (타입 힌트: 표시용이며 실행 중에 검사하지 않음)
#   - Callable    : 호출할 수 있는 것(함수)
#   - Optional[X] : X 또는 None
#   - Tuple       : 개수와 순서가 정해진 값 묶음
#
# ROS 2 메시지와 액션
#   - GoalStatus     : 액션 목표의 상태 코드
#   - PoseStamped    : 좌표계와 시각이 붙은 위치 + 방향
#   - NavigateToPose : Nav2의 "이 지점으로 가라" 액션 (.Goal()은 목표 객체)
#
# rclpy (ROS 2의 파이썬 라이브러리)
#   - init(), shutdown() : ROS 2 시작과 종료
#   - ok()               : ROS 2가 아직 동작 중인지 확인
#   - spin_once()        : 대기 중인 콜백을 하나 처리
#
# rclpy.node.Node
#   - get_clock().now() : ROS 시계의 현재 시각
#   - get_logger()      : 로그 출력 객체
#   - destroy_node()    : 노드와 자원 정리
#
# rclpy.action.ActionClient (액션: 오래 걸리는 작업을 요청하고 중간 상황과 결과를 받는 통신)
#   - wait_for_server()   : 액션 서버가 뜰 때까지 대기
#   - send_goal_async()   : 목표를 비동기로 전송
#
# Future (나중에 도착할 결과를 담는 객체)
#   - add_done_callback() : 결과가 도착하면 실행할 함수 등록
#   - result()            : 도착한 결과 꺼내기
#
# 목표 핸들 (수락된 목표를 다루는 객체)
#   - accepted            : 서버의 수락 여부
#   - get_result_async()  : 최종 결과를 비동기로 요청
#   - cancel_goal_async() : 취소를 비동기로 요청
# =============================================================================
"""Nav2 NavigateToPose action client library and CLI (reused by M3 FSM)."""  # 모듈 설명: NavigateToPose 액션 클라이언트와 명령줄 도구
import argparse  # 명령줄 옵션 해석
from enum import Enum  # 열거형
import math  # 수학 함수
import time  # 실제 시간 재기
from typing import Callable, Optional, Tuple  # 타입 힌트

from action_msgs.msg import GoalStatus  # 목표 상태 코드
from geometry_msgs.msg import PoseStamped  # 위치·방향 메시지
from nav2_msgs.action import NavigateToPose  # Nav2 이동 액션
import rclpy  # ROS 2 파이썬 라이브러리
from rclpy.action import ActionClient  # 액션 클라이언트
from rclpy.node import Node  # 노드 기본 클래스


class NavState(Enum):  # 내비게이션 진행 상태 목록
    IDLE = 'IDLE'  # 보낸 목표 없음
    SENDING = 'SENDING'  # 전송 후 수락 대기
    ACTIVE = 'ACTIVE'  # 수락되어 주행 중
    SUCCEEDED = 'SUCCEEDED'  # 도착 성공
    CANCELED = 'CANCELED'  # 취소됨
    ABORTED = 'ABORTED'  # 실패(중단)
    REJECTED = 'REJECTED'  # 서버가 거절


TERMINAL_STATES = {  # 끝난 상태들의 집합
    NavState.SUCCEEDED,  # 성공
    NavState.CANCELED,  # 취소
    NavState.ABORTED,  # 실패
    NavState.REJECTED,  # 거절
}  # 집합 끝


# [★5 핵심] 평면 회전각 yaw(rad)를 ROS PoseStamped가 요구하는 쿼터니언 (x, y, z, w)로 변환.
# Z축 기준 회전이므로 x=0, y=0, z=sin(yaw/2), w=cos(yaw/2)가 된다.
def yaw_to_quaternion(yaw: float) -> Tuple[float, float, float, float]:  # yaw(라디안)를 받아 값 4개를 반환
    """Convert planar yaw angle (radians) to quaternion (x, y, z, w)."""  # 함수 설명: 평면 회전각을 쿼터니언으로 변환
    half = yaw * 0.5  # 회전각의 절반
    return (0.0, 0.0, math.sin(half), math.cos(half))  # (x, y, z, w) 반환


# [★5 핵심] ROS 2 Action 표준 결과 코드(4=성공, 5=취소, 6=실패)를 우리 NavState로 매핑.
def status_to_state(status: int) -> NavState:  # 상태 코드를 NavState로 변환
    """Map action_msgs/GoalStatus code to NavState."""  # 함수 설명: GoalStatus 코드를 NavState에 대응
    if status == GoalStatus.STATUS_SUCCEEDED:  # 4 / 성공 코드인지 확인
        return NavState.SUCCEEDED  # 성공 반환
    if status == GoalStatus.STATUS_CANCELED:   # 5 / 취소 코드인지 확인
        return NavState.CANCELED  # 취소 반환
    if status == GoalStatus.STATUS_ABORTED:    # 6 / 실패 코드인지 확인
        return NavState.ABORTED  # 실패 반환
    return NavState.ABORTED  # 그 밖의 코드도 실패로 처리


class NavClient:  # 목표 하나를 보내고 추적하는 클래스
    """Non-blocking NavigateToPose action client for reuse inside M3 FSM.

    내부에서 rclpy.spin을 돌리지 않는다. 외부 노드(M3 FSM 또는 CLI)의 executor가
    콜백을 실행해야 다른 구독·타이머와 충돌하지 않기 때문이다.
    """  # 클래스 설명 끝: 직접 spin하지 않고 외부가 콜백을 실행

    def __init__(  # 생성자
        self,  # 객체 자신
        node: Node,  # 통신에 쓸 ROS 노드
        action_name: str = 'navigate_to_pose',  # 액션 이름(기본값 navigate_to_pose)
        on_result: Optional[Callable[[NavState], None]] = None,  # 끝났을 때 호출할 함수(선택)
    ) -> None:  # 반환값 없음
        self._node = node  # 노드 저장
        self._client = ActionClient(node, NavigateToPose, action_name)  # 액션 클라이언트 생성
        self._on_result_cb = on_result  # 결과 콜백 저장

        self._state: NavState = NavState.IDLE  # 초기 상태는 IDLE
        self._goal_handle = None  # 수락된 목표 핸들, 아직 없음
        # 새 목표를 보낼 때마다 증가시켜, 이전 목표의 늦은 피드백/결과 콜백을 무시한다.
        self._goal_seq: int = 0  # 목표 번호
        self._distance_remaining: Optional[float] = None  # 남은 거리, 아직 모름
        self._number_of_recoveries: int = 0  # 복구 동작 횟수

    @property  # 함수를 속성처럼 읽게 함
    def state(self) -> NavState:  # 현재 상태 조회
        return self._state  # 상태 반환

    @property  # 속성 선언
    def distance_remaining(self) -> Optional[float]:  # 남은 거리 조회
        return self._distance_remaining  # 남은 거리 반환

    @property  # 속성 선언
    def number_of_recoveries(self) -> int:  # 복구 횟수 조회
        return self._number_of_recoveries  # 복구 횟수 반환

    @property  # 속성 선언
    def is_done(self) -> bool:  # 목표가 끝났는지 조회
        return self._state in TERMINAL_STATES  # 끝난 상태이면 True

    def wait_for_server(self, timeout_sec: float = 10.0) -> bool:  # 서버 대기(기본 최대 10초)
        return self._client.wait_for_server(timeout_sec=timeout_sec)  # 준비되면 True, 시간 초과면 False

    # [★5 핵심] 목표 좌표를 PoseStamped로 포장해 비동기 전송한다.
    # goal_seq를 먼저 올려 두어 이전 목표의 지연 응답이 현재 상태를 덮어쓰지 못하게 막는다.
    def send(self, x: float, y: float, yaw: float, frame_id: str = 'map') -> int:  # 목표 전송: 좌표 x, y, 방향 yaw, 기준 좌표계
        """Send a NavigateToPose goal asynchronously and return its sequence id."""  # 함수 설명: 목표를 비동기로 보내고 번호를 반환
        self._goal_seq += 1  # 목표 번호 증가
        seq = self._goal_seq  # 이번 목표 번호 보관
        self._state = NavState.SENDING  # 상태를 전송 중으로
        self._goal_handle = None  # 이전 핸들 삭제
        self._distance_remaining = None  # 남은 거리 초기화
        self._number_of_recoveries = 0  # 복구 횟수 초기화

        goal_msg = NavigateToPose.Goal()  # 빈 목표 객체
        pose = PoseStamped()  # 빈 위치 메시지
        pose.header.frame_id = frame_id  # 좌표계 지정
        pose.header.stamp = self._node.get_clock().now().to_msg()  # 현재 시각 기록
        pose.pose.position.x = float(x)  # x 좌표(m)
        pose.pose.position.y = float(y)  # y 좌표(m)
        qx, qy, qz, qw = yaw_to_quaternion(yaw)  # yaw를 쿼터니언으로
        pose.pose.orientation.x = qx  # 방향 x
        pose.pose.orientation.y = qy  # 방향 y
        pose.pose.orientation.z = qz  # 방향 z
        pose.pose.orientation.w = qw  # 방향 w
        goal_msg.pose = pose  # 위치를 목표에 담기

        send_future = self._client.send_goal_async(  # 비동기 전송, 수락 응답용 Future 받기
            goal_msg,  # 보낼 목표
            feedback_callback=lambda fb, s=seq: self._on_feedback(s, fb),  # 피드백 콜백 (s=seq로 지금 번호를 고정)
        )  # 호출 끝
        send_future.add_done_callback(lambda fut, s=seq: self._on_goal_response(s, fut))  # 수락 여부가 오면 _on_goal_response 실행
        return seq  # 목표 번호 반환

    def cancel(self) -> None:  # 현재 목표 취소
        """Request cancellation of the currently active goal asynchronously."""  # 함수 설명: 진행 중인 목표의 취소를 비동기로 요청
        if self._goal_handle is not None:  # 수락된 목표가 있을 때만 (수락 전에는 아무 일도 없음)
            self._goal_handle.cancel_goal_async()  # 취소 요청

    # [★5 핵심] 서버의 목표 수락 여부(accepted)를 확인하고, 수락 시 결과 Future를 연결한다.
    def _on_goal_response(self, seq: int, future) -> None:  # 수락 응답 처리
        if seq != self._goal_seq:  # 옛 목표의 응답이면
            return  # 이미 새 목표로 대체된 오래된 응답이므로 무시
        goal_handle = future.result()  # 목표 핸들 꺼내기
        if goal_handle is None or not goal_handle.accepted:  # 응답이 없거나 거절이면
            self._state = NavState.REJECTED  # 상태를 거절로
            if self._on_result_cb is not None:  # 결과 콜백이 있으면
                self._on_result_cb(self._state)  # 호출해 알림
            return  # 여기서 종료
        self._goal_handle = goal_handle  # 핸들 저장
        self._state = NavState.ACTIVE  # 상태를 주행 중으로
        result_future = goal_handle.get_result_async()  # 최종 결과 요청
        result_future.add_done_callback(lambda fut, s=seq: self._on_result(s, fut))  # 결과가 오면 _on_result 실행

    def _on_feedback(self, seq: int, feedback_msg) -> None:  # 주행 중 피드백 처리
        if seq != self._goal_seq:  # 옛 목표의 피드백이면
            return  # 무시
        fb = feedback_msg.feedback  # 피드백 내용 꺼내기
        self._distance_remaining = float(fb.distance_remaining)  # 남은 거리 갱신
        self._number_of_recoveries = int(fb.number_of_recoveries)  # 복구 횟수 갱신

    def _on_result(self, seq: int, future) -> None:  # 최종 결과 처리
        if seq != self._goal_seq:  # 옛 목표의 결과이면
            return  # 무시
        result = future.result()  # 결과 꺼내기
        status = int(result.status) if result is not None else GoalStatus.STATUS_ABORTED  # 상태 코드 읽기, 결과가 없으면 실패
        self._state = status_to_state(status)  # NavState로 변환해 저장
        self._goal_handle = None  # 끝난 핸들 삭제
        if self._on_result_cb is not None:  # 결과 콜백이 있으면
            self._on_result_cb(self._state)  # 최종 상태 전달


def main(args=None) -> None:  # 명령줄 실행 시작점
    parser = argparse.ArgumentParser(description='Send a single NavigateToPose goal to Nav2.')  # 옵션 해석기 생성
    parser.add_argument('--x', type=float, required=True, help='Goal x in map frame (m)')  # 목표 x(필수)
    parser.add_argument('--y', type=float, required=True, help='Goal y in map frame (m)')  # 목표 y(필수)
    parser.add_argument('--yaw-deg', type=float, default=0.0, help='Goal yaw in degrees')  # 목표 방향(도, 기본 0)
    parser.add_argument('--timeout', type=float, default=60.0, help='Timeout in wall seconds')  # 제한 시간(초, 기본 60)
    parsed, ros_args = parser.parse_known_args(args)  # ROS용 옵션은 ros_args로 분리

    rclpy.init(args=ros_args)  # ROS 2 초기화
    node = Node('nav_client_cli')  # CLI용 노드 생성
    client = NavClient(node)  # 액션 클라이언트 생성

    if not client.wait_for_server(timeout_sec=10.0):  # 서버가 10초 안에 없으면
        node.get_logger().error('navigate_to_pose action server not available')  # 오류 로그
        node.destroy_node()  # 노드 정리
        rclpy.shutdown()  # ROS 2 종료
        raise SystemExit(1)  # 종료 코드 1로 끝냄

    yaw_rad = math.radians(parsed.yaw_deg)  # 도를 라디안으로
    node.get_logger().info(  # 정보 로그 출력
        f'목표 전송: x={parsed.x:.2f}, y={parsed.y:.2f}, yaw={parsed.yaw_deg:.1f}°'  # 목표 좌표와 방향 (f-string)
    )  # 호출 끝
    client.send(parsed.x, parsed.y, yaw_rad)  # 목표 전송

    deadline = time.monotonic() + parsed.timeout  # 마감 시각(실제 시간, 초). 시뮬레이션 시계와 무관
    try:  # 예외 처리 시작
        while rclpy.ok() and not client.is_done:  # ROS가 동작 중이고 목표가 안 끝난 동안
            rclpy.spin_once(node, timeout_sec=0.1)  # 콜백 처리(최대 0.1초 대기)
            if time.monotonic() > deadline:  # 마감 시각을 넘기면
                node.get_logger().warning('시간 초과 — 목표 취소 요청')  # 경고 로그
                client.cancel()  # 취소 요청
                break  # 응답을 기다리지 않고 반복 종료
    except KeyboardInterrupt:  # Ctrl+C를 누르면
        client.cancel()  # 취소 요청
    finally:  # 항상 실행
        node.get_logger().info(  # 최종 로그 출력
            f'종료 상태: {client.state.value} '  # 마지막 상태
            f'(복구={client.number_of_recoveries}, 남은거리={client.distance_remaining})'  # 복구 횟수와 남은 거리
        )  # 호출 끝
        node.destroy_node()  # 노드 정리
        rclpy.shutdown()  # ROS 2 종료
```

## 남은 문제

목표를 보낸 직후, 서버가 받아 주기 전(`SENDING`)에 `cancel()`을 부르면 아무 일도 하지 않습니다. 취소할 목표 핸들이 아직 없기 때문입니다. 취소한 줄 알았는데 뒤늦게 수락된 목표로 로봇이 출발할 수 있습니다. 코드를 읽어 찾은 문제이며, 다음 단계에서 고칠 예정입니다.

## 이어지는 글

- [Nav2 자율주행](/robot/nav2/) · 개념 → 코드: 목표를 보내고 진행 상황과 결과를 받음
- 안내 행동 (예정) · 다음 단계: 안내 행동이 이 클래스로 Nav2를 부를 예정
