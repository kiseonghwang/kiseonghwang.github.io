---
layout: single
title: "slam.launch.py [코드]"
categories: Robot
tag: [ROS2, SLAM]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

시뮬레이션, slam_toolbox, 지도용 RViz를 한 번에 켭니다. 이미 있는 launch 파일 두 개를 끼워 넣어 다시 쓰는 구조입니다. 개념은 [Launch](/robot/launch/), [SLAM과 map→odom](/robot/slam_map_odom/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`LaunchDescription`](https://docs.ros.org/en/rolling/p/launch/launch.html#launch.LaunchDescription) | 실행할 일의 목록을 담음 | 동작들의 리스트 | launch가 실행할 설명 객체 |
| [`DeclareLaunchArgument`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.DeclareLaunchArgument) | 명령줄에서 바꿀 수 있는 옵션 선언 | 이름 `world`·`gui`·`rviz`·`slam_params_file`, `default_value` | 동작 객체 |
| [`GroupAction`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.GroupAction) | 여러 동작을 묶음 | `scoped=True`: 안에서 바뀐 옵션을 묶음 안에만 둠, `actions` | 동작 객체 |
| [`IncludeLaunchDescription`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.IncludeLaunchDescription) | 다른 launch 파일을 끼워 넣음 | 파일 위치, `launch_arguments`: 넘길 (이름, 값) 쌍 | 동작 객체 |
| [`PythonLaunchDescriptionSource`](https://docs.ros.org/en/rolling/p/launch/launch.launch_description_sources.html#launch.launch_description_sources.PythonLaunchDescriptionSource) | Python launch 파일을 읽음 | `sim.launch.py`, `online_async_launch.py`의 경로 | launch 파일 객체 |
| [`LaunchConfiguration`](https://docs.ros.org/en/rolling/p/launch/launch.substitutions.html#launch.substitutions.LaunchConfiguration) | 옵션 값을 실행 시점에 꺼냄 | `world`, `gui`, `rviz`, `slam_params_file` | 실행할 때 문자열로 바뀌는 객체 |
| [`PathJoinSubstitution`](https://docs.ros.org/en/rolling/p/launch/launch.substitutions.html#launch.substitutions.PathJoinSubstitution) | 경로 조각을 이어 붙임 | 폴더와 파일 이름의 리스트 | 실행할 때 경로로 바뀌는 객체 |
| [`IfCondition`](https://docs.ros.org/en/rolling/p/launch/launch.conditions.html#launch.conditions.IfCondition) | 값이 참일 때만 실행하게 함 | `rviz` 옵션 | 조건 객체 |
| [`Node`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.actions.html#launch_ros.actions.Node) | ROS 2 노드 실행 | `rviz2`, `arguments`: 화면 설정, `parameters`: 시계 설정 | 동작 객체 |
| [`FindPackageShare`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.substitutions.html#launch_ros.substitutions.FindPackageShare) | 패키지의 share 폴더 찾기 | `guide_robot_bringup`, `slam_toolbox` | 실행할 때 경로로 바뀌는 객체 |
| [`dict.items`](https://docs.python.org/3/library/stdtypes.html#dict.items) | 딕셔너리를 (이름, 값) 쌍으로 꺼냄 | 없음 | 쌍들의 묶음 |

`GroupAction`이 필요한 이유는 `rviz` 옵션 때문입니다. 시뮬레이션 쪽에 넘긴 `rviz: false`가 밖으로 새면 마지막의 지도용 RViz까지 꺼집니다. `scoped=True`가 이 값을 묶음 안에 가둡니다.

## 전체 코드

```python
"""Start simulation (Gazebo + bridge + safety gate) with slam_toolbox and RViz."""  # 파일 설명: 시뮬레이션과 slam_toolbox, RViz를 한 번에 실행
from launch import LaunchDescription  # 실행할 일의 목록을 담는 클래스
from launch.actions import DeclareLaunchArgument, GroupAction, IncludeLaunchDescription  # 옵션 선언, 동작 묶기, 다른 launch 파일 포함
from launch.conditions import IfCondition  # 옵션이 참일 때만 실행하는 조건
from launch.launch_description_sources import PythonLaunchDescriptionSource  # Python으로 쓴 launch 파일을 읽는 도구
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution  # 옵션 값 꺼내기, 경로 잇기
from launch_ros.actions import Node  # ROS 노드를 실행하는 동작
from launch_ros.substitutions import FindPackageShare  # 패키지의 share 폴더를 찾는 도구


def generate_launch_description():  # ros2 launch가 찾아 부르는 함수
    bringup = FindPackageShare('guide_robot_bringup')  # 실행 설정 패키지의 폴더
    slam_toolbox_share = FindPackageShare('slam_toolbox')  # slam_toolbox 패키지의 폴더

    default_world = PathJoinSubstitution([bringup, 'worlds', 'test_room.sdf'])  # 기본 방 파일 경로
    default_slam_params = PathJoinSubstitution([bringup, 'config', 'slam_toolbox.yaml'])  # 기본 SLAM 설정 파일 경로

    return LaunchDescription([  # 아래 목록을 실행
        DeclareLaunchArgument('world', default_value=default_world),  # world 옵션: 불러올 방 파일
        DeclareLaunchArgument('gui', default_value='true'),  # gui 옵션: Gazebo 화면을 켤지
        DeclareLaunchArgument('rviz', default_value='true'),  # rviz 옵션: RViz를 켤지
        DeclareLaunchArgument('slam_params_file', default_value=default_slam_params),  # slam_params_file 옵션: SLAM 설정 파일

        GroupAction(  # 첫 번째 묶음: 시뮬레이션
            scoped=True,  # 안에서 바뀐 옵션이 밖에 영향을 주지 않게 함
            actions=[  # 묶음에 넣을 동작
                IncludeLaunchDescription(  # 다른 launch 파일을 끼워 넣음
                    PythonLaunchDescriptionSource(  # 그 파일은 Python launch 파일
                        PathJoinSubstitution([bringup, 'launch', 'sim.launch.py'])  # 시뮬레이션을 켜는 sim.launch.py
                    ),  # 파일 지정 끝
                    launch_arguments={  # 끼워 넣을 파일에 줄 옵션
                        'world': LaunchConfiguration('world'),  # 받은 world 값을 그대로 전달
                        'gui': LaunchConfiguration('gui'),  # 받은 gui 값을 그대로 전달
                        'rviz': 'false',  # 이쪽 RViz는 끔. 아래에서 SLAM용을 따로 켬
                    }.items(),  # (이름, 값) 쌍으로 바꿔 넘김
                ),  # 포함 끝
            ],  # 동작 목록 끝
        ),  # 첫 번째 묶음 끝

        GroupAction(  # 두 번째 묶음: SLAM
            scoped=True,  # 여기서 바뀐 옵션도 밖에 영향 없음
            actions=[  # 묶음에 넣을 동작
                IncludeLaunchDescription(  # 다른 launch 파일을 끼워 넣음
                    PythonLaunchDescriptionSource(  # 이것도 Python launch 파일
                        PathJoinSubstitution([slam_toolbox_share, 'launch', 'online_async_launch.py'])  # slam_toolbox가 제공하는 실행 파일
                    ),  # 파일 지정 끝
                    launch_arguments={  # 끼워 넣을 파일에 줄 옵션
                        'slam_params_file': LaunchConfiguration('slam_params_file'),  # SLAM 설정 파일 경로 전달
                        'use_sim_time': 'true',  # Gazebo의 시계를 쓰게 함
                    }.items(),  # (이름, 값) 쌍으로 바꿔 넘김
                ),  # 포함 끝
            ],  # 동작 목록 끝
        ),  # 두 번째 묶음 끝

        Node(  # 지도까지 보여 주는 RViz 노드
            package='rviz2',  # 패키지 이름
            executable='rviz2',  # 실행 파일 이름
            arguments=['-d', PathJoinSubstitution([bringup, 'rviz', 'slam.rviz'])],  # SLAM용 화면 설정 파일로 시작
            parameters=[{'use_sim_time': True}],  # Gazebo의 시계를 쓰게 함
            condition=IfCondition(LaunchConfiguration('rviz')),  # rviz가 true일 때만 실행
        ),  # RViz 노드 끝
    ])  # 목록 끝
```

## 이어지는 글

- [sim.launch.py](/robot/sim_launch_code/) · 포함: 시뮬레이션 위에 SLAM을 얹어 실행
- [slam_toolbox.yaml](/robot/slam_toolbox_code/) · 설정: SLAM 실행에 설정값을 넘김
