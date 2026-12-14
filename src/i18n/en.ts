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
  /**
   * 공부·명상을 끝냈을 때 보여 주는 고양이 사실 ("Did you know?").
   * 확실한 것만, 한 문장으로 짧게. 잘 알려진 오해(우유를 좋아한다 등)는 넣지 않는다.
   */
  catFacts: [
    'Cats sleep about 12 to 16 hours a day.',
    'A cat purrs at about 25 to 150 vibrations per second.',
    'Cats have 32 muscles in each ear.',
    'Cats can turn their ears about 180 degrees.',
    'A group of kittens is called a kindle.',
    "Every cat's nose print is unique, like a fingerprint.",
    'Cats can jump about five times their own height.',
    'Most cats have five toes on each front paw and four on each back paw.',
    'Cats can spend up to half of their awake time grooming.',
    "Cats can't taste sweet things.",
    'Adult cats meow mostly to talk to people, not to other cats.',
    'A slow blink from a cat is a sign of trust. Try blinking back!',
    'Whiskers help a cat feel whether it can fit through a gap.',
    'Cats have a third eyelid that helps protect their eyes.',
    'Most kittens are born with blue eyes.',
    'Cats have about 230 bones. People have 206.',
    'The oldest known pet cat was buried in Cyprus about 9,500 years ago.',
    'Cats can see in light about six times dimmer than people need.',
    "A cat's heart beats about twice as fast as a person's.",
    'Many adult cats get an upset tummy from milk.',
    'Cats knead with their paws when they feel cozy, just like kittens do.',
    'A tail held straight up is a happy cat hello.',
    'Cats sweat only through their paw pads.',
    'That funny open-mouth face is a cat smelling the air.',
    "A cat's rough tongue works like a tiny comb.",
    'House cats share about 95% of their DNA with tigers.',
    'Cats chatter when they watch birds through a window.',
    'When a cat rubs its cheek on you, it is sharing its scent with family.',
    'About 4 out of 5 orange cats are boys.',
    'Calico cats are almost always girls.',
    'Cats can hear higher sounds than dogs can.',
    'Cats have a much stronger sense of smell than people.',
    'Kittens open their eyes when they are about one to two weeks old.',
    'Cats twist in the air to land on their feet. This is called the righting reflex.',
    "A cat's normal body temperature is about 38 to 39 °C.",
    'Cats use their whiskers to feel tiny movements in the air.',
    'Kittens sleep even more than grown-up cats.',
    'Cats often stretch right after waking up, just like people.',
  ],

  /**
   * 고양이가 어떤 행동을 할 때 잠깐 보여 주는 사실. 그 행동과 직접 이어지는 것만.
   * furniture: 그 가구를 샀을 때
   */
  behaviorFacts: {
    purr: [
      'Cats purr at about 25 to 150 vibrations per second.',
      'Cats purr when they are happy, and sometimes to calm themselves.',
      'Kittens can purr when they are only a few days old.',
    ],
    perch: [
      'Cats like high places because they can watch everything safely.',
      'Curved claws make cats great climbers.',
    ],
    eat: [
      'Cats have far fewer taste buds than people.',
      "Cats can't taste sweet things.",
      'Cats need meat to stay healthy. They are true carnivores.',
      'Many cats like to eat several small meals a day.',
    ],
    hop: [
      'Cats can jump about five times their own height.',
      "Strong back legs power a cat's big jumps.",
    ],
    run: [
      'House cats can sprint at nearly 50 km/h for short bursts.',
      'Cats walk and run on their toes.',
    ],
    meow: [
      'Adult cats meow mostly to talk to people, not to other cats.',
      'Many cats develop special meows just for their people.',
    ],
    furniture: {
      scratcher: [
        'Cats scratch to leave scent marks from glands in their paws.',
        "Scratching keeps a cat's claws healthy.",
      ],
      small_cat_tower: ['Cats like high places because they can watch everything safely.'],
      big_cat_tower: ['Curved claws make cats great climbers.'],
      cat_cave: ['Small, cozy spaces help cats feel safe and warm.'],
      cushion: [
        'Cats sleep about 12 to 16 hours a day.',
        'Cats love warm spots. Their comfy temperature is warmer than ours.',
      ],
      plant: ['Some plants, like lilies, are very dangerous for cats. Cat grass is a safe snack.'],
      rug: ['Cats knead soft things with their paws when they feel cozy.'],
    },
  },

  /** Activity log 연속 일수 문구. 끊겨도 경고하지 않고 부드럽게 */
  streak: {
    none: 'Your first study session starts the log.',
    welcomeBack: 'Welcome back! Every day is a fresh start.',
    today: (days: number) => (days === 1 ? 'You studied today. Nice!' : `${days} days in a row. Nice!`),
    notYetToday: (days: number) =>
      days === 1 ? 'You studied yesterday. Ready when you are.' : `${days} days in a row. Ready when you are.`,
  },
} as const;
