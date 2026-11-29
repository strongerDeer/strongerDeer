import { useSyncExternalStore } from 'react';

import { SECTION_NAV } from '@/data/sectionNav';
import {
  getScrollSamples,
  getSectionStay,
  getServerScrollSamples,
  getServerSectionStay,
  getServerVisitEvents,
  getVisitEvents,
  MIN_SEEN_MS,
  stayTimeOf,
  subscribeVisit,
} from '@/lib/visitStore';

// 방문 장부(원래 기록)를 읽고, 화면에 보여 줄 숫자로 바꾼다
// 대시보드 팝업과 간단 체험 카드 미리보기가 같이 쓴다 (계산이 한 곳에 있어야 두 화면 숫자가 같다)
export function useVisitSummary(now: number) {
  const events = useSyncExternalStore(
    subscribeVisit,
    getVisitEvents,
    getServerVisitEvents
  );
  const sectionStay = useSyncExternalStore(
    subscribeVisit,
    getSectionStay,
    getServerSectionStay
  );
  const scrollSamples = useSyncExternalStore(
    subscribeVisit,
    getScrollSamples,
    getServerScrollSamples
  );

  // 저장은 원래 기록만 하고, 숫자는 그릴 때 계산한다
  const sectionStays = SECTION_NAV.map(({ label, targetId }) => ({
    label,
    stayTime: stayTimeOf(sectionStay, targetId, now),
  }));
  const seenSectionCount = sectionStays.filter(
    ({ stayTime }) => stayTime >= MIN_SEEN_MS
  ).length;
  // 가장 오래 머문 섹션 (1초 넘게 본 섹션이 하나도 없으면 null)
  const longestSection = sectionStays.reduce<
    (typeof sectionStays)[number] | null
  >(
    (longest, section) =>
      section.stayTime >= MIN_SEEN_MS &&
      section.stayTime > (longest?.stayTime ?? 0)
        ? section
        : longest,
    null
  );
  const clickCount = events.filter(({ kind }) => kind === 'click').length;
  const deepestDepth = Math.max(0, ...scrollSamples.map(({ depth }) => depth));

  return {
    events,
    sectionStay,
    scrollSamples,
    seenSectionCount,
    longestSection,
    clickCount,
    deepestDepth,
  };
}
