import { useEffect, useState } from 'react';

import { SECTION_NAV } from '@/data/sectionNav';
import { clamp01 } from '@/lib/motion';

// 점 목차(useActiveSection)와 같은 기준: 섹션 윗변이 화면 위에서 40% 선에 닿으면 그 섹션이 '지금 섹션'
const ACTIVE_LINE_RATIO = 0.4;

export type SectionDepth = {
  targetId: string;
  label: string;
  startDepth: number; // 이 섹션이 지금 섹션이 되기 시작하는 깊이 (0 = 맨 위, 1 = 맨 아래)
};

// 섹션마다 '페이지 깊이 몇 %부터 이 섹션인지'를 잰다. 스크롤 여정 세로축을 섹션 이름으로 그릴 때 쓴다
// 깊이는 VisitTracker와 같은 계산: 스크롤한 거리 ÷ 스크롤할 수 있는 전체 거리
export function useSectionDepths() {
  const [sectionDepths, setSectionDepths] = useState<SectionDepth[]>([]);

  useEffect(() => {
    const measure = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;

      setSectionDepths(
        SECTION_NAV.map(({ targetId, label }) => {
          const section = document.getElementById(targetId);
          // 페이지 맨 위에서 섹션 윗변까지 거리 = 화면 기준 위치 + 지금 스크롤한 거리
          const sectionTop = section
            ? section.getBoundingClientRect().top + window.scrollY
            : 0;
          // 섹션 윗변이 40% 선에 닿을 때의 스크롤 거리 → 깊이로
          const scrollWhenActive =
            sectionTop - window.innerHeight * ACTIVE_LINE_RATIO;
          return {
            targetId,
            label,
            startDepth: clamp01(scrollWhenActive / scrollable),
          };
        })
      );
    };

    // 페이지 크기가 바뀌면(창 크기·글자 크기·이미지 로딩) 다시 잰다. 관찰을 시작할 때 한 번 바로 불린다
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);

  return sectionDepths;
}

// 이 깊이는 어느 섹션인가 = 시작 깊이가 이 깊이 이하인 섹션 중 마지막
export function sectionAtDepth(sectionDepths: SectionDepth[], depth: number) {
  return sectionDepths.findLast(({ startDepth }) => startDepth <= depth);
}

// 깊이(0~1) → 세로축 위치(0~1). 섹션마다 같은 높이를 나눠 준다
// 실제 깊이 그대로 그리면 긴 섹션(소개는 페이지의 약 30%)이 축을 다 차지하고, 짧은 섹션(연락)은 이름 쓸 자리도 없다
// 예: 섹션 7개 중 3번째 섹션의 딱 절반 지점 → (2 + 0.5) ÷ 7
export function depthToSectionAxis(
  sectionDepths: SectionDepth[],
  depth: number
) {
  if (sectionDepths.length === 0) return depth; // 아직 못 쟀으면 실제 깊이 그대로

  const index = Math.max(
    0,
    sectionDepths.findLastIndex(({ startDepth }) => startDepth <= depth)
  );
  const start = sectionDepths[index].startDepth;
  const end = sectionDepths[index + 1]?.startDepth ?? 1;
  // 그 섹션 안에서 몇 % 내려왔나
  const withinSection = end > start ? (depth - start) / (end - start) : 0;

  return (index + withinSection) / sectionDepths.length;
}
