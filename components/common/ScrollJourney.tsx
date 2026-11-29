import { type PointerEvent, useEffect, useRef, useState } from 'react';

import { formatDuration } from '@/lib/formatDuration';
import type { ScrollSample, VisitEvent } from '@/lib/visitStore';

type ScrollJourneyProps = {
  samples: ScrollSample[];
  events: VisitEvent[];
  now: number; // 들어온 지 몇 ms (그래프 오른쪽 끝)
};

// 그래프 크기: 높이는 고정, 폭은 칸 폭을 재서 맞춘다
const CHART_HEIGHT = 180;
// 축 글자가 들어갈 여백 (오른쪽은 '지금 64%' 글자 자리)
const PADDING = { top: 10, right: 60, bottom: 22, left: 44 };
// 마우스 근처 이벤트로 칠 범위: 그래프 폭의 3%
const NEAR_EVENT_RATIO = 0.03;
// 세로 눈금: 0 = 맨 위, 1 = 맨 끝
const DEPTH_TICKS = [
  { depth: 0, label: '맨 위' },
  { depth: 0.5, label: '50%' },
  { depth: 1, label: '맨 끝' },
];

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
  const x = (time: number) => PADDING.left + (time / now) * plotWidth;
  const y = (depth: number) => PADDING.top + depth * plotHeight;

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
    setHoverTime(Math.min(1, Math.max(0, ratio)) * now);
  };

  const hoverDepth = hoverTime === null ? 0 : depthAt(samples, hoverTime);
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
        aria-label={`스크롤 여정: ${formatDuration(now)} 동안 가장 깊이 ${toPercent(Math.max(0, ...samples.map(({ depth }) => depth)))}까지 내려갔고, 지금은 ${toPercent(nowDepth)} 위치예요.`}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverTime(null)}
        // 세로 스크롤은 그대로 두고, 가로로 문지르는 건 그래프가 받는다 (모바일)
        className='block h-45 w-full touch-pan-y overflow-visible'
      >
        {/* 세로 눈금선 + 이름 */}
        {DEPTH_TICKS.map(({ depth, label }) => (
          <g key={depth}>
            <line
              x1={PADDING.left}
              x2={width - PADDING.right}
              y1={y(depth)}
              y2={y(depth)}
              className='stroke-line'
            />
            <text
              x={PADDING.left - 6}
              y={y(depth) + 4}
              textAnchor='end'
              className='fill-foreground-muted text-[11px]'
            >
              {label}
            </text>
          </g>
        ))}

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
        <text
          x={width - PADDING.right + 8}
          y={y(nowDepth) + 4}
          className='fill-foreground text-xs font-bold'
        >
          지금 {toPercent(nowDepth)}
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
          <b>{formatDuration(hoverTime)}</b> · 깊이 {toPercent(hoverDepth)}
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
