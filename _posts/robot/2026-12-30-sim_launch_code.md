---
layout: single
title: "sim.launch.py [코드]"
categories: Robot
tag: [ROS2, Simulation]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

Gazebo, 로봇, 안전 게이트, 브리지, RViz를 명령 하나로 켭니다. 로봇을 만들어 넣는 `create`를 뺀 ROS 2 노드에는 `use_sim_time`을 넘겨 Gazebo의 시계를 쓰게 합니다. 개념은 [Launch](/robot/launch/), [시뮬레이션 시간](/robot/sim_time/)에 있습니다.

## 사용한 라이브러리 함수

| 함수 | 하는 일 | 여기서 쓴 인자 | 반환값 |
|:--|:--|:--|:--|
| [`LaunchDescription`](https://docs.ros.org/en/rolling/p/launch/launch.html#launch.LaunchDescription) | 실행할 일의 목록을 담음 | 동작들의 리스트 | launch가 실행할 설명 객체 |
| [`DeclareLaunchArgument`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.DeclareLaunchArgument) | 명령줄에서 바꿀 수 있는 옵션 선언 | 이름 `world`·`gui`·`rviz`, `default_value` | 동작 객체 |
| [`AppendEnvironmentVariable`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.AppendEnvironmentVariable) | 환경 변수 끝에 값 추가. 없으면 새로 만듦 | `GZ_SIM_SYSTEM_PLUGIN_PATH`, 플러그인 폴더 | 동작 객체 |
| [`ExecuteProcess`](https://docs.ros.org/en/rolling/p/launch/launch.actions.html#launch.actions.ExecuteProcess) | 일반 프로그램 실행 | `cmd`: 명령 조각들, `output='screen'`, `condition` | 동작 객체 |
| [`Node`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.actions.html#launch_ros.actions.Node) | ROS 2 노드 실행 | `package`, `executable`, `parameters`, `arguments`, `output`, `condition` | 동작 객체 |
| [`IfCondition`](https://docs.ros.org/en/rolling/p/launch/launch.conditions.html#launch.conditions.IfCondition) | 값이 참일 때만 실행하게 함 | `gui` 또는 `rviz` 옵션 | 조건 객체 |
| [`LaunchConfiguration`](https://docs.ros.org/en/rolling/p/launch/launch.substitutions.html#launch.substitutions.LaunchConfiguration) | 옵션 값을 실행 시점에 꺼냄 | `world`, `gui`, `rviz` | 실행할 때 문자열로 바뀌는 객체 |
| [`PathJoinSubstitution`](https://docs.ros.org/en/rolling/p/launch/launch.substitutions.html#launch.substitutions.PathJoinSubstitution) | 경로 조각을 이어 붙임 | 폴더와 파일 이름의 리스트 | 실행할 때 경로로 바뀌는 객체 |
| [`Command`](https://docs.ros.org/en/rolling/p/launch/launch.substitutions.html#launch.substitutions.Command) | 명령을 실행하고 출력 글자를 받음 | `xacro` 명령과 모델 파일 경로 | 실행할 때 출력 문자열로 바뀌는 객체 |
| [`ParameterValue`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.parameter_descriptions.html#launch_ros.parameter_descriptions.ParameterValue) | 파라미터 값의 타입 지정 | `Command` 결과, `value_type=str` | 파라미터 값 객체 |
| [`FindPackageShare`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.substitutions.html#launch_ros.substitutions.FindPackageShare) | 패키지의 share 폴더 찾기 | `guide_robot_bringup`, `guide_robot_description` | 실행할 때 경로로 바뀌는 객체 |
| [`FindPackagePrefix`](https://docs.ros.org/en/rolling/p/launch_ros/launch_ros.substitutions.html#launch_ros.substitutions.FindPackagePrefix) | 패키지가 설치된 맨 위 폴더 찾기 | `guide_robot_gz_plugins` | 실행할 때 경로로 바뀌는 객체 |

이 파일이 켜는 노드 중 [`robot_state_publisher`](https://docs.ros.org/en/rolling/p/robot_state_publisher/)는 로봇 모델을 `robot_description` 토픽으로도 내보냅니다. [`ros_gz_sim`](https://docs.ros.org/en/rolling/p/ros_gz_sim/)의 `create`가 그 토픽을 받아 Gazebo에 로봇을 만듭니다.

## 전체 코드

```python
"""Start Gazebo, spawn the robot, bridge topics and open RViz."""  # 파일 설명: Gazebo, 로봇 생성, 토픽 연결, RViz를 한 번에 실행 (안전 게이트도 함께 켬)
from launch import LaunchDescription  # 실행할 일의 목록을 담는 클래스
from launch.actions import (  # 실행 동작 불러오기
    AppendEnvironmentVariable, DeclareLaunchArgument, ExecuteProcess)  # 환경 변수 추가, 실행 옵션 선언, 프로그램 실행
from launch.conditions import IfCondition  # 옵션이 참일 때만 실행하는 조건
from launch.substitutions import Command, LaunchConfiguration, PathJoinSubstitution  # 실행할 때 값이 정해지는 도구: 명령 출력, 옵션 값, 경로 잇기
from launch_ros.actions import Node  # ROS 노드를 실행하는 동작
from launch_ros.parameter_descriptions import ParameterValue  # 파라미터 값의 타입을 정하는 도구
from launch_ros.substitutions import FindPackagePrefix, FindPackageShare  # 패키지의 설치 위치를 찾는 도구


def generate_launch_description():  # ros2 launch가 찾아 부르는 함수
    bringup = FindPackageShare('guide_robot_bringup')  # 실행 설정 패키지의 share 폴더
    xacro_file = PathJoinSubstitution(  # 로봇 모델 파일의 경로를 만듦
        [FindPackageShare('guide_robot_description'), 'urdf', 'guide_robot.urdf.xacro'])  # 패키지 폴더 / urdf / 파일 이름
    robot_description = ParameterValue(Command(['xacro ', xacro_file]), value_type=str)  # xacro 명령으로 모델을 펼친 결과를 문자열로 받음
    sim_time = {'use_sim_time': True}  # Gazebo의 시계를 쓰라는 설정. 여러 노드에 같이 넘김

    return LaunchDescription([  # 아래 목록을 실행
        DeclareLaunchArgument('world', default_value=PathJoinSubstitution(  # world 옵션: 불러올 방 파일
            [bringup, 'worlds', 'test_room.sdf'])),  # 안 주면 test_room.sdf
        DeclareLaunchArgument('gui', default_value='true'),  # gui 옵션: Gazebo 화면을 켤지. 기본은 켬
        DeclareLaunchArgument('rviz', default_value='true'),  # rviz 옵션: RViz를 켤지. 기본은 켬
        AppendEnvironmentVariable('GZ_SIM_SYSTEM_PLUGIN_PATH', PathJoinSubstitution(  # Gazebo가 플러그인을 찾는 경로에 추가
            [FindPackagePrefix('guide_robot_gz_plugins'), 'lib'])),  # 직접 만든 플러그인이 설치된 lib 폴더
        ExecuteProcess(  # Gazebo 서버 실행 시작
            cmd=['gz', 'sim', '-s', '-r', LaunchConfiguration('world')],  # -s는 서버만, -r은 바로 재생. 마지막은 방 파일
            output='screen'),  # 출력을 터미널에 표시
        ExecuteProcess(  # Gazebo 화면 실행 시작
            cmd=['gz', 'sim', '-g'], output='screen',  # -g는 화면만. macOS는 서버와 화면을 따로 켜야 함
            condition=IfCondition(LaunchConfiguration('gui'))),  # gui가 true일 때만 실행
        Node(  # 로봇 부품들의 좌표를 알려 주는 노드
            package='robot_state_publisher', executable='robot_state_publisher',  # 패키지와 실행 파일 이름
            parameters=[{'robot_description': robot_description}, sim_time]),  # 펼친 로봇 모델과 시계 설정을 넘김
        Node(  # Gazebo에 로봇을 만들어 넣는 노드
            package='ros_gz_sim', executable='create', output='screen',  # 패키지, 실행 파일, 출력 위치
            arguments=['-name', 'guide_robot', '-topic', 'robot_description']),  # 이름은 guide_robot. 모델은 robot_description 토픽에서 받음
        Node(  # 속도 명령을 검사하는 안전 게이트 노드
            package='guide_robot_safety', executable='cmd_vel_gate', output='screen',  # 패키지, 실행 파일, 출력 위치
            parameters=[PathJoinSubstitution([bringup, 'config', 'safety.yaml']), sim_time]),  # 속도 상한 등이 적힌 safety.yaml과 시계 설정
        Node(  # Gazebo와 ROS 2의 토픽을 이어 주는 노드
            package='ros_gz_bridge', executable='parameter_bridge', output='screen',  # 패키지, 실행 파일, 출력 위치
            parameters=[{'config_file': PathJoinSubstitution(  # 연결 목록 파일을 넘김
                [bringup, 'config', 'bridge.yaml'])}, sim_time]),  # config 폴더의 bridge.yaml과 시계 설정
        Node(  # 센서와 로봇을 보여 주는 RViz 노드
            package='rviz2', executable='rviz2',  # 패키지와 실행 파일 이름
            arguments=['-d', PathJoinSubstitution([bringup, 'rviz', 'sim.rviz'])],  # -d 뒤의 화면 설정 파일로 시작
            parameters=[sim_time],  # 시계 설정
            condition=IfCondition(LaunchConfiguration('rviz'))),  # rviz가 true일 때만 실행
    ])  # 목록 끝
```

## 이어지는 글

- [시뮬레이션 시간](/robot/sim_time/) · 개념 → 코드: 노드들이 Gazebo의 시계를 쓰게 함
- [guide_robot.urdf.xacro](/robot/robot_urdf_code/) · 입력: 실행할 때 모델을 펼쳐 로봇을 생성
- [test_room.sdf](/robot/test_room_code/) · 입력: 시험할 방을 불러옴
- [bridge.yaml](/robot/bridge_yaml_code/) · 설정: 브리지 노드에 토픽 목록을 넘김
- [cmd_vel_gate.py](/robot/cmd_vel_gate_code/) · 실행: 시뮬레이션과 함께 안전 게이트를 켬
- [slam.launch.py](/robot/slam_launch_code/) · 포함: 시뮬레이션 위에 SLAM을 얹어 실행
- RViz 화면 설정 · 설정: 실행할 때 RViz 화면 배치를 불러옴
- 패키지 빌드 설정 · 설치: launch·설정·월드 파일을 실행 위치에 설치
