---
layout: single
title: "12. Restriction & Closedness & Subspace Test"
categories: Math
tag: [Linear_Algebra]
toc: true
author_profile: false
sidebar:
  nav: "docs"
use_math: false
---

### Restriction
Restriction은 정의역에 조건을 추가한 함수입니다.

함수 $f(x)$가 있다고 했을 때, 함수 $f(x)$에 대하여 restriction 했다는 뜻은 정의역을 제한하는 것, 즉 정의역을 줄인다는 뜻입니다.

#### 정의:

$f : A \rightarrow B$와 $C \subset A$가 주어졌을 때, restriction of $f$는 $f|_C$로 쓰고 정의는 다음과 같습니다.

$f|_C$ := $f : C \rightarrow B$

이 때, $C$는 $A$의 부분집합 이고 $A$가 함수일 때를 가정했기 때문에 $C$역시 functional과 serial을 만족하여 함수가 됩니다.<br>
또한 같은 이유 때문에 $C$는 $A$와 relation이 없는 $B$의 원소, 혹은 다른 원소와 relation될 수 없습니다. 따라서 $B$ 이외에 다른 codomain의 원소와 relation될 걱정이 없습니다.

#### 요약:

restriction은 함수의 정의역을 해당 정의역의 부분집합으로 제한하는 것입니다.


### Closedness:

Closedness는 패쇄성 이라는 뜻을 가지고 있습니다.<br>
이 때 패쇄성은 연산에 대한 패쇄성을 말합니다.

즉, 연산이 자신의 집합 안에서 잘 동작하면 closedness라고 하고 자신의 집합 안에서 잘 동작하지 않으면 closedness가 아니라고 할 수 있습니다.

예를 들면 실수 $\mathbb{R}$은 사칙 연산의 결과에 대하여 자기 자신으로 들어오지만 $\mathbb{N}$은 오직 +에 대해서만 자기 자신의 집합으로 들어오고 나머지 연산은 자기 자신으로 들어오지 않기 때문에 $\mathbb{R}$은 closedness를 만족하고 $\mathbb{N}$는 clsedness를 만족하지 않습니다.


