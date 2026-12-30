---
layout: single
title: "test_room.sdf [코드]"
categories: Robot
tag: [ROS2, Simulation]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

벽 4개와 상자 2개가 있는 약 8 m × 6 m 크기의 시험용 방입니다. 물리와 센서 계산에 필요한 플러그인도 여기서 불러옵니다. 파일 형식의 개념은 [URDF·SDF·xacro](/robot/urdf_sdf_xacro/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. 대신 핵심 태그와 플러그인을 정리합니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| [`world`](http://sdformat.org/spec/1.9/world/) | 물리, 빛, 물체를 담는 공간 | `test_room` |
| [`physics`](http://sdformat.org/spec/1.9/physics/) | 한 번에 계산할 시간과 목표 속도 | 0.001초, 실제 시간의 1배 |
| [`Physics`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1Physics.html) | 물리를 계산하는 플러그인 | 기본 설정 |
| [`UserCommands`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1UserCommands.html) | 실행 중에 물체 추가 같은 명령을 받는 플러그인 | 기본 설정 |
| [`SceneBroadcaster`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1SceneBroadcaster.html) | 장면 정보를 주기적으로 내보내는 플러그인 | 기본 설정 |
| [`Sensors`](https://gazebosim.org/api/sim/10/classgz_1_1sim_1_1systems_1_1Sensors.html) | 센서를 관리하는 플러그인. 없으면 LiDAR 값이 나오지 않음 | `render_engine`: `ogre2` |
| `GuiPoseSync` | 화면의 로봇 위치를 갱신하는 직접 만든 플러그인 | `gui_pose_sync` |
| [`light`](http://sdformat.org/spec/1.9/light/) | 빛 | 한 방향으로 비추는 `directional` |
| [`model`](http://sdformat.org/spec/1.9/model/) | 물체 하나. `static`이 참이면 움직이지 않음 | 바닥, 벽 4개, 상자 2개 |
| `pose` | 위치(x y z)와 회전(roll pitch yaw) | 벽과 상자의 중심 높이 0.3 m |
| [`geometry`](http://sdformat.org/spec/1.9/geometry/) | 도형과 크기 | `plane`, `box` |

## 전체 코드

```xml
<?xml version="1.0" encoding="UTF-8"?>  <!-- XML 파일이라는 표시 -->
<sdf version="1.9">  <!-- SDF 1.9 형식 -->
  <world name="test_room">  <!-- 방 이름은 test_room -->
    <physics name="1ms" type="ignored">  <!-- 물리 계산 설정 -->
      <max_step_size>0.001</max_step_size>  <!-- 0.001초 단위로 계산 -->
      <real_time_factor>1.0</real_time_factor>  <!-- 실제 시간과 같은 속도가 목표 -->
    </physics>  <!-- 물리 설정 끝 -->

    <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>  <!-- 물리 계산 플러그인 -->
    <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>  <!-- 실행 중 로봇 추가 같은 명령을 받는 플러그인 -->
    <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>  <!-- 장면 정보를 화면으로 보내는 플러그인 -->

    <plugin filename="gz-sim-sensors-system" name="gz::sim::systems::Sensors">  <!-- LiDAR 같은 센서를 계산하는 플러그인 -->
      <render_engine>ogre2</render_engine>  <!-- 센서 계산에 쓸 그래픽 엔진 -->
    </plugin>  <!-- 센서 플러그인 끝 -->

    <plugin filename="gui_pose_sync" name="GuiPoseSync"/>  <!-- 화면의 로봇 위치를 갱신하는 직접 만든 플러그인 -->

    <light type="directional" name="sun">  <!-- 해처럼 한 방향으로 비추는 빛 -->
      <cast_shadows>true</cast_shadows>  <!-- 그림자를 만듦 -->
      <pose>0 0 10 0 0 0</pose>  <!-- 높이 10 m에 둠 -->
      <diffuse>0.8 0.8 0.8 1</diffuse>  <!-- 물체에 퍼지는 빛의 색 -->
      <specular>0.2 0.2 0.2 1</specular>  <!-- 반짝이는 빛의 색 -->
      <direction>-0.5 0.1 -0.9</direction>  <!-- 비스듬히 아래로 비춤 -->
    </light>  <!-- 빛 끝 -->

    <model name="ground_plane">  <!-- 바닥 -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <link name="link">  <!-- 바닥 부품 -->
        <collision name="collision">  <!-- 충돌 모양 -->
          <geometry>  <!-- 도형 지정 -->
            <plane>  <!-- 평평한 면 -->
              <normal>0 0 1</normal>  <!-- 위쪽을 향함 -->
              <size>100 100</size>  <!-- 가로세로 100 m -->
            </plane>  <!-- 면 끝 -->
          </geometry>  <!-- 도형 끝 -->
        </collision>  <!-- 충돌 모양 끝 -->
        <visual name="visual">  <!-- 보이는 모양 -->
          <geometry>  <!-- 도형 지정 -->
            <plane>  <!-- 평평한 면 -->
              <normal>0 0 1</normal>  <!-- 위쪽을 향함 -->
              <size>100 100</size>  <!-- 가로세로 100 m -->
            </plane>  <!-- 면 끝 -->
          </geometry>  <!-- 도형 끝 -->
          <material>  <!-- 바닥 색 -->
            <ambient>0.8 0.8 0.8 1</ambient>  <!-- 주변 빛을 받을 때의 색 -->
            <diffuse>0.8 0.8 0.8 1</diffuse>  <!-- 직접 빛을 받을 때의 색 -->
            <specular>0.8 0.8 0.8 1</specular>  <!-- 반짝일 때의 색 -->
          </material>  <!-- 색 끝 -->
        </visual>  <!-- 보이는 모양 끝 -->
      </link>  <!-- 바닥 부품 끝 -->
    </model>  <!-- 바닥 끝 -->

    <model name="wall_north">  <!-- 북쪽 벽 -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>0 3 0.3 0 0 0</pose>  <!-- y = 3 m, 중심 높이 0.3 m -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>8.1 0.1 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 가로 8.1 m, 두께 0.1 m, 높이 0.6 m -->
        <visual name="visual"><geometry><box><size>8.1 0.1 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 북쪽 벽 끝 -->

    <model name="wall_south">  <!-- 남쪽 벽 -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>0 -3 0.3 0 0 0</pose>  <!-- y = -3 m, 중심 높이 0.3 m -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>8.1 0.1 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 가로 8.1 m, 두께 0.1 m, 높이 0.6 m -->
        <visual name="visual"><geometry><box><size>8.1 0.1 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 남쪽 벽 끝 -->

    <model name="wall_east">  <!-- 동쪽 벽 -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>4 0 0.3 0 0 0</pose>  <!-- x = 4 m, 중심 높이 0.3 m -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>0.1 6 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 두께 0.1 m, 세로 6 m, 높이 0.6 m -->
        <visual name="visual"><geometry><box><size>0.1 6 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 동쪽 벽 끝 -->

    <model name="wall_west">  <!-- 서쪽 벽 -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>-4 0 0.3 0 0 0</pose>  <!-- x = -4 m, 중심 높이 0.3 m -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>0.1 6 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 두께 0.1 m, 세로 6 m, 높이 0.6 m -->
        <visual name="visual"><geometry><box><size>0.1 6 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 서쪽 벽 끝 -->

    <model name="box_a">  <!-- 장애물 상자 A -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>2 1 0.3 0 0 0</pose>  <!-- (2, 1) 위치에 둠 -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>0.5 0.5 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 0.5 × 0.5 × 0.6 m -->
        <visual name="visual"><geometry><box><size>0.5 0.5 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 상자 A 끝 -->

    <model name="box_b">  <!-- 장애물 상자 B -->
      <static>true</static>  <!-- 움직이지 않음 -->
      <pose>-1.5 -1.2 0.3 0 0 0</pose>  <!-- (-1.5, -1.2) 위치에 둠 -->
      <link name="link">  <!-- 부품 시작 -->
        <collision name="collision"><geometry><box><size>0.8 0.4 0.6</size></box></geometry></collision>  <!-- 충돌 모양: 0.8 × 0.4 × 0.6 m -->
        <visual name="visual"><geometry><box><size>0.8 0.4 0.6</size></box></geometry></visual>  <!-- 보이는 모양: 같은 크기 -->
      </link>  <!-- 부품 끝 -->
    </model>  <!-- 상자 B 끝 -->
  </world>  <!-- 방 끝 -->
</sdf>  <!-- 파일 끝 -->
```

## 이어지는 글

- [sim.launch.py](/robot/sim_launch_code/) · 입력: 시험할 방을 불러옴
- gui_pose_sync.cc · 플러그인: 월드가 불러와 화면의 로봇 위치를 갱신
