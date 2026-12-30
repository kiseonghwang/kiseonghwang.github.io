---
layout: single
title: "distance_launch.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

거리 발행기와 구독기를 한 번에 켜고, 구독기의 경고 기준을 1.5 m로 지정합니다. 개념은 [Launch](/robot/launch/)와 [Parameter](/robot/parameter/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`LaunchDescription`](https://docs.ros.org/en/lyrical/p/launch/launch.html#launch.LaunchDescription) | 실행할 항목을 묶은 실행 계획을 만듦 | `Node` 두 개가 든 목록 | `LaunchDescription` 객체 |
| [`launch_ros.actions.Node`](https://docs.ros.org/en/lyrical/p/launch_ros/launch_ros.actions.html#launch_ros.actions.Node) | ROS 2 노드 하나를 실행하는 항목을 만듦 | `package`: 패키지, `executable`: 실행 파일, `parameters`: 설정값, `output='screen'`: 터미널에 출력 | 실행 항목(`Node` 액션) |

여기의 `Node`는 노드를 켜라는 실행 항목으로, `rclpy.node.Node`와 다른 클래스입니다. `generate_launch_description`은 launch가 찾아 부르는 정해진 이름입니다.

## 전체 코드

```python
from launch import LaunchDescription  # 실행 계획을 담는 클래스
from launch_ros.actions import Node  # 노드 하나를 켜는 실행 항목


def generate_launch_description():  # launch가 찾아 부르는 함수. 이름이 정해져 있음
    return LaunchDescription([  # 켤 항목을 목록으로 묶어 돌려줌
        Node(  # 첫 번째 노드: 거리 발행기
            package='guide_robot_tutorials',  # 노드가 들어 있는 패키지
            executable='distance_publisher',  # 실행할 파일 이름
            output='screen'  # 로그를 터미널에 출력
        ),  # 발행기 설정 끝
        Node(  # 두 번째 노드: 거리 구독기
            package='guide_robot_tutorials',  # 노드가 들어 있는 패키지
            executable='distance_subscriber',  # 실행할 파일 이름
            parameters=[  # 노드에 넘길 설정값
                {'obstacle_distance': 1.5}  # 경고 기준을 기본 0.5 대신 1.5 m로
            ],  # 설정값 끝
            output='screen'  # 로그를 터미널에 출력
        )  # 구독기 설정 끝
    ])  # 실행 계획 끝
```

## 이어지는 글

- [Launch](/robot/launch/) · 개념 → 코드: 노드 두 개를 한 번에 켜고 기준 거리를 지정
