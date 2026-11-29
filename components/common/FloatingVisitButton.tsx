'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { VisitDashboardButton } from '@/components/common/VisitDashboardButton';
import {
  getServerVisitEvents,
  getVisitEvents,
  subscribeVisit,
} from '@/lib/visitStore';

// 이 섹션에 닿으면 버튼을 보여 준다 (첫 화면 인트로는 연출을 가리지 않게 비워 둔다)
const SHOW_FROM_SECTION_ID = 'balance-game';

// 화면 오른쪽 아래에 떠 있는 '내 방문 기록' 버튼. 어디서든 대시보드를 열 수 있게
export function FloatingVisitButton() {
  const [isVisible, setIsVisible] = useState(false);
  const events = useSyncExternalStore(
    subscribeVisit,
    getVisitEvents,
    getServerVisitEvents
  );
  // 배지 숫자 = 지금까지 누른 횟수 (누를 때마다 올라가서 '기록되고 있다'가 보인다)
  const clickCount = events.filter(({ kind }) => kind === 'click').length;

  // 밸런스 게임 섹션이 화면에 들어왔거나, 이미 그 위로 지나갔으면(top < 0) 보여 준다
  useEffect(() => {
    const section = document.getElementById(SHOW_FROM_SECTION_ID);
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting || entry.boundingClientRect.top < 0);
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <VisitDashboardButton
      variant='solid'
      size='sm'
      // 숨길 때는 inert: 안 보이는 버튼에 Tab 포커스가 가지 않게
      inert={!isVisible}
      className={`fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 shadow-card transition motion-safe:duration-300 ${
        isVisible
          ? 'opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      내 방문 기록
      {clickCount > 0 && (
        // key가 누른 횟수라서 숫자가 바뀔 때마다 새로 그려지고, 배지가 한 번 통통 튄다
        <span
          key={clickCount}
          className='ml-1.5 inline-block rounded-full bg-background px-1.5 text-xs text-foreground tabular-nums motion-safe:animate-bounce-once'
        >
          {clickCount}
          <span className='sr-only'>번 누름</span>
        </span>
      )}
    </VisitDashboardButton>
  );
}
