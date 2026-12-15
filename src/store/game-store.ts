import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ECONOMY, meditationReward, studyReward } from '@/config/economy';
import {
  type BodyTypeId,
  DEFAULT_BODY_TYPE,
  DEFAULT_FUR_COLOR,
  DEFAULT_PATTERN,
  DEFAULT_PATTERN_COLOR,
  type FurColorId,
  isBodyTypeId,
  isFurColorId,
  isPatternColorId,
  isPatternId,
  type PatternColorId,
  type PatternId,
} from '@/features/cat/appearance';
import { currentFullness, type FoodKind, isFull } from '@/features/food/fullness';
import { type FocusSession, focusedMinutes } from '@/features/focus/focus-timer';
import { furnitureById, type FurnitureId, furniturePrice, ownedCount, placedCount } from '@/features/furniture/catalog';
import {
  fitAt,
  fitsSlot,
  footprint,
  isSlotId,
  nextRotation,
  occupancy,
  ROOM_ASPECT,
  ROOM_SLOTS,
  type Rotation,
  ROTATIONS,
  type Rotations,
  STARTER_DESK_SLOT,
  type SlotId,
} from '@/features/room/room-layout';
import { en } from '@/i18n/en';
import { todayKey } from '@/utils/date';

export type Cat = {
  name: string;
  furColor: FurColorId;
  pattern: PatternId;
  /** 무늬 색 */
  patternColor: PatternColorId;
  /** 몸집 (보통·통통) */
  bodyType: BodyTypeId;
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
  /** 포모도로 회차로 한 공부면 true */
  pomodoro?: boolean;
};

export type PomodoroPlan = {
  focusMinutes: number;
  breakMinutes: number;
  /** 마지막 회차 뒤 긴 휴식 */
  longBreakMinutes: number;
  rounds: number;
};

export type PomodoroRun = {
  plan: PomodoroPlan;
  /** 시간 배율 (개발용 빠르게) */
  speed: number;
  /** 지금(또는 다음) 회차, 1부터 */
  round: number;
  /** 끝난 회차들의 결과 */
  results: ('done' | 'failed')[];
  /**
   * focus: 집중 중 (focusSession이 돌아간다)
   * break: 쉬는 중 (끝나도 다음 회차는 버튼을 눌러야 시작)
   * next: 회차를 놓친 뒤 다음 회차를 기다림
   * finished: 세트 결과
   */
  phase: 'focus' | 'break' | 'next' | 'finished';
  breakStartedAt: number;
  breakMinutes: number;
  /** 회차 보상 합 (보너스 제외) */
  treats: number;
  /** 세트 완료 보너스로 받은 Treats */
  bonus: number;
  /** 하루 상한 때문에 덜 받은 적이 있는지 */
  capped: boolean;
  /** 세트에서 집중한 분 (놓친 회차의 일부 포함) */
  focusedMinutes: number;
  /** 방금 끝난 회차 (쉬는 화면·다음 회차 화면 문구) */
  last: { kind: 'done'; treats: number } | { kind: 'failed'; loggedMinutes: number } | null;
  /** 결과 화면의 고양이 사실 번호. 끝까지 한 회차가 없으면 -1 */
  factIndex: number;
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
  /** 가진 가구 id 목록 (같은 가구를 여러 개 사면 같은 id가 여러 번 들어 있다) */
  ownedFurniture: FurnitureId[];
  /** 슬롯 id → 놓인 가구 id */
  placedFurniture: Partial<Record<SlotId, FurnitureId>>;
  /** 놓인 가구의 방향 (기준 자리별, 없으면 0도) */
  furnitureRotation: Rotations;
  /** 끝까지 마친 공부 기록 (Activity log에 쓴다) */
  studySessions: StudySession[];
  /** 명상 기록 (모양은 공부 기록과 같다) */
  restSessions: StudySession[];
  /** 처음 켰을 때 안내 3장을 봤는지 (Skip 포함) */
  onboardingSeen: boolean;
  /** 설정: 소리와 진동 */
  soundOn: boolean;
  /** 최근에 보여 준 고양이 사실 번호 (같은 사실이 금방 다시 나오지 않게) */
  recentFacts: number[];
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
  /** 오늘의 쪽지를 연 날짜 (YYYY-MM-DD). 오늘이면 쪽지를 숨긴다 */
  noteDate: string;
  /** 진행 중인 집중 타이머. 없으면 null (앱을 껐다 켜도 이어진다) */
  focusSession: FocusSession | null;
  /** 끝난 집중 타이머의 결과. 확인 버튼을 누를 때까지 보여준다 */
  focusResult: FocusResult | null;
  /** 진행 중인 포모도로 세트. 없으면 null (앱을 껐다 켜도 이어진다) */
  pomodoro: PomodoroRun | null;
};

