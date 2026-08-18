@echo off
rem 폴더나 PNG 파일을 이 bat 위에 끌어놓으면 샤프 모드로 일괄 픽셀화됩니다.
rem 결과: 각 폴더 아래 pixelated\원본이름_px해상도.png
rem 아래 두 값만 바꾸면 설정 변경. SIZE: 2의 거듭제곱(2~256), MODE: sharp / dominant / soft
set SIZE=128
set MODE=sharp

if "%~1"=="" (
  echo 사용법: 폴더나 PNG 파일을 이 파일 위에 드래그하세요.
  pause
  exit /b 1
)
node "%~dp0scripts\pixelate.mjs" %* --size %SIZE% --mode %MODE%
pause
