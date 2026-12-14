import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ECONOMY, meditationReward, studyReward } from '@/config/economy';
import {
  DEFAULT_FUR_COLOR,
  DEFAULT_PATTERN,
  type FurColorId,
  isFurColorId,
  isPatternId,
  type PatternId,
} from '@/features/cat/appearance';
import { currentFullness, type FoodKind, isFull } from '@/features/food/fullness';
import { type FocusSession, focusedMinutes } from '@/features/focus/focus-timer';
import { type FurnitureId, furniturePrice } from '@/features/furniture/catalog';
import type { SlotId } from '@/features/room/room-layout';
import { todayKey } from '@/utils/date';

export type Cat = {
  name: string;
  furColor: FurColorId;
  pattern: PatternId;
  /** 0~100 */
  fullness: number;
  affection: number;
};

export type StudySession = {
  /** 'YYYY-MM-DD' */
  date: string;
  minutes: number;
  /** 중간에 그만둔 세션이면 false (그만둔 순간까지의 시간만 남는다). 없으면 끝까지 한 세션 */
  completed?: boolean;
};

type GameData = {
  /** 고양이 만들기를 마쳤는지. false면 앱을 켜자마자 만들기 화면이 나온다 */
  catCreated: boolean;
  cat: Cat;
  treats: number;
  /** 오늘 공부로 번 Treats (하루 상한 계산용) */
  earnedToday: number;
  /** earnedToday가 기록된 날짜 'YYYY-MM-DD' */
  earnedDate: string;
  /** 가진 가구 id 목록 */
  ownedFurniture: FurnitureId[];
  /** 슬롯 id → 놓인 가구 id */
  placedFurniture: Partial<Record<SlotId, FurnitureId>>;
  /** 끝까지 마친 공부 기록 (Study log에 쓴다) */
  studySessions: StudySession[];
  /** 처음 켰을 때 안내 3장을 봤는지 (Skip 포함) */
  onboardingSeen: boolean;
  /** 설정: 소리와 진동 */
  soundOn: boolean;
  /** 마지막으로 앱을 본 시각(ms). 0이면 아직 없음. 오랜만 인사에 쓴다 */
  lastVisitAt: number;
  /** cat.fullness가 기록된 시각(ms). 지금 포만감은 여기서부터 줄어든 값 */
  fullnessAt: number;
  /** 오늘 쓰다듬기로 오른 애정도 (하루 상한 계산용) */
  affectionToday: number;
  /** affectionToday가 기록된 날짜 'YYYY-MM-DD' */
  affectionDate: string;
  /** 마지막으로 쓰다듬은 날짜 (하루 첫 쓰다듬기 보상용). 없으면 '' */
  lastPetDate: string;
  /** 진행 중인 집중 타이머. 없으면 null (앱을 껐다 켜도 이어진다) */
  focusSession: FocusSession | null;
  /** 끝난 집중 타이머의 결과. 확인 버튼을 누를 때까지 보여준다 */
  focusResult: FocusResult | null;
};

export type FocusResult =
  | {
      kind: 'done';
      minutes: number;
      treats: number;
      /** 하루 상한 때문에 원래 보상보다 적게(또는 0) 받았는지 */
      capped: boolean;
    }
  | {
      kind: 'failed';
      reason: 'away' | 'gaveUp';
      /** 그만두기 전까지 집중해서 Study log에 남은 분 */
      loggedMinutes: number;
    };

export type PetResult = {
  /** 이번에 오른 애정도 (상한에 걸리면 0) */
  affection: number;
  /** 이번에 받은 Treats (하루 첫 쓰다듬기가 아니면 0) */
  treats: number;
};