export type FocusResult =
  | {
      kind: 'done';
      minutes: number;
      treats: number;
      /** 하루 상한 때문에 원래 보상보다 적게(또는 0) 받았는지 */
      capped: boolean;
      /** 함께 보여 줄 고양이 사실 번호 (en.catFacts) */
      factIndex: number;
    }
  | {
      kind: 'failed';
      reason: 'away' | 'gaveUp';
      /** 그만두기 전까지 집중해서 Activity log에 남은 분 */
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
  completeStudy: (minutes: number, opts?: { pomodoro?: boolean }) => number;
  /** 함께 쉬기(명상)를 끝까지 했을 때 보상. 공부와 같은 하루 상한. 받은 Treats를 돌려준다 */
  completeRest: (minutes: number) => number;
  /** 명상을 중간에 그만뒀을 때 그때까지 한 시간만 기록 (보상 없음) */
  logRest: (minutes: number) => void;
  /** 이름·털색·무늬를 저장하고 고양이 만들기를 마친다 (포만감·애정도는 그대로) */
  /** 쓰다듬기 한 번. 애정도(하루 상한)와 하루 첫 쓰다듬기 보상을 처리한다 */
  petCat: () => PetResult;
  finishOnboarding: () => void;
  setSoundOn: (on: boolean) => void;
  /** 지금 앱을 보고 있다고 기록 */
  touchVisit: () => void;
  /** 고양이 사실 하나를 골라 번호를 돌려준다 (최근 것은 피한다) */
  drawFact: () => number;
  /** 오늘의 쪽지를 열었다 */
  openNote: () => void;
  /** 밥 주기. Treats가 모자라거나 (Meal인데) 배부르면 false */
  feedCat: (kind: FoodKind) => boolean;
  /** 가구 사기. 이미 있거나 Treats가 모자라면 false (아무것도 바뀌지 않음) */
  buyFurniture: (id: FurnitureId) => boolean;
  /**
   * 가구를 누른 칸에 놓는다. 두 칸 가구는 왼쪽·안쪽 칸으로 밀어서라도 맞춘다.
   * 그 칸들에 있던 가구는 빠진다 (가진 것으로 돌아간다)
   */
  placeFurniture: (slot: SlotId, id: FurnitureId) => void;
  removeFurniture: (slot: SlotId) => void;
  /**
   * 바닥 가구를 다음 방향으로 돌린다 (다른 가구와 겹치는 방향은 건너뛴다).
   * 돌린 뒤의 기준 자리 (두 칸 가구는 바뀔 수 있다). 못 돌리면 null
   */
  rotateFurniture: (slot: SlotId) => SlotId | null;
  /**
   * 놓인 가구를 방향 그대로 다른 칸으로 옮긴다 (그 방향으로 안 들어가면 들어가는 방향으로).
   * 옮겨 간 칸에 있던 가구는 빠진다. 옮긴 뒤의 기준 자리, 못 옮기면 null
   */
  moveFurniture: (from: SlotId, to: SlotId) => SlotId | null;
  startFocus: (minutes: number, speed: number) => void;
  /** 앱이 백그라운드로 간 시각 기록 (돌아오면 null) */
  setFocusBackgroundAt: (at: number | null) => void;
  /** 집중 타이머를 끝낸다. 완료면 공부 보상을 준다 */
  endFocus: (outcome: 'done' | 'away' | 'gaveUp') => void;
  clearFocusResult: () => void;
  /** 포모도로 세트 시작 (1회차 집중이 바로 시작된다) */
  startPomodoro: (plan: PomodoroPlan, speed: number) => void;
  /** 다음 회차 집중 시작. 마지막 회차가 끝났으면 결과로 간다 */
  nextPomodoroRound: () => void;
  /** 세트를 여기서 끝내고 결과를 본다 */
  finishPomodoro: () => void;
  /** 결과를 확인하고 닫는다 */
  clearPomodoro: () => void;
  saveCatLook: (look: Pick<Cat, 'name' | 'furColor' | 'pattern' | 'patternColor' | 'bodyType'>) => void;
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
    patternColor: DEFAULT_PATTERN_COLOR,
    bodyType: DEFAULT_BODY_TYPE,
    fullness: ECONOMY.fullness.start,
    affection: 0,
  },
  treats: ECONOMY.startingTreats,
  earnedToday: 0,
  earnedDate: todayKey(),
  // 공부 책상 하나는 처음부터 준다 (침실). 밥그릇은 없다: 가게에서 사서 놓는다
  ownedFurniture: ['desk'],
  placedFurniture: { [STARTER_DESK_SLOT]: 'desk' as FurnitureId },
  furnitureRotation: {},
  studySessions: [],
  restSessions: [],
  onboardingSeen: false,
  soundOn: true,
  lastVisitAt: 0,
  recentFacts: [],
  fullnessAt: Date.now(),
  affectionToday: 0,
  affectionDate: todayKey(),
  lastPetDate: '',
  noteDate: '',
  focusSession: null,
  focusResult: null,
  pomodoro: null,
});

