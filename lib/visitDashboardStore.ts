// 방문 대시보드 팝업이 열려 있는지.
// 여는 버튼은 여러 곳(연락 섹션·카드·푸터)에 있고 팝업은 레이아웃에 하나라서, 둘을 이 저장소로 잇는다

let isOpen = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeVisitDashboard(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getVisitDashboardOpen() {
  return isOpen;
}

// 서버에서는 늘 닫혀 있다
export function getServerVisitDashboardOpen() {
  return false;
}

export function openVisitDashboard() {
  isOpen = true;
  notify();
}

export function closeVisitDashboard() {
  isOpen = false;
  notify();
}
