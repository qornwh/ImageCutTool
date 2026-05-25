# ImageCut

가벼운 Tauri 기반 데스크탑 앱. 여러 이미지를 고정 크기 캔버스 위에 배치·정렬·자르기 한 뒤 PNG로 저장합니다.

> Lightweight Tauri desktop app for arranging, snap-aligning, and PowerPoint-style cropping of multiple images into a fixed-size PNG.

---

## 주요 기능

- 이미지 추가: 버튼, 또는 창 어디든 **드래그 앤 드롭** (이미지 파일만)
- 이동·리사이즈
  - 모서리 4 핸들 → 비율 유지
  - 가운데 4 핸들 → 한 축만 늘리기
  - 마우스 휠 → 비율 유지 확대/축소
  - 방향키 1px 이동 (`Shift` = 10px)
- 자르기 — **파워포인트 방식** (검은 L자 코너 핸들, `Enter` 확정 / `Esc` 취소)
- z-order: 맨 앞 / 앞 / 뒤 / 맨 뒤
- **스냅 정렬**: 다른 이미지와 저장영역 가장자리/중앙선에 자동 정렬 (임계값 실시간 조절)
- **워크스페이스 여백**: 저장영역 바깥에도 선택 핸들이 보여 가장자리 조작이 쉬움
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`)
- **저장 경로 지정** → `<YYYYMMDD-HHMMSS>.png` 자동 파일명, 폴더 없으면 생성
- 캔버스 크기 자유 지정 (기본 1920×1080)

## 단축키

| 키 | 동작 |
|---|---|
| 클릭 / 드래그 | 선택 · 이동 |
| 휠 | 비율 유지 확대/축소 |
| 방향키 (`Shift` 가속) | 1px / 10px 이동 |
| `Delete` / `Backspace` | 선택 이미지 제거 |
| `Esc` | 선택 해제 / 자르기 취소 |
| `Enter` | 자르기 확정 |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+]` / `Ctrl+[` | 앞으로 / 뒤로 |
| `Ctrl+Shift+]` / `Ctrl+Shift+[` | 맨 앞으로 / 맨 뒤로 |

---

## 설치 (Windows · 일반 사용자)

### NSIS 인스톨러로 설치 (권장)

1. [Releases](../../releases) 페이지에서 최신 `ImageCut_x.x.x_x64-setup.exe` 다운로드
2. 다운로드한 `.exe` 더블 클릭 → SmartScreen 경고가 뜨면 **추가 정보 → 실행** 클릭
3. 설치 마법사 진행 (설치 경로 선택 가능)
4. 설치 완료 후 시작 메뉴 또는 바탕화면 바로가기에서 **ImageCut** 실행

설치본은 시작 메뉴 등록 + 제어판에서 **앱 제거** 가능합니다.

### MSI 인스톨러 (기업 배포용)

`ImageCut_x.x.x_x64_en-US.msi`를 받아 더블 클릭하거나, 사일런트 설치:

```powershell
msiexec /i ImageCut_0.1.0_x64_en-US.msi /quiet
```

### 포터블 실행 (설치 없이)

`imagecut.exe` 단일 파일을 받아 더블 클릭. WebView2 런타임이 필요한데 Windows 10/11에는 거의 항상 포함되어 있습니다. 없다면 [WebView2 Evergreen Installer](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) 설치.

### 제거

- NSIS / MSI 설치본: 설정 → 앱 → **ImageCut** → 제거
- 포터블: 그냥 `.exe` 삭제

---

## 사용법

1. 앱 실행 → 툴바의 `저장 경로` 칸에 결과물을 저장할 폴더 경로 입력 (예: `C:\Users\xxx\Pictures\imagecut`). 한 번 입력하면 다음부터 기억됨.
2. `이미지 추가` 또는 창에 이미지 파일을 끌어다 놓기.
3. 이동/리사이즈로 원하는 구도 잡기. 다른 이미지나 캔버스 가장자리 근처에서 자동 스냅.
4. `자르기` → 핸들 드래그 → `Enter` 확정.
5. `저장` 클릭 → `<지정폴더>/<시간>.png` 로 저장. 상태바에 저장 경로가 표시됨.

저장 시 캔버스(저장영역) 바깥의 이미지 부분은 자동으로 잘립니다. 빈 여백은 검정색.

---

## 소스에서 빌드

### 사전 준비

- [Node.js](https://nodejs.org/) 20+
- [Rust](https://rustup.rs/) (안정판)
- Windows: **Microsoft C++ Build Tools** + **WebView2 SDK**(설치 스크립트가 함께 처리)

### 빌드

```bash
git clone https://github.com/qornwh/ImageCutTool.git
cd ImageCutTool
npm install
npm run build
```

빌드 산출물:

- 실행 파일: `src-tauri/target/release/imagecut.exe`
- NSIS 인스톨러: `src-tauri/target/release/bundle/nsis/ImageCut_0.1.0_x64-setup.exe`
- MSI 인스톨러: `src-tauri/target/release/bundle/msi/ImageCut_0.1.0_x64_en-US.msi`

### 개발 모드 (핫리로드)

```bash
npm run dev
```

### 아이콘 재생성

기본 색상의 시드 아이콘으로 모든 포맷(.ico/.icns/.png) 재생성:

```bash
node scripts/make-seed-icon.mjs app-icon.png
npx tauri icon app-icon.png
```

---

## 기술 스택

- **Tauri 2** — Rust 백엔드 + WebView 프론트 (작은 바이너리, 빠른 기동)
- **Vanilla HTML / CSS / JS** — 프레임워크 없음
- **Canvas 2D API** — 모든 렌더링
- 파일 저장: 자체 Tauri 커맨드 (`save_png`) → 시스템 폴더에 직접 쓰기

## 프로젝트 구조

```
ImageCutTool/
├─ package.json
├─ src/
│  └─ index.html        # 프론트엔드 (전부 한 파일)
├─ src-tauri/
│  ├─ Cargo.toml
│  ├─ tauri.conf.json
│  ├─ src/main.rs       # save_png 커맨드 + 부트스트랩
│  ├─ capabilities/
│  │  └─ default.json
│  └─ icons/
└─ scripts/
   └─ make-seed-icon.mjs
```

## 라이선스

MIT
