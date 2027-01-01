---
layout: single
title: "nav2.launch.py [코드]"
categories: Robot
tag: [ROS2]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

시뮬레이션과 안전 게이트, Nav2, 비상정지 때 목표를 취소하는 노드, RViz를 한 번에 켭니다. [slam.launch.py](/robot/slam_launch_code/)와 같은 구조에서 SLAM 자리에 Nav2가 들어갔습니다. 개념은 [Launch](/robot/launch/)와 [Nav2 자율주행](/robot/nav2/)에 있습니다.

```bash
ros2 launch guide_robot_bringup nav2.launch.py gui:=false
ros2 lifecycle get /bt_navigator   # active가 나오면 준비 완료
```

## 먼저 볼 곳

- **`bringup_launch.py`를 쓰는 이유:** Nav2의 노드를 활성화하는 `lifecycle_manager`가 1.5.2에서는 이 파일에만 있습니다.
- **`scoped=True`:** 시뮬레이션 쪽에 넘긴 `rviz: false`가 밖으로 새면 마지막의 RViz까지 꺼집니다. 그것을 막습니다.
- **`estop_goal_canceller`:** 안전을 맡는 노드라 끄는 옵션을 만들지 않았습니다. 다만 지금은 [이름이 겹치는 문제](/robot/estop_goal_canceller_code/#이름이-겹쳐-생긴-문제)로 켜지자마자 멈춥니다.

## 전체 코드

```python
# =============================================================================
# [라이브러리와 함수 설명]
#
# launch (여러 프로그램을 한 번에 켜는 ROS 2 도구)
#   - LaunchDescription : 실행할 일의 목록을 담는 객체
#
# launch.actions (launch가 하는 동작들)
#   - DeclareLaunchArgument    : 명령줄에서 바꿀 수 있는 옵션을 이름과 기본값으로 선언
#   - GroupAction              : 여러 동작을 묶음. scoped=True면 안에서 바뀐 옵션이 밖으로 새지 않음
#   - IncludeLaunchDescription : 다른 launch 파일을 끼워 넣음
#
# launch.conditions
#   - IfCondition : 값이 참일 때만 실행하게 하는 조건
#
# launch.launch_description_sources
#   - PythonLaunchDescriptionSource : Python으로 쓴 launch 파일을 읽음
#
# launch.substitutions (실행할 때 값이 정해지는 자리표시)
#   - LaunchConfiguration  : 옵션의 값을 꺼냄
#   - PathJoinSubstitution : 경로 조각을 이어 붙임
#
# launch_ros (launch에 ROS 2 기능을 더한 라이브러리)
#   - Node             : ROS 2 노드를 실행하는 동작
#   - FindPackageShare : 패키지가 설치된 share 폴더를 찾음
# =============================================================================
"""Start simulation (Gazebo + bridge + safety gate) with Nav2 (AMCL + Navigation) and RViz."""  # 파일 설명: 시뮬레이션과 Nav2, RViz를 한 번에 실행
from launch import LaunchDescription  # 실행할 일의 목록
from launch.actions import DeclareLaunchArgument, GroupAction, IncludeLaunchDescription  # 옵션 선언, 묶기, 다른 launch 포함
from launch.conditions import IfCondition  # 조건부 실행
from launch.launch_description_sources import PythonLaunchDescriptionSource  # Python launch 파일 읽기
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution  # 옵션 값 꺼내기, 경로 잇기
from launch_ros.actions import Node  # ROS 2 노드 실행
from launch_ros.substitutions import FindPackageShare  # 패키지 폴더 찾기


def generate_launch_description():  # ros2 launch가 찾아 부르는 함수
    bringup = FindPackageShare('guide_robot_bringup')  # 우리 실행 설정 패키지의 폴더
    nav2_bringup = FindPackageShare('nav2_bringup')  # Nav2 공식 실행 패키지의 폴더

    default_map = PathJoinSubstitution([bringup, 'maps', 'test_room.yaml'])  # 기본 지도: M2a에서 저장한 방
    default_params = PathJoinSubstitution([bringup, 'config', 'nav2.yaml'])  # 기본 Nav2 설정 파일

    return LaunchDescription([  # 아래 목록을 실행
        DeclareLaunchArgument('gui', default_value='true'),  # gui 옵션: Gazebo 화면을 켤지
        DeclareLaunchArgument('rviz', default_value='true'),  # rviz 옵션: RViz를 켤지
        DeclareLaunchArgument('map', default_value=default_map),  # map 옵션: 쓸 지도 파일
        DeclareLaunchArgument('params_file', default_value=default_params),  # params_file 옵션: Nav2 설정 파일

        # 1) M1 시뮬레이션 스택 포함 (scoped=True로 격리해 rviz:=false가 상위 rviz 인자를 덮어쓰지 않게 함)
        GroupAction(  # 첫 번째 묶음: 시뮬레이션
            scoped=True,  # 안에서 바뀐 옵션을 묶음 안에만 둠
            actions=[  # 묶음에 넣을 동작
                IncludeLaunchDescription(  # 다른 launch 파일 포함
                    PythonLaunchDescriptionSource(  # 그 파일은 Python launch 파일
                        PathJoinSubstitution([bringup, 'launch', 'sim.launch.py'])  # Gazebo + 브리지 + 안전 게이트
                    ),  # 파일 지정 끝
                    launch_arguments={  # 넘겨줄 옵션
                        'gui': LaunchConfiguration('gui'),  # 받은 gui 값을 그대로 전달
                        'rviz': 'false',  # 이쪽 RViz는 끔. 아래에서 Nav2용을 따로 켬
                    }.items(),  # (이름, 값) 쌍으로 바꿔 넘김
                ),  # 포함 끝
            ],  # 동작 목록 끝
        ),  # 첫 번째 묶음 끝

        # 2) Nav2 공식 bringup_launch.py 포함 (AMCL + map_server + Navigation + lifecycle manager 일괄 실행)
        #    use_composition:=False로 노드별 로그·크래시를 분리하고, 미사용 keepout/speed zone은 끔
        GroupAction(  # 두 번째 묶음: Nav2
            scoped=True,  # 여기서 바뀐 옵션도 밖에 영향 없음
            actions=[  # 묶음에 넣을 동작
                IncludeLaunchDescription(  # 다른 launch 파일 포함
                    PythonLaunchDescriptionSource(  # 이것도 Python launch 파일
                        PathJoinSubstitution([nav2_bringup, 'launch', 'bringup_launch.py'])  # Nav2가 제공하는 실행 파일
                    ),  # 파일 지정 끝
                    launch_arguments={  # 넘겨줄 옵션
                        'map': LaunchConfiguration('map'),  # AMCL이 쓸 지도
                        'params_file': LaunchConfiguration('params_file'),  # Nav2 설정 파일
                        'use_sim_time': 'true',  # Gazebo의 시계를 쓰게 함
                        'use_composition': 'False',  # 노드를 한 프로세스로 합치지 않음
                        'use_keepout_zones': 'False',  # 진입 금지 구역 기능 끔
                        'use_speed_zones': 'False',  # 속도 제한 구역 기능 끔
                    }.items(),  # (이름, 값) 쌍으로 바꿔 넘김
                ),  # 포함 끝
            ],  # 동작 목록 끝
        ),  # 두 번째 묶음 끝

        # 3) E-stop 시 Nav2 목표를 강제 취소하는 안전 노드 (끄는 인자 없이 항상 실행)
        Node(  # 우리 노드 하나 실행
            package='guide_robot_navigation',  # 패키지 이름
            executable='estop_goal_canceller',  # 실행 파일 이름
            output='screen',  # 로그를 터미널에 출력
            parameters=[{'use_sim_time': True}],  # Gazebo의 시계를 쓰게 함
        ),  # 노드 끝

        # 4) map 프레임, costmap, 경로, AMCL 파티클, 2D Pose/Goal 도구가 포함된 Nav2용 RViz
        Node(  # RViz 노드
            package='rviz2',  # 패키지 이름
            executable='rviz2',  # 실행 파일 이름
            arguments=['-d', PathJoinSubstitution([bringup, 'rviz', 'nav2.rviz'])],  # Nav2용 화면 설정으로 시작
            parameters=[{'use_sim_time': True}],  # Gazebo의 시계를 쓰게 함
            condition=IfCondition(LaunchConfiguration('rviz')),  # rviz가 true일 때만 실행
        ),  # RViz 노드 끝
    ])  # 목록 끝
```

## 이어지는 글

- [Nav2 자율주행](/robot/nav2/) · 개념 → 코드: 시뮬레이션 위에 Nav2를 얹어 한 번에 실행
- [nav2.yaml](/robot/nav2_yaml_code/) · 설정: Nav2 실행에 설정값을 넘김
- [estop_goal_canceller.py](/robot/estop_goal_canceller_code/) · 실행: Nav2와 함께 항상 켬
