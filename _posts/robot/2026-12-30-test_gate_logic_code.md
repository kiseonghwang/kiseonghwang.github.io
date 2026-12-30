---
layout: single
title: "test_gate_logic.py [코드]"
categories: Robot
tag: [ROS2, Safety]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

`gate_logic.py`의 판단이 맞는지 **7개의 테스트로 확인**합니다. 정상 명령, 명령 없음, 시간 초과의 경계(0.5초·0.501초·음수), 속도 상한, NaN·무한대, 비상정지, 재출발 대기를 시험합니다. 개념은 [안전 게이트](/robot/safety_gate/)에 있습니다.

## 사용한 라이브러리 함수

이 파일은 라이브러리 함수를 부르지 않습니다. 시험할 이상한 값으로 [`math.nan`](https://docs.python.org/3/library/math.html#math.nan)(숫자가 아님)과 [`math.inf`](https://docs.python.org/3/library/math.html#math.inf)(무한대) 상수만 씁니다. 이름이 `test_`로 시작하는 함수는 [pytest](https://docs.pytest.org/en/stable/how-to/assert.html)가 찾아 실행하고, `assert` 뒤의 조건이 거짓이면 실패로 알려 줍니다.

## 전체 코드

```python
"""Unit tests for gate_logic.compute and gate_logic.update_rearm."""  # 파일 설명: 안전 판단 규칙 두 함수의 테스트
import math  # NaN과 무한대 값을 쓰기 위해

from guide_robot_safety.gate_logic import (  # 시험할 대상을 가져옴
    GateLimits,  # 한계값 묶음
    GateState,  # 상태 이름 모음
    TwistCmd,  # 속도 명령
    ZERO_CMD,  # 정지 명령
    compute,  # 속도와 상태를 정하는 함수
    update_rearm,  # 재출발 대기를 판단하는 함수
)  # 가져오기 끝


LIMITS = GateLimits(timeout_s=0.5, max_linear_mps=0.6, max_angular_radps=1.5)  # 모든 테스트가 같이 쓸 한계값


def test_normal_active():  # 정상 명령은 그대로 통과하는지
    cmd = TwistCmd(linear_x=0.3, angular_z=0.5)  # 상한보다 느린 명령
    out, state = compute(cmd, age_s=0.1, estop=False, limits=LIMITS)  # 0.1초 전에 받은 명령으로 판단
    assert state == GateState.ACTIVE  # 상태는 ACTIVE
    assert out == cmd  # 속도는 바뀌지 않음


def test_idle_when_no_command():  # 명령이 없으면 대기하는지
    out, state = compute(None, age_s=0.1, estop=False, limits=LIMITS)  # 명령 자리에 None
    assert state == GateState.IDLE  # 상태는 IDLE
    assert out == ZERO_CMD  # 정지 명령이 나옴

    cmd = TwistCmd(linear_x=0.3, angular_z=0.5)  # 이번엔 명령은 있고
    out, state = compute(cmd, age_s=None, estop=False, limits=LIMITS)  # 지난 시간이 None인 경우
    assert state == GateState.IDLE  # 상태는 IDLE
    assert out == ZERO_CMD  # 정지 명령이 나옴


def test_timeout_boundary():  # 0.5초 경계에서 판단이 맞는지
    cmd = TwistCmd(linear_x=0.3, angular_z=0.5)  # 정상 속도 명령

    out, state = compute(cmd, age_s=0.5, estop=False, limits=LIMITS)  # 딱 0.5초 지난 경우
    assert state == GateState.ACTIVE  # 아직은 통과
    assert out == cmd  # 속도도 그대로

    out, state = compute(cmd, age_s=0.501, estop=False, limits=LIMITS)  # 0.5초를 조금 넘긴 경우
    assert state == GateState.TIMEOUT  # 상태는 TIMEOUT
    assert out == ZERO_CMD  # 정지 명령이 나옴

    out, state = compute(cmd, age_s=-0.1, estop=False, limits=LIMITS)  # 시계가 어긋나 시간이 음수인 경우
    assert state == GateState.TIMEOUT  # 이것도 TIMEOUT
    assert out == ZERO_CMD  # 정지 명령이 나옴


def test_velocity_clamp():  # 너무 빠른 명령을 상한으로 자르는지
    cmd = TwistCmd(linear_x=2.0, angular_z=-3.0)  # 전진과 오른쪽 회전이 모두 상한 초과
    out, state = compute(cmd, age_s=0.1, estop=False, limits=LIMITS)  # 판단 실행
    assert state == GateState.ACTIVE  # 멈추지 않고 통과
    assert out == TwistCmd(linear_x=0.6, angular_z=-1.5)  # 0.6과 -1.5로 잘림

    cmd_neg = TwistCmd(linear_x=-2.0, angular_z=3.0)  # 부호를 뒤집은 경우
    out, state = compute(cmd_neg, age_s=0.1, estop=False, limits=LIMITS)  # 판단 실행
    assert state == GateState.ACTIVE  # 역시 통과
    assert out == TwistCmd(linear_x=-0.6, angular_z=1.5)  # -0.6과 1.5로 잘림


def test_nan_and_inf_rejected():  # 이상한 숫자를 거부하는지
    cmd_nan = TwistCmd(linear_x=math.nan, angular_z=0.5)  # 앞뒤 속도가 NaN(숫자 아님)
    out, state = compute(cmd_nan, age_s=0.1, estop=False, limits=LIMITS)  # 판단 실행
    assert state == GateState.TIMEOUT  # 상태는 TIMEOUT
    assert out == ZERO_CMD  # 정지 명령이 나옴

    cmd_inf = TwistCmd(linear_x=0.3, angular_z=math.inf)  # 회전 속도가 무한대
    out, state = compute(cmd_inf, age_s=0.1, estop=False, limits=LIMITS)  # 판단 실행
    assert state == GateState.TIMEOUT  # 상태는 TIMEOUT
    assert out == ZERO_CMD  # 정지 명령이 나옴


def test_estop_and_reset():  # 비상정지와 해제 직후를 확인
    cmd = TwistCmd(linear_x=0.3, angular_z=0.5)  # 정상 속도 명령
    out, state = compute(cmd, age_s=0.1, estop=True, limits=LIMITS)  # 비상정지가 눌린 상태로 판단
    assert state == GateState.ESTOP  # 상태는 ESTOP
    assert out == ZERO_CMD  # 정상 명령이어도 정지

    out, state = compute(None, age_s=None, estop=False, limits=LIMITS)  # 해제 직후처럼 저장된 명령이 없는 경우
    assert state == GateState.IDLE  # 상태는 IDLE
    assert out == ZERO_CMD  # 여전히 정지


def test_update_rearm():  # 재출발 대기가 풀리는 조건 확인. 인자는 대기 여부, 정지 명령 여부, 간격, 기준 시간
    assert update_rearm(True, False, 0.05, 0.5) is True  # 움직이는 명령이 계속 오면 대기 유지
    assert update_rearm(True, True, 0.05, 0.5) is False  # 정지 명령이 오면 해제
    assert update_rearm(True, False, 0.8, 0.5) is False  # 0.8초 끊겼다 오면 해제
    assert update_rearm(False, False, 0.05, 0.5) is False  # 처음부터 대기 중이 아니면 그대로 False
    assert update_rearm(True, False, None, 0.5) is True  # 직전 명령이 없으면 대기 유지
    assert update_rearm(True, False, 0.5, 0.5) is True  # 딱 0.5초 간격이면 아직 대기 유지
```

## 이어지는 글

- [gate_logic.py](/robot/gate_logic_code/) · 시험: 판단 규칙이 경우마다 맞는지 확인
