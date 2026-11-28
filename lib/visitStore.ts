// 내 방문 기록 저장소. 이 브라우저 메모리에만 쌓고, 어디에도 저장·전송하지 않는다 (새로고침하면 처음부터)
// 기록은 <VisitTracker />가 넣고, 대시보드가 useSyncExternalStore로 구독해서 그린다 (toastStore와 같은 구조)

// 오래 머물러도 메모리가 계속 늘지 않게 최근 것만 남긴다
const MAX_EVENTS = 300;

export type VisitEvent = {
  id: number; // 같은 이름이 여러 번 쌓여도 목록 key로 구분하려는 번호
  name: string; // 화면에 그대로 보여 줄 이름 (예: '좋아요 누름')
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

export function trackEvent(name: string) {
  // performance.now() = 페이지를 열기 시작한 순간부터 지난 ms → 그대로 '들어온 지 몇 초'가 된다
  const event = { id: nextId++, name, at: performance.now() };
  // push로 고치지 않고 새 배열을 만든다: 배열이 바뀌어야 React가 '바뀜'으로 알아본다
  events = [...events.slice(-(MAX_EVENTS - 1)), event];
  notify();
}
