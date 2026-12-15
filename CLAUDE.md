# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

See @AGENTS.md for Expo-specific rules (always check versioned docs, use `npx expo install`, Expo Router conventions, no hand-edited `ios/`/`android/`). Everything below supplements it.

## Stack

Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict), Expo Router with `typedRoutes` and the React Compiler enabled (`app.json` → `experiments`). Package manager is **npm** (`package-lock.json`). Targets iOS, Android, and web; web uses `"output": "server"`.

## Commands

```bash
npm start              # expo start (also: npm run ios | android | web)
npm run lint           # expo lint (eslint-config-expo, eslint.config.js)
npx tsc --noEmit       # typecheck
npx expo-doctor        # dependency/config diagnostics
```

There is no test runner configured yet. If tests are needed, follow Expo's "Unit Testing with Jest" guide (jest-expo).

## Architecture

The template example code has been removed; the app starts from a blank slate.

- **Routes**: `src/app/`. `_layout.tsx` is the root layout (currently a bare `Stack`); `index.tsx` is the only screen. Keep non-route code (components, hooks, stores, config) elsewhere under `src/`.
- **Imports**: path aliases `@/*` → `src/*` and `@/assets/*` → `assets/*` (tsconfig.json).
- **App identity** (app.json): display name `PurrLog`, Android package `com.purrlog.catapp`, URL scheme `catapp`. The Expo `slug` is still `cat-app`.

## 프로젝트 규칙

- **앱 개요**: 고양이를 키우며 공부 타이머로 '츄르'를 벌고, 츄르로 밥과 가구를 사는 앱. 화면 문구는 영어로 쓴다 (코드 주석과 작업 보고는 한국어).
- **만들지 않는 것**: 서버, 로그인, 결제, 광고, 걸음 수(건강 데이터).
- **데이터 저장**: Zustand + AsyncStorage로 기기에만 저장한다.
- **라이브러리**: Expo Go에서 돌아가는 라이브러리만 쓴다. 패키지는 `npx expo install`로 설치한다.
  - 애니메이션: `react-native-reanimated`
  - 제스처: `react-native-gesture-handler`
  - 진동: `expo-haptics`
  - 소리: `expo-audio`
  - 그림: `expo-image`
- **경제 수치**: 보상·가격·하루 상한 같은 수치는 `src/config/economy.ts` 한 파일에만 둔다.
- **그림 파일**: `assets/cat`, `assets/room`, `assets/furniture`, `assets/ui` 폴더에 두고, 파일 이름은 소문자와 밑줄로 쓴다 (예: `cat_eye_closed.png`).
- **가구 배치**: 자유 배치 없이 정해진 자리(슬롯)에만 놓는다.
- **고양이 상태**: 고양이는 아프거나 떠나지 않는다. 벌 대신 시무룩한 반응만 보인다.
- **작업 보고**: 기능 하나를 끝낼 때마다 바꾼 파일과 휴대폰에서 확인할 것을 짧게 알려준다.

## 할 일 (로드맵)

위에서부터 순서대로 만든다. 1~3은 서로 이어지므로 한 묶음으로 본다. 모두 Expo Go에서 되는 것만.

1. ~~**명상 시간도 기록**~~ (완료): 명상 시간도 Activity log(구 Study log)에 남는다. Focus / Meditation 두 색 막대.
2. ~~**일·주·월·년 보기**~~ (완료): Activity log에 Day / Week / Month / Year 전환. 월 보기는 달력 진하기.
3. ~~**포모도로**~~ (완료): 공부와 휴식을 번갈아 자동 진행. 쉬는 시간에 고양이가 기지개를 켜고, 짧은 휴식엔 1분 호흡(명상 기능 재사용)을 권한다.
4. **과목·태그**: 공부 시작 때 과목을 고르고, Study log에서 과목별 시간을 본다.
5. **목표와 알림**: 하루 목표 시간, 달성하면 고양이가 축하. 정해진 시각 알림은 `expo-notifications` 로컬 알림. 못 채워도 탓하지 않는다.
6. **고양이 성장과 추억**: 함께한 날수·누적 시간에 따라 칭호·소품·새 행동, "Mochi와 함께 100시간" 같은 기념 카드.
7. **기록 공유 카드**: 주간 기록을 고양이 그림과 함께 이미지로 저장·공유.
8. **백업 / 내보내기**: 저장 데이터를 파일로 내보내고 불러오기 (폰 바꿀 때 대비).

나중에 (Expo Go 밖, 개발용 빌드가 필요): 홈 화면 위젯, 잠금화면·Dynamic Island 타이머.

만들지 않음: 앱 차단(권한 문제), 친구·랭킹(서버 필요).