/** 저장 v5까지의 바닥 자리 → v6 (바닥 3×3 칸). 가장 가까운 칸으로 옮긴다 */
const FLOOR_SLOT_RENAMES: Record<string, string> = {
  'bedroom:back': 'bedroom:back_left',
  'bedroom:back_right': 'bedroom:back_right',
  'bedroom:floor': 'bedroom:middle_left',
  'bedroom:floor_right': 'bedroom:middle_right',
  'bedroom:front': 'bedroom:front_center',
  'living:back': 'living:back_center',
  'living:floor_left': 'living:middle_left',
  'living:floor_right': 'living:middle_right',
  'living:front': 'living:front_right',
  'kitchen:back': 'kitchen:back_center',
  'kitchen:floor_left': 'kitchen:middle_left',
  'kitchen:floor': 'kitchen:middle_right',
  'kitchen:front': 'kitchen:front_center',
};

/**
 * 예전 바닥 칸 이름 → 지금 바닥 4×4 칸 (v12).
 * v6~v8의 3×3 이름(back_left 등)은 줄·칸 0·1·3으로, v9~v11의 5×5 칸(r0~r4, c0~c4)은 0·1·2·2·3으로.
 * 겹치거나 큰 가구가 안 들어가면 아래에서 다시 맞춘다
 */
const GRID5_TO_4 = [0, 1, 2, 2, 3];
function toGrid4(id: string, from5: boolean): string {
  const m = /^(\w+):(back|middle|front)_(left|center|right)$/.exec(id);
  if (m) {
    const row = { back: 0, middle: 1, front: 3 }[m[2] as 'back' | 'middle' | 'front'];
    const col = { left: 0, center: 1, right: 3 }[m[3] as 'left' | 'center' | 'right'];
    return `${m[1]}:r${row}_c${col}`;
  }
  const g = /^(\w+):r(\d)_c(\d)$/.exec(id);
  if (g && from5) return `${g[1]}:r${GRID5_TO_4[+g[2]] ?? 3}_c${GRID5_TO_4[+g[3]] ?? 3}`;
  return id;
}

/**
 * 저장 v9까지의 벽·선반 자리 → v10 (벽 3×6 칸). 예전 자리의 가운데 (방 안 x, 아래쪽 방 기준 y).
 * 가장 가까운 빈 벽 칸으로 옮긴다. 창가 자리(window)는 없어져서 거기 있던 화분은 보관함으로 돌아간다
 */
