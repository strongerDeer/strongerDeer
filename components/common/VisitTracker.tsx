'use client';

import { useEffect, useRef } from 'react';

import { NAV_SECTION_IDS, SECTION_NAV } from '@/data/sectionNav';
import { useActiveSection } from '@/hooks/useActiveSection';
import { clamp01 } from '@/lib/motion';
import {
  enterSection,
  getVisitEvents,
  recordScrollDepth,
  TAB_BACK_EVENT,
  TAB_LEFT_EVENT,
  trackEvent,
} from '@/lib/visitStore';

// 스크롤 깊이는 1초에 한 번만 잰다 (스크롤 프레임마다 재면 1초에 60번 기록·알림이 생긴다)
const SCROLL_SAMPLE_MS = 1000;

// 지금 페이지 어디쯤인지 (0 = 맨 위, 1 = 맨 아래)
const currentScrollDepth = () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  return scrollable > 0 ? clamp01(window.scrollY / scrollable) : 0;
};

// 화면엔 아무것도 그리지 않고, 방문 기록만 모은다
// 버튼마다 onClick을 고치지 않고, data-track이 붙은 요소의 클릭을 document 한 곳에서 받는다 (이벤트 위임)
export function VisitTracker() {
  // 점 목차와 같은 기준(화면 위 40% 선)으로 지금 섹션을 찾고, 목차 칸 단위로 묶는다
  // (인트로 hero·이름 장면 stronger-deer는 둘 다 '소개' 한 칸)
  const activeId = useActiveSection(NAV_SECTION_IDS);
  const activeNavId =
    SECTION_NAV.find((item) => activeId && item.sectionIds.includes(activeId))
      ?.targetId ?? null;

  // 탭으로 돌아왔을 때 다시 들어갈 섹션 (리스너 안에서 최신 값을 읽으려고 ref에 둔다)
  const activeNavIdRef = useRef(activeNavId);

  // 섹션이 바뀌면 기록. 탭을 떠나 있는 동안은 시간을 세지 않는다
  useEffect(() => {
    activeNavIdRef.current = activeNavId;
    if (!document.hidden) enterSection(activeNavId);
  }, [activeNavId]);

  useEffect(() => {
    // 개발 모드(Strict Mode)에선 effect가 두 번 돌아서, 이미 기록이 있으면 '페이지 열기'를 또 넣지 않는다
    if (getVisitEvents().length === 0) trackEvent('페이지 열기', 'page');

    const handleClick = (event: MouseEvent) => {
      // 누른 곳이 버튼 안의 아이콘·글자여도 가장 가까운 data-track 요소를 찾는다
      const target = event.target;
      if (!(target instanceof Element)) return;
      const tracked = target.closest<HTMLElement>('[data-track]');
      if (tracked?.dataset.track) trackEvent(tracked.dataset.track, 'click');
    };

    const handleVisibilityChange = () => {
      trackEvent(document.hidden ? TAB_LEFT_EVENT : TAB_BACK_EVENT, 'page');
      // 떠나면 지금 섹션 시간을 멈추고, 돌아오면 보던 섹션부터 다시 센다
      enterSection(document.hidden ? null : activeNavIdRef.current);
    };

    const sampleScroll = () => {
      if (!document.hidden) recordScrollDepth(currentScrollDepth());
    };
    sampleScroll(); // 들어온 순간(0초)의 위치도 한 점
    const scrollTimer = setInterval(sampleScroll, SCROLL_SAMPLE_MS);

    document.addEventListener('click', handleClick);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearInterval(scrollTimer);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return null;
}
