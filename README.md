# 유통점 입점 진행현황 대시보드

정적 웹사이트(Static Website) 형태로 구성된 유통점 입점 진행현황 대시보드입니다.
서버 없이 브라우저 상에서 동작하며, `fetch` API를 사용하여 로컬 JSON 파일로부터 데이터를 불러와 화면과 차트를 구성합니다.

## 특징
- **HTML, CSS, Vanilla JavaScript**만을 사용하여 가볍고 빠르게 동작합니다.
- **Chart.js**를 사용하여 3가지 유형의 데이터 시각화를 제공합니다.
- **반응형 웹 디자인**이 적용되어 PC, 태블릿, 모바일에 모두 최적화되어 있습니다.
- 클라이언트 기반의 **실시간 검색(필터링) 기능**을 지원합니다.

## 사용된 기술
- HTML5
- CSS3 (CSS Variables, Flexbox, Grid)
- JavaScript (ES6+, Async/Await, fetch API)
- [Chart.js](https://www.chartjs.org/) (CDN)
- [Pretendard Font](https://github.com/orioncactus/pretendard) (CDN)

## 설치 및 실행 방법

이 프로젝트는 정적 파일로 구성되어 있으므로 별도의 빌드 과정이 필요 없습니다.

### 로컬 환경에서 실행
CORS(Cross-Origin Resource Sharing) 정책으로 인해 브라우저에서 로컬 파일(`file://`)을 `fetch` API로 직접 불러오는 것을 차단할 수 있습니다. 정상적으로 데이터를 불러오려면 로컬 웹 서버를 사용해야 합니다.

1. **VS Code 확장 프로그램 사용 (권장)**
   - VS Code에서 `Live Server` 확장을 설치합니다.
   - `index.html` 파일을 우클릭하고 `Open with Live Server`를 클릭합니다.

2. **Python 사용**
   - 터미널에서 프로젝트 폴더로 이동한 후 아래 명령어를 실행합니다.
   ```bash
   # Python 3
   python -m http.server 8000
   ```
   - 브라우저에서 `http://localhost:8000`으로 접속합니다.

### GitHub Pages 배포
이 프로젝트는 상대경로(`./data/...`)를 사용하므로 GitHub Pages를 통해 배포하기에 적합합니다.
1. 코드를 GitHub 저장소에 Push합니다.
2. 저장소의 `Settings` > `Pages`에서 브랜치를 `main`(또는 `master`)으로 설정합니다.
3. 잠시 후 제공되는 URL을 통해 대시보드에 접근할 수 있습니다.

## 폴더 구조
```
.
├── index.html        # 메인 웹 페이지
├── style.css         # 스타일시트
├── dashboard.js      # 메인 자바스크립트 로직 (데이터 로드, 차트 렌더링, 검색)
├── README.md         # 프로젝트 설명서
└── data/             # 데이터 파일 폴더
    ├── summary.json     # KPI 데이터
    ├── trends.json      # 라인 차트 데이터 (월별 추이)
    ├── departments.json # 막대 차트 데이터 (부서별 비율)
    ├── channels.json    # 묶은 막대 차트 데이터 (채널별 비교)
    └── stores.json      # 테이블 데이터 (점포 리스트)
```
