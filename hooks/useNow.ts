import { useEffect, useState } from 'react';

// intervalMs마다 '들어온 지 몇 ms'를 새로 받아 다시 그린다 (머문 시간처럼 저절로 늘어나는 숫자용)
// 이 훅을 쓰는 컴포넌트가 화면에 있는 동안만 타이머가 돈다
export function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
