/**
 * 화면 문구 (영어). 고양이 말풍선 대사는 상황별로 모은다.
 * 고양이 대사 규칙: 짧고 귀엽게. 죄책감을 주는 말(왜 안 왔어, 서운해, 굶었어 등)은 쓰지 않는다.
 */
export const en = {
  catLines: {
    /** 아침 인사 (5시~11시) */
    morning: [
      'Good morning!',
      'Morning! Did you sleep well?',
      'Rise and shine!',
      'Hello, sunshine!',
      'A new day, yay!',
    ],
    /** 밤 인사 (20시~새벽 5시) */
    night: [
      'Good night soon?',
      'Sleepy time is cozy time.',
      'Sweet dreams later!',
      'The moon is pretty tonight.',
      "Let's rest well tonight.",
    ],
    /** 배고플 때 */
    hungry: [
      'Is it snack time?',
      'My tummy says hi!',
      'Something smells yummy...',
      'Food would be nice!',
      'Mew? Dinner?',
    ],
    /** Treats를 받았을 때 */
    treats: [
      'Treats! You did great!',
      'Yay, treats!',
      'So proud of you!',
      'We make a good team!',
      'Shiny new treats!',
    ],
    /** 오랜만에 들어왔을 때 */
    welcomeBack: [
      'Missed you!',
      "You're here! Yay!",
      'Welcome back!',
      'Hello again, friend!',
      "I'm so happy to see you!",
    ],
    /** 특별한 상황이 없을 때 (낮 시간) */
    anytime: [
      'Mew!',
      'Hi there!',
      'Pet me, maybe?',
      'I like this room.',
      'Purr...',
    ],
  },
  /** Study log 연속 일수 문구. 끊겨도 경고하지 않고 부드럽게 */
  streak: {
    none: 'Your first study session starts the log.',
    welcomeBack: 'Welcome back! Every day is a fresh start.',
    today: (days: number) => (days === 1 ? 'You studied today. Nice!' : `${days} days in a row. Nice!`),
    notYetToday: (days: number) =>
      days === 1 ? 'You studied yesterday. Ready when you are.' : `${days} days in a row. Ready when you are.`,
  },
} as const;
