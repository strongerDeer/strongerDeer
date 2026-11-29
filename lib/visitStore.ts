// 내 방문 기록 저장소. 이 브라우저 메모리에만 쌓고, 어디에도 저장·전송하지 않는다 (새로고침하면 처음부터)
// 기록은 <VisitTracker />가 넣고, 대시보드가 useSyncExternalStore로 구독해서 그린다 (toastStore와 같은 구조)

// 오래 머물러도 메모리가 계속 늘지 않게 최근 것만 남긴다
const MAX_EVENTS = 300;

// click: 방문자가 누른 것 (data-track) / page: 페이지 열기·탭 떠남처럼 저절로 생긴 것
export type VisitEventKind = 'click' | 'page';

// 탭을 떠나고 돌아온 기록 이름. 대시보드가 이 이름으로 '탭을 떠나 있던 구간'을 찾으므로 한 곳에서 관리한다
export const TAB_LEFT_EVENT = '탭을 떠남';
export const TAB_BACK_EVENT = '탭으로 돌아옴';

export type VisitEvent = {
  id: number; // 같은 이름이 여러 번 쌓여도 목록 key로 구분하려는 번호
  name: string; // 화면에 그대로 보여 줄 이름 (예: '좋아요 누름')
  kind: VisitEventKind;
  at: number; // 들어온 순간부터 지난 시간(ms)
};

// 서버와 '아직 기록 없음'이 같은 배열을 쓰게 상수로 둔다 (getSnapshot이 매번 새 배열을 주면 무한 렌더)
const NO_EVENTS: VisitEvent[] = [];

let events: VisitEvent[] = NO_EVENTS;
let nextId = 1;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeVisit(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getVisitEvents() {
  return events;
}

export function getServerVisitEvents() {
  return NO_EVENTS;
}

export function trackEvent(name: string, kind: VisitEventKind) {
  // performance.now() = 페이지를 열기 시작한 순간부터 지난 ms → 그대로 '들어온 지 몇 초'가 된다
  const event = { id: nextId++, name, kind, at: performance.now() };
  // push로 고치지 않고 새 배열을 만든다: 배열이 바뀌어야 React가 '바뀜'으로 알아본다
  events = [...events.slice(-(MAX_EVENTS - 1)), event];
  notify();
}

// ── 섹션별 머문 시간 ──────────────────────────────
// 섹션이 바뀔 때만 기록한다: 떠나는 섹션의 시간을 합계에 더하고, 새 섹션의 들어온 시각을 적어 둔다
// 지금 보고 있는 섹션의 시간은 아직 합계에 없으니, 그릴 때 stayTimeOf로 '지금까지'를 더한다

export type SectionStay = {
  totals: Record<string, number>; // 섹션 id → 떠날 때까지 머문 시간 합계(ms)
  current: { id: string; enteredAt: number } | null; // 지금 보고 있는 섹션 (탭을 떠나면 null)
};

const NO_STAY: SectionStay = { totals: {}, current: null };

let sectionStay: SectionStay = NO_STAY;

export function getSectionStay() {
  return sectionStay;
}

export function getServerSectionStay() {
  return NO_STAY;
}

// id = 새로 보는 섹션. null이면 '아무 섹션도 안 보는 중'(탭을 떠남)
export function enterSection(id: string | null) {
  const now = performance.now();
  const { current } = sectionStay;
  if (current?.id === id) return; // 같은 섹션이면 바뀐 게 없다

  const totals = { ...sectionStay.totals };
  if (current) {
    totals[current.id] = (totals[current.id] ?? 0) + (now - current.enteredAt);
  }
  sectionStay = { totals, current: id ? { id, enteredAt: now } : null };
  notify();
}

// 1초도 안 머문 섹션은 '본 섹션'으로 치지 않는다 (스크롤하며 스쳐 지나간 것)
export const MIN_SEEN_MS = 1000;

// 그 섹션에 지금까지 머문 시간(ms) = 떠날 때 더해 둔 합계 + 지금 보는 중이면 들어온 뒤 지난 시간
export function stayTimeOf(stay: SectionStay, id: string, now: number) {
  const saved = stay.totals[id] ?? 0;
  const watching = stay.current?.id === id ? now - stay.current.enteredAt : 0;
  return saved + watching;
}

// ── 스크롤 깊이 ──────────────────────────────────
// 대시보드의 '스크롤 여정' 선 그래프용. 1초마다 재되(VisitTracker), 거의 안 움직였으면 점을 늘리지 않는다

export type ScrollSample = {
  at: number; // 들어온 지 몇 ms
  depth: number; // 페이지 어디쯤인지 (0 = 맨 위, 1 = 맨 아래)
};

const MAX_SCROLL_SAMPLES = 600;
// 0.5% 미만으로 움직였으면 같은 자리로 본다 (가만히 읽는 동안 점이 쌓이지 않게)
const MIN_DEPTH_CHANGE = 0.005;
const NO_SAMPLES: ScrollSample[] = [];

let scrollSamples: ScrollSample[] = NO_SAMPLES;

export function getScrollSamples() {
  return scrollSamples;
}

export function getServerScrollSamples() {
  return NO_SAMPLES;
}

export function recordScrollDepth(depth: number) {
  const last = scrollSamples.at(-1);
  if (last && Math.abs(depth - last.depth) < MIN_DEPTH_CHANGE) return;

  const sample = { at: performance.now(), depth };
  scrollSamples = [...scrollSamples.slice(-(MAX_SCROLL_SAMPLES - 1)), sample];
  notify();
}
