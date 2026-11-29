'use client';

import { useMemo } from 'react';

import { pickScaleMs } from '@/components/common/SectionStayBars';
import { VisitDashboardButton } from '@/components/common/VisitDashboardButton';
import { toEnvironmentRows } from '@/components/common/VisitEnvironmentList';
import { DemoCard } from '@/components/sections/demoSections/DemoCard';
import { SECTION_NAV } from '@/data/sectionNav';
import { useIsClient } from '@/hooks/useIsClient';
import { useNow } from '@/hooks/useNow';
import { useVisitSummary } from '@/hooks/useVisitSummary';
import { formatDuration } from '@/lib/formatDuration';
import { openVisitDashboard } from '@/lib/visitDashboardStore';
import { readVisitEnvironment } from '@/lib/visitEnvironment';
import { MIN_SEEN_MS, stayTimeOf } from '@/lib/visitStore';

// 미리보기도 1초마다 새로 그린다 (머문 시간이 늘어나는 게 카드에서도 보이게)
const TICK_MS = 1000;
// 아직 안 본 섹션 막대도 바닥에 살짝 보이게 하는 최소 높이(%)
const MIN_BAR_PERCENT = 6;
// 카드에는 자리가 좁아서 환경 중 이 4가지만 보여 준다 (나머지는 팝업에서)
const CARD_ENVIRONMENT_LABELS = [
  '기기',
  '브라우저',
  '들어온 경로',
  '들어온 시각',
];
const CHIP_CLASS =
  'flex min-w-0 items-center gap-1.5 rounded-tile bg-background-card px-2.5 py-1.5 text-xs';

