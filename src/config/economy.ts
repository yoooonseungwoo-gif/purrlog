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

  /** 공부로 하루에 벌 수 있는 최대 Treats */
  studyDailyCap: 80,

  /** 명상 1분당 Treats */
  meditationTreatsPerMinute: 2,

  /** 하루 첫 쓰다듬기 보상 */
  firstPetOfDayTreats: 2,

  /** 쓰다듬기 한 번(문지르기 한 번)에 오르는 애정도 */
  petAffectionPerStroke: 1,

  /** 쓰다듬기로 하루에 올릴 수 있는 최대 애정도 */
  petAffectionDailyCap: 10,

  /** 음식 가격 (Treats) */
  foodPrice: {
    meal: 3,
    snack: 8,
  },
} as const;

/** 공부 분 수에 대한 보상 (상한 적용 전). 소수점은 버린다. */
export function studyReward(minutes: number): number {
  const { sessionMinutes, treatsPerSession } = ECONOMY.focus;
  return Math.floor((Math.max(0, minutes) * treatsPerSession) / sessionMinutes);
}
