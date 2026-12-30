---
layout: single
title: "guide_robot.urdf.xacro [코드]"
categories: Robot
tag: [ROS2, Simulation]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

**중요도** ★★★★ (학습 깊이) · [지도로 돌아가기](/categories/robot/)

로봇의 부품(차체, 바퀴, 캐스터, LiDAR)과 부품을 잇는 관절을 정의합니다. 치수를 맨 위 변수에 모아 두어, 한 곳만 고치면 모양·관성·위치가 함께 바뀝니다. 개념은 [URDF·SDF·xacro](/robot/urdf_sdf_xacro/)에, 부품들이 이루는 좌표 구조는 [TF 좌표 트리](/robot/tf_tree/)에 있습니다.

## 사용한 라이브러리 함수

이 파일에는 함수 호출이 없습니다. 대신 핵심 태그를 정리합니다. `xacro:`로 시작하는 태그는 xacro 명령이 먼저 풀어내고, 나머지는 URDF 태그입니다.

| 태그·키 | 하는 일 | 여기서 쓴 값 |
|:--|:--|:--|
| [`xacro:property`](https://wiki.ros.org/xacro#Property_and_Property_Blocks) | 값에 이름 붙이기. `${이름}`으로 꺼내 씀 | 치수·질량 16개 |
| [`${...}`](https://wiki.ros.org/xacro#Math_expressions) | 안의 식을 계산한 결과로 바꿈. `pi`도 쓸 수 있음 | 관성 공식, 부품 위치, `-pi/2` |
| [`xacro:macro`](https://wiki.ros.org/xacro#Macros) | 반복되는 XML을 틀로 만들고 인자를 바꿔 재사용 | `cylinder_inertial`(m, r, h), `wheel`(side, sign) |
| [`xacro:include`](https://wiki.ros.org/xacro#Including_other_xacro_files) | 다른 xacro 파일을 끼워 넣음 | `guide_robot.gazebo.xacro` |
| [`link`](https://wiki.ros.org/urdf/XML/link) | 단단한 부품 하나 | 기준점 2개, 차체, 바퀴 2개, 캐스터, LiDAR |
| [`inertial`](https://wiki.ros.org/urdf/XML/link) | 질량과 관성(돌리기 어려운 정도) | 상자·원통·공의 관성 공식 |
| [`visual`](https://wiki.ros.org/urdf/XML/link) | 화면에 보이는 모양과 색 | `box`, `cylinder`, `sphere` |
| [`collision`](https://wiki.ros.org/urdf/XML/link) | 부딪힘을 계산할 모양 | 바퀴만 보이는 모양과 다른 `sphere` |
| [`joint`](https://wiki.ros.org/urdf/XML/joint) | 부모 부품과 자식 부품을 연결 | `fixed`(고정) 4개, `continuous`(무제한 회전) 2개 |
| [`origin`](https://wiki.ros.org/urdf/XML/joint) | 부모에서 본 자식의 위치(m)와 회전(rad) | `xyz`, `rpy` |
| [`axis`](https://wiki.ros.org/urdf/XML/joint) | 관절이 도는 축 | `0 0 1`: 눕힌 바퀴의 z축 |

관성 식은 균일한 물체의 공식입니다. `ixy`, `ixz`, `iyz`가 0인 것은 물체의 축과 좌표축이 나란하기 때문입니다.

## 전체 코드

```xml
<?xml version="1.0"?>  <!-- XML 파일이라는 표시 -->
<robot name="guide_robot" xmlns:xacro="http://www.ros.org/wiki/xacro">  <!-- 로봇 이름은 guide_robot. xacro 문법을 쓰겠다고 선언 -->
  <xacro:property name="chassis_x" value="0.40"/>  <!-- 차체 앞뒤 길이 0.40 m. 치수를 여기 모아 한 곳만 고치면 됨 -->
  <xacro:property name="chassis_y" value="0.30"/>  <!-- 차체 좌우 폭 0.30 m -->
  <xacro:property name="chassis_z" value="0.15"/>  <!-- 차체 높이 0.15 m -->
  <xacro:property name="chassis_mass" value="5.0"/>  <!-- 차체 질량 5 kg -->
  <xacro:property name="chassis_offset_x" value="0.07"/>  <!-- 바퀴축에서 차체 중심까지 앞으로 0.07 m. 무게중심을 앞에 둬 뒤로 넘어가지 않게 함 -->
  <xacro:property name="chassis_offset_z" value="0.05"/>  <!-- 바퀴축에서 차체 중심까지 위로 0.05 m -->
  <xacro:property name="wheel_radius" value="0.08"/>  <!-- 바퀴 반지름 0.08 m. 주행 거리 계산에도 쓰임 -->
  <xacro:property name="wheel_width" value="0.04"/>  <!-- 바퀴 두께 0.04 m -->
  <xacro:property name="wheel_mass" value="0.5"/>  <!-- 바퀴 하나의 질량 0.5 kg -->
  <xacro:property name="wheel_separation" value="0.34"/>  <!-- 좌우 바퀴 간격 0.34 m. 회전 계산에도 쓰임 -->
  <xacro:property name="caster_radius" value="0.04"/>  <!-- 앞쪽 보조 바퀴(캐스터) 반지름 0.04 m -->
  <xacro:property name="caster_mass" value="0.2"/>  <!-- 캐스터 질량 0.2 kg -->
  <xacro:property name="caster_x" value="0.22"/>  <!-- 바퀴축에서 캐스터까지 앞으로 0.22 m -->
  <xacro:property name="lidar_radius" value="0.05"/>  <!-- LiDAR 원통의 반지름 0.05 m -->
  <xacro:property name="lidar_height" value="0.04"/>  <!-- LiDAR 원통의 높이 0.04 m -->
  <xacro:property name="lidar_mass" value="0.1"/>  <!-- LiDAR 질량 0.1 kg -->

  <material name="blue"><color rgba="0.2 0.4 0.7 1"/></material>  <!-- 파란색 정의(빨강, 초록, 파랑, 불투명도). 차체용 -->
  <material name="black"><color rgba="0.1 0.1 0.1 1"/></material>  <!-- 검은색 정의. 바퀴와 LiDAR용 -->
  <material name="grey"><color rgba="0.5 0.5 0.5 1"/></material>  <!-- 회색 정의. 캐스터용 -->

  <xacro:macro name="cylinder_inertial" params="m r h">  <!-- 원통의 질량·관성을 만드는 틀. 질량 m, 반지름 r, 높이 h를 받음 -->
    <inertial>  <!-- 물리 계산에 쓸 무게 정보 시작 -->
      <mass value="${m}"/>  <!-- 받은 질량을 그대로 넣음 -->
      <!-- [1번째 줄] x축으로 돌리기 어려운 정도. 원통 공식 m(3r²+h²)/12. 대칭이라 ixy, ixz는 0 -->
      <!-- [2번째 줄] y축은 x축과 같은 값, z축(원통의 중심축)은 mr²/2 -->
      <inertia ixx="${m*(3*r*r+h*h)/12}" ixy="0" ixz="0"
               iyy="${m*(3*r*r+h*h)/12}" iyz="0" izz="${m*r*r/2}"/>
    </inertial>  <!-- 무게 정보 끝 -->
  </xacro:macro>  <!-- 원통 틀 끝 -->

  <link name="base_footprint"/>  <!-- 로봇 바로 아래 바닥의 기준점. 2D 지도와 주행이 쓰는 좌표라 모양은 없음 -->
  <joint name="base_joint" type="fixed">  <!-- 바닥 기준점과 바퀴축 중앙을 고정으로 연결 -->
    <parent link="base_footprint"/>  <!-- 기준이 되는 쪽: 바닥 기준점 -->
    <child link="base_link"/>  <!-- 붙는 쪽: 바퀴축 중앙 -->
    <origin xyz="0 0 ${wheel_radius}"/>  <!-- 바퀴 반지름만큼 위에 둠. 그래야 바퀴가 바닥에 닿음 -->
  </joint>  <!-- 연결 끝 -->

  <link name="base_link"/>  <!-- 좌우 바퀴를 잇는 축의 중앙. 제자리 회전의 중심이라 모든 부품의 기준으로 삼음 -->

  <link name="chassis_link">  <!-- 차체 부품 시작 -->
    <inertial>  <!-- 차체의 무게 정보 -->
      <mass value="${chassis_mass}"/>  <!-- 차체 질량 5 kg -->
      <!-- [1번째 줄] x축 관성. 상자 공식 m(폭²+높이²)/12 -->
      <!-- [2번째 줄] y축 관성. m(길이²+높이²)/12 -->
      <!-- [3번째 줄] z축 관성. m(길이²+폭²)/12. 좌우로 돌 때 쓰이는 값 -->
      <inertia ixx="${chassis_mass*(chassis_y**2+chassis_z**2)/12}" ixy="0" ixz="0"
               iyy="${chassis_mass*(chassis_x**2+chassis_z**2)/12}" iyz="0"
               izz="${chassis_mass*(chassis_x**2+chassis_y**2)/12}"/>
    </inertial>  <!-- 무게 정보 끝 -->
    <visual>  <!-- 화면에 보이는 모양 -->
      <geometry><box size="${chassis_x} ${chassis_y} ${chassis_z}"/></geometry>  <!-- 길이×폭×높이 상자 -->
      <material name="blue"/>  <!-- 위에서 정한 파란색 -->
    </visual>  <!-- 보이는 모양 끝 -->
    <collision>  <!-- 부딪힘을 계산할 모양 -->
      <geometry><box size="${chassis_x} ${chassis_y} ${chassis_z}"/></geometry>  <!-- 보이는 모양과 같은 상자 -->
    </collision>  <!-- 충돌 모양 끝 -->
  </link>  <!-- 차체 부품 끝 -->
  <joint name="chassis_joint" type="fixed">  <!-- 차체를 고정으로 붙임 -->
    <parent link="base_link"/>  <!-- 기준: 바퀴축 중앙 -->
    <child link="chassis_link"/>  <!-- 붙는 부품: 차체 -->
    <origin xyz="${chassis_offset_x} 0 ${chassis_offset_z}"/>  <!-- 앞으로 0.07 m, 위로 0.05 m 옮겨 붙임 -->
  </joint>  <!-- 차체 연결 끝 -->

  <xacro:macro name="wheel" params="side sign">  <!-- 바퀴 하나를 만드는 틀. side는 이름(left/right), sign은 좌우 방향(1/-1) -->
    <link name="${side}_wheel_link">  <!-- 바퀴 부품. left면 left_wheel_link가 됨 -->
      <xacro:cylinder_inertial m="${wheel_mass}" r="${wheel_radius}" h="${wheel_width}"/>  <!-- 위의 원통 틀을 불러 바퀴의 질량과 관성을 채움 -->
      <visual>  <!-- 화면에 보이는 모양 -->
        <geometry><cylinder radius="${wheel_radius}" length="${wheel_width}"/></geometry>  <!-- 반지름 0.08 m, 두께 0.04 m 원통 -->
        <material name="black"/>  <!-- 검은색 -->
      </visual>  <!-- 보이는 모양 끝 -->
      <collision>  <!-- 부딪힘을 계산할 모양 -->
        <geometry><sphere radius="${wheel_radius}"/></geometry>  <!-- 원통 대신 공. 바퀴 한가운데 한 점만 닿아 실제 바퀴 간격이 0.34 m로 유지됨 -->
      </collision>  <!-- 충돌 모양 끝 -->
    </link>  <!-- 바퀴 부품 끝 -->
    <joint name="${side}_wheel_joint" type="continuous">  <!-- 바퀴 관절. continuous는 각도 제한 없이 계속 도는 관절 -->
      <parent link="base_link"/>  <!-- 기준: 바퀴축 중앙 -->
      <child link="${side}_wheel_link"/>  <!-- 붙는 부품: 이 바퀴 -->
      <origin xyz="0 ${sign*wheel_separation/2} 0" rpy="${-pi/2} 0 0"/>  <!-- 좌우로 간격의 절반만큼 옮기고 x축으로 -90도 눕힘. 관절의 z축이 로봇의 왼쪽(+y)을 향함 -->
      <axis xyz="0 0 1"/>  <!-- 눕힌 뒤의 z축을 중심으로 회전. 그래서 양수 속도가 전진이 됨 -->
    </joint>  <!-- 바퀴 관절 끝 -->
  </xacro:macro>  <!-- 바퀴 틀 끝 -->
  <xacro:wheel side="left" sign="1"/>  <!-- 왼쪽 바퀴 생성. y는 +0.17 m -->
  <xacro:wheel side="right" sign="-1"/>  <!-- 오른쪽 바퀴 생성. y는 -0.17 m -->

  <link name="caster_link">  <!-- 캐스터 부품 시작. 구르지 않고 바닥을 미끄러지는 공으로 단순화 -->
    <inertial>  <!-- 캐스터의 무게 정보 -->
      <mass value="${caster_mass}"/>  <!-- 캐스터 질량 0.2 kg -->
      <!-- [1번째 줄] x축 관성. 속이 찬 공의 공식 2mr²/5 -->
      <!-- [2번째 줄] y축도 같은 값. 공은 어느 방향이나 같음 -->
      <!-- [3번째 줄] z축도 같은 값 -->
      <inertia ixx="${2*caster_mass*caster_radius**2/5}" ixy="0" ixz="0"
               iyy="${2*caster_mass*caster_radius**2/5}" iyz="0"
               izz="${2*caster_mass*caster_radius**2/5}"/>
    </inertial>  <!-- 무게 정보 끝 -->
    <visual>  <!-- 화면에 보이는 모양 -->
      <geometry><sphere radius="${caster_radius}"/></geometry>  <!-- 반지름 0.04 m 공 -->
      <material name="grey"/>  <!-- 회색 -->
    </visual>  <!-- 보이는 모양 끝 -->
    <collision>  <!-- 부딪힘을 계산할 모양 -->
      <geometry><sphere radius="${caster_radius}"/></geometry>  <!-- 보이는 모양과 같은 공 -->
    </collision>  <!-- 충돌 모양 끝 -->
  </link>  <!-- 캐스터 부품 끝 -->
  <joint name="caster_joint" type="fixed">  <!-- 캐스터를 고정으로 붙임 -->
    <parent link="base_link"/>  <!-- 기준: 바퀴축 중앙 -->
    <child link="caster_link"/>  <!-- 붙는 부품: 캐스터 -->
    <origin xyz="${caster_x} 0 ${caster_radius - wheel_radius}"/>  <!-- 앞으로 0.22 m, 아래로 0.04 m(0.04 - 0.08). 공의 바닥이 지면에 딱 닿는 높이 -->
  </joint>  <!-- 캐스터 연결 끝 -->

  <link name="lidar_link">  <!-- LiDAR 부품 시작 -->
    <xacro:cylinder_inertial m="${lidar_mass}" r="${lidar_radius}" h="${lidar_height}"/>  <!-- 원통 틀을 다시 불러 LiDAR의 질량과 관성을 채움 -->
    <visual>  <!-- 화면에 보이는 모양 -->
      <geometry><cylinder radius="${lidar_radius}" length="${lidar_height}"/></geometry>  <!-- 반지름 0.05 m, 높이 0.04 m 원통 -->
      <material name="black"/>  <!-- 검은색 -->
    </visual>  <!-- 보이는 모양 끝 -->
    <collision>  <!-- 부딪힘을 계산할 모양 -->
      <geometry><cylinder radius="${lidar_radius}" length="${lidar_height}"/></geometry>  <!-- 보이는 모양과 같은 원통 -->
    </collision>  <!-- 충돌 모양 끝 -->
  </link>  <!-- LiDAR 부품 끝 -->
  <joint name="lidar_joint" type="fixed">  <!-- LiDAR를 고정으로 붙임 -->
    <parent link="base_link"/>  <!-- 기준: 바퀴축 중앙 -->
    <child link="lidar_link"/>  <!-- 붙는 부품: LiDAR -->
    <origin xyz="${chassis_offset_x} 0 ${chassis_offset_z + chassis_z/2 + lidar_height/2}"/>  <!-- 차체 중심 바로 위, 차체 윗면에 얹음. 높이는 0.05 + 0.075 + 0.02 = 0.145 m -->
  </joint>  <!-- LiDAR 연결 끝 -->

  <xacro:include filename="guide_robot.gazebo.xacro"/>  <!-- Gazebo 전용 설정 파일을 끼워 넣음. 나눠 두면 다른 환경으로 옮길 때 그 파일만 바꾸면 됨 -->
</robot>  <!-- 로봇 정의 끝 -->
```

## 이어지는 글

- [URDF·SDF·xacro](/robot/urdf_sdf_xacro/) · 개념 → 코드: 로봇의 몸체와 관절을 파일로 기술
- [guide_robot.gazebo.xacro](/robot/robot_gazebo_code/) · 포함: 로봇 모델이 Gazebo 전용 설정을 불러옴
- [sim.launch.py](/robot/sim_launch_code/) · 입력: 실행할 때 모델을 펼쳐 로봇을 생성
