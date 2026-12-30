---
title: "WSPolypNet: 영상 단위 라벨만으로 용종 위치 찾기"
layout: single
permalink: /research/wspolypnet/
author_profile: false
toc: true
---

**ICCE-Asia 2026 Oral** · Giseong Hwang, Minjae Jo (공동 제1저자) 외
[arXiv](https://arxiv.org/abs/2609.08182) · [발표 영상](https://www.youtube.com/watch?v=NcbYkkYFjzE)

## 문제

대장내시경 영상의 모든 프레임에 용종 위치를 표시하는 일은 비용이 큽니다. 이 연구는 "이 영상에 용종이 있는가"라는 **영상 단위 라벨**만으로 위치를 찾는 것을 목표로 합니다.

## 방법

![WSPolypNet 파이프라인](/assets/images/research/wspolypnet-pipeline.png)

1. 영상 단위 라벨로 3D CNN을 학습합니다.
2. 여러 확대 view의 CAM(class activation map)을 합쳐 후보 지점을 고릅니다.
3. 후보 지점을 MedSAM2의 point prompt로 주고, 마스크를 영상 전체로 전파합니다.

## 결과

| IoU 기준 | Single-view CorLoc | Multi-view CorLoc |
|:--|--:|--:|
| 0.3 | 36.87% | **47.80%** |
| 0.5 | 33.72% | **43.68%** |
| 0.7 | 27.94% | **35.01%** |

작은 용종의 CorLoc@0.5는 16.01%에서 30.97%로 올랐지만, 큰 용종은 71.84%에서 65.75%로 내려갔습니다.

## 한계

- 영상에 용종이 여러 개 있어도 하나만 추적합니다.
- 완전한 자동 주석보다는 주석 보조에 적합합니다.
- 용종이 잠깐 나타나는 긴 영상으로의 확장이 남아 있습니다.

## 내 역할

서울대학교 CAPP Lab IMSI의 SANDL 팀 팀장으로 연구를 총괄했고, 공동 제1저자로 논문을 작성했습니다.