type GameActions = {
  addTreats: (amount: number) => void;
  /** Treats가 부족하면 false를 돌려주고 아무것도 바꾸지 않는다 */
  spendTreats: (amount: number) => boolean;
  /** 공부 기록을 남기고, 하루 상한 안에서 보상을 준다. 실제로 받은 Treats를 돌려준다 */
  completeStudy: (minutes: number) => number;
  /** 함께 쉬기(명상)를 끝까지 했을 때 보상. 공부와 같은 하루 상한. 받은 Treats를 돌려준다 */
  completeRest: (minutes: number) => number;
  /** 이름·털색·무늬를 저장하고 고양이 만들기를 마친다 (포만감·애정도는 그대로) */
  /** 쓰다듬기 한 번. 애정도(하루 상한)와 하루 첫 쓰다듬기 보상을 처리한다 */
  petCat: () => PetResult;
  finishOnboarding: () => void;
  setSoundOn: (on: boolean) => void;
  /** 지금 앱을 보고 있다고 기록 */
  touchVisit: () => void;
  /** 밥 주기. Treats가 모자라거나 (Meal인데) 배부르면 false */
  feedCat: (kind: FoodKind) => boolean;
  /** 가구 사기. 이미 있거나 Treats가 모자라면 false (아무것도 바뀌지 않음) */
  buyFurniture: (id: FurnitureId) => boolean;
  /** 가구를 슬롯에 놓는다. 다른 슬롯에 있던 같은 가구는 옮겨진다 */
  placeFurniture: (slot: SlotId, id: FurnitureId) => void;
  removeFurniture: (slot: SlotId) => void;
  startFocus: (minutes: number, speed: number) => void;
  /** 앱이 백그라운드로 간 시각 기록 (돌아오면 null) */
  setFocusBackgroundAt: (at: number | null) => void;
  /** 집중 타이머를 끝낸다. 완료면 공부 보상을 준다 */
  endFocus: (outcome: 'done' | 'away' | 'gaveUp') => void;
  clearFocusResult: () => void;
  saveCatLook: (look: Pick<Cat, 'name' | 'furColor' | 'pattern'>) => void;
  resetData: () => void;
};

