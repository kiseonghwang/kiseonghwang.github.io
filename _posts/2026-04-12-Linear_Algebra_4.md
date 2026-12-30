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

### Restriction:
Restriction은 정의역에 조건을 추가한 함수입니다.

함수 $$f(x)$$가 있다고 했을 때, 함수 $$f(x)$$에 대하여 restriction 했다는 뜻은 정의역을 제한하는 것, 즉 정의역을 줄인다는 뜻입니다.

#### 정의:

$$f : A \rightarrow B$$와 $$C \subset A$$가 주어졌을 때, restriction of $$f$$는 $$f\vert _C$$로 쓰고 정의는 다음과 같습니다.

$$f\vert _C$$ := $$f : C \rightarrow B$$

이 때, $$C$$는 $$A$$의 부분집합 이고 $$f$$가 함수일 때를 가정했기 때문에 $$C$$역시 functional과 serial을 만족하여 함수가 됩니다.<br>
또한 같은 이유 때문에 $$C$$는 $$A$$와 relation이 없는 $$B$$의 원소, 혹은 다른 원소와 relation될 수 없습니다. 따라서 $$B$$ 이외에 다른 codomain의 원소와 relation될 걱정이 없습니다.

#### 요약:

restriction은 함수의 정의역을 해당 정의역의 부분집합으로 제한하는 것입니다.


### Closedness:

Closedness는 패쇄성 이라는 뜻을 가지고 있습니다.<br>
이 때 패쇄성은 연산에 대한 패쇄성을 말합니다.

즉, 연산이 자신의 집합 안에서 잘 동작하면 closedness라고 하고 자신의 집합 안에서 잘 동작하지 않으면 closedness가 아니라고 할 수 있습니다.

예를 들면 실수 $$\mathbb{R}$$은 (0으로 나누는 경우를 제외한) 사칙 연산의 결과에 대하여 자기 자신으로 들어오지만 $$\mathbb{N}$$은 +와 ×에 대해서만 자기 자신의 집합으로 들어오고 나머지 연산은 자기 자신으로 들어오지 않기 때문에 $$\mathbb{R}$$은 closedness를 만족하고 $$\mathbb{N}$$는 clsedness를 만족하지 않습니다.

#### 요약:
연산의 결과가 자기 자신의 집합으로 들어오면 closedness라고 할 수 있다.


### Restriction and Closedness:
Restriction은 정의역을 자신의 부분집합으로 제한하고 closedness은 연산의 결과가 자기 자신의 집합으로 들어와야 합니다.

이 둘을 결합하면 정의역을 자신의 부분집합으로 제한하고 그 집합이 연산의 결과에 대하여 닫혀있다는 뜻을 가집니다.

Vector space $$V$$가 주어졌을 때, $$V$$의 restriction과 closedness를 적용하면 $$W \subset V$$인 $$W$$에 대하여 $$V$$의 선형연산인 binary operation과 sclar multiplication의 결과가 $$W$$로 다시 들어간다는 뜻입니다.

위의 말을 수식으로 적으면 다음과 같습니다.

$$+\vert _{W\times W} : W \times W \rightarrow W$$

Note: vector space $$V$$에서 binary operation의 domain은 $$V \times V$$입니다. 따라서 제한되는 부분과 domain이 $$W \times W$$가 됩니다.

#### 요약:
restriction과 closedness를 집합에 동시에 적용하면서 만족하는 방법은 같은 부분집합간 연산의 결과는 해당 부분집합의 원소가 되어야한다.


### Subspace Test:

우선 subspace는 공집합이 아니며 Vector space의 부분집합이면서 연산을 물려받아 다시 Vector space가 되면(즉, 8가지 조건을 만족하면) 해당 Vector space의 subspace라고 할 수 있습니다.

여기에서 연산을 물려받는 다는 것은 Vector space에 restriction과 closedness를 적용한 것입니다. 그렇게 정의하면 restriction된 $$V$$의 부분집합은 $$V$$의 연산을 사용해서 계산하는 것이기 때문에 "물려 받는다." 라는 표현이 해당 개념을 표현하는데에 정확해집니다.

각 집합이 subspace가 됨을 보이기 위해선 8가지 조건을 만족하는지 모두 확인해야 합니다. 

하지만 이는 너무 귀찮은 작업이여서 우리는 마법같은 방법을 사용해서 closedness를 만족하는지만 확인한다면 8가지 조건을 만족하지 않아도 됨을 보일 것입니다.

우리가 보여야 하는 것은 다음과 같습니다. 

$$V$$는 $$F$$-vector space, $$\emptyset \neq W \subset V$$가 주어졌을 때, $$W \le V$$ if and only if(필요충분 조건) $$\forall w_1, w_2 \in W, \forall c \in F : w_1 + w_2 \in W$$ and $$cw_1 \in W$$

이는 $$W$$가 $$V$$의 subspace가 되는 조건은 오직 $$w_1 + w_2 \in W$$ and $$cw_1 \in W, c \in F$$을 만족하면 된다는 뜻입니다.

if and only if는 한 쪽을 가정하고 만족함을 보이는 과정을 왔다갔다 보여주면 됩니다.

하지만 $$W \le V$$일 때, $$w_1 + w_2 \in W$$ and $$cw_1 \in W, c \in F$$가 만족하는 것은 당연하기 때문에 보일 필요가 없습니다.

따라서 우리는 $$w_1 + w_2 \in W$$ and $$cw_1 \in W, c \in F$$를 만족할 때, $$W \le V$$임을 보이면 끝입니다.

항등원과 역원을 제외한 6가지 조건은 모두 같은 방법으로 보일 수 있습니다.<br>
결합법칙을 예시로 보이겠습니다.

$$v, w, u\in V : (v + w) + u = v + (w + u)$$ 이 때, 각 원소들은 임의성을 띄고 있기 때문에 모든 원소에 대하여 만족함을 알 수 있습니다.<br>
그렇다면 $$W$$는 $$V$$의 restriction에 불과하기 때문에 $$V$$가 가지고 있지 않은 원소를 포함할 수 없습니다. 따라서 $$W$$는 $$V$$의 원소를 물려받았으므로 조건을 만족합니다.

이제 항등원을 보이겠습니다.

그런데 우리는 scalar multiplication이 닫혀있음을 알고있기 때문에 다음과 같은 방법으로 항등원이 있음을 알 수 있습니다.

$$v \in W$$를 하나 잡으면 $$0 * v = 0 \in W$$ 이 때 벡터와 곱해진 0은 스칼라이고 결과 0은 벡터 0입니다.

또한 이를 통해서 유도할 수 있는 것은 $$W$$의 연산은 $$V$$의 연산을 물려받은 것 이기 때문에 같은 0 벡터를 가짐을 알 수 있습니다. 따라서 모든 vector space의 subspace는 항상 항등원이라는 공통된 원소를 가지고 있습니다.(또한 0 * w가 0임을 보이는 방법은 cancellation law를 사용해서 보일 수 있습니다.)

마지막으로 역원을 보이겠습니다.

역원의 정의에 따라 모든 원소는 자신을 0 벡터로 만드는 역원을 유일하게 하나 가져야 하는데, $$V$$는 해당 조건을 만족하기 때문에 $$W$$도 자연스럽게 해당 조건은 충족하게 됩니다. 따라서 우리는 오직 $$W$$에 역원이 존재하는지만 보이면 됩니다.

역원도 항등원과 마찬가지의 방법으로 존재함을 보일 수 있습니다.

$$-1 * v = -v\in W$$. 이렇게 $$W$$에 역원이 있을을 보였습니다.
