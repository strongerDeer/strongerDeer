'use client';

import { useEffect } from 'react';

import { getVisitEvents, trackEvent } from '@/lib/visitStore';

// 화면엔 아무것도 그리지 않고, 방문 기록만 모은다
// 버튼마다 onClick을 고치지 않고, data-track이 붙은 요소의 클릭을 document 한 곳에서 받는다 (이벤트 위임)
export function VisitTracker() {
  useEffect(() => {
    // 개발 모드(Strict Mode)에선 effect가 두 번 돌아서, 이미 기록이 있으면 '페이지 열기'를 또 넣지 않는다
    if (getVisitEvents().length === 0) trackEvent('페이지 열기');

    const handleClick = (event: MouseEvent) => {
      // 누른 곳이 버튼 안의 아이콘·글자여도 가장 가까운 data-track 요소를 찾는다
      const target = event.target;
      if (!(target instanceof Element)) return;
      const tracked = target.closest<HTMLElement>('[data-track]');
      if (tracked?.dataset.track) trackEvent(tracked.dataset.track);
    };

    const handleVisibilityChange = () => {
      trackEvent(document.hidden ? '탭을 떠남' : '탭으로 돌아옴');
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return null;
}
