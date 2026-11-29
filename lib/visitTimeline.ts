import {
  TAB_BACK_EVENT,
  TAB_LEFT_EVENT,
  type VisitEvent,
} from '@/lib/visitStore';

// 탭을 떠나 있던 구간 (들어온 지 몇 ms부터 몇 ms까지)
export type AwayPeriod = { start: number; end: number };

// 이벤트 기록에서 '탭을 떠남 → 탭으로 돌아옴' 짝을 찾아 구간으로 묶는다
// 아직 안 돌아왔으면 지금(now)까지를 구간으로 본다
export function awayPeriodsOf(events: VisitEvent[], now: number) {
  const periods: AwayPeriod[] = [];
  let leftAt: number | null = null;

  for (const { name, at } of events) {
    if (name === TAB_LEFT_EVENT) leftAt = at;
    if (name === TAB_BACK_EVENT && leftAt !== null) {
      periods.push({ start: leftAt, end: at });
      leftAt = null;
    }
  }
  if (leftAt !== null) periods.push({ start: leftAt, end: now });

  return periods;
}

// 그래프 가로축의 한 토막. 실제 시간(real)과 그래프 위 시간(chart)의 짝
// 접힌 토막은 실제로는 길어도(8분) 그래프에선 짧게(gap) 그린다
type TimeSegment = {
  realStart: number;
  realEnd: number;
  chartStart: number;
  chartEnd: number;
};

// 비율 그대로 옮기기: from 구간의 value를 to 구간의 같은 비율 자리로
const mapBetween = (
  value: number,
  fromStart: number,
  fromEnd: number,
  toStart: number,
  toEnd: number
) => {
  const ratio =
    fromEnd === fromStart ? 0 : (value - fromStart) / (fromEnd - fromStart);
  return toStart + ratio * (toEnd - toStart);
};

// 접을 구간(folds)을 gapMs 길이로 줄인 가로축을 만든다
// 예: 0~33초 보던 구간 | 33초~8분32초 떠난 구간(→ gap으로 줄임) | 8분32초~지금 보던 구간
export function buildFoldedTimeline(
  folds: AwayPeriod[],
  now: number,
  gapMs: number
) {
  const segments: TimeSegment[] = [];
  let real = 0;
  let chart = 0;

  for (const fold of folds) {
    // 보던 구간은 실제 길이 그대로
    const watchedMs = fold.start - real;
    segments.push({
      realStart: real,
      realEnd: fold.start,
      chartStart: chart,
      chartEnd: chart + watchedMs,
    });
    chart += watchedMs;
    // 떠난 구간은 gap 길이로 줄인다
    segments.push({
      realStart: fold.start,
      realEnd: fold.end,
      chartStart: chart,
      chartEnd: chart + gapMs,
    });
    chart += gapMs;
    real = fold.end;
  }
  segments.push({
    realStart: real,
    realEnd: now,
    chartStart: chart,
    chartEnd: chart + (now - real),
  });

  const chartTotal = chart + (now - real);

  // segments는 늘 1개 이상이라(마지막 보던 구간) at(-1)이 비지 않는다. 시간이 끝을 넘으면 마지막 토막으로 계산
  // 실제 시간 → 그래프 위 시간 (선·점 그릴 때)
  const toChartTime = (time: number) => {
    const segment =
      segments.find(({ realEnd }) => time <= realEnd) ?? segments.at(-1)!;
    return mapBetween(
      time,
      segment.realStart,
      segment.realEnd,
      segment.chartStart,
      segment.chartEnd
    );
  };

  // 그래프 위 시간 → 실제 시간 (마우스 위치를 시간으로 바꿀 때)
  const toRealTime = (chartTime: number) => {
    const segment =
      segments.find(({ chartEnd }) => chartTime <= chartEnd) ??
      segments.at(-1)!;
    return mapBetween(
      chartTime,
      segment.chartStart,
      segment.chartEnd,
      segment.realStart,
      segment.realEnd
    );
  };

  return { chartTotal, toChartTime, toRealTime };
}
