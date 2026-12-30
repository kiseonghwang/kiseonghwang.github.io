---
layout: single
title: "bridge.yaml [코드]"
categories: Robot
tag: [ROS2, Simulation]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

ROS 2와 Gazebo 사이에서 이어 줄 토픽 6개를 적은 목록입니다. 각 항목은 양쪽의 토픽 이름과 메시지 타입, 보내는 방향을 정합니다. 개념은 [Gazebo 브리지](/robot/gazebo_bridge/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. [`ros_gz_bridge`](https://github.com/gazebosim/ros_gz/tree/ros2/ros_gz_bridge)의 `parameter_bridge`가 읽는 설정 키를 정리합니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| `ros_topic_name` | ROS 2 쪽 토픽 이름 | `/clock`, `/cmd_vel_safe`, `/odom`, `/tf`, `/joint_states`, `/scan` |
| `gz_topic_name` | Gazebo 쪽 토픽 이름 | 속도 명령만 `/cmd_vel`로 다르고 나머지는 같음 |
| `ros_type_name` | ROS 2 메시지 타입 | `geometry_msgs/msg/TwistStamped` 등 |
| `gz_type_name` | 짝이 되는 Gazebo 메시지 타입 | `gz.msgs.Twist` 등 |
| `direction` | 보내는 방향 | `GZ_TO_ROS` 5개, `ROS_TO_GZ` 1개 |

속도 명령은 `/cmd_vel`이 아니라 `/cmd_vel_safe`에서 받습니다. 그래서 [안전 게이트](/robot/safety_gate/)를 통과한 명령만 이 브리지를 거쳐 Gazebo로 갑니다.

## 전체 코드

```yaml
- ros_topic_name: /clock  # 시뮬레이션 시계: ROS 2 쪽 이름
  gz_topic_name: /clock  # Gazebo 쪽 이름
  ros_type_name: rosgraph_msgs/msg/Clock  # ROS 2 메시지 타입: 시각
  gz_type_name: gz.msgs.Clock  # Gazebo 메시지 타입
  direction: GZ_TO_ROS  # Gazebo에서 ROS 2로 보냄
- ros_topic_name: /cmd_vel_safe  # 속도 명령: 안전 게이트를 통과한 것만 받음
  gz_topic_name: /cmd_vel  # Gazebo 쪽은 cmd_vel로 전달
  ros_type_name: geometry_msgs/msg/TwistStamped  # 시각이 붙은 속도 명령
  gz_type_name: gz.msgs.Twist  # Gazebo의 속도 명령
  direction: ROS_TO_GZ  # ROS 2에서 Gazebo로 보냄. 이 방향은 하나뿐
- ros_topic_name: /odom  # 바퀴로 계산한 위치와 속도
  gz_topic_name: /odom  # Gazebo 쪽 이름
  ros_type_name: nav_msgs/msg/Odometry  # ROS 2 메시지 타입: 위치·속도
  gz_type_name: gz.msgs.Odometry  # Gazebo 메시지 타입
  direction: GZ_TO_ROS  # Gazebo에서 ROS 2로 보냄
- ros_topic_name: /tf  # 좌표 변환 (odom → base_footprint)
  gz_topic_name: /tf  # Gazebo 쪽 이름
  ros_type_name: tf2_msgs/msg/TFMessage  # ROS 2 메시지 타입: 좌표 변환 묶음
  gz_type_name: gz.msgs.Pose_V  # Gazebo 메시지 타입: 위치·자세 묶음
  direction: GZ_TO_ROS  # Gazebo에서 ROS 2로 보냄
- ros_topic_name: /joint_states  # 좌우 바퀴의 회전 각도
  gz_topic_name: /joint_states  # Gazebo 쪽 이름
  ros_type_name: sensor_msgs/msg/JointState  # ROS 2 메시지 타입: 관절 상태
  gz_type_name: gz.msgs.Model  # Gazebo 메시지 타입: 관절이 담긴 모델 정보
  direction: GZ_TO_ROS  # Gazebo에서 ROS 2로 보냄
- ros_topic_name: /scan  # LiDAR 거리 측정값
  gz_topic_name: /scan  # Gazebo 쪽 이름
  ros_type_name: sensor_msgs/msg/LaserScan  # ROS 2 메시지 타입: 한 바퀴 거리값
  gz_type_name: gz.msgs.LaserScan  # Gazebo 메시지 타입
  direction: GZ_TO_ROS  # Gazebo에서 ROS 2로 보냄
```

## 이어지는 글

- [Gazebo 브리지](/robot/gazebo_bridge/) · 개념 → 코드: ROS 2와 Gazebo 사이에 통역할 토픽 목록
- [sim.launch.py](/robot/sim_launch_code/) · 설정: 브리지 노드에 토픽 목록을 넘김
