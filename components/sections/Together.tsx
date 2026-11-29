'use client';

import {
  Handshake,
  type LucideIcon,
  MessageCircle,
  Sprout,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Section } from '@/components/common/Section';

// 아이콘마다 자기 방식으로 한 번 춤춘다. 이름은 globals.css의 --animate-… 와 짝
// Tailwind는 코드에 '그대로 적힌' 클래스 이름만 찾아서 만들기 때문에, 조립하지 않고 통째로 적는다
const DANCE_CLASS = {
  wiggle: 'motion-safe:animate-wiggle',
  bounce: 'motion-safe:animate-bounce-once',
  grow: 'motion-safe:animate-grow-in',
} as const;

type Dance = keyof typeof DANCE_CLASS;

type TeamTrait = {
  icon: LucideIcon;
  text: string;
  dance: Dance;
};

const TEAM_TRAITS: TeamTrait[] = [
  {
    icon: Handshake,
    text: '디자이너·개발자 경계 없이, 아이디어부터 출시 이후까지 같이 만드는 팀',
    dance: 'wiggle', // 악수하듯 흔들기
  },
  {
    icon: MessageCircle,
    text: '의견이 자유롭게 오가고, 말 안 해도 착착 통하는 팀 (맛집 탐방은 덤)',
    dance: 'bounce', // 말풍선이 통통
  },
  {
    icon: Sprout,
    text: '새로운 걸 배우는 걸 반기고, 같이 성장하는 팀',
    dance: 'grow', // 새싹이 쑥
  },
];

// 목록이 이만큼 보이면 '들어왔다'로 친다
const ENTER_THRESHOLD = 0.6;
// 줄이 차례로 올라오는 흐름에 맞춰, 아이콘 춤도 한 줄씩 늦게 시작
const DANCE_STAGGER_MS = 150;

export function Together() {
  const listRef = useRef<HTMLUListElement>(null);
  // 줄마다 춤 시작을 몇 ms 늦출지. null = 지금은 안 춤
  // 춤이 끝나면 null로 돌려놔야 다음에 클래스를 다시 붙였을 때 처음부터 재생된다
  const [danceDelays, setDanceDelays] = useState<(number | null)[]>(() =>
    TEAM_TRAITS.map(() => null)
  );

  function setDanceDelayAt(index: number, delayMs: number | null) {
    setDanceDelays((prev) =>
      prev.map((value, i) => (i === index ? delayMs : value))
    );
  }

  // 화면에 처음 들어올 때 세 줄 모두 한 번씩 춤춘다 (한 번만)
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // 줄이 차례로 올라오듯 춤도 한 줄씩 늦게
        setDanceDelays(TEAM_TRAITS.map((_, i) => i * DANCE_STAGGER_MS));
        observer.disconnect();
      },
      { threshold: ENTER_THRESHOLD }
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <Section
      id='together'
      label='같이 일하면'
      title='이런 팀이면 신나게 일해요'
    >
      <ul
        ref={listRef}
        className='reveal-in-turn m-auto mt-4 flex w-full max-w-3xl flex-col gap-3'
      >
        {TEAM_TRAITS.map(({ icon: Icon, text, dance }, index) => {
          const delayMs = danceDelays[index];
          return (
            <li
              key={text}
              // 마우스를 올리면 그 줄 아이콘만 바로(늦춤 0) 다시 춤춘다
              onMouseEnter={() => setDanceDelayAt(index, 0)}
              className='rounded-lg bg-background-soft p-4 text-balance break-keep'
            >
              <Icon
                aria-hidden='true'
                onAnimationEnd={() => setDanceDelayAt(index, null)}
                style={
                  delayMs === null
                    ? undefined
                    : { animationDelay: `${delayMs}ms` }
                }
                className={`mr-1.5 inline-block size-[1.15em] origin-[50%_80%] align-[-0.2em] text-accent ${
                  delayMs === null ? '' : DANCE_CLASS[dance]
                }`}
              />
              {text}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
