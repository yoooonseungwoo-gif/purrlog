/**
 * 보상·가격·하루 상한 등 경제 수치는 모두 이 파일에만 둔다.
 */
export const ECONOMY = {
  /** 처음 앱을 켰을 때 주는 Treats */
  startingTreats: 30,

  /** 집중(공부) 보상: sessionMinutes분 완료 시 treatsPerSession, 분당 비례 */
  focus: {
    sessionMinutes: 25,
    treatsPerSession: 10,
  },

  /** 집중 타이머 목표 시간 (분) */
  focusTime: {
    /** 빠른 선택 버튼 */
    presets: [15, 25, 50],
    defaultMinutes: 25,
    min: 5,
    max: 120,
    /** − / + 버튼 한 번에 바뀌는 분 */
    step: 5,
  },

  /**
   * 포모도로: 집중과 휴식을 번갈아 rounds번. 마지막 회차가 끝나면 긴 휴식.
   * 회차마다 공부 보상(studyReward)을 바로 주고, 모든 회차를 끝내면 setBonusTreats를 더 준다.
   * (하루 상한은 공부와 같이 쓴다)
   */
  pomodoro: {
    presets: {
      classic: { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
      deep: { focusMinutes: 50, breakMinutes: 10, longBreakMinutes: 20, rounds: 2 },
    },
    /** Custom에서 고를 수 있는 범위 */
    custom: {
      focusMinutes: { min: 10, max: 60, step: 5 },
      breakMinutes: { min: 3, max: 20, step: 1 },
      rounds: { min: 2, max: 6, step: 1 },
      longBreakMinutes: 15,
    },
    setBonusTreats: 10,
  },

  /** 집중 중 앱을 벗어나도 실패가 아닌 시간 (초, 실제 시간) */
  focusBackgroundGraceSeconds: 30,

  /** 공부로 하루에 벌 수 있는 최대 Treats */
  studyDailyCap: 80,

  /** 명상 1분당 Treats (끝까지 했을 때만. 하루 상한은 공부와 같이 쓴다) */
  meditationTreatsPerMinute: 2,

  /** 함께 쉬기(호흡 명상) 시간 설정 */
  meditation: {
    presets: [3, 5, 10],
    defaultMinutes: 5,
    minMinutes: 1,
    maxMinutes: 30,
    /** 들숨·날숨 길이(초) */
    inhaleSeconds: { default: 4, min: 2, max: 10 },
    exhaleSeconds: { default: 6, min: 2, max: 12 },
  },

  /** 하루 첫 쓰다듬기 보상 */
  firstPetOfDayTreats: 2,

  /** 쓰다듬기 한 번(문지르기 한 번)에 오르는 애정도 */
  petAffectionPerStroke: 1,

  /** 쓰다듬기로 하루에 올릴 수 있는 최대 애정도 */
  petAffectionDailyCap: 10,

  /**
   * 친밀도(하트) 레벨. 하트는 쓰지 않고 쌓이기만 한다.
   * levelHearts[i] = 레벨 i+1에서 다음 레벨까지 필요한 하트. 끝을 넘으면 afterLast씩
   */
  bond: {
    levelHearts: [10, 20, 30, 40, 50],
    afterLast: 60,
  },

  /** 가구 가격 (Treats). 키는 src/features/furniture/catalog.ts의 가구 id */
  furniturePrice: {
    /** 밥그릇: 처음엔 없어서 가게에서 사서 놓아야 밥을 줄 수 있다 */
    food_bowl: 10,
    cushion: 30,
    plant: 40,
    rug: 60,
    window: 60,
    curtain_window: 90,
    picture_frame: 80,
    scratcher: 100,
    cat_cave: 150,
    small_cat_tower: 200,
    big_cat_tower: 400,
    wall_shelf: 120,
    cat_walk: 180,
    bed: 250,
    sofa: 220,
    tv: 180,
    desk: 150,
    bookshelf: 140,
    floor_lamp: 70,
    fridge: 200,
    dining_table: 160,
    wall_clock: 50,
    poster: 40,
  },

  /** 음식 가격 (Treats) */
  foodPrice: {
    meal: 3,
    snack: 8,
  },

  /** 포만감 (0~100) */
  fullness: {
    max: 100,
    /** 한 시간에 줄어드는 양. 7.5면 8시간에 100 → 40 */
    decayPerHour: 7.5,
    /** 이 값보다 낮으면 배고파서 시무룩한 표정 */
    hungryBelow: 30,
    /** 이 값 이상이면 배불러서 Meal을 못 준다 (Treats 낭비 방지) */
    fullAt: 95,
    /** 처음 시작할 때 포만감: hungryBelow보다 조금 낮아 약간 배고프다 (밥그릇을 사서 밥을 주게) */
    start: 25,
  },

  /** 밥 효과 */
  food: {
    meal: { fullness: 35, affection: 0 },
    /** 간식: 포만감 대신 애정도 */
    snack: { fullness: 0, affection: 3 },
  },
} as const;

/** 공부 분 수에 대한 보상 (상한 적용 전). 소수점은 버린다. */
export function meditationReward(minutes: number): number {
  return Math.floor(Math.max(0, minutes) * ECONOMY.meditationTreatsPerMinute);
}

export function studyReward(minutes: number): number {
  const { sessionMinutes, treatsPerSession } = ECONOMY.focus;
  return Math.floor((Math.max(0, minutes) * treatsPerSession) / sessionMinutes);
}
