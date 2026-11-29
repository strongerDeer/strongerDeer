import { SECTION_NAV } from '@/data/sectionNav';
import { formatDuration } from '@/lib/formatDuration';
import { MIN_SEEN_MS, type SectionStay, stayTimeOf } from '@/lib/visitStore';

type SectionStayBarsProps = {
  sectionStay: SectionStay;
  now: number;
};

// 막대 끝이 몇 분인지 정하는 눈금 후보(ms): 30초 · 1분 · 2분 · 5분 · 10분 · 30분 · 1시간
// 가장 오래 머문 시간이 들어가는 가장 작은 눈금을 쓴다
// (가장 긴 섹션을 늘 100%로 두면, 그 섹션만 꽉 차고 나머지는 매초 줄어 보여서 눈금을 고정했다)
const SCALE_STEPS_MS = [
  30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000, 3_600_000,
];

// 가장 오래 머문 시간이 들어가는 가장 작은 눈금 (1시간을 넘으면 그 시간 자체)
// 간단 체험 카드의 작은 막대도 같은 눈금을 쓴다
export function pickScaleMs(longestStay: number) {
  return SCALE_STEPS_MS.find((step) => longestStay <= step) ?? longestStay;
}

// 섹션별 머문 시간 막대. 막대 길이 = 머문 시간 ÷ 눈금
export function SectionStayBars({ sectionStay, now }: SectionStayBarsProps) {
  // 1. 장부에서 섹션마다 '지금까지 머문 시간'을 꺼낸다
  const rows = SECTION_NAV.map(({ label, targetId }) => ({
    label,
    targetId,
    stayTime: stayTimeOf(sectionStay, targetId, now),
  }));

  // 2. 눈금 고르기
  const longestStay = Math.max(...rows.map(({ stayTime }) => stayTime));
  const scaleMs = pickScaleMs(longestStay);

  return (
    <>
      <ol className='flex flex-col gap-1'>
        {rows.map(({ label, targetId, stayTime }) => {
          const hasStayed = stayTime >= MIN_SEEN_MS;
          const isCurrent = sectionStay.current?.id === targetId;
          const widthPercent = (stayTime / scaleMs) * 100;
          return (
            // 이름 | 막대 | 시간. 안 본 섹션(1초 미만)은 막대 없이 흐리게
            <li
              key={targetId}
              className={`grid grid-cols-[5.5em_minmax(0,1fr)_3.5em] items-center gap-2 text-sm ${hasStayed ? '' : 'text-foreground-muted'}`}
            >
              <span className='flex min-w-0 items-center gap-1'>
                <span className='truncate'>{label}</span>
                {/* 지금 보는 섹션 = 이름 옆 점 */}
                {isCurrent && (
                  <span className='size-1.5 shrink-0 rounded-full bg-accent'>
                    <span className='sr-only'>(지금 보는 곳)</span>
                  </span>
                )}
              </span>
              <span
                aria-hidden='true'
                className='h-2.5 overflow-hidden rounded-sm bg-background-soft'
              >
                <span
                  className='block h-full rounded-sm bg-accent'
                  style={{ width: hasStayed ? `${widthPercent}%` : 0 }}
                />
              </span>
              <span className='text-right tabular-nums'>
                {hasStayed ? formatDuration(stayTime) : '–'}
              </span>
            </li>
          );
        })}
      </ol>
      {/* 막대 끝이 몇 분인지 알려 준다. 눈금이 바뀌면 막대가 한 번에 줄어드는 이유도 이걸로 보인다 */}
      <p className='mt-1.5 text-right text-xs text-foreground-muted'>
        막대 끝 = {formatDuration(scaleMs)}
      </p>
    </>
  );
}