export type GameState = GameData & GameActions;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const createInitialData = (): GameData => ({
  catCreated: false,
  cat: {
    name: '',
    furColor: DEFAULT_FUR_COLOR,
    pattern: DEFAULT_PATTERN,
    fullness: 80,
    affection: 0,
  },
  treats: ECONOMY.startingTreats,
  earnedToday: 0,
  earnedDate: todayKey(),
  ownedFurniture: [],
  placedFurniture: {},
  studySessions: [],
  onboardingSeen: false,
  soundOn: true,
  lastVisitAt: 0,
  fullnessAt: Date.now(),
  affectionToday: 0,
  affectionDate: todayKey(),
  lastPetDate: '',
  focusSession: null,
  focusResult: null,
});

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...createInitialData(),

      addTreats: (amount) => set((s) => ({ treats: s.treats + Math.max(0, amount) })),

      spendTreats: (amount) => {
        if (amount < 0 || get().treats < amount) return false;
        set((s) => ({ treats: s.treats - amount }));
        return true;
      },

      completeRest: (minutes) => {
        const today = todayKey();
        const s = get();
        const earnedSoFar = s.earnedDate === today ? s.earnedToday : 0;
        const room = Math.max(0, ECONOMY.studyDailyCap - earnedSoFar);
        const reward = clamp(meditationReward(minutes), 0, room);
        set({ treats: s.treats + reward, earnedToday: earnedSoFar + reward, earnedDate: today });
        return reward;
      },

      completeStudy: (minutes) => {
        const today = todayKey();
        const s = get();
        const earnedSoFar = s.earnedDate === today ? s.earnedToday : 0;
        const room = Math.max(0, ECONOMY.studyDailyCap - earnedSoFar);
        const reward = clamp(studyReward(minutes), 0, room);
        set({
          treats: s.treats + reward,
          earnedToday: earnedSoFar + reward,
          earnedDate: today,
          studySessions: [...s.studySessions, { date: today, minutes }],
        });
        return reward;
      },

      petCat: () => {
        const today = todayKey();
        const s = get();
        const gainedSoFar = s.affectionDate === today ? s.affectionToday : 0;
        const affection = Math.min(
          ECONOMY.petAffectionPerStroke,
          Math.max(0, ECONOMY.petAffectionDailyCap - gainedSoFar),
        );
        const treats = s.lastPetDate === today ? 0 : ECONOMY.firstPetOfDayTreats;
        set({
          cat: { ...s.cat, affection: s.cat.affection + affection },
          affectionToday: gainedSoFar + affection,
          affectionDate: today,
          lastPetDate: today,
          treats: s.treats + treats,
        });
        return { affection, treats };
      },

      finishOnboarding: () => set({ onboardingSeen: true }),
      setSoundOn: (on) => set({ soundOn: on }),
      touchVisit: () => set({ lastVisitAt: Date.now() }),

      feedCat: (kind) => {
        const s = get();
        const now = Date.now();
        const price = ECONOMY.foodPrice[kind];
        const effect = ECONOMY.food[kind];
        const fullness = currentFullness(s.cat.fullness, s.fullnessAt, now);
        if (s.treats < price) return false;
        if (effect.fullness > 0 && isFull(fullness)) return false;
        set({
          treats: s.treats - price,
          cat: {
            ...s.cat,
            fullness: clamp(fullness + effect.fullness, 0, ECONOMY.fullness.max),
            affection: s.cat.affection + effect.affection,
          },
          fullnessAt: now,
        });
        return true;
      },

      buyFurniture: (id) => {
        const s = get();
        const price = furniturePrice(id);
        if (s.ownedFurniture.includes(id) || s.treats < price) return false;
        set({ treats: s.treats - price, ownedFurniture: [...s.ownedFurniture, id] });
        return true;
      },

      placeFurniture: (slot, id) =>
        set((s) => {
          if (!s.ownedFurniture.includes(id)) return {};
          const next = { ...s.placedFurniture };
          for (const key of Object.keys(next) as SlotId[]) if (next[key] === id) delete next[key];
          next[slot] = id;
          return { placedFurniture: next };
        }),

      removeFurniture: (slot) =>
        set((s) => {
          const next = { ...s.placedFurniture };
          delete next[slot];
          return { placedFurniture: next };
        }),

      startFocus: (minutes, speed) =>
        set({
          focusSession: { minutes, startedAt: Date.now(), speed, backgroundAt: null },
          focusResult: null,
        }),

      setFocusBackgroundAt: (at) =>
        set((s) => (s.focusSession ? { focusSession: { ...s.focusSession, backgroundAt: at } } : {})),

      endFocus: (outcome) => {
        const session = get().focusSession;
        if (!session) return;
        if (outcome === 'done') {
          const treats = get().completeStudy(session.minutes);
          const capped = treats < studyReward(session.minutes);
          set({
            focusSession: null,
            focusResult: { kind: 'done', minutes: session.minutes, treats, capped },
          });
        } else {
          // 보상은 없지만, 집중한 시간만큼은 Study log에 남긴다
          const loggedMinutes = focusedMinutes(session, Date.now());
          set((s) => ({
            focusSession: null,
            focusResult: { kind: 'failed', reason: outcome, loggedMinutes },
            studySessions:
              loggedMinutes > 0
                ? [...s.studySessions, { date: todayKey(), minutes: loggedMinutes, completed: false }]
                : s.studySessions,
          }));
        }
      },

      clearFocusResult: () => set({ focusResult: null }),

      saveCatLook: (look) => set((s) => ({ catCreated: true, cat: { ...s.cat, ...look } })),

      resetData: () => set(createInitialData()),
    }),
    {
      name: 'purrlog-game',
      version: 3,
      migrate: (persisted, version) => {
        const data = persisted as GameData;
        // v1: 털색이 'orange' 같은 자유 문자열이었음 → 정의된 id로 맞춘다
        if (version < 2 && data?.cat) {
          if (!isFurColorId(data.cat.furColor)) data.cat.furColor = DEFAULT_FUR_COLOR;
          if (!isPatternId(data.cat.pattern)) data.cat.pattern = DEFAULT_PATTERN;
        }
        // v3: catCreated 추가. 예전 데이터는 고양이를 직접 만든 적이 없으므로 만들기 화면부터 보여준다
        if (version < 3 && data) data.catCreated = false;
        return data;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        addTreats,
        spendTreats,
        completeStudy,
        completeRest,
        petCat,
        finishOnboarding,
        setSoundOn,
        touchVisit,
        feedCat,
        buyFurniture,
        placeFurniture,
        removeFurniture,
        startFocus,
        setFocusBackgroundAt,
        endFocus,
        clearFocusResult,
        saveCatLook,
        resetData,
        ...data
      }) => data,
    },
  ),
);
