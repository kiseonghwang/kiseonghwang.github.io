---
layout: single
title: "guide_robot.gazebo.xacro [코드]"
categories: Robot
tag: [ROS2, Simulation]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

로봇 모델에 Gazebo 전용 설정을 더합니다. 캐스터의 마찰을 없애고, 가상 LiDAR를 달고, 바퀴를 굴리는 플러그인을 붙입니다. 개념은 [차동 구동과 오도메트리](/robot/diff_drive/), [2D LiDAR](/robot/lidar/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. 대신 핵심 태그와 플러그인을 정리합니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| [`gazebo`](http://sdformat.org/tutorials?tut=sdformat_urdf_extensions) | URDF에 Gazebo 전용 설정을 추가. `reference`가 있으면 그 부품에만 적용 | `caster_link`, `lidar_link`, 로봇 전체 |
| `mu1`, `mu2` | 바닥과 닿는 면의 두 방향 마찰 계수 | 둘 다 `0.0` |
| [`sensor`](http://sdformat.org/spec/1.9/sensor/) | 가상 센서. `update_rate`는 1초에 측정하는 횟수, `always_on`은 항상 켜 둘지 | `gpu_lidar`, 10 Hz, `true` |
| `gz_frame_id` | 측정값에 적을 좌표 이름 | `lidar_link` |
| [`scan / horizontal`](https://gazebosim.org/docs/latest/sensors/) | 수평으로 쏘는 빔의 수와 각도 범위 | 360개, `-pi`~`pi` |
| [`range`](https://gazebosim.org/docs/latest/sensors/) | 잴 수 있는 거리와 거리 눈금 | 0.12~12.0 m, 0.01 m |
| [`noise`](https://gazebosim.org/docs/latest/sensors/) | 측정값에 섞을 오차 | 정규분포(`gaussian`), 평균 0, 표준편차 0.01 m |
| [`DiffDrive`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1DiffDrive.html) | 속도 명령을 좌우 바퀴 회전으로 바꾸고 오도메트리와 좌표 변환을 보냄 | 바퀴 간격·반지름, 속도·가속도 한계, 30 Hz |
| [`JointStatePublisher`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1JointStatePublisher.html) | 관절 상태를 토픽으로 보냄 | 좌우 바퀴 관절, 최대 30 Hz |

## 전체 코드

```xml
<?xml version="1.0"?>  <!-- XML 파일이라는 표시 -->
<robot xmlns:xacro="http://www.ros.org/wiki/xacro">  <!-- 로봇 정의에 끼워 넣을 조각. xacro 문법 사용 -->
  <gazebo reference="caster_link">  <!-- 캐스터에만 적용할 설정 -->
    <mu1>0.0</mu1>  <!-- 첫 번째 방향 마찰 0 -->
    <mu2>0.0</mu2>  <!-- 두 번째 방향 마찰 0. 바닥을 저항 없이 미끄러짐 -->
  </gazebo>  <!-- 캐스터 설정 끝 -->

  <gazebo reference="lidar_link">  <!-- LiDAR 부품에 적용할 설정 -->
    <sensor name="lidar" type="gpu_lidar">  <!-- GPU로 계산하는 LiDAR 센서 -->
      <topic>scan</topic>  <!-- 측정값을 보낼 Gazebo 토픽 이름 -->
      <gz_frame_id>lidar_link</gz_frame_id>  <!-- 측정값에 적을 좌표 이름 -->
      <update_rate>10</update_rate>  <!-- 1초에 10번 측정 -->
      <always_on>true</always_on>  <!-- 항상 켜 둠 -->
      <lidar>  <!-- LiDAR 세부 설정 시작 -->
        <scan>  <!-- 빔을 쏘는 방식 -->
          <horizontal>  <!-- 수평 방향 -->
            <samples>360</samples>  <!-- 한 바퀴에 빔 360개 -->
            <min_angle>${-pi}</min_angle>  <!-- 시작 각도 -180도 -->
            <max_angle>${pi}</max_angle>  <!-- 끝 각도 +180도 -->
          </horizontal>  <!-- 수평 설정 끝 -->
        </scan>  <!-- 빔 설정 끝 -->
        <range><min>0.12</min><max>12.0</max><resolution>0.01</resolution></range>  <!-- 측정 거리 0.12~12 m, 거리 눈금 0.01 m -->
        <noise><type>gaussian</type><mean>0.0</mean><stddev>0.01</stddev></noise>  <!-- 실제 센서처럼 오차를 섞음. 평균 0, 표준편차 1 cm -->
      </lidar>  <!-- LiDAR 세부 설정 끝 -->
    </sensor>  <!-- 센서 끝 -->
  </gazebo>  <!-- LiDAR 부품 설정 끝 -->

  <gazebo>  <!-- 로봇 전체에 적용할 설정 -->
    <plugin filename="gz-sim-diff-drive-system" name="gz::sim::systems::DiffDrive">  <!-- 두 바퀴 구동 플러그인. 속도 명령을 바퀴 회전으로 바꿈 -->
      <left_joint>left_wheel_joint</left_joint>  <!-- 왼쪽 바퀴 관절 -->
      <right_joint>right_wheel_joint</right_joint>  <!-- 오른쪽 바퀴 관절 -->
      <wheel_separation>${wheel_separation}</wheel_separation>  <!-- 바퀴 간격. 로봇 모델의 값을 그대로 씀 -->
      <wheel_radius>${wheel_radius}</wheel_radius>  <!-- 바퀴 반지름. 로봇 모델의 값을 그대로 씀 -->
      <max_linear_velocity>0.6</max_linear_velocity>  <!-- 전진 최고 속도 0.6 m/s -->
      <min_linear_velocity>-0.6</min_linear_velocity>  <!-- 후진 최고 속도 0.6 m/s -->
      <max_linear_acceleration>1.0</max_linear_acceleration>  <!-- 직진 가속도 상한 1.0 m/s² -->
      <min_linear_acceleration>-1.0</min_linear_acceleration>  <!-- 직진 가속도 하한 -1.0 m/s² -->
      <max_angular_velocity>1.5</max_angular_velocity>  <!-- 왼쪽 회전 최고 속도 1.5 rad/s -->
      <min_angular_velocity>-1.5</min_angular_velocity>  <!-- 오른쪽 회전 최고 속도 1.5 rad/s -->
      <max_angular_acceleration>3.0</max_angular_acceleration>  <!-- 회전 가속도 상한 3.0 rad/s² -->
      <min_angular_acceleration>-3.0</min_angular_acceleration>  <!-- 회전 가속도 하한 -3.0 rad/s² -->
      <topic>cmd_vel</topic>  <!-- 속도 명령을 받을 Gazebo 토픽 -->
      <odom_topic>odom</odom_topic>  <!-- 바퀴로 계산한 위치·속도를 보낼 토픽 -->
      <tf_topic>tf</tf_topic>  <!-- 좌표 변환을 보낼 토픽 -->
      <frame_id>odom</frame_id>  <!-- 위치의 기준 좌표: odom -->
      <child_frame_id>base_footprint</child_frame_id>  <!-- 위치를 나타낼 대상: 로봇 아래 바닥점 -->
      <odom_publish_frequency>30</odom_publish_frequency>  <!-- 위치를 1초에 30번 보냄 -->
    </plugin>  <!-- 구동 플러그인 끝 -->
    <!-- [1번째 줄] 바퀴 각도를 알려 주는 플러그인 파일 -->
    <!-- [2번째 줄] 그 파일에서 쓸 플러그인 이름 -->
    <plugin filename="gz-sim-joint-state-publisher-system"
            name="gz::sim::systems::JointStatePublisher">
      <topic>joint_states</topic>  <!-- 바퀴 각도를 보낼 토픽 -->
      <update_rate>30</update_rate>  <!-- 1초에 최대 30번 보냄 -->
      <joint_name>left_wheel_joint</joint_name>  <!-- 왼쪽 바퀴를 보고 -->
      <joint_name>right_wheel_joint</joint_name>  <!-- 오른쪽 바퀴를 보고 -->
    </plugin>  <!-- 관절 상태 플러그인 끝 -->
  </gazebo>  <!-- 로봇 전체 설정 끝 -->
</robot>  <!-- 파일 끝 -->
```

## 이어지는 글

- [차동 구동과 오도메트리](/robot/diff_drive/) · 개념 → 코드: 바퀴 간격과 반지름으로 속도와 위치를 계산
- [2D LiDAR](/robot/lidar/) · 개념 → 코드: 가상 LiDAR의 빔 수와 측정 범위 설정
- [guide_robot.urdf.xacro](/robot/robot_urdf_code/) · 포함: 로봇 모델이 Gazebo 전용 설정을 불러옴
