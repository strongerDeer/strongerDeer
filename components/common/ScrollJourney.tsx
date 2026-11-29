import { type PointerEvent, useEffect, useRef, useState } from 'react';

import {
  depthToSectionAxis,
  sectionAtDepth,
  useSectionDepths,
} from '@/hooks/useSectionDepths';
import { formatDuration } from '@/lib/formatDuration';
import type { ScrollSample, VisitEvent } from '@/lib/visitStore';
import { awayPeriodsOf, buildFoldedTimeline } from '@/lib/visitTimeline';

type ScrollJourneyProps = {
  samples: ScrollSample[];
  events: VisitEvent[];
  now: number; // 들어온 지 몇 ms (그래프 오른쪽 끝)
};

// 그래프 크기: 높이는 고정, 폭은 칸 폭을 재서 맞춘다
const CHART_HEIGHT = 220;
// 축 글자가 들어갈 여백 (왼쪽은 섹션 이름 자리)
const PADDING = { top: 10, right: 12, bottom: 22, left: 76 };
// 마우스 근처 이벤트로 칠 범위: 그래프 폭의 3%
const NEAR_EVENT_RATIO = 0.03;
// 섹션 칸이 이보다 낮으면(px) 이름을 쓰지 않는다 (글자끼리 겹치지 않게)
const MIN_SECTION_LABEL_HEIGHT = 13;

// 탭을 떠나 있던 구간은 길이와 상관없이 같은 폭으로 접는다 (8분을 그대로 그리면 스크롤한 부분이 한쪽에 몰림)
// 접힌 구간 하나 = 그래프 폭의 10%, 여러 개여도 합쳐서 40%를 넘지 않게
const FOLD_WIDTH_RATIO = 0.1;
const MAX_FOLDED_SHARE = 0.4;
// 회색 띠가 이보다 좁으면(px) '탭 떠남' 글자를 쓰지 않는다
const MIN_LABEL_WIDTH = 56;

const toPercent = (depth: number) => `${Math.round(depth * 100)}%`;

// t(ms) 시점에 페이지 어디쯤이었나 = t 이전에 찍힌 마지막 점의 깊이
const depthAt = (samples: ScrollSample[], time: number) => {
  let depth = samples[0]?.depth ?? 0;
  for (const sample of samples) {
    if (sample.at > time) break;
    depth = sample.depth;
  }
  return depth;
};

