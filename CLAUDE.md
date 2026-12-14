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

- **앱 개요**: 고양이를 키우며 공부 타이머로 '츄르'를 벌고, 츄르로 밥과 가구를 사는 앱. 화면 문구는 한국어로 쓴다.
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
