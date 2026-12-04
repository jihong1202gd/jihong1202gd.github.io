export const pages = {
  "18": {
    "page": 18,
    "title": "변주 스킬: “어서오세요 ~ 주인님 ♡”",
    "sections": [
      {
        "title": "등장 연출",
        "image": "assets/conti/page-18/page-18-cut-01.png",
        "alt": "17페이지 콘티 01",
        "caption": "적 캡슐 콜라이더 상단 1m 좌표에 강제 동기화되어 등장."
      },
      {
        "title": "타격 판정 25f 타격",
        "image": "assets/conti/page-18/page-18-cut-02.png",
        "alt": "17페이지 콘티 02",
        "caption": "적의 머리를 구두로 강하게 밟음."
      },
      {
        "title": "시각 효과 발생",
        "image": "assets/conti/page-18/page-18-cut-03.png",
        "alt": "17페이지 콘티 03",
        "caption": "핏빛 이펙트가 주변으로 비산."
      },
      {
        "title": "물리 연출",
        "image": "assets/conti/page-18/page-18-cut-04.png",
        "alt": "17페이지 콘티 04",
        "caption": "뒤로 턴하며 하강 (스커트 펄럭임 처리)."
      },
      {
        "title": "표정 복귀",
        "image": "assets/conti/page-18/page-18-cut-05.png",
        "alt": "17페이지 콘티 05",
        "caption": "영업용 미소로 빠르게 전환하고 유지."
      }
    ],
    "segments": [
      {
        "length": 25,
        "performance": false,
        "start": 0
      },
      {
        "length": 6,
        "performance": false,
        "start": 25
      },
      {
        "length": 23,
        "performance": false,
        "start": 31
      },
      {
        "length": 30,
        "performance": true,
        "start": 54
      }
    ],
    "end": 84,
    "events": [
      {
        "frame": 25,
        "label": "25f · 스왑",
        "kind": "swap",
        "description": "25f부터 교대해도 이미 시작한 변주 스킬의 남은 동작과 타격 판정이 이어집니다."
      },
      {
        "frame": 25,
        "label": "25f · 타격",
        "kind": "hit",
        "description": "25f부터 타격 판정이 시작되어 피격 박스에 데미지와 경직을 적용합니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 31,
        "label": "31f · 캔슬",
        "kind": "cancel",
        "description": "31f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 25f | 타격 시작: 25f | 연계 기준: 31f | 액션: 54f | 전체: 84f",
        "최대 반경 12m 이내 타겟 캡슐 콜라이더 상단 1m 좌표 동기화",
        "시전자 하강 궤적 중심 반경 2.5m, 높이 4m 원기둥 형태"
      ]
    ],
    "cuts": [
      0,
      25,
      27,
      32,
      54
    ],
    "poses": [
      "stompReady",
      "stomp",
      "stomp",
      "turn",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "circle",
        "radius": 2.5,
        "height": 4,
        "center": "target",
        "frame": 25,
        "swap": 25,
        "cancel": 31
      }
    ],
    "move": "stomp",
    "contiGroups": [
      {
        "label": "전투 전개",
        "count": 3
      },
      {
        "label": "표정 전개",
        "count": 2
      }
    ]
  },
  "19": {
    "page": 19,
    "title": "공명 스킬: “사랑의 오므라이스 ♡”",
    "sections": [
      {
        "title": "하트 형성",
        "image": "assets/conti/page-19/page-19-cut-01.png",
        "alt": "18페이지 콘티 01"
      },
      {
        "title": "응축",
        "image": "assets/conti/page-19/page-19-cut-02.png",
        "alt": "18페이지 콘티 02"
      },
      {
        "title": "빔 살포 26f 타격",
        "image": "assets/conti/page-19/page-19-cut-03.png",
        "alt": "18페이지 콘티 03"
      },
      {
        "title": "후반 연출",
        "image": "assets/conti/page-19/page-19-cut-04.png",
        "alt": "18페이지 콘티 04"
      }
    ],
    "contiGroups": [
      {
        "label": "전투 전개",
        "count": 3
      },
      {
        "label": "표정 전개",
        "count": 1
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 18,
        "performance": false
      },
      {
        "start": 18,
        "length": 8,
        "performance": false
      },
      {
        "start": 26,
        "length": 7,
        "performance": false
      },
      {
        "start": 33,
        "length": 8,
        "performance": false
      },
      {
        "start": 41,
        "length": 7,
        "performance": true
      }
    ],
    "end": 48,
    "events": [
      {
        "frame": 18,
        "label": "18f · 스왑",
        "kind": "swap",
        "description": "18f부터 교대해도 이미 시작한 공명 스킬의 남은 동작과 26f부터 시작하는 빔 타격이 이어집니다. 회전 보정은 18f에 고정됩니다."
      },
      {
        "frame": 26,
        "label": "26f · 타격",
        "kind": "hit",
        "description": "26f부터 혈액 빔의 타격 판정이 시작됩니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 33,
        "label": "33f · 캔슬",
        "kind": "cancel",
        "description": "33f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정",
      "복귀"
    ],
    "rows": [
      [
        "스왑: 18f | 타격 시작: 26f | 연계 기준: 33f | 액션: 41f | 전체: 48f",
        "0~18f 구간 타겟 중심축 방향 실시간 회전 보정. 18f 이후 고정.",
        "시전자 전방 폭 1.5m, 길이 14m 직선 관통 판정",
        "공중 분사 반동으로 약 3m 후퇴. 41f 액션 종료 후 윙크, 48f 기본 자세 복귀."
      ]
    ],
    "cuts": [
      0,
      18,
      26,
      41
    ],
    "move": "beam",
    "attacks": [
      {
        "frame": 26,
        "swap": 18,
        "cancel": 33,
        "type": "box",
        "width": 1.5,
        "depth": 14
      }
    ]
  },
  "20": {
    "page": 20,
    "title": "강공격 : “경멸의 손하트” (태세 전환)",
    "sections": [
      {
        "title": "선동작",
        "image": "assets/conti/page-20/page-20-cut-01.png",
        "alt": "19페이지 콘티 01",
        "caption": "손하트를 만들며 영업용 미소를 거두고 경멸하는 표정으로 전환."
      },
      {
        "title": "혈액 연성",
        "image": "assets/conti/page-20/page-20-cut-02.png",
        "alt": "19페이지 콘티 02",
        "caption": "손하트 사이로 체외의 혈액을 끌어모아 핏빛 하트로 압축."
      },
      {
        "title": "종료 및 복귀",
        "image": "assets/conti/page-20/page-20-cut-03.png",
        "alt": "19페이지 콘티 03",
        "caption": "결합된 무기와 함께 변경된 태세의 대기 모션으로 전환."
      }
    ],
    "segments": [
      {
        "length": 20,
        "performance": false,
        "start": 0
      },
      {
        "length": 10,
        "performance": false,
        "start": 20
      },
      {
        "length": 4,
        "performance": false,
        "start": 30
      },
      {
        "length": 4,
        "performance": false,
        "start": 34
      },
      {
        "length": 10,
        "performance": true,
        "start": 38
      }
    ],
    "end": 48,
    "events": [
      {
        "frame": 20,
        "label": "20f · 스왑",
        "kind": "swap",
        "description": "20f부터 교대해도 강공격의 남은 동작과 30f부터 시작하는 타격이 이어집니다. 태세 전환은 20f에 적용됩니다."
      },
      {
        "frame": 30,
        "label": "30f · 타격",
        "kind": "hit",
        "description": "30f부터 타격 판정이 시작되어 피격 박스에 데미지와 경직을 적용합니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 34,
        "label": "34f · 캔슬",
        "kind": "cancel",
        "description": "34f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정",
      "소모 자원"
    ],
    "rows": [
      [
        "스왑: 20f | 타격 시작: 30f | 연계 기준: 34f | 액션: 38f | 전체: 48f",
        "이동 없이 제자리 고정. 타겟 방향으로 수평 회전(Z축) 보정",
        "시전자 중심 반경 3m 원형 폭발 판정",
        "스태미나 20 소모"
      ]
    ],
    "cuts": [
      0,
      20,
      34
    ],
    "poses": [
      "heart",
      "charge",
      "idle",
      "idle"
    ],
    "attacks": [
      {
        "type": "circle",
        "radius": 3,
        "frame": 30,
        "swap": 20,
        "cancel": 34
      }
    ],
    "move": "fixed",
    "contiGroups": [
      {
        "label": "전투 전개",
        "count": 2
      },
      {
        "label": "표정 전개",
        "count": 1
      }
    ]
  },
  "21": {
    "page": 21,
    "title": "근거리 일반 공격 1타: “불균형 내리찍기”",
    "sections": [
      {
        "title": "혈검 형성",
        "image": "assets/conti/page-21/page-21-cut-01-bloodsword-forming-square-v1.png",
        "alt": "20페이지 콘티 01",
        "caption": "머리 위 양손에 핏빛 기운을 모아 혈검을 형성함."
      },
      {
        "title": "내려치기·반동 20f 타격",
        "image": "assets/conti/page-21/page-21-cut-02-recoil-effects-square-v2.png",
        "alt": "20페이지 콘티 02",
        "caption": "검 제어 실패. 체중이 쏠리며 오른다리가 허공으로 들림."
      },
      {
        "title": "시각 효과",
        "image": "assets/conti/page-21/page-21-cut-03.png",
        "alt": "20페이지 콘티 03",
        "caption": "묵직한 역경직과 함께 바닥의 붉은 얼음 파편이 비산."
      },
      {
        "title": "기상",
        "image": "assets/conti/page-21/page-21-cut-04.png",
        "alt": "20페이지 콘티 04",
        "caption": "바닥에 박힌 혈검을 지팡이처럼 짚으며 일어섬."
      },
      {
        "title": "복귀",
        "image": "assets/conti/page-21/page-21-cut-05.png",
        "alt": "20페이지 콘티 05",
        "caption": "목깃을 끌어올려 정돈하고 메이드 자세로 복귀."
      }
    ],
    "segments": [
      {
        "length": 20,
        "performance": false,
        "start": 0
      },
      {
        "length": 10,
        "performance": false,
        "start": 20
      },
      {
        "length": 90,
        "performance": true,
        "start": 30
      }
    ],
    "end": 120,
    "events": [
      {
        "frame": 20,
        "label": "20f · 스왑",
        "kind": "swap",
        "description": "20f부터 교대해도 이미 시작한 근거리 일반 공격 1타의 남은 동작과 타격 판정이 이어집니다."
      },
      {
        "frame": 20,
        "label": "20f · 타격",
        "kind": "hit",
        "description": "20f부터 타격 판정이 시작되어 피격 박스에 데미지와 경직을 적용합니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 30,
        "label": "30f · 캔슬",
        "kind": "cancel",
        "description": "30f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 20f | 타격 시작: 20f | 연계 기준: 30f | 액션: 30f | 전체: 120f",
        "최대 반경 3.5m 내 타겟 방향으로 강한 돌진 보정",
        "시전자 전방 깊이(X) 4.5m, 좌우 폭(Y) 1.5m의 직육면체(Box) 형태"
      ]
    ],
    "cuts": [
      0,
      20,
      22,
      26,
      30
    ],
    "poses": [
      "overhead",
      "slam",
      "slam",
      "recover",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "box",
        "depth": 4.5,
        "width": 1.5,
        "frame": 20,
        "swap": 20,
        "cancel": 30
      }
    ],
    "dash": 1.2,
    "lockRadius": 3.5,
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 2
      }
    ]
  },
  "22": {
    "page": 22,
    "title": "근거리 일반 공격 2타: “원심력 대회전”",
    "sections": [
      {
        "title": "회전축",
        "image": "assets/conti/page-22/page-22-cut-01.png",
        "alt": "21페이지 콘티 01",
        "caption": "1타에서 들린 다리를 강하게 차며 몸의 회전축을 생성."
      },
      {
        "title": "대회전 21f 타격",
        "image": "assets/conti/page-22/page-22-cut-02-sword-gathering-v4.png",
        "alt": "21페이지 콘티 02",
        "caption": "원심력을 이용해 팽이처럼 한 바퀴 크게 돌며 수평 베기."
      },
      {
        "title": "시각 효과",
        "image": "assets/conti/page-22/page-22-cut-03.png",
        "alt": "21페이지 콘티 03",
        "caption": "궤적을 따르는 진한 핏빛 모션 블러와 스커트의 물리 펄럭임."
      },
      {
        "title": "관성",
        "image": "assets/conti/page-22/page-22-cut-04.png",
        "alt": "21페이지 콘티 04",
        "caption": "회전의 관성을 이기지 못해 어지러운 듯 짧게 고개를 흔듦."
      },
      {
        "title": "복귀",
        "image": "assets/conti/page-22/page-22-cut-05.png",
        "alt": "21페이지 콘티 05",
        "caption": "회전의 관성을 턴으로 이어 커트시 자세로 마무리."
      }
    ],
    "segments": [
      {
        "length": 21,
        "performance": false,
        "start": 0
      },
      {
        "length": 9,
        "performance": false,
        "start": 21
      },
      {
        "length": 6,
        "performance": false,
        "start": 30
      },
      {
        "length": 90,
        "performance": true,
        "start": 36
      }
    ],
    "end": 126,
    "events": [
      {
        "frame": 21,
        "label": "21f · 스왑",
        "kind": "swap",
        "description": "21f부터 교대해도 이미 시작한 근거리 일반 공격 2타의 남은 동작과 타격 판정이 이어집니다."
      },
      {
        "frame": 21,
        "label": "21f · 타격",
        "kind": "hit",
        "description": "21f부터 타격 판정이 시작되어 피격 박스에 데미지와 경직을 적용합니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 30,
        "label": "30f · 캔슬",
        "kind": "cancel",
        "description": "30f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 21f | 타격 시작: 21f | 연계 기준: 30f | 액션: 36f | 전체: 126f",
        "돌진 보정 없음, 시전자 방향(Heading) 고정 유지",
        "시전자 전방 반경(R) 2.5m의 반구(Hemisphere) 형태"
      ]
    ],
    "cuts": [
      0,
      21,
      23,
      30,
      36
    ],
    "poses": [
      "spinReady",
      "spin",
      "spin",
      "turn",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "fan",
        "radius": 2.5,
        "angle": 180,
        "frame": 21,
        "swap": 21,
        "cancel": 30
      }
    ],
    "move": "heading",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 2
      }
    ]
  },
  "24": {
    "page": 24,
    "title": "근거리 일반 공격 4타: “혈액 채찍 난타”",
    "sections": [
      {
        "title": "채찍 연성",
        "image": "assets/conti/page-24/page-24-cut-01.png",
        "alt": "23페이지 콘티 01",
        "caption": "혈압에 의해 응결된 혈검을 채찍처럼 길고 가늘게 늘림."
      },
      {
        "title": "타격 A 21f 타격 시작",
        "image": "assets/conti/page-24/page-24-cut-02.png",
        "alt": "23페이지 콘티 02",
        "caption": "왼쪽에서 오른쪽으로 빠르게 휘두르며 장밋빛 가시가 비산."
      },
      {
        "title": "타격 B",
        "image": "assets/conti/page-24/page-24-cut-03.png",
        "alt": "23페이지 콘티 03",
        "caption": "다시 우에서 좌로 연속 휘두르며 빠른 엇박자 타격 발생."
      },
      {
        "title": "피 털기",
        "image": "assets/conti/page-24/page-24-cut-04.png",
        "alt": "23페이지 콘티 04",
        "caption": "사무라이의 치부리처럼 손목을 크게 꺾어 피를 털어냄."
      },
      {
        "title": "한계 임박",
        "image": "assets/conti/page-24/page-24-cut-05.png",
        "alt": "23페이지 콘티 05",
        "caption": "영업용 미소를 짓지만 핏대(💢) 표시가 셋으로 늘어남."
      }
    ],
    "segments": [
      {
        "length": 21,
        "performance": false,
        "start": 0
      },
      {
        "length": 9,
        "performance": false,
        "start": 21
      },
      {
        "length": 12,
        "performance": false,
        "start": 30
      },
      {
        "length": 90,
        "performance": true,
        "start": 42
      }
    ],
    "end": 132,
    "events": [
      {
        "frame": 21,
        "label": "21f · 스왑",
        "kind": "swap",
        "description": "21f부터 교대해도 이미 시작한 근거리 일반 공격 4타의 남은 동작과 타격 판정이 이어집니다."
      },
      {
        "frame": 21,
        "label": "21f · 타격",
        "kind": "hit",
        "description": "21f부터 타격A의 판정이 시작되고, 이어지는 타격B가 엇박자 다단 타격을 만듭니다. 각 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 26,
        "label": "26f · 타격",
        "kind": "hit",
        "description": "26f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 30,
        "label": "30f · 캔슬",
        "kind": "cancel",
        "description": "30f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 21f | 타격 시작: 21f | 연계 기준: 30f | 액션: 42f | 전체: 132f",
        "돌진 보정 없음, 록온 타겟의 높이(Z) 동기화 추적",
        "시전자 전방 반경(R) 4m, 중심각 120도의 부채꼴(Cone) 형태"
      ]
    ],
    "cuts": [
      0,
      21,
      26,
      30,
      42
    ],
    "poses": [
      "whipReady",
      "whipRight",
      "whipLeft",
      "recover",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "fan",
        "radius": 4,
        "angle": 120,
        "frame": 21,
        "swap": 21,
        "cancel": 30,
        "ticks": [
          21,
          26
        ]
      }
    ],
    "move": "whip",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 2
      }
    ]
  },
  "26": {
    "page": 26,
    "title": "원거리 일반 공격 1-2타: “가벼운 영업용 서비스”",
    "sections": [
      {
        "title": "오른손 발사 20f 1타 타격",
        "image": "assets/conti/page-26/page-26-cut-01.png",
        "alt": "25페이지 콘티 01",
        "caption": "오른손의 총 모양 손짓으로 혈액구를 압축해 원거리 빔을 발사."
      },
      {
        "title": "공중 왼손 발사 50f 2타 타격",
        "image": "assets/conti/page-26/page-26-cut-02.png",
        "alt": "25페이지 콘티 02",
        "caption": "깡총 뛰어 축을 반 바퀴 돌리고, 왼무릎을 살짝 접은 채 왼손으로 연속 발사."
      },
      {
        "title": "총구 연기 불기",
        "image": "assets/conti/page-26/page-26-cut-03.png",
        "alt": "25페이지 콘티 03",
        "caption": "총 모양의 손을 세워 검지 끝을 입술 앞으로 가져오고 연기를 붊."
      },
      {
        "title": "영업용 윙크",
        "image": "assets/conti/page-26/page-26-cut-04.png",
        "alt": "25페이지 콘티 04",
        "caption": "양발을 모으고 한쪽 뒤꿈치를 들며 윙크. 뒤의 혈액 하트 테두리에서 피가 바닥으로 떨어짐."
      }
    ],
    "segments": [
      {
        "length": 20,
        "performance": false,
        "start": 0
      },
      {
        "length": 10,
        "performance": false,
        "start": 20
      },
      {
        "length": 20,
        "performance": false,
        "start": 30
      },
      {
        "length": 10,
        "performance": false,
        "start": 50
      },
      {
        "length": 5,
        "performance": false,
        "start": 60
      },
      {
        "length": 80,
        "performance": true,
        "start": 65
      }
    ],
    "end": 145,
    "events": [
      {
        "frame": 20,
        "label": "20f · 스왑",
        "kind": "swap",
        "description": "20f부터 교대해도 이미 시작한 원거리 일반 공격 1타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 20,
        "label": "20f · 타격",
        "kind": "hit",
        "description": "20f부터 원거리 일반 공격 1타의 타격 판정이 시작됩니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 30,
        "label": "30f · 캔슬",
        "kind": "cancel",
        "description": "30f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 이 표는 30f에 2타를 시작한 연계 예시입니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      },
      {
        "frame": 50,
        "label": "50f · 스왑",
        "kind": "swap",
        "description": "이 연계 예시의 누적 50f부터 교대해도 이미 시작한 원거리 일반 공격 2타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 50,
        "label": "50f · 타격",
        "kind": "hit",
        "description": "이 연계 예시의 누적 50f부터 원거리 일반 공격 2타의 타격 판정이 시작됩니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 60,
        "label": "60f · 캔슬",
        "kind": "cancel",
        "description": "이 연계 예시의 누적 60f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "연계 예시: 스왑·타격 20f(1타) / 50f(2타), 캔슬 30f / 60f, 전체 145f 미입력: 1타 35f 종료 후 공통 연기(80f)",
        "타겟의 높이(Z) 추적 및 수평 회전(Z축) 보정 유지",
        "투사체 중심 반경(R) 1m의 구(Sphere) 형태"
      ]
    ],
    "cuts": [
      0,
      30,
      60,
      65
    ],
    "poses": [
      "shotRight",
      "shotReady",
      "blow",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "shot",
        "radius": 1,
        "frame": 20,
        "swap": 20,
        "cancel": 30
      },
      {
        "type": "shot",
        "radius": 1,
        "frame": 50,
        "swap": 50,
        "cancel": 60
      }
    ],
    "solo": [
      35,
      80,
      0
    ],
    "move": "shot",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 2
      },
      {
        "label": "상태 복귀",
        "count": 2
      }
    ]
  },
  "27": {
    "page": 27,
    "title": "원거리 일반 공격 3-4타: “혈액 물풍선 투척”",
    "sections": [
      {
        "title": "응집 준비",
        "image": "assets/conti/page-27/page-27-cut-01.png",
        "alt": "26페이지 콘티 01",
        "caption": "오른손에 혈액구를 쥐고, 주변의 혈액을 구체로 끌어 모으며 투척 준비."
      },
      {
        "title": "고속 발사 39f / 87f 타격",
        "image": "assets/conti/page-27/page-27-cut-02.png",
        "alt": "26페이지 콘티 02",
        "caption": "오른손을 스트레이트처럼 내질러 구체를 발사. 큰 붉은 소닉붐이 여러 겹 퍼짐."
      },
      {
        "title": "관성 수습",
        "image": "assets/conti/page-27/page-27-cut-03.png",
        "alt": "26페이지 콘티 03",
        "caption": "허리를 깊게 숙이고 양팔을 축 늘어뜨림. 거친 숨과 아지랑이로 반동을 수습."
      },
      {
        "title": "스커트 정돈",
        "image": "assets/conti/page-27/page-27-cut-04.png",
        "alt": "26페이지 콘티 04",
        "caption": "양손을 좌우로 벌려 치맛자락을 털고 정돈."
      },
      {
        "title": "복장 점검",
        "image": "assets/conti/page-27/page-27-cut-05.png",
        "alt": "26페이지 콘티 05",
        "caption": "헤드드레스를 양손으로 곱게 고정하며 흐트러진 복장을 점검."
      },
      {
        "title": "톤 리셋",
        "image": "assets/conti/page-27/page-27-cut-06.png",
        "alt": "26페이지 콘티 06",
        "caption": "왼손 주먹을 입가에 가볍게 대고 헛기침. 붉은 혈액 비눗방울이 떠오름."
      }
    ],
    "segments": [
      {
        "length": 39,
        "performance": false,
        "start": 0
      },
      {
        "length": 9,
        "performance": false,
        "start": 39
      },
      {
        "length": 39,
        "performance": false,
        "start": 48
      },
      {
        "length": 9,
        "performance": false,
        "start": 87
      },
      {
        "length": 21,
        "performance": false,
        "start": 96
      },
      {
        "length": 96,
        "performance": true,
        "start": 117
      }
    ],
    "end": 213,
    "events": [
      {
        "frame": 39,
        "label": "39f · 스왑",
        "kind": "swap",
        "description": "39f부터 교대해도 이미 시작한 원거리 일반 공격 3타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 39,
        "label": "39f · 타격",
        "kind": "hit",
        "description": "39f부터 원거리 일반 공격 3타의 타격 판정이 시작됩니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 43,
        "label": "43f · 타격",
        "kind": "hit",
        "description": "43f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 48,
        "label": "48f · 캔슬",
        "kind": "cancel",
        "description": "48f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 이 표는 48f에 4타를 시작한 연계 예시입니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      },
      {
        "frame": 87,
        "label": "87f · 스왑",
        "kind": "swap",
        "description": "이 연계 예시의 누적 87f부터 교대해도 이미 시작한 원거리 일반 공격 4타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 87,
        "label": "87f · 타격",
        "kind": "hit",
        "description": "이 연계 예시의 누적 87f부터 원거리 일반 공격 4타의 타격 판정이 시작됩니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 91,
        "label": "91f · 타격",
        "kind": "hit",
        "description": "91f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 96,
        "label": "96f · 캔슬",
        "kind": "cancel",
        "description": "이 연계 예시의 누적 96f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "연계 예시: 스왑·타격 39f(3타) / 87f(4타), 캔슬 48f / 96f, 전체 213f 미입력: 3타 69f 종료 후 공통 연기(96f)",
        "모션 전진에 따른 반경 0.5m 약한 돌진 보정",
        "투사체 중심 반경(R) 2m의 구(Sphere) 형태"
      ]
    ],
    "cuts": [
      0,
      39,
      96,
      101,
      109,
      117
    ],
    "poses": [
      "pitchReady",
      "pitch",
      "recover",
      "curtsy",
      "adjust",
      "blow",
      "idle"
    ],
    "attacks": [
      {
        "type": "shot",
        "radius": 2,
        "frame": 39,
        "swap": 39,
        "cancel": 48,
        "ticks": [
          39,
          43
        ]
      },
      {
        "type": "shot",
        "radius": 2,
        "frame": 87,
        "swap": 87,
        "cancel": 96,
        "ticks": [
          87,
          91
        ]
      }
    ],
    "solo": [
      69,
      96,
      1
    ],
    "move": "pitch",
    "dash": 0.5,
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 2
      },
      {
        "label": "상태 복귀",
        "count": 4
      }
    ]
  },
  "28": {
    "page": 28,
    "title": "원거리 일반 공격 5타: “분노의 혈액 폭탄” (마무리)",
    "sections": [
      {
        "title": "응축",
        "image": "assets/conti/page-28/page-28-cut-01.png",
        "alt": "27페이지 콘티 01",
        "caption": "공중에 떠 양손을 들고 지름 3.5m의 혈액구를 응축. 주변 혈액이 꼬리를 남기며 흘러듦."
      },
      {
        "title": "뒤젖힘",
        "image": "assets/conti/page-28/page-28-cut-02.png",
        "alt": "27페이지 콘티 02",
        "caption": "몸을 뒤로 깊게 젖혀 투척 준비. 혈액구가 여러 방향으로 소용돌이침."
      },
      {
        "title": "투척·착지 66f 직격",
        "image": "assets/conti/page-28/page-28-cut-03.png",
        "alt": "27페이지 콘티 03",
        "caption": "양손으로 구체를 바닥에 내던짐. 밑동이 닿은 구체 주변에 왕관 넘침과 간헐천이 발생."
      },
      {
        "title": "혐오 자각",
        "image": "assets/conti/page-28/page-28-cut-04.png",
        "alt": "27페이지 콘티 04",
        "caption": "피 묻은 왼손을 보고 얼굴을 찌푸림. 오른손은 힘을 빼고 내려둠."
      },
      {
        "title": "표정 수습",
        "image": "assets/conti/page-28/page-28-cut-05.png",
        "alt": "27페이지 콘티 05",
        "caption": "짜증이 남은 채 양손으로 머리를 정돈하며 거친 모습을 수습."
      },
      {
        "title": "데헷페로",
        "image": "assets/conti/page-28/page-28-cut-06.png",
        "alt": "27페이지 콘티 06",
        "caption": "정면을 보며 오른손으로 머리 콩, 윙크와 혀 빼꼼. 왼손은 허리춤에 가볍게 얹음."
      }
    ],
    "segments": [
      {
        "length": 15,
        "performance": false,
        "start": 0
      },
      {
        "length": 51,
        "performance": false,
        "start": 15
      },
      {
        "length": 6,
        "performance": false,
        "start": 66
      },
      {
        "length": 3,
        "performance": false,
        "start": 72
      },
      {
        "length": 90,
        "performance": true,
        "start": 75
      }
    ],
    "end": 165,
    "events": [
      {
        "frame": 15,
        "label": "15f · 스왑",
        "kind": "swap",
        "description": "폭탄 생성 직후인 15f부터 교대해도 66f 직격과 70f 후속 폭발이 이어집니다."
      },
      {
        "frame": 66,
        "label": "66f · 직격",
        "kind": "hit",
        "description": "66f부터 혈액 폭탄의 직격 판정이 시작됩니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 70,
        "label": "70f · 후속 폭발",
        "kind": "hit",
        "description": "70f에 혈액 폭탄의 후속 폭발 판정이 발생합니다.",
        "additional": true
      },
      {
        "frame": 72,
        "label": "72f · 캔슬",
        "kind": "cancel",
        "description": "72f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 15f | 직격: 66f | 후속 폭발: 70f | 연계 기준: 72f | 액션: 75f | 전체: 165f",
        "투척 반동 후방 2m 넉백 및 타겟 높이(Z) 추적 보정",
        "혈액구 지름(D) 3.5m, 폭발 시 반경(R) 4m의 구(Sphere) 형태"
      ]
    ],
    "cuts": [
      0,
      15,
      66,
      72,
      73,
      75
    ],
    "poses": [
      "overhead",
      "arch",
      "slam",
      "lookHand",
      "adjust",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "circle",
        "radius": 4,
        "center": "target",
        "frame": 66,
        "swap": 15,
        "cancel": 72,
        "ticks": [
          66,
          70
        ]
      }
    ],
    "move": "bomb",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 3
      }
    ]
  },
  "30": {
    "page": 30,
    "title": "강화 일반 공격 1-2타: “맹수의 유린”",
    "sections": [
      {
        "title": "강화 1타 발톱 전개 28f 타격 전",
        "image": "assets/conti/page-30/page30-cut01-v-claw-feline-aura-effects-v5.png",
        "alt": "29페이지 콘티 01",
        "caption": "양팔을 높이 들어 발톱을 전개. 핏빛 안개가 캐릭터 위에 겹쳐 거대한 고양이 기운을 이룹니다."
      },
      {
        "title": "1타 · 내려치기 28f 1타 타격",
        "image": "assets/conti/page-30/page30-cut02-claw-swipes-v30.png",
        "alt": "29페이지 콘티 02",
        "caption": "양팔을 다리 사이로 내려치며 안개 발톱이 전방을 할큽니다. 세 줄씩의 궤적이 양쪽 발톱 끝까지 이어집니다."
      },
      {
        "title": "강화 2타 바위 구속 68f 타격 전",
        "image": "assets/conti/page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.png",
        "alt": "29페이지 콘티 03",
        "caption": "2m 물러서며 왼손 소매에서 뻗은 가시 돋친 혈액 줄기로 지면의 큰 바위를 옭아맵니다."
      },
      {
        "title": "2타 · 바위 투척 68f 2타 타격",
        "image": "assets/conti/page-30/page30-cut04-ground-surrounding-effects-v65.png",
        "alt": "29페이지 콘티 04",
        "caption": "전진하며 왼팔을 크게 휘둘러 바위를 우하단 전방으로 던집니다. 혈액 덩굴과 기류가 바위의 진행 방향을 따라갑니다."
      }
    ],
    "segments": [
      {
        "length": 28,
        "performance": false,
        "start": 0
      },
      {
        "length": 8,
        "performance": false,
        "start": 28
      },
      {
        "length": 32,
        "performance": false,
        "start": 36
      },
      {
        "length": 10,
        "performance": false,
        "start": 68
      },
      {
        "length": 9,
        "performance": false,
        "start": 78
      }
    ],
    "end": 87,
    "events": [
      {
        "frame": 28,
        "label": "28f · 스왑",
        "kind": "swap",
        "description": "28f부터 교대해도 이미 시작한 강화 1타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 28,
        "label": "28f · 타격",
        "kind": "hit",
        "description": "28f부터 강화 1타의 타격 판정이 시작됩니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 36,
        "label": "36f · 캔슬",
        "kind": "cancel",
        "description": "28f 타격 시작에서 8f 뒤인 36f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 이 표는 36f에 강화 2타를 시작한 예시입니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      },
      {
        "frame": 68,
        "label": "68f · 스왑",
        "kind": "swap",
        "description": "강화 2타 시작에서 32f 뒤입니다. 이 연계 예시에서는 누적 68f부터 교대해도 강화 2타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 68,
        "label": "68f · 타격",
        "kind": "hit",
        "description": "강화 2타 시작에서 32f 뒤에 타격 판정이 시작됩니다. 이 연계 예시의 누적 시점은 68f입니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 74,
        "label": "74f · 타격",
        "kind": "hit",
        "description": "74f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 78,
        "label": "78f · 캔슬",
        "kind": "cancel",
        "description": "강화 2타 시작에서 42f 뒤부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 이 연계 예시의 누적 기준은 78f입니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "타수",
      "프레임 분포 · 각 타수 시작 기준 / 누적 대응",
      "유도 및 전진 성능",
      "공격 판정 형태"
    ],
    "rows": [
      [
        "강화 1타 연계 시작 0f 기준",
        "스왑·타격: 28f | 캔슬: 36f 미입력 시 1타 종료: 42f",
        "돌진 보정 없음 (제자리 고정 타격)",
        "시전자 전방 좌우 폭(Y) 5m, 깊이(X) 7m의 V자(Cone) 형태 타격"
      ],
      [
        "강화 2타 2타 시작 기준 · 예시에서는 누적 36f",
        "스왑·타격: 32f | 캔슬: 42f | 전체: 51f 36f 연계 예시의 누적 시점: 68f / 78f / 87f",
        "투척 준비 중 2m 후퇴. 투척하며 최대 1m 전진",
        "4m 정육면체 투척 후 주변 반경 3m 폭발"
      ]
    ],
    "cuts": [
      0,
      28,
      36,
      68
    ],
    "poses": [
      "overhead",
      "claw",
      "pitchReady",
      "pitchLeft",
      "idle"
    ],
    "attacks": [
      {
        "type": "v",
        "depth": 7,
        "width": 5,
        "frame": 28,
        "swap": 28,
        "cancel": 36,
        "count": 2
      },
      {
        "type": "boulder",
        "retreat": 2,
        "advance": 1,
        "radius": 3,
        "frame": 68,
        "swap": 68,
        "cancel": 78,
        "ticks": [
          68,
          74
        ]
      }
    ],
    "solo": [
      42,
      0,
      1
    ],
    "move": "boulder",
    "contiGroups": [
      {
        "label": "강화 1타",
        "count": 2
      },
      {
        "label": "강화 2타",
        "count": 2
      }
    ]
  },
  "31": {
    "page": 31,
    "title": "강화 일반 공격 3-4타: “무자비한 섬멸”",
    "sections": [
      {
        "title": "강화 3타 드릴 응축 30f 타격 전",
        "image": "assets/conti/page-31/page31-cut01-spiral-intake-noise-clean-v13.png",
        "alt": "30페이지 콘티 01",
        "caption": "오른팔을 뒤로 뻗고 어깨 위에 회전하는 혈액 원뿔을 응축. 주변 안개가 나선 기류를 타고 전방위에서 빨려듭니다."
      },
      {
        "title": "3타 · 관통 타격 30f 3타 타격",
        "image": "assets/conti/page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.png",
        "alt": "30페이지 콘티 02",
        "caption": "오른손 손바닥을 세워 앞으로 밀며 원뿔을 좌상단에서 우하단으로 발사. 소닉붐과 제트 기류로 관통감을 강조합니다."
      },
      {
        "title": "강화 4타 오만한 처형 73f 타격 전",
        "image": "assets/conti/page-31/page31-cut03-creeping-blood-pool-selected-v4.png",
        "alt": "30페이지 콘티 03",
        "caption": "양팔을 늘어뜨리고 적을 내려다봄. 이글거리는 기운과 발밑 혈액 웅덩이가 전방으로 뻗어갑니다."
      },
      {
        "title": "4타 · 연속 베기 73f 4타 타격",
        "image": "assets/conti/page-31/page31-cut04-thicker-floor-link-v4.png",
        "alt": "30페이지 콘티 04",
        "caption": "캐릭터에서 떨어진 전방에 혈액이 솟아 X자로 연속 베기. 바닥의 두꺼운 혈액 띠가 시전자와 공격 지점을 잇습니다."
      }
    ],
    "segments": [
      {
        "length": 30,
        "performance": false,
        "start": 0
      },
      {
        "length": 10,
        "performance": false,
        "start": 30
      },
      {
        "length": 33,
        "performance": false,
        "start": 40
      },
      {
        "length": 21,
        "performance": false,
        "start": 73
      },
      {
        "length": 9,
        "performance": false,
        "start": 94
      }
    ],
    "end": 103,
    "events": [
      {
        "frame": 30,
        "label": "30f · 스왑",
        "kind": "swap",
        "description": "30f부터 교대해도 이미 시작한 강화 일반 공격 3타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 30,
        "label": "30f · 타격",
        "kind": "hit",
        "description": "30f부터 강화 3타 드릴의 다단 타격 판정이 시작됩니다. 타격은 여러 프레임에 걸쳐 이어질 수 있습니다."
      },
      {
        "frame": 33,
        "label": "33f · 타격",
        "kind": "hit",
        "description": "33f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 36,
        "label": "36f · 타격",
        "kind": "hit",
        "description": "36f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 39,
        "label": "39f · 타격",
        "kind": "hit",
        "description": "39f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 40,
        "label": "40f · 캔슬",
        "kind": "cancel",
        "description": "40f부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 이 표는 40f에 4타를 시작한 연계 예시입니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      },
      {
        "frame": 73,
        "label": "73f · 스왑",
        "kind": "swap",
        "description": "강화 4타 시작에서 33f 뒤입니다. 이 연계 예시에서는 누적 73f부터 교대해도 강화 4타의 남은 동작과 타격이 이어집니다."
      },
      {
        "frame": 73,
        "label": "73f · 타격",
        "kind": "hit",
        "description": "강화 4타 시작에서 33f 뒤에 타격 판정이 시작됩니다. 이 연계 예시의 누적 시점은 73f입니다. 판정은 여러 프레임 지속될 수 있습니다."
      },
      {
        "frame": 83,
        "label": "83f · 타격",
        "kind": "hit",
        "description": "83f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 94,
        "label": "94f · 캔슬",
        "kind": "cancel",
        "description": "강화 4타 시작에서 54f 뒤부터 같은 캐릭터의 후속 공격으로 연계할 수 있습니다. 이 연계 예시의 누적 기준은 94f입니다. 미리 받은 입력이나 이후 연계 가능 구간의 입력에 따라 다음 공격으로 이어집니다. 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "타수",
      "프레임 분포 · 각 타수 시작 기준 / 누적 대응",
      "유도 및 전진 성능",
      "공격 판정 형태"
    ],
    "rows": [
      [
        "강화 3타 연계 시작 0f 기준",
        "스왑·타격: 30f | 캔슬: 40f 미입력 시 3타 종료: 51f",
        "최대 반경 2m 내 타겟 방향으로 돌진 보정",
        "지름(D) 1m, 높이(H) 3m 원뿔(Cone) 형태 투사체 및 타격 판정"
      ],
      [
        "강화 4타 4타 시작 기준 · 예시에서는 누적 40f",
        "스왑·타격: 33f | 캔슬: 54f | 전체: 63f 40f 연계 예시의 누적 시점: 73f / 94f / 103f",
        "전진 성능 없음 (제자리 타격)",
        "캐릭터 전방 6m x 6m x 1.5m 직육면체 타격"
      ]
    ],
    "cuts": [
      0,
      30,
      40,
      73
    ],
    "poses": [
      "drillReady",
      "drill",
      "menace",
      "menace",
      "idle"
    ],
    "attacks": [
      {
        "type": "drill",
        "radius": 0.5,
        "depth": 3,
        "frame": 30,
        "swap": 30,
        "cancel": 40,
        "ticks": [
          30,
          33,
          36,
          39
        ]
      },
      {
        "type": "box",
        "depth": 6,
        "width": 6,
        "height": 1.5,
        "frame": 73,
        "swap": 73,
        "cancel": 94,
        "ticks": [
          73,
          83
        ]
      }
    ],
    "solo": [
      51,
      0,
      1
    ],
    "move": "drill",
    "dash": 0.7,
    "lockRadius": 2,
    "contiGroups": [
      {
        "label": "강화 3타",
        "count": 2
      },
      {
        "label": "강화 4타",
        "count": 2
      }
    ]
  },
  "32": {
    "page": 32,
    "title": "강화 5타: “자본주의 장미 폭발”",
    "sections": [
      {
        "title": "개화 33f 타격 전",
        "image": "assets/conti/page-32/page32-cut01-even-crimson-mist-v5.png",
        "alt": "31페이지 콘티 01",
        "caption": "한쪽 다리에 체중을 싣고 허리에 손을 얹음. 성긴 가시 덤불 위에 장미가 피고, 옅은 안개가 주변에 고르게 퍼집니다."
      },
      {
        "title": "폭발 (타격 발생) 33f 타격",
        "image": "assets/conti/page-32/page32-cut02-light-crimson-mist-v7.png",
        "alt": "31페이지 콘티 02",
        "caption": "장미와 덤불이 파편으로 흩어지며 폭발. >_< 표정으로 양손을 치마 가운데에 눌러 폭풍을 버팁니다."
      },
      {
        "title": "마무리 포즈 폭발 후 · 66f 복귀 전",
        "image": "assets/conti/page-32/page32-cut03-single-blood-rose-selected-v5.png",
        "alt": "31페이지 콘티 03",
        "caption": "발레의 레베랑스를 변형한 우아한 인사로 마무리. 장미 한 송이와 옅은 핏빛 기운으로 귀여운 여운을 남깁니다."
      },
      {
        "title": "시스템 연산. 즉시 복귀 66f 즉시 복귀",
        "image": null,
        "alt": "",
        "caption": " 66프레임 종료와 동시에 무기 거두는 동작 없이 즉시 '피의 안개' 전투 대기 자세로 초기화됨."
      }
    ],
    "segments": [
      {
        "length": 20,
        "performance": false,
        "start": 0
      },
      {
        "length": 13,
        "performance": false,
        "start": 20
      },
      {
        "length": 23,
        "performance": false,
        "start": 33
      },
      {
        "length": 10,
        "performance": false,
        "start": 56
      }
    ],
    "end": 66,
    "events": [
      {
        "frame": 20,
        "label": "20f · 스왑",
        "kind": "swap",
        "description": "20f부터 교대해도 이미 시작한 강화 5타의 남은 동작과 33f부터 시작하는 장미 폭발 타격이 이어집니다."
      },
      {
        "frame": 33,
        "label": "33f · 타격",
        "kind": "hit",
        "description": "33f부터 장미 폭발의 타격 판정이 시작됩니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 56,
        "label": "56f · 캔슬",
        "kind": "cancel",
        "description": "56f부터 현재 동작을 취소하고 후속 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "타수",
      "프레임 분포 (연계 기준)",
      "유도 및 전진 성능",
      "공격 판정 형태"
    ],
    "rows": [
      [
        "강화 5타",
        "스왑: 20f | 타격 시작: 33f | 연계 기준: 56f | 기본 재생·복귀: 66f",
        "돌진 및 호밍 보정 없음 (제자리 완전 고정)",
        "시전자 중심 반경(R) 6m의 돔(Dome)형 반구 광역 타격"
      ]
    ],
    "cuts": [
      0,
      33,
      56,
      66
    ],
    "poses": [
      "menace",
      "brace",
      "curtsy",
      "idle",
      "idle"
    ],
    "attacks": [
      {
        "type": "circle",
        "radius": 6,
        "frame": 33,
        "swap": 20,
        "cancel": 56
      }
    ],
    "move": "fixed",
    "storyLabel": "전개 콘티"
  },
  "33": {
    "page": 33,
    "title": "반주 스킬: “다녀오세요 주인님 ~ ♡”",
    "sections": [
      {
        "title": "목인사",
        "image": "assets/conti/page-33/page33-cut01-diffuse-mist-selected-v5.png",
        "alt": "32페이지 콘티 01",
        "caption": "앞치마 앞에 두 손을 모아 목인사. 가벼운 핏빛 안개가 캐릭터 앞뒤로 흩어집니다."
      },
      {
        "title": "커트시",
        "image": "assets/conti/page-33/page33-cut02-light-mist-selected-v4.png",
        "alt": "32페이지 콘티 02",
        "caption": "양손으로 치맛자락을 들고 커트시. 발밑에서 핏빛 가시 덩굴과 장미가 자라납니다."
      },
      {
        "title": "회전 타격 45f 타격",
        "image": "assets/conti/page-33/page33-cut03-body-overlap-tornado-selected-v8.png",
        "alt": "32페이지 콘티 03",
        "caption": "반시계방향으로 회전하며 덩굴로 주변을 타격. 덩굴과 토네이도 같은 안개가 몸 앞뒤를 가로지릅니다."
      },
      {
        "title": "장미 산란",
        "image": "assets/conti/page-33/page33-cut04-irregular-pool-selected-v5.png",
        "alt": "32페이지 콘티 04",
        "caption": "허리를 숙여 인사하며 회전을 마무리. 덩굴이 꽃잎으로 흩어지고 발밑에는 비정형 혈액 웅덩이가 남습니다."
      },
      {
        "title": "소멸 퇴장 100f 퇴장",
        "image": "assets/conti/page-33/page33-cut05-deep-bow-light-fade-v4.png",
        "alt": "32페이지 콘티 05",
        "caption": "허리와 팔꿈치를 깊게 접어 정중히 인사. 꽃잎 사이로 몸이 옅어지며 100f에 퇴장합니다."
      }
    ],
    "segments": [
      {
        "length": 45,
        "performance": false,
        "start": 0
      },
      {
        "length": 55,
        "performance": true,
        "start": 45
      }
    ],
    "end": 100,
    "events": [
      {
        "frame": 45,
        "label": "45f · 타격",
        "kind": "hit",
        "description": "교대 뒤 자동 재생되는 반주 스킬의 타격 판정이 45f부터 시작됩니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 51,
        "label": "51f · 타격",
        "kind": "hit",
        "description": "51f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      },
      {
        "frame": 57,
        "label": "57f · 타격",
        "kind": "hit",
        "description": "57f · 밸런스 원문 개별 타격 프레임",
        "additional": true
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "타격 발생: 45f | 전체 연출: 100f",
        "호밍 및 전진 없음 (제자리 발동)",
        "시전자 주변 반경 2m, 높이 2m 원기둥 광역 타격"
      ]
    ],
    "cuts": [
      0,
      18,
      45,
      54,
      83
    ],
    "poses": [
      "bow",
      "curtsy",
      "spin",
      "bow",
      "deepBow",
      "idle"
    ],
    "attacks": [
      {
        "type": "circle",
        "radius": 2,
        "height": 2,
        "frame": 45,
        "ticks": [
          45,
          51,
          57
        ]
      }
    ],
    "move": "outro",
    "contiGroups": [
      {
        "label": "전투 전개",
        "count": 3
      },
      {
        "label": "퇴장 전개",
        "count": 2
      }
    ]
  },
  "14": {
    "page": 14,
    "title": "블러드 블링크 · 대기 연기",
    "sections": [
      {
        "title": "A · 서늘한 경멸",
        "image": "assets/conti/page-14/01-contempt-wait.png",
        "alt": "14-A · 서늘한 시선과 오만한 포즈",
        "caption": "“더러운 손으로…” → “…만지지 마.”"
      },
      {
        "title": "B · 겁먹은 메이드",
        "image": "assets/conti/page-14/02-frightened-wait.png",
        "alt": "14-B · 질겁 표정과 몸 떨림",
        "caption": "“꺄아악~!!” → “…무서워요~”"
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 10,
        "performance": false
      },
      {
        "start": 10,
        "length": 20,
        "performance": false
      },
      {
        "start": 30,
        "length": 42,
        "performance": true
      }
    ],
    "events": [
      {
        "frame": 10,
        "label": "10f · 스왑",
        "kind": "swap",
        "description": "무적 적용 · 10f 안개화 VFX와 스왑"
      },
      {
        "frame": 30,
        "label": "30f · 실루엣",
        "kind": "phase",
        "description": "30f 실루엣 등장"
      }
    ],
    "cuts": [
      0,
      0
    ],
    "poses": [
      "contempt",
      "afraid",
      "idle"
    ],
    "attacks": [],
    "move": "blinkWait",
    "end": 72,
    "headers": [
      "대기 분기",
      "선행 연기",
      "대기 종료"
    ],
    "rows": [
      [
        "진입 시 한 번 50:50으로 정한 A/B 상태를 성공 또는 만료까지 유지",
        "0–30f 선행 대사 · 10f 안개화 · 30f 실루엣 등장",
        "30–72f 무적 연기 · 공격 충돌 시 반격 · 72f 만료"
      ]
    ],
    "contiGroups": [
      {
        "label": "A · 50%",
        "count": 1
      },
      {
        "label": "B · 50%",
        "count": 1
      }
    ]
  },
  "16": {
    "page": 16,
    "title": "블러드 블링크 · 대기 만료",
    "sections": [
      {
        "title": "14-A 계승 · 짜증",
        "image": "assets/conti/page-16/01-expiry-frustration.png",
        "alt": "16-A · 반격 실패 뒤 히스테릭 종결",
        "caption": "“아… 왜 안 걸리냐고!” 이후 자세와 무기를 정리합니다."
      },
      {
        "title": "14-B 계승 · 안도",
        "image": "assets/conti/page-16/02-expiry-relief.png",
        "alt": "16-B · 위기 모면 뒤 안도 종결",
        "caption": "“휴… 잘 버텼어요, 주인님!” 이후 자세와 무기를 정리합니다."
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 15,
        "performance": false
      },
      {
        "start": 15,
        "length": 20,
        "performance": false
      },
      {
        "start": 35,
        "length": 35,
        "performance": true
      },
      {
        "start": 70,
        "length": 20,
        "performance": true
      }
    ],
    "events": [
      {
        "frame": 15,
        "label": "15f · 캔슬",
        "kind": "cancel",
        "description": "15f 캔슬 포인트"
      },
      {
        "frame": 35,
        "label": "35f · 음성",
        "kind": "phase",
        "description": "35f 음성 출력"
      },
      {
        "frame": 70,
        "label": "70f · 전환",
        "kind": "phase",
        "description": "70f 모션 전환"
      }
    ],
    "cuts": [
      0,
      0
    ],
    "poses": [
      "frustrated",
      "relieved",
      "idle"
    ],
    "attacks": [],
    "move": "blinkExpiry",
    "end": 90,
    "headers": [
      "시작 조건",
      "재결합",
      "연기·복귀"
    ],
    "rows": [
      [
        "72f 대기 만료 · 14페이지 A/B 상태 계승",
        "15–35f 무기 재결합 · 35f 음성 출력",
        "70f 모션 전환 · 90f 공통 전투 대기"
      ]
    ],
    "contiGroups": [
      {
        "label": "14-A 계승",
        "count": 1
      },
      {
        "label": "14-B 계승",
        "count": 1
      }
    ]
  },
  "29": {
    "page": 29,
    "title": "공명 해방 컷씬: “스페셜 하트 브레이크”",
    "end": 150,
    "attacks": [],
    "move": "liberation",
    "cuts": [
      0,
      40,
      70,
      110
    ],
    "poses": [
      "service",
      "takeProp",
      "turn",
      "roar",
      "idle"
    ],
    "sections": [
      {
        "title": "가짜 애교 0~40f",
        "image": "assets/conti/page-29/page-29-cut-01-wink-heart-v5.png",
        "alt": "28페이지 콘티 01",
        "caption": "정면에서 얼굴과 어깨를 담는 클로즈업"
      },
      {
        "title": "장비 탈환 40~70f",
        "image": "assets/conti/page-29/page-29-cut-02-grab-effects-v2.png",
        "alt": "28페이지 콘티 02",
        "caption": "상반신과 촛대를 함께 담도록 빠르게 줌아웃"
      },
      {
        "title": "우아한 턴 70~110f",
        "image": "assets/conti/page-29/page-29-cut-03-spin-overflow-v6.png",
        "alt": "28페이지 콘티 03",
        "caption": "턴을 따라 우측으로 이동하며 전신과 바닥을 담음"
      },
      {
        "title": "본성 발현 110~150f",
        "image": "assets/conti/page-29/page-29-cut-04-transformation-aura-v2.png",
        "alt": "28페이지 콘티 04",
        "caption": "후면 사선 전신 샷. 아우라를 담고 기본 시점으로 복귀"
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 40
      },
      {
        "start": 40,
        "length": 30
      },
      {
        "start": 70,
        "length": 40
      },
      {
        "start": 110,
        "length": 40
      }
    ],
    "events": [
      {
        "frame": 40,
        "label": "40f · 장비 탈환",
        "kind": "phase",
        "description": "상반신과 촛대를 함께 담도록 빠르게 줌아웃"
      },
      {
        "frame": 70,
        "label": "70f · 우아한 턴",
        "kind": "phase",
        "description": "턴을 따라 우측으로 이동하며 전신과 바닥을 담음"
      },
      {
        "frame": 110,
        "label": "110f · 본성 발현",
        "kind": "phase",
        "description": "후면 사선 전신 샷. 아우라를 담고 기본 시점으로 복귀"
      }
    ],
    "headers": [
      "발동",
      "카메라",
      "상태 전환",
      "사운드 변화"
    ],
    "rows": [
      [
        "컷씬 동안 전투 시간 정지 및 무적. 별도 직접 피해 없음.",
        "정면 클로즈업 → 상반신 줌아웃 → 우측 이동 전신 → 후면 사선 전신",
        "피의 안개로 전환. 150f에 기본 카메라 복귀.",
        "높고 귀여운 애교 음성 → 노이즈가 섞인 거친 포효"
      ]
    ],
    "storyLabel": "전개 콘티"
  },
  "23": {
    "page": 23,
    "title": "근거리 일반 공격 3타: “궤적 끌어올리기”",
    "sections": [
      {
        "title": "끌기",
        "image": "assets/conti/page-23/page-23-cut-01.png",
        "alt": "22페이지 콘티 01",
        "caption": "무거운 칼자루를 양손으로 잡은 채 바닥에 질질 끎."
      },
      {
        "title": "올려베기 27f 타격",
        "image": "assets/conti/page-23/page-23-cut-02.png",
        "alt": "22페이지 콘티 02",
        "caption": "소폭 전진하며 좌하단에서 우상단으로 크게 올려 벰."
      },
      {
        "title": "시각 효과",
        "image": "assets/conti/page-23/page-23-cut-03.png",
        "alt": "22페이지 콘티 03",
        "caption": "마찰음과 함께 붉은 얼음 결정이 튐."
      },
      {
        "title": "어깨 풀기",
        "image": "assets/conti/page-23/page-23-cut-04.png",
        "alt": "22페이지 콘티 04",
        "caption": "반동을 감당하지 못해 무기를 놓치고 오른쪽 어깨를 거칠게 돌려 품."
      },
      {
        "title": "불완전한 위장",
        "image": "assets/conti/page-23/page-23-cut-05.png",
        "alt": "22페이지 콘티 05",
        "caption": "황급히 손을 모으고 눈웃음. 관자놀이에 핏대(💢) 표시."
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 27,
        "performance": false
      },
      {
        "start": 27,
        "length": 9,
        "performance": false
      },
      {
        "start": 36,
        "length": 6,
        "performance": false
      },
      {
        "start": 42,
        "length": 90,
        "performance": true
      }
    ],
    "end": 132,
    "events": [
      {
        "frame": 27,
        "label": "27f · 스왑",
        "kind": "swap",
        "description": "27f부터 교대해도 이미 시작한 근거리 일반 공격 3타의 남은 동작과 타격 판정이 이어집니다."
      },
      {
        "frame": 27,
        "label": "27f · 타격",
        "kind": "hit",
        "description": "27f부터 타격 판정이 시작되어 피격 박스에 데미지와 경직을 적용합니다. 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 36,
        "label": "36f · 캔슬",
        "kind": "cancel",
        "description": "36f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 27f | 타격 시작: 27f | 연계 기준: 36f | 액션: 42f | 전체: 132f",
        "최대 반경 1.5m 내 타겟 방향으로 약한 돌진 보정",
        "타격 궤적을 따라 깊이 3m · 좌우 폭 3m · 높이 2m의 직육면체"
      ]
    ],
    "cuts": [
      0,
      27,
      30,
      42,
      65
    ],
    "poses": [
      "dragSword",
      "risingBlade",
      "risingBlade",
      "shoulder",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "box",
        "depth": 3,
        "width": 3,
        "height": 2,
        "frame": 27,
        "swap": 27,
        "cancel": 36
      }
    ],
    "dash": 0.34,
    "lockRadius": 1.5,
    "move": "rising",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 2
      }
    ]
  },
  "25": {
    "page": 25,
    "title": "근거리 일반 공격 5타: “광기의 3연섬” (마무리)",
    "sections": [
      {
        "title": "혈검 준비",
        "image": "assets/conti/page-25/page-25-cut-01.png",
        "alt": "24페이지 콘티 01",
        "caption": "오른손에 큰 혈검을 들고 짜증을 드러내며 내려찍기를 준비."
      },
      {
        "title": "빠른 2연격",
        "image": "assets/conti/page-25/page-25-cut-02.png",
        "alt": "24페이지 콘티 02",
        "caption": "같은 사분원 궤적을 빠르게 왕복하며 두 번 내려찍음. 잔여 효과는 약하게 유지."
      },
      {
        "title": "강한 막타",
        "image": "assets/conti/page-25/page-25-cut-03.png",
        "alt": "24페이지 콘티 03",
        "caption": "머리 뒤에서 내려오는 큰 호와 함께 강하게 찍음. 주변 혈액이 간헐천처럼 솟구침."
      },
      {
        "title": "혐오 자각",
        "image": "assets/conti/page-25/page-25-cut-04.png",
        "alt": "24페이지 콘티 04",
        "caption": "피 묻은 손을 보고 얼굴을 찌푸림."
      },
      {
        "title": "강제 정돈",
        "image": "assets/conti/page-25/page-25-cut-05.png",
        "alt": "24페이지 콘티 05",
        "caption": "흐트러진 머리를 양손으로 빠르게 빗어 넘겨 정돈."
      },
      {
        "title": "큰 가짜 미소",
        "image": "assets/conti/page-25/page-25-cut-06.png",
        "alt": "24페이지 콘티 06",
        "caption": "동공이 흔들리는 채 입꼬리를 크게 올려 가짜 미소로 복귀."
      }
    ],
    "segments": [
      {
        "start": 0,
        "length": 21,
        "performance": false
      },
      {
        "start": 21,
        "length": 6,
        "performance": false
      },
      {
        "start": 27,
        "length": 33,
        "performance": false
      },
      {
        "start": 60,
        "length": 120,
        "performance": true
      }
    ],
    "end": 180,
    "events": [
      {
        "frame": 21,
        "label": "21f · 스왑",
        "kind": "swap",
        "description": "21f부터 교대해도 남은 3연격과 후속 연기가 이어집니다. 첫 타격은 27f부터 시작됩니다."
      },
      {
        "frame": 27,
        "label": "27f · 타격",
        "kind": "hit",
        "description": "27f부터 첫 타격 판정이 시작되고 세 번의 타격이 이어집니다. 각 판정의 지속시간은 여러 프레임일 수 있습니다."
      },
      {
        "frame": 33,
        "kind": "hit",
        "label": "33f · 타격",
        "description": "33f · 타격",
        "additional": true
      },
      {
        "frame": 51,
        "kind": "hit",
        "label": "51f · 타격",
        "description": "51f · 타격",
        "additional": true
      },
      {
        "frame": 60,
        "label": "60f · 캔슬",
        "kind": "cancel",
        "description": "60f부터 현재 동작을 취소하고 다음 일반 공격이나 스킬로 연계할 수 있습니다. 미리 받은 입력이나 이후 연계 가능 구간에서 받은 입력에 따라 이어집니다. 회피는 프레임과 무관하게 애니메이션을 취소할 수 있습니다."
      }
    ],
    "headers": [
      "프레임 분포",
      "유도 성능",
      "공격 판정"
    ],
    "rows": [
      [
        "스왑: 21f | 타격 시작: 27f | 연계 기준: 60f | 액션: 60f | 전체: 180f",
        "최대 반경 1m 내 타겟 방향으로 돌진 보정",
        "시전자 전방 직육면체. 좌우 폭 3m. 첫 타격 깊이 2m · 두 번째 2m · 마지막 5m."
      ]
    ],
    "cuts": [
      0,
      27,
      51,
      60,
      82,
      110
    ],
    "poses": [
      "heavyReady",
      "heavyDrop",
      "heavyDrop",
      "lookHand",
      "adjust",
      "service",
      "idle"
    ],
    "attacks": [
      {
        "type": "box",
        "depth": 2,
        "width": 3,
        "frame": 27,
        "swap": 21,
        "cancel": 60,
        "ticks": [
          27,
          33,
          51
        ],
        "depths": [
          2,
          2,
          5
        ]
      }
    ],
    "dash": 0.1,
    "lockRadius": 1,
    "move": "triple",
    "contiGroups": [
      {
        "label": "액션 통제",
        "count": 3
      },
      {
        "label": "상태 복귀",
        "count": 3
      }
    ]
  }
};

function distributeRecoveryCuts(cuts,firstRecovery,start,end){
  const count=cuts.length-firstRecovery;
  return cuts.map((frame,i)=>i<firstRecovery?frame:start+Math.floor((i-firstRecovery)*(end-start)/count));
}

// The first recovery cut in each of the source storyboard's two-part groups.
const recoveryCut={18:3,19:3,20:2,21:3,22:3,23:3,24:3,25:3,26:2,27:2,28:3,33:3};
for(const [page,firstRecovery] of Object.entries(recoveryCut)){
  const definition=pages[page];
  const performance=definition.segments.find(segment=>segment.performance);
  // Keep the original action cut on a boundary frame with an authored strike.
  const start=Math.max(performance.start,definition.cuts[firstRecovery-1]+1);
  definition.cuts=distributeRecoveryCuts(definition.cuts,firstRecovery,start,definition.end);
}

const phrase=(frame,kind,label,description=label)=>({frame,kind,label:frame+'f · '+label,description});
const zones=(end,breaks=[],performance)=>[0,...breaks].map((start,i)=>({
  start,length:(breaks[i]??end)-start,performance:performance!==undefined&&start>=performance
}));
const mode=(id,title,end,details)=>({id,title,end,n:0,...details});
const image=(name,title)=>({title,image:'assets/conti/page-15/'+name+'.png',alt:title});

const counterEvents=[phrase(18,'hit','고유 타격'),phrase(24,'cancel','후속 연계'),phrase(39,'phase','고유 동작 종료')];
function followEvents(frame,label,next,end,kind='hit'){
  return [...counterEvents.slice(0,2),{...phrase(frame,kind,label),additional:true},phrase(next,'cancel','다음 연계'),phrase(end,'phase','액션 종료')];
}
pages[15]={
  page:15,title:'블러드 블링크 · 성공 타격과 후속 분기',move:'blinkSuccess',
  sections:[image('03-blink-envelopment','혈액구 포획'),image('04-blink-rupture','압축·파열 18f'),image('01-recovery-cough','헛기침·정돈'),image('02-recovery-smile','영업용 미소'),{...pages[23].sections[1],title:'근거리 회피 반격'},{...pages[27].sections[1],title:'원거리 회피 반격'}],
  contiGroups:[{label:'고유 타격',count:2},{label:'미입력 복귀',count:2},{label:'후속 반격',count:2}],
  cuts:[0,12,39,99,124,125],poses:['charge','charge','blow','service','risingBlade','pitch','idle'],
  attacks:[{type:'target',frame:18,cancel:24}],segments:zones(124,[12,18,24,39,64,99],39),events:counterEvents,
  headers:['프레임','공격 판정','수습 연기'],
  rows:[['성공 기준 18f 고유 타격 · 24f 후속 연계 · 미캔슬 39f 종료','적을 혈액구로 감싸고 압축·파열로 고유 타격 1회.','헛기침 25f → 자세 정돈 35f → 미소 복귀 25f']],
  replays:[
    {...mode('normal','고유 타격 후 복귀',124,{}),n:1,cuts:distributeRecoveryCuts([0,12,39,99],2,39,124)},
    {...mode('melee','24f 이후 근거리 반격',66,{follow:'melee'}),n:1,segments:zones(66,[12,18,24,51,60]),events:followEvents(51,'후속 적중',60,66)},
    {...mode('ranged','24f 이후 원거리 반격',93,{follow:'ranged'}),n:1,segments:zones(93,[12,18,24,63,72]),events:followEvents(63,'후속 발사',72,93,'phase')},
  ],
};
export const portfolioCopy = {
  "8": {
    "cuts": [],
    "groups": [
      {
        "label": "기획 의도",
        "items": [
          {
            "label": "",
            "text": "보스에 따라 모드를 바꿔도 두 모드가 공유하는 운용의 틀은 유지됩니다."
          }
        ]
      }
    ]
  },
  "14": {
    "cuts": [],
    "groups": [
      {
        "label": "기획 의도",
        "items": [
          {
            "label": "",
            "text": "대기 진입 때 정한 감정선을 성공이나 만료까지 이어 갑니다"
          }
        ]
      }
    ]
  },
  "15": {
    "cuts": [],
    "groups": [
      {
        "label": "기획 의도",
        "items": [
          {
            "label": "",
            "text": "현재 모드의 일반공격 3타 모션을 사용해 다음 타격으로 이어 갑니다."
          }
        ]
      }
    ]
  },
  "16": {
    "cuts": [],
    "groups": [
      {
        "label": "기획 의도",
        "items": [
          {
            "label": "",
            "text": "앞에서 정한 감정선을 종결한 뒤 공통 전투 상태로 돌아옵니다"
          }
        ]
      }
    ]
  },
  "18": {
    "cuts": [
      {
        "file": "page-18-cut-01.png",
        "text": "적 캡슐 콜라이더 상단 1m 좌표에 강제 동기화되어 등장."
      },
      {
        "file": "page-18-cut-02.png",
        "text": "적의 머리를 구두로 강하게 밟음."
      },
      {
        "file": "page-18-cut-03.png",
        "text": "핏빛 이펙트가 주변으로 비산."
      },
      {
        "file": "page-18-cut-04.png",
        "text": "뒤로 턴하며 하강 (스커트 펄럭임 처리)."
      },
      {
        "file": "page-18-cut-05.png",
        "text": "영업용 미소로 빠르게 전환하고 유지."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "공중 체공 상태 유지",
            "text": "스킬 종료 시까지 공중 체공 상태 판정을 유지하며 지상으로 강제 착지하지 않습니다."
          },
          {
            "label": "진입 시 자원 획득",
            "text": "타격 적중 시 공명 회로 자원(+1)을 얻어, 진입부터 자원을 채우도록 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "타격과 미소의 대비",
            "text": "머리를 밟는 타격 뒤 턴과 영업용 미소를 연결해 본성과 메이드 가면을 대비했습니다."
          },
          {
            "label": "미소로 알리는 조작 상태",
            "text": "턴 뒤 유지하는 미소로 다음 조작이 가능한 상태를 알립니다."
          }
        ]
      }
    ]
  },
  "19": {
    "cuts": [
      {
        "file": "page-19-cut-01.png",
        "text": "양손을 모아 큰 하트 모양 형성."
      },
      {
        "file": "page-19-cut-02.png",
        "text": "하트 중앙에 고압 혈액 구체 생성."
      },
      {
        "file": "page-19-cut-03.png",
        "text": "오므라이스에 케첩을 뿌리듯 하트 궤적으로 혈액 빔 분사."
      },
      {
        "file": "page-19-cut-04.png",
        "text": "분사 반동을 수용하며 윙크 후 기본 자세 복귀."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "실패 후 재시도 여유",
            "text": "쿨타임 8초로, 첫 공격이 빗나가도 14초 반주 버프 안에 한 번 더 사용할 기회를 남겼습니다."
          },
          {
            "label": "직선 관통 판정",
            "text": "직선 판정으로 일렬의 여러 적을 관통하도록 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "메이드 영업 연출",
            "text": "하트를 만드는 선동작과 윙크에 “맛있어져라~♡” 음성을 붙였습니다."
          },
          {
            "label": "손짓과 혈액 빔의 대비",
            "text": "하트와 윙크를 검붉은 혈액 빔과 대비시켜 메이드 가면과 공격의 거친 모습을 함께 보여줍니다."
          }
        ]
      }
    ]
  },
  "20": {
    "cuts": [
      {
        "file": "page-20-cut-01.png",
        "text": "손하트를 만들며 영업용 미소를 거두고 경멸하는 표정으로 전환."
      },
      {
        "file": "page-20-cut-02.png",
        "text": "손하트 사이로 체외의 혈액을 끌어모아 핏빛 하트로 압축."
      },
      {
        "file": "page-20-cut-03.png",
        "text": "결합된 무기와 함께 변경된 태세의 대기 모션으로 전환."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "타격 후 공격 연계",
            "text": "공격 판정 전에 모션을 취소해 타격이 사라지지 않도록, 공격 연계 시점을 타격 시작 이후에 두었습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "교대 후 표정 연출",
            "text": "경멸하는 표정과 손하트 연출을 오프필드 잔상에도 남겨, 교대 뒤에도 캐릭터의 태도를 보여줍니다."
          }
        ]
      }
    ]
  },
  "21": {
    "cuts": [
      {
        "file": "page-21-cut-01-bloodsword-forming-square-v1.png",
        "text": "머리 위 양손에 핏빛 기운을 모아 혈검을 형성함."
      },
      {
        "file": "page-21-cut-02-recoil-effects-square-v2.png",
        "text": "검 제어 실패. 체중이 쏠리며 오른다리가 허공으로 들림."
      },
      {
        "file": "page-21-cut-03.png",
        "text": "묵직한 역경직과 함께 바닥의 붉은 얼음 파편이 비산."
      },
      {
        "file": "page-21-cut-04.png",
        "text": "바닥에 박힌 혈검을 지팡이처럼 짚으며 일어섬."
      },
      {
        "file": "page-21-cut-05.png",
        "text": "목깃을 끌어올려 정돈하고 메이드 자세로 복귀."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "거리를 좁히는 진입",
            "text": "적을 향해 전진하도록 하여 근거리 공격을 시작하기 쉽게 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "무기 반동에 드러나는 본성",
            "text": "무기의 반동을 제어하지 못하고 넘어지는 모습으로, 정돈된 메이드 가면 뒤의 거친 태도를 보여줍니다."
          },
          {
            "label": "메이드 자세로 복귀",
            "text": "검을 짚고 일어나 목깃을 정돈합니다. 공격을 멈춘 뒤의 시간을 가면으로 돌아가는 연기에 사용했습니다."
          }
        ]
      }
    ]
  },
  "22": {
    "cuts": [
      {
        "file": "page-22-cut-01.png",
        "text": "1타에서 들린 다리를 강하게 차며 몸의 회전축을 생성."
      },
      {
        "file": "page-22-cut-02-sword-gathering-v4.png",
        "text": "원심력을 이용해 팽이처럼 한 바퀴 크게 돌며 수평 베기."
      },
      {
        "file": "page-22-cut-03.png",
        "text": "궤적을 따르는 진한 핏빛 모션 블러와 스커트의 물리 펄럭임."
      },
      {
        "file": "page-22-cut-04.png",
        "text": "회전의 관성을 이기지 못해 어지러운 듯 짧게 고개를 흔듦."
      },
      {
        "file": "page-22-cut-05.png",
        "text": "회전의 관성을 턴으로 이어 커트시 자세로 마무리."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "넓은 전방 타격",
            "text": "주변의 여러 적을 공격하도록 했습니다."
          },
          {
            "label": "교대로 넘기는 후속 모션",
            "text": "넓은 타격 뒤 느린 복귀는 교대로 넘기고 우아한 턴으로 마무리합니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "비틀거림에서 커트시로",
            "text": "회전 뒤 잠시 비틀거리다가 관성을 턴과 커트시 자세로 이어, 메이드 가면으로 돌아갑니다."
          },
          {
            "label": "거친 본성과 메이드 가면",
            "text": "회전의 반동을 감당하지 못하는 모습과 이를 정돈된 인사로 수습하는 모습을 대비했습니다."
          }
        ]
      }
    ]
  },
  "23": {
    "cuts": [
      {
        "file": "page-23-cut-01.png",
        "text": "무거운 칼자루를 양손으로 잡은 채 바닥에 질질 끎."
      },
      {
        "file": "page-23-cut-02.png",
        "text": "소폭 전진하며 좌하단에서 우상단으로 크게 올려 벰."
      },
      {
        "file": "page-23-cut-03.png",
        "text": "마찰음과 함께 붉은 얼음 결정이 튐."
      },
      {
        "file": "page-23-cut-04.png",
        "text": "반동을 감당하지 못해 무기를 놓치고 오른쪽 어깨를 거칠게 돌려 품."
      },
      {
        "file": "page-23-cut-05.png",
        "text": "황급히 손을 모으고 눈웃음. 관자놀이에 핏대(💢) 표시."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "무기 궤적보다 넓은 판정",
            "text": "약한 전진 보정과 함께 무기 모델보다 넓은 판정을 두어, 보이는 궤적과 명중 판정의 간극을 줄이고자 했습니다."
          },
          {
            "label": "상단까지 닿는 판정",
            "text": "올려베기 판정으로 공중에 뜬 적도 공격할 수 있게 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "반동 뒤 드러나는 본성",
            "text": "무기의 반동을 감당하지 못해 놓친 뒤 어깨를 거칠게 풀며, 억눌린 본성이 드러나는 모습을 연출합니다."
          },
          {
            "label": "미소에 남는 짜증",
            "text": "영업용 미소로 돌아가지만 관자놀이의 핏대(💢)를 남겨, 감정을 다 감추지 못한 모습을 보여줍니다."
          }
        ]
      }
    ]
  },
  "24": {
    "cuts": [
      {
        "file": "page-24-cut-01.png",
        "text": "혈압에 의해 응결된 혈검을 채찍처럼 길고 가늘게 늘림."
      },
      {
        "file": "page-24-cut-02.png",
        "text": "왼쪽에서 오른쪽으로 빠르게 휘두르며 장밋빛 가시가 비산."
      },
      {
        "file": "page-24-cut-03.png",
        "text": "다시 우에서 좌로 연속 휘두르며 빠른 엇박자 타격 발생."
      },
      {
        "file": "page-24-cut-04.png",
        "text": "사무라이의 치부리처럼 손목을 크게 꺾어 피를 털어냄."
      },
      {
        "file": "page-24-cut-05.png",
        "text": "영업용 미소를 짓지만 핏대(💢) 표시가 셋으로 늘어남."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "엇박자 다단 타격",
            "text": "앞선 무거운 공격 사이에 빠른 다단 타격을 엇박자로 넣어 공격 리듬을 달리했습니다."
          },
          {
            "label": "적 고도 추적",
            "text": "공중의 적을 공격할 때 시점을 올리는 부담을 줄이고자 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "피를 털며 가면 유지",
            "text": "치부리처럼 피를 털어내는 동작을 크게 연기해, 공격 뒤에도 메이드 가면을 유지하려는 태도를 보여줍니다."
          },
          {
            "label": "5타로 이어지는 짜증",
            "text": "미소 뒤의 핏대(💢) 표시를 셋으로 늘려, 5타에서 가면이 무너질 것을 예고했습니다."
          }
        ]
      }
    ]
  },
  "25": {
    "cuts": [
      {
        "file": "page-25-cut-01.png",
        "text": "오른손에 큰 혈검을 들고 짜증을 드러내며 내려찍기를 준비."
      },
      {
        "file": "page-25-cut-02.png",
        "text": "같은 사분원 궤적을 빠르게 왕복하며 두 번 내려찍음. 잔여 효과는 약하게 유지."
      },
      {
        "file": "page-25-cut-03.png",
        "text": "머리 뒤에서 내려오는 큰 호와 함께 강하게 찍음. 주변 혈액이 간헐천처럼 솟구침."
      },
      {
        "file": "page-25-cut-04.png",
        "text": "피 묻은 손을 보고 얼굴을 찌푸림."
      },
      {
        "file": "page-25-cut-05.png",
        "text": "흐트러진 머리를 양손으로 빠르게 빗어 넘겨 정돈."
      },
      {
        "file": "page-25-cut-06.png",
        "text": "동공이 흔들리는 채 입꼬리를 크게 올려 가짜 미소로 복귀."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "확장되는 마무리 판정",
            "text": "세 번의 타격에 따라 판정의 깊이를 넓혀, 마지막 공격이 닿는 범위를 확보했습니다."
          },
          {
            "label": "타격 전 교대",
            "text": "교대 뒤에 남은 타격을 다음 캐릭터의 공격과 이어 쓸 수 있습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "본성에서 가면으로 복귀",
            "text": "가짜 미소가 무너지는 공격(1~3) 뒤, 손을 보고 얼굴을 찌푸리고 머리를 정돈한 다음 다시 미소 짓는 연기(4~6)를 잇습니다."
          },
          {
            "label": "교대 뒤에도 연기 유지",
            "text": "다음 캐릭터를 조작하는 동안에도 아코의 표정 변화를 볼 수 있게 했습니다."
          }
        ]
      }
    ]
  },
  "26": {
    "cuts": [
      {
        "file": "page-26-cut-01.png",
        "text": "오른손의 총 모양 손짓으로 혈액구를 압축해 원거리 빔을 발사."
      },
      {
        "file": "page-26-cut-02.png",
        "text": "깡총 뛰어 축을 반 바퀴 돌리고, 왼무릎을 살짝 접은 채 왼손으로 연속 발사."
      },
      {
        "file": "page-26-cut-03.png",
        "text": "총 모양의 손을 세워 검지 끝을 입술 앞으로 가져오고 연기를 붊."
      },
      {
        "file": "page-26-cut-04.png",
        "text": "양발을 모으고 한쪽 뒤꿈치를 들며 윙크. 뒤의 혈액 하트 테두리에서 피가 바닥으로 떨어짐."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "역경직 없는 원거리 견제",
            "text": "구체를 발사하는 투사체 공격에는 역경직을 두지 않아, 공중에 뜬 적을 원거리에서 견제하도록 했습니다."
          },
          {
            "label": "다음 공격으로 연계",
            "text": "원거리 공격은 빠르게 이어 쓸 수 있게 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "손짓과 손끝 불기",
            "text": "가볍게 가리키는 손짓으로 공격한 뒤, 총구 연기를 불듯 손끝을 부는 동작으로 메이드 연기를 이어갑니다."
          },
          {
            "label": "공통 윙크로 복귀",
            "text": "1타만 사용하거나 2타까지 사용한 뒤 모두 같은 윙크와 미소 연출로 복귀하도록 했습니다."
          }
        ]
      }
    ]
  },
  "27": {
    "cuts": [
      {
        "file": "page-27-cut-01.png",
        "text": "오른손에 혈액구를 쥐고, 주변의 혈액을 구체로 끌어 모으며 투척 준비."
      },
      {
        "file": "page-27-cut-02.png",
        "text": "오른손을 스트레이트처럼 내질러 구체를 발사. 큰 붉은 소닉붐이 여러 겹 퍼짐."
      },
      {
        "file": "page-27-cut-03.png",
        "text": "허리를 깊게 숙이고 양팔을 축 늘어뜨림. 거친 숨과 아지랑이로 반동을 수습."
      },
      {
        "file": "page-27-cut-04.png",
        "text": "양손을 좌우로 벌려 치맛자락을 털고 정돈."
      },
      {
        "file": "page-27-cut-05.png",
        "text": "헤드드레스를 양손으로 곱게 고정하며 흐트러진 복장을 점검."
      },
      {
        "file": "page-27-cut-06.png",
        "text": "왼손 주먹을 입가에 가볍게 대고 헛기침. 붉은 혈액 비눗방울이 떠오름."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "투척하며 거리 좁히기",
            "text": "투척마다 약하게 전진하도록 하여, 필요할 때 근거리 태세로 바꾸기 위한 거리를 좁히도록 했습니다."
          },
          {
            "label": "구형 판정과 고도 추적",
            "text": "구형 투사체가 적의 높이를 따라가도록 했습니다. 움직이거나 공중에 있는 적을 겨냥하는 부담을 줄이고자 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "완벽주의를 드러내는 정돈",
            "text": "투척 반동을 지탱한 뒤 스커트·헤드드레스를 정돈하고 헛기침으로 목소리를 바꾸는 모습을 담았습니다."
          },
          {
            "label": "교대 뒤에도 정돈 연출",
            "text": "다른 캐릭터를 조작하는 동안에도 아코의 정돈 연출이 이어집니다."
          }
        ]
      }
    ]
  },
  "28": {
    "cuts": [
      {
        "file": "page-28-cut-01.png",
        "text": "공중에 떠 양손을 들고 지름 3.5m의 혈액구를 응축. 주변 혈액이 꼬리를 남기며 흘러듦."
      },
      {
        "file": "page-28-cut-02.png",
        "text": "몸을 뒤로 깊게 젖혀 투척 준비. 혈액구가 여러 방향으로 소용돌이침."
      },
      {
        "file": "page-28-cut-03.png",
        "text": "양손으로 구체를 바닥에 내던짐. 밑동이 닿은 구체 주변에 왕관 넘침과 간헐천이 발생."
      },
      {
        "file": "page-28-cut-04.png",
        "text": "피 묻은 왼손을 보고 얼굴을 찌푸림. 오른손은 힘을 빼고 내려둠."
      },
      {
        "file": "page-28-cut-05.png",
        "text": "짜증이 남은 채 양손으로 머리를 정돈하며 거친 모습을 수습."
      },
      {
        "file": "page-28-cut-06.png",
        "text": "정면을 보며 오른손으로 머리 콩, 윙크와 혀 빼꼼. 왼손은 허리춤에 가볍게 얹음."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "투척 반동으로 거리 확보",
            "text": "구체를 던진 뒤의 반동으로 적과 거리를 벌리도록 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "가면이 무너지는 투척",
            "text": "4타까지의 영업용 미소를 거두고 구체를 거칠게 내던져, 억눌린 본성이 드러나는 모습을 보여줍니다."
          },
          {
            "label": "미소와 혀 내밀기로 수습",
            "text": "피 묻은 손을 보고 거친 행동을 자각한 뒤 머리를 정돈하고, 윙크와 혀를 내미는 자세로 가면을 회복합니다."
          }
        ]
      }
    ]
  },
  "29": {
    "cuts": [
      {
        "file": "page-29-cut-01-wink-heart-v5.png",
        "text": ""
      },
      {
        "file": "page-29-cut-02-grab-effects-v2.png",
        "text": ""
      },
      {
        "file": "page-29-cut-03-spin-overflow-v6.png",
        "text": ""
      },
      {
        "file": "page-29-cut-04-transformation-aura-v2.png",
        "text": ""
      }
    ],
    "groups": [
      {
        "label": "조건",
        "items": [
          {
            "label": "",
            "text": "조건 컷씬 동안 시간을 정지하고, 전용 카메라가 시점을 제어함."
          }
        ]
      }
    ]
  },
  "30": {
    "cuts": [
      {
        "file": "page30-cut01-v-claw-feline-aura-effects-v5.png",
        "text": "양팔을 높이 들어 발톱을 전개. 핏빛 안개가 캐릭터 위에 겹쳐 거대한 고양이 기운을 이룹니다."
      },
      {
        "file": "page30-cut02-claw-swipes-v30.png",
        "text": "양팔을 다리 사이로 내려치며 안개 발톱이 전방을 할큽니다. 세 줄씩의 궤적이 양쪽 발톱 끝까지 이어집니다."
      },
      {
        "file": "page30-cut03-sleeve-thorn-vines-binding-boulder-v19.png",
        "text": "2m 물러서며 왼손 소매에서 뻗은 가시 돋친 혈액 줄기로 지면의 큰 바위를 옭아맵니다."
      },
      {
        "file": "page30-cut04-ground-surrounding-effects-v65.png",
        "text": "전진하며 왼팔을 크게 휘둘러 바위를 우하단 전방으로 던집니다. 혈액 덩굴과 기류가 바위의 진행 방향을 따라갑니다."
      }
    ],
    "groups": [
      {
        "label": "조건",
        "items": [
          {
            "label": "",
            "text": "연계 예시 1타의 연계 기준인 36f에 2타를 시작한 시간축입니다. 미입력 시 1타는 42f에 종료합니다. 두 타수는 별도 매력 연기를 생략하고 액션 구간으로 구성했습니다."
          }
        ]
      }
    ]
  },
  "31": {
    "cuts": [
      {
        "file": "page31-cut01-spiral-intake-noise-clean-v13.png",
        "text": "오른팔을 뒤로 뻗고 어깨 위에 회전하는 혈액 원뿔을 응축. 주변 안개가 나선 기류를 타고 전방위에서 빨려듭니다."
      },
      {
        "file": "page31-cut02-character-crimson-mist-under-existing-attack-v9.png",
        "text": "오른손 손바닥을 세워 앞으로 밀며 원뿔을 좌상단에서 우하단으로 발사. 소닉붐과 제트 기류로 관통감을 강조합니다."
      },
      {
        "file": "page31-cut03-creeping-blood-pool-selected-v4.png",
        "text": "양팔을 늘어뜨리고 적을 내려다봄. 이글거리는 기운과 발밑 혈액 웅덩이가 전방으로 뻗어갑니다."
      },
      {
        "file": "page31-cut04-thicker-floor-link-v4.png",
        "text": "캐릭터에서 떨어진 전방에 혈액이 솟아 X자로 연속 베기. 바닥의 두꺼운 혈액 띠가 시전자와 공격 지점을 잇습니다."
      }
    ],
    "groups": [
      {
        "label": "조건",
        "items": [
          {
            "label": "",
            "text": "연계 예시 3타의 연계 기준인 40f에 4타를 시작한 시간축입니다. 미입력 시 3타는 51f에 종료합니다. 두 타수는 별도 매력 연기를 생략하고 액션 구간으로 구성했습니다."
          }
        ]
      }
    ]
  },
  "32": {
    "cuts": [
      {
        "file": "page32-cut01-even-crimson-mist-v5.png",
        "text": "한쪽 다리에 체중을 싣고 허리에 손을 얹음. 성긴 가시 덤불 위에 장미가 피고, 옅은 안개가 주변에 고르게 퍼집니다."
      },
      {
        "file": "page32-cut02-light-crimson-mist-v7.png",
        "text": "장미와 덤불이 파편으로 흩어지며 폭발. >_< 표정으로 양손을 치마 가운데에 눌러 폭풍을 버팁니다."
      },
      {
        "file": "page32-cut03-single-blood-rose-selected-v5.png",
        "text": "발레의 레베랑스를 변형한 우아한 인사로 마무리. 장미 한 송이와 옅은 핏빛 기운으로 귀여운 여운을 남깁니다."
      },
      {
        "file": "",
        "text": ""
      }
    ],
    "groups": [
      {
        "label": "조건",
        "items": [
          {
            "label": "",
            "text": "조건 ※ 강화 5타: 마무리 포즈는 66f 액션 구간에 포함하며, 종료 후 별도 연기·납도 구간 없이 전투 대기로 복귀합니다."
          }
        ]
      }
    ]
  },
  "33": {
    "cuts": [
      {
        "file": "page33-cut01-diffuse-mist-selected-v5.png",
        "text": "앞치마 앞에 두 손을 모아 목인사. 가벼운 핏빛 안개가 캐릭터 앞뒤로 흩어집니다."
      },
      {
        "file": "page33-cut02-light-mist-selected-v4.png",
        "text": "양손으로 치맛자락을 들고 커트시. 발밑에서 핏빛 가시 덩굴과 장미가 자라납니다."
      },
      {
        "file": "page33-cut03-body-overlap-tornado-selected-v8.png",
        "text": "반시계방향으로 회전하며 덩굴로 주변을 타격. 덩굴과 토네이도 같은 안개가 몸 앞뒤를 가로지릅니다."
      },
      {
        "file": "page33-cut04-irregular-pool-selected-v5.png",
        "text": "허리를 숙여 인사하며 회전을 마무리. 덩굴이 꽃잎으로 흩어지고 발밑에는 비정형 혈액 웅덩이가 남습니다."
      },
      {
        "file": "page33-cut05-deep-bow-light-fade-v4.png",
        "text": "허리와 팔꿈치를 깊게 접어 정중히 인사. 꽃잎 사이로 몸이 옅어지며 100f에 퇴장합니다."
      }
    ],
    "groups": [
      {
        "label": "전투 기획",
        "items": [
          {
            "label": "교대 후 타격 재생",
            "text": "시전자가 오프필드로 전환돼도 타격 큐를 유지하도록 했습니다."
          },
          {
            "label": "후속 캐릭터 진입 보조",
            "text": "다음 캐릭터가 진입할 때 주변 적을 견제하도록 했습니다."
          }
        ]
      },
      {
        "label": "캐릭터 기획",
        "items": [
          {
            "label": "인사와 가시 덩굴의 대비",
            "text": "정중한 커트시와 바닥에서 자라는 거친 가시 덩굴을 함께 보여주어 두 페르소나를 대비합니다."
          },
          {
            "label": "꽃잎으로 이어지는 퇴장",
            "text": "꽃잎을 넓게 휘몰아치게 한 뒤 그 너머로 실루엣을 투명하게 해, 캐릭터가 퇴장하는 과정을 보여줍니다."
          }
        ]
      }
    ]
  }
};
