// src/bindings/documents.mjs
var definitions = {
  "about.html": {
    "id": "profile",
    "number": "0",
    "name": "자기 PR",
    "contents": "v13-contents",
    "paper": "v13-contents",
    "pdf": "about.pdf",
    "last": "v13-direction",
    "selector": "main.v13-main > .page",
    "markers": [
      "main.v13-main > #v13-cover",
      "main.v13-main > #v13-direction"
    ],
    "interactive": "[data-origin-image]",
    "actionLabel": "문서 목차",
    "style": "/common/reader.css"
  },
  "project-kizaki-ako.html": {
    "id": "ako",
    "number": "1",
    "name": "캐릭터 제안서",
    "contents": "slide-toc",
    "paper": "slide-toc",
    "pdf": "project-kizaki-ako.pdf",
    "last": "slide-end",
    "selector": "body > .slide[id]",
    "markers": [
      "body > #slide-cover.slide",
      "body > #slide-end.slide"
    ],
    "pages": [
      {
        "id": "ako.slide-cover",
        "anchor": "slide-cover"
      },
      {
        "id": "ako.slide-overview",
        "anchor": "slide-overview"
      },
      {
        "id": "ako.slide-toc",
        "anchor": "slide-toc"
      },
      {
        "id": "ako.cover-part-1",
        "anchor": "cover-part-1"
      },
      {
        "id": "ako.slide-01",
        "anchor": "slide-01"
      },
      {
        "id": "ako.slide-03",
        "anchor": "slide-03"
      },
      {
        "id": "ako.slide-04",
        "anchor": "slide-04"
      },
      {
        "id": "ako.slide-05",
        "anchor": "slide-05"
      },
      {
        "id": "ako.slide-06",
        "anchor": "slide-06"
      },
      {
        "id": "ako.cover-part-2",
        "anchor": "cover-part-2"
      },
      {
        "id": "ako.slide-p2-a",
        "anchor": "slide-p2-a"
      },
      {
        "id": "ako.slide-p2-b",
        "anchor": "slide-p2-b"
      },
      {
        "id": "ako.cycle",
        "anchor": "slide-p2-c",
        "live": 8
      },
      {
        "id": "ako.slide-p2-d",
        "anchor": "slide-p2-d"
      },
      {
        "id": "ako.cover-part-3",
        "anchor": "cover-part-3"
      },
      {
        "id": "ako.slide-09",
        "anchor": "slide-09"
      },
      {
        "id": "ako.slide-10",
        "anchor": "slide-10"
      },
      {
        "id": "ako.blink.practice",
        "anchor": "slide-blink-practice"
      },
      {
        "id": "ako.slide-11",
        "anchor": "slide-11"
      },
      {
        "id": "ako.slide-12",
        "anchor": "slide-12"
      },
      {
        "id": "ako.slide-13",
        "anchor": "slide-13",
        "live": 14
      },
      {
        "id": "ako.slide-14",
        "anchor": "slide-14",
        "live": 15
      },
      {
        "id": "ako.slide-15",
        "anchor": "slide-15",
        "live": 16
      },
      {
        "id": "ako.cover-part-4",
        "anchor": "cover-part-4"
      },
      {
        "id": "ako.combat.practice",
        "anchor": "slide-combat-practice"
      },
      {
        "id": "ako.slide-17",
        "anchor": "slide-17",
        "live": 18
      },
      {
        "id": "ako.slide-18",
        "anchor": "slide-18",
        "live": 19
      },
      {
        "id": "ako.slide-19",
        "anchor": "slide-19",
        "live": 20
      },
      {
        "id": "ako.melee.1",
        "anchor": "slide-20",
        "live": 21
      },
      {
        "id": "ako.slide-21",
        "anchor": "slide-21",
        "live": 22
      },
      {
        "id": "ako.slide-22",
        "anchor": "slide-22",
        "live": 23
      },
      {
        "id": "ako.slide-23",
        "anchor": "slide-23",
        "live": 24
      },
      {
        "id": "ako.slide-24",
        "anchor": "slide-24",
        "live": 25
      },
      {
        "id": "ako.slide-25",
        "anchor": "slide-25",
        "live": 26
      },
      {
        "id": "ako.slide-26",
        "anchor": "slide-26",
        "live": 27
      },
      {
        "id": "ako.ranged.5",
        "anchor": "slide-27",
        "live": 28
      },
      {
        "id": "ako.slide-28",
        "anchor": "slide-28",
        "live": 29
      },
      {
        "id": "ako.slide-29",
        "anchor": "slide-29",
        "live": 30
      },
      {
        "id": "ako.slide-30",
        "anchor": "slide-30",
        "live": 31
      },
      {
        "id": "ako.slide-31",
        "anchor": "slide-31",
        "live": 32
      },
      {
        "id": "ako.slide-32",
        "anchor": "slide-32",
        "live": 33
      },
      {
        "id": "ako.slide-end",
        "anchor": "slide-end"
      }
    ],
    "practiceLinks": [
      14,
      15,
      16
    ],
    "interactive": '#slide-blink-practice [data-input],#slide-combat-practice button,#lab-dialog,[data-ako-ref="playerScrub"]',
    "actionLabel": "문서 목차",
    "style": "/common/reader.css"
  },
  "kizaki-ako-balance.html": {
    "id": "balance",
    "number": "3",
    "name": "아코 전투 밸런스 설계",
    "contents": "contents",
    "paper": "contents",
    "pdf": "kizaki-ako-balance.pdf",
    "last": "appendix",
    "selector": "#document .bs-page",
    "markers": [
      "#document #opening.bs-page",
      "#document #appendix.bs-page"
    ],
    "nativeControls": true,
    "interactive": ".viewer-toolbar,[data-image]",
    "actionLabel": "문서 목차",
    "style": "/common/reader.css"
  },
  "wuthering-waves-control-analysis.html": {
    "id": "control",
    "number": "4",
    "name": "전투 조작 분석",
    "contents": "contents",
    "paper": "contents",
    "pdf": "wuthering-waves-control-analysis.pdf",
    "last": "end",
    "selector": ".v106-page-wrap .v106-page",
    "markers": [
      "#cover.v106-page-wrap > .v106-page",
      "#end.v106-page-wrap > .v106-page"
    ],
    "surface": "main.v106-main",
    "interactive": "#comparison-simulator,.v106-zoom",
    "printWidth": 1920,
    "actionLabel": "문서 목차",
    "style": "/common/reader.css"
  },
  "study-character-making.html": {
    "id": "study",
    "number": "",
    "name": "부록 · 캐릭터 메이킹 스터디",
    "contents": "opening",
    "paper": null,
    "pdf": "study-character-making.pdf",
    "last": "person-summary",
    "selector": ".ap-document > .ap-page",
    "markers": [
      ".ap-document > #opening.ap-page",
      ".ap-document > #person-summary.ap-page"
    ],
    "surface": "main.ap-document",
    "interactive": ".ap-image-link",
    "printWidth": 1920,
    "actionLabel": "문서 처음",
    "style": "/common/reader.css"
  }
};

// src/shared/reader/registry.mjs
var documents = Object.freeze(Object.fromEntries(
  Object.entries(definitions).map(([path, meta]) => [path, Object.freeze({ ...meta, markers: Object.freeze(meta.markers) })])
));
