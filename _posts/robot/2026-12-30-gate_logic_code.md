---
layout: single
title: "gate_logic.py [코드]"
categories: Robot
tag: [ROS2, Safety]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

속도 명령, 지난 시간, 비상정지 여부를 받아 **로봇에 내보낼 속도와 상태**를 정합니다. ROS에 의존하지 않아 pytest로 바로 시험할 수 있습니다. 개념은 [안전 게이트](/robot/safety_gate/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`dataclasses.dataclass`](https://docs.python.org/3/library/dataclasses.html) | 필드 선언만으로 `__init__` 등을 만드는 데코레이터 | `frozen=True`: 필드에 다시 대입하면 `FrozenInstanceError` | 처리된 클래스 |
| [`math.isfinite`](https://docs.python.org/3/library/math.html#math.isfinite) | 무한대나 NaN이 아닌지 확인 | 직진 속도, 회전 속도 | 유한하면 `True`, 아니면 `False` |
| [`max`](https://docs.python.org/3/library/functions.html#max) | 인자 중 가장 큰 값 고르기 | 음수 상한, 상한과 비교한 명령값 | 큰 쪽 값 |
| [`min`](https://docs.python.org/3/library/functions.html#min) | 인자 중 가장 작은 값 고르기 | 명령값, 상한 | 작은 쪽 값 |

타입 표시용 [`Optional[X]`](https://docs.python.org/3/library/typing.html#typing.Optional)는 "`X` 또는 `None`", [`Tuple[X, Y]`](https://docs.python.org/3/library/typing.html#typing.Tuple)는 "두 원소 튜플"을 뜻합니다. `Tuple`은 Python 3.9부터 내장 `tuple[X, Y]`로 대체를 권하는 옛 별칭입니다.

## 전체 코드

```python
"""Pure safety gate logic (ROS-independent, unit-tested with pytest)."""  # 파일 설명: ROS 없이 돌아가는 안전 판단 규칙
from dataclasses import dataclass  # 값 묶음 클래스를 짧게 만드는 도구
import math  # 숫자가 정상인지 검사할 때 사용
from typing import Optional, Tuple  # 타입 표시용. Optional은 "없을 수도 있음", Tuple은 여러 값의 묶음


class GateState:  # 게이트 상태 이름 모음. 왜 멈췄는지 구분하려고 나눔
    IDLE = 'IDLE'  # 쓸 명령이 없어 대기 중 (처음이거나 비상정지를 푼 직후)
    ACTIVE = 'ACTIVE'  # 명령이 정상이라 통과시키는 중
    TIMEOUT = 'TIMEOUT'  # 오던 명령이 끊겼거나 값이 이상함
    ESTOP = 'ESTOP'  # 비상정지가 눌림

@dataclass(frozen=True)  # 만든 뒤에는 값을 못 바꾸게 고정 (실수로 바뀌는 것 방지)
class TwistCmd:  # 속도 명령 하나. 바퀴 두 개짜리 로봇이라 값 두 개면 충분
    linear_x: float = 0.0  # 앞뒤 속도(m/s). 안 주면 0
    angular_z: float = 0.0  # 회전 속도(rad/s). 안 주면 0


@dataclass(frozen=True)  # 이것도 만든 뒤 못 바꾸게 고정
class GateLimits:  # 게이트가 지킬 한계값 모음
    timeout_s: float = 0.5  # 0.5초 넘게 명령이 없으면 끊긴 것으로 봄
    max_linear_mps: float = 0.6  # 앞뒤 속도 최대 0.6 m/s
    max_angular_radps: float = 1.5  # 회전 속도 최대 1.5 rad/s


def update_rearm(  # 비상정지를 푼 뒤 계속 기다릴지 정하는 함수
        waiting: bool,  # 지금 재출발 대기 중인지
        is_zero: bool,  # 방금 온 명령이 속도 0인지
        gap_s: Optional[float],  # 직전 명령과의 간격(초). 첫 명령이면 None
        timeout_s: float) -> bool:  # 끊김 기준 시간(초). 결과가 True면 계속 대기
    if not waiting or is_zero:  # 대기 중이 아니거나, 정지 명령(0)이 왔으면
        return False  # 대기를 끝냄
    return gap_s is None or gap_s <= timeout_s  # 첫 명령이거나 명령이 쉬지 않고 오면 True(대기), 오래 끊겼다 오면 False(해제)


ZERO_CMD = TwistCmd(0.0, 0.0)  # 정지 명령. 구동부가 마지막 속도를 유지하므로 0을 직접 보내야 멈춤


def compute(  # 이번에 내보낼 속도와 상태를 정하는 핵심 함수
    cmd: Optional[TwistCmd],  # 마지막으로 받은 명령. 없으면 None
    age_s: Optional[float],  # 그 명령을 받은 뒤 지난 시간(초)
    estop: bool,  # 비상정지가 눌렸는지
    limits: GateLimits,  # 위에서 정한 한계값
) -> Tuple[TwistCmd, str]:  # (내보낼 속도, 상태 이름)을 돌려줌

    if estop:  # 비상정지가 눌렸으면. 가장 중요해서 맨 먼저 검사
        return ZERO_CMD, GateState.ESTOP  # 정지 + ESTOP
    if cmd is None or age_s is None:  # 쓸 명령이 없으면 (처음 켰을 때나 비상정지를 푼 직후)
        return ZERO_CMD, GateState.IDLE  # 정지 + IDLE
    if age_s > limits.timeout_s or age_s < 0:  # 명령이 너무 오래됐거나, 시계가 어긋나 시간이 음수면
        return ZERO_CMD, GateState.TIMEOUT  # 정지 + TIMEOUT
    if not math.isfinite(cmd.linear_x) or not math.isfinite(cmd.angular_z):  # 속도 값이 NaN(숫자 아님)이나 무한대면
        return ZERO_CMD, GateState.TIMEOUT  # 믿을 수 없는 값이라 정지 + TIMEOUT
    clamped_linear = max(-limits.max_linear_mps, min(cmd.linear_x, limits.max_linear_mps))  # 앞뒤 속도를 -0.6~0.6 안으로 자름 (기본값 기준)
    clamped_angular = max(-limits.max_angular_radps, min(cmd.angular_z, limits.max_angular_radps))  # 회전 속도를 -1.5~1.5 안으로 자름 (기본값 기준)
    clamped_cmd = TwistCmd(clamped_linear, clamped_angular)  # 자른 값으로 새 명령을 만듦
    return clamped_cmd, GateState.ACTIVE  # 안전한 명령을 내보냄 + ACTIVE
```

## 이어지는 글

- [안전 게이트](/robot/safety_gate/) · 개념 → 코드: 언제 멈출지 판단하는 규칙을 Python 함수로 구현
- [cmd_vel_gate.py](/robot/cmd_vel_gate_code/) · 호출: 노드가 판단 함수를 주기마다 사용
- [test_gate_logic.py](/robot/test_gate_logic_code/) · 시험: 판단 규칙이 경우마다 맞는지 확인