const OLD_WALL_SPOTS: Record<string, { x: number; y: number }> = {
  'bedroom:wall': { x: 0.75, y: 0.391 },
  'bedroom:wall_high': { x: 0.8, y: 0.108 },
  'bedroom:wall_top': { x: 0.2, y: -0.222 },
  'bedroom:shelf_low': { x: 0.12, y: 0.305 },
  'bedroom:shelf_high': { x: 0.45, y: 0.053 },
  'living:wall': { x: 0.25, y: 0.375 },
  'living:wall_high': { x: 0.17, y: 0.108 },
  'living:wall_top': { x: 0.8, y: -0.222 },
  'living:shelf_low': { x: 0.5, y: 0.305 },
  'living:shelf_high': { x: 0.74, y: 0.053 },
  'living:shelf_top': { x: 0.4, y: -0.145 },
  'kitchen:wall': { x: 0.82, y: 0.378 },
  'kitchen:wall_high': { x: 0.75, y: 0.028 },
  'kitchen:shelf_low': { x: 0.55, y: 0.305 },
  'kitchen:shelf_high': { x: 0.3, y: 0.053 },
};

/** 예전 벽 자리에서 가장 가까운 빈 벽 칸 (같은 방). 거리는 방 너비 단위 */
function nearestWallCell(old: string, taken: (id: SlotId) => boolean): SlotId | null {
  const spot = OLD_WALL_SPOTS[old];
  if (!spot) return null;
  const room = old.split(':')[0];
  const y = (0.5 + spot.y) / 1.5;
  let best: SlotId | null = null;
  let bestD = Infinity;
  for (const id of Object.keys(ROOM_SLOTS) as SlotId[]) {
    const s = ROOM_SLOTS[id];
    if (s.room !== room || s.kind !== 'wall' || taken(id)) continue;
    const d = Math.hypot(s.x + s.w / 2 - spot.x, (s.y + s.h / 2 - y) * ROOM_ASPECT);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

/** 저장 v3까지의 자리 이름 → v4 ('방 id:자리 id') */
const LEGACY_SLOT_IDS: Record<string, string> = {
  wall: 'living:wall',
  window: 'living:window',
  rug: 'living:rug',
  floor_left: 'living:floor_left',
  floor_right: 'living:floor_right',
  living_shelf_low: 'living:shelf_low',
  living_shelf_high: 'living:shelf_high',
  living_shelf_top: 'living:shelf_top',
  bedroom_wall: 'bedroom:wall',
  bedroom_floor: 'bedroom:floor',
  bedroom_shelf_low: 'bedroom:shelf_low',
  bedroom_shelf_high: 'bedroom:shelf_high',
  kitchen_window: 'kitchen:window',
  kitchen_floor: 'kitchen:floor',
  kitchen_shelf_low: 'kitchen:shelf_low',
  kitchen_shelf_high: 'kitchen:shelf_high',
};

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => {
      /** 하루 상한 안에서 Treats를 준다 (공부·명상과 같은 상한). 실제로 준 양을 돌려준다 */
      const earnWithinCap = (amount: number) => {
        const today = todayKey();
        const s = get();
        const earnedSoFar = s.earnedDate === today ? s.earnedToday : 0;
        const reward = clamp(amount, 0, Math.max(0, ECONOMY.studyDailyCap - earnedSoFar));
        set({ treats: s.treats + reward, earnedToday: earnedSoFar + reward, earnedDate: today });
        return reward;
      };

      /** 포모도로 집중 회차가 끝났을 때: 보상·기록을 남기고 쉬기(또는 다음 회차 기다림)로 */
      const endPomodoroRound = (
        run: PomodoroRun,
        session: FocusSession,
        outcome: 'done' | 'away' | 'gaveUp',
      ) => {
        const isLast = run.round >= run.plan.rounds;
        if (outcome === 'done') {
          const minutes = session.minutes;
          const treats = get().completeStudy(minutes, { pomodoro: true });
          const results = [...run.results, 'done' as const];
          const allDone = isLast && results.every((r) => r === 'done');
          const bonus = allDone ? earnWithinCap(ECONOMY.pomodoro.setBonusTreats) : 0;
          const capped =
            run.capped ||
            treats < studyReward(minutes) ||
            (allDone && bonus < ECONOMY.pomodoro.setBonusTreats);
          set({
            focusSession: null,
            pomodoro: {
              ...run,
              results,
              phase: 'break',
              breakStartedAt: Date.now(),
              breakMinutes: isLast ? run.plan.longBreakMinutes : run.plan.breakMinutes,
              treats: run.treats + treats,
              bonus,
              capped,
              focusedMinutes: run.focusedMinutes + minutes,
              last: { kind: 'done', treats },
            },
          });
          return;
        }
        // 이 회차만 놓친다. 앞에서 받은 보상과 기록은 그대로. 집중한 만큼은 기록에 남긴다
        const loggedMinutes = focusedMinutes(session, Date.now());
        set((s) => ({
          focusSession: null,
          studySessions:
            loggedMinutes > 0
              ? [...s.studySessions, { date: todayKey(), minutes: loggedMinutes, completed: false, pomodoro: true }]
              : s.studySessions,
          pomodoro: {
            ...run,
            results: [...run.results, 'failed'],
            round: isLast ? run.round : run.round + 1,
            phase: 'next',
            focusedMinutes: run.focusedMinutes + loggedMinutes,
            last: { kind: 'failed', loggedMinutes },
          },
        }));
        if (isLast) get().finishPomodoro();
      };

      return {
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
        set({
          treats: s.treats + reward,
          earnedToday: earnedSoFar + reward,
          earnedDate: today,
          restSessions: [...s.restSessions, { date: today, minutes }],
        });
        return reward;
      },

      logRest: (minutes) => {
        if (minutes <= 0) return;
        set((s) => ({ restSessions: [...s.restSessions, { date: todayKey(), minutes, completed: false }] }));
      },

      completeStudy: (minutes, opts) => {
        const today = todayKey();
        const s = get();
        const earnedSoFar = s.earnedDate === today ? s.earnedToday : 0;
        const room = Math.max(0, ECONOMY.studyDailyCap - earnedSoFar);
        const reward = clamp(studyReward(minutes), 0, room);
        set({
          treats: s.treats + reward,
          earnedToday: earnedSoFar + reward,
          earnedDate: today,
          studySessions: [...s.studySessions, { date: today, minutes, ...(opts?.pomodoro && { pomodoro: true }) }],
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

      openNote: () => set({ noteDate: todayKey() }),

      drawFact: () => {
        const total = en.catFacts.length;
        const recent = get().recentFacts;
        const fresh = Array.from({ length: total }, (_, i) => i).filter((i) => !recent.includes(i));
        const pool = fresh.length > 0 ? fresh : Array.from({ length: total }, (_, i) => i);
        const index = pool[Math.floor(Math.random() * pool.length)];
        // 사실의 절반쯤을 보고 나서야 같은 사실이 다시 나올 수 있다
        set({ recentFacts: [index, ...recent].slice(0, Math.floor(total / 2)) });
        return index;
      },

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
        if (s.treats < price) return false;
        set({ treats: s.treats - price, ownedFurniture: [...s.ownedFurniture, id] });
        return true;
      },

      placeFurniture: (slot, id) =>
        set((s) => {
          const item = furnitureById(id);
          const owned = ownedCount(s.ownedFurniture, id);
          if (!item || owned === 0) return {};
          const fit = fitAt(slot, item);
          if (!fit) return {};
          // 새 가구가 차지할 칸에 있던 가구는 뺀다
          const occ = occupancy(s.placedFurniture, s.furnitureRotation);
          const next = { ...s.placedFurniture };
          const rots = { ...s.furnitureRotation };
          for (const cell of footprint(fit.anchor, item, fit.rot) ?? [fit.anchor]) {
            const other = occ.get(cell);
            if (other) {
              delete next[other];
              delete rots[other];
            }
          }
          // 남는 게 없으면 놓지 않는다 (다른 자리 것을 빼 오지 않는다)
          if (placedCount(next, id) >= owned) return {};
          next[fit.anchor] = id;
          if (fit.rot) rots[fit.anchor] = fit.rot;
          else delete rots[fit.anchor];
          return { placedFurniture: next, furnitureRotation: rots };
        }),

      removeFurniture: (slot) =>
        set((s) => {
          const next = { ...s.placedFurniture };
          const rots = { ...s.furnitureRotation };
          delete next[slot];
          delete rots[slot];
          return { placedFurniture: next, furnitureRotation: rots };
        }),

      moveFurniture: (from, to) => {
        const s = get();
        const id = s.placedFurniture[from];
        const item = id ? furnitureById(id) : undefined;
        if (!id || !item) return null;
        const rot = s.furnitureRotation[from] ?? 0;
        const next = { ...s.placedFurniture };
        const rots = { ...s.furnitureRotation };
        delete next[from];
        delete rots[from];
        const fit = fitAt(to, item, [rot, ...ROTATIONS.filter((r) => r !== rot)]);
        if (!fit) return null;
        // 옮겨 갈 칸을 차지한 다른 가구는 뺀다
        const occ = occupancy(next, rots);
        for (const cell of footprint(fit.anchor, item, fit.rot) ?? [fit.anchor]) {
          const other = occ.get(cell);
          if (other) {
            delete next[other];
            delete rots[other];
          }
        }
        next[fit.anchor] = id;
        if (fit.rot) rots[fit.anchor] = fit.rot;
        set({ placedFurniture: next, furnitureRotation: rots });
        return fit.anchor;
      },

      rotateFurniture: (slot) => {
        const s = get();
        const id = s.placedFurniture[slot];
        const turn = id ? nextRotation(slot, s.placedFurniture, s.furnitureRotation) : null;
        if (!id || !turn) return null;
        const next = { ...s.placedFurniture };
        const rots = { ...s.furnitureRotation };
        delete next[slot];
        delete rots[slot];
        next[turn.anchor] = id;
        if (turn.rot) rots[turn.anchor] = turn.rot;
        set({ placedFurniture: next, furnitureRotation: rots });
        return turn.anchor;
      },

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
        const run = get().pomodoro;
        if (run && run.phase === 'focus') {
          endPomodoroRound(run, session, outcome);
          return;
        }
        if (outcome === 'done') {
          const treats = get().completeStudy(session.minutes);
          const capped = treats < studyReward(session.minutes);
          const factIndex = get().drawFact();
          set({
            focusSession: null,
            focusResult: { kind: 'done', minutes: session.minutes, treats, capped, factIndex },
          });
        } else {
          // 보상은 없지만, 집중한 시간만큼은 Activity log에 남긴다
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

      startPomodoro: (plan, speed) => {
        set({
          pomodoro: {
            plan,
            speed,
            round: 1,
            results: [],
            phase: 'focus',
            breakStartedAt: 0,
            breakMinutes: 0,
            treats: 0,
            bonus: 0,
            capped: false,
            focusedMinutes: 0,
            last: null,
            factIndex: -1,
          },
        });
        get().startFocus(plan.focusMinutes, speed);
      },

      nextPomodoroRound: () => {
        const run = get().pomodoro;
        if (!run || run.phase === 'focus' || run.phase === 'finished') return;
        // 쉬는 중이면 이번 회차는 끝난 것 → 다음 회차로. 놓친 뒤(next)면 이미 round가 다음 회차
        const round = run.phase === 'break' ? run.round + 1 : run.round;
        if (round > run.plan.rounds) {
          get().finishPomodoro();
          return;
        }
        set({ pomodoro: { ...run, round, phase: 'focus', last: null } });
        get().startFocus(run.plan.focusMinutes, run.speed);
      },

      finishPomodoro: () => {
        const run = get().pomodoro;
        if (!run || run.phase === 'finished') return;
        if (run.phase === 'focus' && get().focusSession) get().endFocus('gaveUp');
        const now = get().pomodoro ?? run;
        // 마지막 회차를 그만둔 경우는 endFocus가 이미 결과로 보냈다
        if (now.phase === 'finished') return;
        const factIndex = now.results.includes('done') ? get().drawFact() : -1;
        set({ pomodoro: { ...now, phase: 'finished', factIndex } });
      },

      clearPomodoro: () => set({ pomodoro: null }),

      saveCatLook: (look) => set((s) => ({ catCreated: true, cat: { ...s.cat, ...look } })),

      resetData: () => set(createInitialData()),
      };
    },
    {
      name: 'purrlog-game',
      version: 13,
      migrate: (persisted, version) => {
        const data = persisted as GameData;
        // v1: 털색이 'orange' 같은 자유 문자열이었음 → 정의된 id로 맞춘다
        if (version < 2 && data?.cat) {
          if (!isFurColorId(data.cat.furColor)) data.cat.furColor = DEFAULT_FUR_COLOR;
          if (!isPatternId(data.cat.pattern)) data.cat.pattern = DEFAULT_PATTERN;
        }
        // v13: 무늬가 solid / stripes로 바뀌고 무늬 색이 생겼다. 예전 'tabby'는 그림이 없어 무늬 없이 보였으므로 solid
        if (version < 13 && data?.cat) {
          if (!isPatternId(data.cat.pattern)) data.cat.pattern = DEFAULT_PATTERN;
          if (!isPatternColorId(data.cat.patternColor)) data.cat.patternColor = DEFAULT_PATTERN_COLOR;
        }
        // v11: 몸집 추가. 예전 고양이는 보통 몸집
        if (version < 11 && data?.cat && !isBodyTypeId(data.cat.bodyType)) data.cat.bodyType = DEFAULT_BODY_TYPE;
        // v3: catCreated 추가. 예전 데이터는 고양이를 직접 만든 적이 없으므로 만들기 화면부터 보여준다
        if (version < 3 && data) data.catCreated = false;
        // v4: 자리 이름을 '방 id:자리 id'로 (방이 늘어나도 겹치지 않게)
        // v6: 바닥 자리를 3×3 칸으로 (가장 가까운 칸으로 옮긴다). 모르는 자리는 버린다.
        // v5(책상 주기)보다 먼저 해야 새 자리 이름으로 빈 칸을 찾는다
        if (version < 6 && data?.placedFurniture) {
          const next: Partial<Record<SlotId, FurnitureId>> = {};
          for (const [old, item] of Object.entries(data.placedFurniture as Record<string, FurnitureId>)) {
            const v4 = version < 4 ? (LEGACY_SLOT_IDS[old] ?? old) : old;
            const id = toGrid4(FLOOR_SLOT_RENAMES[v4] ?? v4, false);
            if (isSlotId(id)) next[id] = item;
            else {
              const cell = nearestWallCell(v4, (c) => !!next[c]);
              if (cell) next[cell] = item;
            }
          }
          data.placedFurniture = next;
        } else if (version < 10 && data?.placedFurniture) {
          // v9: 바닥 3×3 칸 이름 → 5×5 칸 (아래에서 큰 가구 자리를 다시 맞춘다). v10: 벽 자리 → 벽 칸
          const next: Partial<Record<SlotId, FurnitureId>> = {};
          const rots: Rotations = {};
          for (const [old, item] of Object.entries(data.placedFurniture as Record<string, FurnitureId>)) {
            const id = toGrid4(old, version >= 9);
            if (!isSlotId(id)) {
              // v10: 예전 벽·선반 자리 → 가장 가까운 벽 칸
              const cell = nearestWallCell(old, (c) => !!next[c]);
              if (cell) next[cell] = item;
              continue;
            }
            next[id] = item;
            const rot = (data.furnitureRotation as Record<string, Rotation> | undefined)?.[old];
            if (rot) rots[id] = rot;
          }
          data.placedFurniture = next;
          data.furnitureRotation = rots;
        }
        // v5: 고정 공부 책상이 Desk 가구가 됐다. 하나도 없으면 하나 주고 침실에 놓는다
        if (version < 5 && data) {
          const owned: FurnitureId[] = data.ownedFurniture ?? [];
          const placed: Partial<Record<SlotId, FurnitureId>> = data.placedFurniture ?? {};
          if (!owned.includes('desk')) {
            data.ownedFurniture = [...owned, 'desk'];
            // 침실 책상 자리가 차 있으면 침실의 다른 빈 바닥 자리, 그것도 없으면 다른 방의 빈 바닥 자리
            const free = [STARTER_DESK_SLOT, ...(Object.keys(ROOM_SLOTS) as SlotId[])].find(
              (id) => !placed[id] && ROOM_SLOTS[id].kind === 'floor' && !ROOM_SLOTS[id].flat,
            );
            if (free && !Object.values(placed).includes('desk')) data.placedFurniture = { ...placed, [free]: 'desk' };
          }
        }
        // v7: 밥그릇이 고정 그림에서 가구가 됐다. 예전 사용자에게는 하나 주고 예전 자리 근처(거실 앞 왼쪽)에 놓는다
        if (version < 7 && data) {
          const owned: FurnitureId[] = data.ownedFurniture ?? [];
          const placed: Partial<Record<SlotId, FurnitureId>> = data.placedFurniture ?? {};
          if (!owned.includes('food_bowl')) {
            data.ownedFurniture = [...owned, 'food_bowl'];
            const free = (['living:r3_c0', ...(Object.keys(ROOM_SLOTS) as SlotId[])] as SlotId[]).find(
              (id) => isSlotId(id) && !placed[id] && ROOM_SLOTS[id].kind === 'floor' && !ROOM_SLOTS[id].flat,
            );
            if (free) data.placedFurniture = { ...placed, [free]: 'food_bowl' };
          }
        }
        // v10·v11 → v12: 바닥 5×5 칸 → 4×4 칸
        if (version >= 10 && version < 12 && data?.placedFurniture) {
          const next: Partial<Record<SlotId, FurnitureId>> = {};
          const rots: Rotations = {};
          const oldRots = (data.furnitureRotation ?? {}) as Record<string, Rotation>;
          // 겹친 칸은 일단 보관함으로 (아래에서 빈 칸을 찾아 다시 놓는다)
          const bumped: [SlotId, FurnitureId, Rotation][] = [];
          for (const [old, item] of Object.entries(data.placedFurniture as Record<string, FurnitureId>)) {
            const id = toGrid4(old, true);
            if (!isSlotId(id)) continue;
            if (next[id]) bumped.push([id, item, oldRots[old] ?? 0]);
            else {
              next[id] = item;
              if (oldRots[old]) rots[id] = oldRots[old];
            }
          }
          for (const [near, item, rot] of bumped) {
            const room = near.split(':')[0];
            const spot = (Object.keys(ROOM_SLOTS) as SlotId[]).find(
              (c) => c.startsWith(`${room}:`) && !occupancy(next, rots).has(c) && fitsSlot(furnitureById(item)!, ROOM_SLOTS[c]),
            );
            if (spot) {
              next[spot] = item;
              if (rot) rots[spot] = rot;
            }
          }
          data.placedFurniture = next;
          data.furnitureRotation = rots;
        }
        // v8·v9·v12: 큰 가구(침대·책상·소파·식탁)가 여러 칸을 차지한다. 방향을 지키며 들어갈 자리로 옮기고, 자리가 없으면 뺀다
        // (칸 수가 바뀌면 다른 가구와 겹치거나 방 밖으로 나갈 수 있어서 다시 맞춘다)
        if (version < 12 && data?.placedFurniture) {
          const placed: Partial<Record<SlotId, FurnitureId>> = { ...data.placedFurniture };
          const rots: Rotations = { ...(version < 8 ? {} : (data.furnitureRotation ?? {})) };
          for (const [anchor, id] of Object.entries(placed) as [SlotId, FurnitureId][]) {
            const item = furnitureById(id);
            if (!item?.foot) continue;
            const rot = rots[anchor] ?? 0;
            delete placed[anchor];
            delete rots[anchor];
            const occ = occupancy(placed, rots);
            const free = (cell: SlotId) => !occ.has(cell);
            const room = anchor.split(':')[0];
            const order = [rot, ...ROTATIONS.filter((r) => r !== rot)];
            const fit =
              fitAt(anchor, item, order, free) ??
              (Object.keys(ROOM_SLOTS) as SlotId[])
                .filter((cell) => cell.startsWith(`${room}:`))
                .map((cell) => fitAt(cell, item, order, free))
                .find((f) => f !== null) ??
              null;
            if (fit) {
              placed[fit.anchor] = id;
              if (fit.rot) rots[fit.anchor] = fit.rot;
            }
          }
          data.placedFurniture = placed;
          data.furnitureRotation = rots;
        }
        return data;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        addTreats,
        spendTreats,
        completeStudy,
        completeRest,
        logRest,
        petCat,
        finishOnboarding,
        setSoundOn,
        touchVisit,
        drawFact,
        openNote,
        feedCat,
        buyFurniture,
        placeFurniture,
        removeFurniture,
        rotateFurniture,
        moveFurniture,
        startFocus,
        setFocusBackgroundAt,
        endFocus,
        clearFocusResult,
        startPomodoro,
        nextPomodoroRound,
        finishPomodoro,
        clearPomodoro,
        saveCatLook,
        resetData,
        ...data
      }) => data,
    },
  ),
);
