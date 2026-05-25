# ImageCut

가벼운 Tauri 기반 데스크탑 앱. 여러 이미지를 고정 크기 캔버스 위에 배치·정렬·자르기 한 뒤 PNG로 저장합니다.

> Lightweight Tauri desktop app for arranging, snap-aligning, and PowerPoint-style cropping of multiple images into a fixed-size PNG.

---

## 기능

- 이미지 추가: 버튼 또는 창에 **드래그 앤 드롭** (이미지 파일만 통과)
- 이동/리사이즈
  - 모서리 4핸들: 비율 유지 리사이즈
  - 가운데 4핸들: 한 축만 늘리기
  - 마우스 휠: 비율 유지 확대/축소
  - 방향키: 1px 이동 (`Shift` = 10px)
- **자르기 — 파워포인트 방식**: 검은 L자 핸들 드래그로 영역 조정, `Enter` 확정, `Esc` 취소
- z-order: 맨 앞 / 앞 / 뒤 / 맨 뒤 이동
- **스냅 정렬**: 다른 이미지와 저장영역의 가장자리·중앙선에 자동 정렬, 임계값(px) 실시간 조절
- **워크스페이스 여백**: 저장영역 바깥에도 선택 핸들이 보여 가장자리 조작이 쉬움
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`)
- **저장 경로 지정** → `<YYYYMMDD-HHMMSS>.png` 자동 파일명으로 시스템 폴더에 직접 쓰기 (폴더 없으면 자동 생성)
- 캔버스(저장영역) 크기 자유 지정 (기본 1920×1080), 바깥 영역은 저장 시 자동으로 잘림, 빈 곳은 검정 배경

**단축키 요약**
`Delete`/`Backspace` 제거 · `Esc` 선택 해제/자르기 취소 · `Enter` 자르기 확정 · `Ctrl+Z`/`Ctrl+Y` Undo/Redo · `Ctrl+]`/`Ctrl+[` 앞/뒤 · `Ctrl+Shift+]`/`Ctrl+Shift+[` 맨앞/맨뒤

---

## 설치 (소스에서 빌드)

이 저장소를 클론한 뒤 로컬에서 빌드해서 사용합니다.

### 사전 준비

- [Node.js](https://nodejs.org/) 20+
- [Rust](https://rustup.rs/) (안정판)
- **Windows**: Microsoft C++ Build Tools (Visual Studio Installer의 "Desktop development with C++" 워크로드)

### 빌드

```bash
git clone https://github.com/qornwh/ImageCutTool.git
cd ImageCutTool
npm install
npm run build
```

처음 빌드는 의존성 컴파일 때문에 수 분 소요됩니다 (이후 빌드는 캐시되어 빠릅니다).

### 결과물 실행

빌드가 끝나면 `src-tauri/target/release/` 아래에 다음 파일들이 생깁니다:

- `imagecut.exe` — 포터블 실행파일. **더블 클릭하면 바로 실행**됩니다.
- `bundle/nsis/ImageCut_0.1.0_x64-setup.exe` — 인스톨러. 더블 클릭하여 설치 마법사 진행 → 시작 메뉴 / 바탕화면 바로가기에서 실행, Windows 설정 → 앱에서 제거 가능.

> Windows SmartScreen 경고가 뜨면 **추가 정보 → 실행**을 누르면 됩니다 (코드 사이닝 없는 자체 빌드라 정상).

WebView2 런타임은 Windows 10/11에 기본 포함되어 있어 별도 설치가 거의 필요 없습니다. 없다면 [WebView2 Evergreen Installer](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) 를 설치하세요.

---

## 라이선스

MIT
