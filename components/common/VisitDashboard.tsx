'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

import { Button } from '@/components/common/Button';
import { DashboardPanel } from '@/components/common/DashboardPanel';
import { EventLog } from '@/components/common/EventLog';
import { ScrollJourney } from '@/components/common/ScrollJourney';
import { SectionStayBars } from '@/components/common/SectionStayBars';
import { SECTION_NAV } from '@/data/sectionNav';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/formatDuration';
import {
  closeVisitDashboard,
  getServerVisitDashboardOpen,
  getVisitDashboardOpen,
  subscribeVisitDashboard,
} from '@/lib/visitDashboardStore';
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

// 열려 있는 동안 1초마다 숫자를 새로 그린다 (머문 시간이 늘어나는 게 보이게)
const TICK_MS = 1000;

// 내 방문 대시보드 팝업. 레이아웃에 하나만 두고, 여는 건 VisitDashboardButton이 한다
export function VisitDashboard() {
  const isOpen = useSyncExternalStore(
    subscribeVisitDashboard,
    getVisitDashboardOpen,
    getServerVisitDashboardOpen
  );
  const dialogRef = useRef<HTMLDialogElement>(null);

  // 저장소 값(열림·닫힘)에 맞춰 진짜 dialog를 연다
  // showModal: 뒤 화면 클릭 막기·포커스 가두기·Esc로 닫기·닫으면 원래 버튼으로 포커스 돌려주기를 브라우저가 해 준다
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby='visit-dashboard-title'
      // Esc·닫기 버튼·바깥 클릭 어느 쪽으로 닫혀도 close 이벤트가 오므로, 여기서 저장소를 닫힘으로 맞춘다
      onClose={closeVisitDashboard}
      // 안쪽 div가 팝업을 꽉 채우고 있어서, dialog 자신이 눌렸다면 바깥(어두운 배경)을 누른 것
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className='m-auto max-h-[calc(100svh-48px)] w-[min(880px,calc(100vw-32px))] rounded-card border border-line bg-background text-foreground shadow-[0_20px_60px_rgba(0,0,0,0.25)] backdrop:bg-black/45'
    >
      {/* 열려 있을 때만 내용을 그린다: 닫혀 있는 동안 1초 타이머가 돌지 않게 */}
      {isOpen && (
        <DashboardContent onClose={() => dialogRef.current?.close()} />
      )}
    </dialog>
  );
}

function DashboardContent({ onClose }: { onClose: () => void }) {
  const now = useNow(TICK_MS);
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

  // 기록을 화면에 보여 줄 숫자로 바꾼다 (저장은 원래 기록만, 숫자는 그릴 때 계산)
  const seenSectionCount = SECTION_NAV.filter(
    ({ targetId }) => stayTimeOf(sectionStay, targetId, now) >= MIN_SEEN_MS
  ).length;
  const clickCount = events.filter(({ kind }) => kind === 'click').length;
  const deepestDepth = Math.max(0, ...scrollSamples.map(({ depth }) => depth));

  const tiles = [
    { label: '머문 시간', value: formatDuration(now) },
    { label: '본 섹션', value: `${seenSectionCount} / ${SECTION_NAV.length}` },
    { label: '누른 것', value: `${clickCount}번` },
    { label: '가장 깊이 내린 곳', value: `${Math.round(deepestDepth * 100)}%` },
  ];

  return (
    <div className='p-5'>
      <div className='mb-3 flex items-start justify-between gap-3'>
        <div>
          <h2 id='visit-dashboard-title' className='text-xl font-bold'>
            내 방문 대시보드
          </h2>
          <p className='mt-0.5 text-sm text-foreground-muted'>
            이 기록은 이 브라우저 안에서만 계산되고, 어디에도 저장되지 않아요.
          </p>
        </div>
        <Button size='sm' onClick={onClose}>
          닫기
        </Button>
      </div>

      <dl className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
        {tiles.map(({ label, value }) => (
          // dt(이름)가 dd(값)보다 먼저 와야 스크린 리더가 '머문 시간 1:23'으로 읽는다. 보이는 순서만 값 → 이름
          <div
            key={label}
            className='flex flex-col-reverse rounded-tile border border-line bg-background-card p-3'
          >
            <dt className='text-xs text-foreground-muted'>{label}</dt>
            <dd className='text-2xl leading-tight font-extrabold tabular-nums'>
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {/* 스크롤 여정은 가로로 길어야 읽기 쉬워서 한 줄 전체. 아래 두 칸은 PC에서 나란히, 모바일은 한 줄에 하나 */}
      <div className='mt-2.5 grid gap-2.5 sm:grid-cols-2'>
        <DashboardPanel
          title='스크롤 여정'
          hint='들어온 순간을 0초로, 페이지 어디쯤 있었는지예요. 점은 이벤트예요. 선 위에 올려 보세요.'
          className='sm:col-span-2'
        >
          <ScrollJourney samples={scrollSamples} events={events} now={now} />
        </DashboardPanel>
        <DashboardPanel
          title='섹션별 머문 시간'
          hint='막대가 없으면 아직 안 지나간 곳이에요.'
        >
          <SectionStayBars sectionStay={sectionStay} now={now} />
        </DashboardPanel>
        <DashboardPanel title='이벤트 기록' hint='최근 것부터'>
          <EventLog events={events} />
        </DashboardPanel>
      </div>
    </div>
  );
}