// 간단 체험 03: 내 방문 대시보드 미리보기 카드. 누르면 큰 대시보드 팝업이 열린다
export function Dashboard() {
  const isClient = useIsClient();
  const tickingNow = useNow(TICK_MS);
  // 서버가 미리 그린 첫 화면은 0초. 브라우저에서 이어받은 뒤부터 진짜 시간을 쓴다
  const now = isClient ? tickingNow : 0;
  const { sectionStay, seenSectionCount, clickCount } = useVisitSummary(now);
  // 환경은 브라우저에서만 읽을 수 있어서(window·navigator) 이어받은 뒤 한 번만 읽는다
  const environmentRows = useMemo(
    () =>
      isClient
        ? toEnvironmentRows(readVisitEnvironment()).filter(({ label }) =>
            CARD_ENVIRONMENT_LABELS.includes(label)
          )
        : null,
    [isClient]
  );

  const kpis = [
    { label: '머문 시간', value: formatDuration(now) },
    { label: '본 섹션', value: `${seenSectionCount} / ${SECTION_NAV.length}` },
    { label: '누른 것', value: `${clickCount}번` },
  ];

  // 섹션마다 머문 시간 → 막대 높이(%). 눈금은 팝업 막대와 같은 규칙
  const stayTimes = SECTION_NAV.map(({ targetId }) =>
    stayTimeOf(sectionStay, targetId, now)
  );
  const scaleMs = pickScaleMs(Math.max(...stayTimes));

  return (
    <DemoCard
      index={3}
      id='dashboard'
      category='NOVERA 대시보드'
      title='내 방문 대시보드'
      description='들어온 순간을 0초로 놓고, 지금까지 어디서 얼마나 머물고 뭘 눌렀는지 보여드려요. 어디에도 저장하지 않아요.'
      action={
        <VisitDashboardButton variant='solid' size='sm' className='mt-1.5'>
          대시보드 열기
        </VisitDashboardButton>
      }
    >
      <button
        type='button'
        onClick={openVisitDashboard}
        data-track='대시보드 미리보기 열기'
        className='flex w-full cursor-pointer flex-col gap-3 rounded-2xl border border-transparent bg-background-soft p-4.5 text-left transition hover:border-accent motion-safe:hover:-translate-y-0.5 md:min-h-108'
      >
        <span
          aria-hidden='true'
          className='flex items-center gap-1.5 text-sm font-bold text-foreground-muted'
        >
          <span className='size-2 rounded-full bg-[#2fb67c]' />
          지금 이 방문
        </span>

        <span aria-hidden='true' className='grid grid-cols-3 gap-2'>
          {kpis.map(({ label, value }) => (
            <span
              key={label}
              className='block rounded-tile bg-background-card px-2.5 py-2'
            >
              <span className='block text-xs text-foreground-muted'>
                {label}
              </span>
              <span className='block text-xl font-extrabold tabular-nums'>
                {value}
              </span>
            </span>
          ))}
        </span>

        {/* 들어온 환경 칩 4개. 서버가 그린 첫 화면에선 같은 크기의 '확인 중' 칩으로 자리만 잡는다(덜컹임 방지) */}
        <span aria-hidden='true' className='grid grid-cols-2 gap-1.5'>
          {environmentRows
            ? environmentRows.map(({ icon: Icon, label, value }) => (
                <span key={label} className={CHIP_CLASS}>
                  <Icon aria-hidden className='size-3.5 shrink-0 text-accent' />
                  {/* 좁은 화면에서 잘리지 않게 말줄임 대신 두 줄로 */}
                  <span className='min-w-0 leading-snug break-keep'>
                    {value}
                  </span>
                </span>
              ))
            : CARD_ENVIRONMENT_LABELS.map((label) => (
                <span
                  key={label}
                  className={`${CHIP_CLASS} text-foreground-muted`}
                >
                  확인 중…
                </span>
              ))}
        </span>

        {/* 섹션별 머문 시간을 세로 막대로 작게. 1초 이상 본 섹션만 색을 칠한다 */}
        <span
          aria-hidden='true'
          className='flex justify-between text-xs text-foreground-muted'
        >
          <span>섹션별 머문 시간</span>
          <span>막대 끝 = {formatDuration(scaleMs)}</span>
        </span>
        {/* PC에서는 다른 카드와 높이를 맞추느라 남는 공간을 막대 칸이 채운다(flex-1)
            막대 높이 %가 이 칸 높이를 기준으로 잡히도록, 막대 줄은 absolute로 칸에 꽉 채운다 */}
        <span aria-hidden='true' className='relative -mt-1 min-h-16 flex-1'>
          <span className='absolute inset-0 flex items-end gap-1 border-t border-dashed border-line'>
            {stayTimes.map((stayTime, index) => {
              const hasStayed = stayTime >= MIN_SEEN_MS;
              const heightPercent = Math.max(
                MIN_BAR_PERCENT,
                (stayTime / scaleMs) * 100
              );
              return (
                <span
                  key={SECTION_NAV[index].targetId}
                  style={{
                    height: `${hasStayed ? heightPercent : MIN_BAR_PERCENT}%`,
                  }}
                  className={`flex-1 rounded-t-[3px] transition-[height] ${hasStayed ? 'bg-accent' : 'bg-line'}`}
                />
              );
            })}
          </span>
        </span>
        {/* 막대 아래 섹션 짧은 이름. 지금 보는 섹션은 강조색 */}
        <span aria-hidden='true' className='-mt-2 flex gap-1'>
          {SECTION_NAV.map(({ targetId, shortLabel }) => (
            <span
              key={targetId}
              className={`flex-1 truncate text-center text-[11px] ${
                sectionStay.current?.id === targetId
                  ? 'font-bold text-accent'
                  : 'text-foreground-muted'
              }`}
            >
              {shortLabel}
            </span>
          ))}
        </span>

        {/* 버튼 이름 = 이 줄. 미리보기 숫자·칩·막대는 모두 aria-hidden이라 읽히지 않고,
            눈에 보이는 '눌러서 크게 보기'가 이름에 그대로 들어가야 음성으로 "눌러서 크게 보기 눌러" 해도 찾을 수 있다 */}
        <span className='text-sm font-bold text-accent'>
          <span className='sr-only'>내 방문 대시보드 실시간 미리보기, </span>
          눌러서 크게 보기 <span aria-hidden='true'>→</span>
        </span>
      </button>
    </DemoCard>
  );
}