// 스크롤 여정: x = 들어온 뒤 시간, y = 페이지 깊이(아래로 갈수록 깊이 내려간 것)
export function ScrollJourney({ samples, events, now }: ScrollJourneyProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const sectionDepths = useSectionDepths();
  // 깊이 → 섹션 이름 (섹션 위치를 아직 못 쟀으면 %로)
  const placeName = (depth: number) =>
    sectionAtDepth(sectionDepths, depth)?.label ?? toPercent(depth);
  const [width, setWidth] = useState(600);
  // 마우스(손가락)가 가리키는 시간. 그래프 밖이면 null
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  // 칸 폭이 바뀌면(창 크기·회전) 그래프 폭도 다시 맞춘다
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  // 1. 좌표 바꾸기: 시간 → x, 깊이 → y
  const plotWidth = width - PADDING.left - PADDING.right;
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  // 탭을 떠나 있던 구간을 접어서, 실제로 스크롤한 부분이 넓게 보이게 한다
  const awayPeriods = awayPeriodsOf(events, now);
  const awayMs = awayPeriods.reduce(
    (sum, { start, end }) => sum + (end - start),
    0
  );
  const watchedMs = now - awayMs;
  // 구간 하나가 그래프에서 차지할 비율
  const foldRatio = Math.min(
    FOLD_WIDTH_RATIO,
    MAX_FOLDED_SHARE / Math.max(1, awayPeriods.length)
  );
  // 그 비율이 되도록 접힌 구간의 길이(gap)를 정한다
  // gap ÷ (본 시간 + 구간 수 × gap) = foldRatio 를 gap에 대해 푼 식
  const gapMs = (foldRatio * watchedMs) / (1 - awayPeriods.length * foldRatio);
  const timeline = buildFoldedTimeline(awayPeriods, now, gapMs);

  const x = (time: number) =>
    PADDING.left +
    (timeline.toChartTime(time) / timeline.chartTotal) * plotWidth;
  // 세로축은 섹션마다 같은 높이 (depthToSectionAxis 참고)
  const y = (depth: number) =>
    PADDING.top + depthToSectionAxis(sectionDepths, depth) * plotHeight;

  // 2. 선 그리기: 마지막 점은 '지금'(오른쪽 끝)까지 이어 준다
  const nowDepth = samples.at(-1)?.depth ?? 0;
  const points = [...samples, { at: now, depth: nowDepth }];
  // 계단 모양: 스크롤은 '머물다가 이동'이라, 다음 점까지 같은 깊이로 두는 게 사실에 가깝다
  // M = 시작점으로 이동, H = 가로로 그 x까지, V = 세로로 그 y까지
  let linePath = `M${x(0)},${y(points[0].depth)}`;
  for (const point of points.slice(1)) {
    linePath += ` H${x(point.at)} V${y(point.depth)}`;
  }
  // 선 위쪽(맨 위 ~ 내려간 곳)을 옅게 칠한다 = 지나온 영역
  const areaPath = `${linePath} V${y(0)} H${x(0)} Z`;

  // 3. 마우스 위치 → 시간
  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PADDING.left) / plotWidth;
    // 화면 위 비율 → 그래프 위 시간 → 실제 시간 (접힌 구간을 거꾸로 풀어 준다)
    const chartTime = Math.min(1, Math.max(0, ratio)) * timeline.chartTotal;
    setHoverTime(timeline.toRealTime(chartTime));
  };

  const hoverDepth = hoverTime === null ? 0 : depthAt(samples, hoverTime);
  // 가리킨 시간이 탭을 떠나 있던 구간 안인가
  const hoverAway =
    hoverTime === null
      ? undefined
      : awayPeriods.find(
          ({ start, end }) => hoverTime >= start && hoverTime <= end
        );
  // 가리킨 시간 근처에서 일어난 이벤트 (여러 개면 가장 나중 것)
  const nearEvent =
    hoverTime === null
      ? undefined
      : events.findLast(
          ({ at }) => Math.abs(at - hoverTime) < now * NEAR_EVENT_RATIO
        );

  return (
    <div className='relative'>
      <svg
        ref={svgRef}
        role='img'
        aria-label={`스크롤 여정: ${formatDuration(now)} 동안 가장 깊이 ${placeName(Math.max(0, ...samples.map(({ depth }) => depth)))}까지 내려갔고, 지금은 ${placeName(nowDepth)}에 있어요.`}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverTime(null)}
        // 세로 스크롤은 그대로 두고, 가로로 문지르는 건 그래프가 받는다 (모바일)
        className='block h-55 w-full touch-pan-y overflow-visible'
      >
        {/* 세로축 = 섹션. 섹션이 시작하는 깊이에 선을 긋고, 칸 가운데에 이름 */}
        {sectionDepths.map(({ targetId, label, startDepth }, index) => {
          const nextStart = sectionDepths[index + 1]?.startDepth ?? 1;
          const bandTop = y(startDepth);
          const bandHeight = y(nextStart) - bandTop;
          return (
            <g key={targetId}>
              <line
                x1={PADDING.left}
                x2={width - PADDING.right}
                y1={bandTop}
                y2={bandTop}
                className='stroke-line'
              />
              {bandHeight >= MIN_SECTION_LABEL_HEIGHT && (
                <text
                  x={PADDING.left - 6}
                  y={bandTop + bandHeight / 2 + 4}
                  textAnchor='end'
                  className='fill-foreground-muted text-[11px]'
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}
        <line
          x1={PADDING.left}
          x2={width - PADDING.right}
          y1={y(1)}
          y2={y(1)}
          className='stroke-line'
        />

        {/* 탭을 떠나 있던 구간 = 회색 띠 */}
        {awayPeriods.map(({ start, end }) => {
          const bandWidth = x(end) - x(start);
          return (
            <g key={start}>
              <rect
                x={x(start)}
                y={PADDING.top}
                width={bandWidth}
                height={plotHeight}
                className='fill-foreground/8'
              />
              {bandWidth >= MIN_LABEL_WIDTH && (
                <text
                  x={x(start) + bandWidth / 2}
                  y={PADDING.top + 14}
                  textAnchor='middle'
                  className='fill-foreground-muted text-[11px]'
                >
                  탭 떠남 {formatDuration(end - start)}
                </text>
              )}
            </g>
          );
        })}

        <path d={areaPath} className='fill-accent/15' />
        <path
          d={linePath}
          strokeWidth={2}
          strokeLinejoin='round'
          className='fill-none stroke-accent'
        />

        {/* 이벤트가 일어난 순간 = 점 (테두리는 칸 배경색이라 선 위에서 떠 보인다) */}
        {events.map(({ id, at }) => (
          <circle
            key={id}
            cx={x(at)}
            cy={y(depthAt(samples, at))}
            r={4}
            strokeWidth={2}
            className='fill-accent stroke-background-card'
          />
        ))}

        {/* 가로 축: 시작과 지금 */}
        <text
          x={PADDING.left}
          y={CHART_HEIGHT - 4}
          className='fill-foreground-muted text-[11px]'
        >
          0:00
        </text>
        <text
          x={width - PADDING.right}
          y={CHART_HEIGHT - 4}
          textAnchor='end'
          className='fill-foreground-muted text-[11px]'
        >
          {formatDuration(now)}
        </text>
        {/* 선 끝(지금 위치) 위에 '지금' */}
        <text
          x={width - PADDING.right}
          y={y(nowDepth) - 8}
          textAnchor='end'
          className='fill-foreground text-xs font-bold'
        >
          지금
        </text>

        {/* 가리키는 곳: 세로 점선 + 선 위의 동그라미 */}
        {hoverTime !== null && (
          <g>
            <line
              x1={x(hoverTime)}
              x2={x(hoverTime)}
              y1={PADDING.top}
              y2={CHART_HEIGHT - PADDING.bottom}
              strokeDasharray='3 3'
              className='stroke-foreground-muted'
            />
            <circle
              cx={x(hoverTime)}
              cy={y(hoverDepth)}
              r={5}
              strokeWidth={2}
              className='fill-background-card stroke-accent'
            />
          </g>
        )}
      </svg>

      {/* 말풍선: 화면 낭독기는 위 aria-label과 이벤트 기록 목록으로 같은 내용을 읽으므로 숨긴다 */}
      {hoverTime !== null && (
        <div
          aria-hidden='true'
          // 가장자리에서 말풍선이 잘리지 않게 15% ~ 85% 사이에 둔다
          style={{
            left: `${Math.min(85, Math.max(15, (x(hoverTime) / width) * 100))}%`,
          }}
          className='pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background'
        >
          <b>{formatDuration(hoverTime)}</b> ·{' '}
          {hoverAway
            ? `탭을 떠나 있었어요 (${formatDuration(hoverAway.end - hoverAway.start)})`
            : placeName(hoverDepth)}
          {nearEvent && (
            <>
              <br />
              {nearEvent.name}
            </>
          )}
        </div>
      )}
    </div>
  );
}
