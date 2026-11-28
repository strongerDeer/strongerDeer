import { useSyncExternalStore } from 'react';

// 바뀔 일이 없는 값이라 구독할 것도 없다
const subscribeNothing = () => () => {};

// 브라우저에서 그리는 중이면 true, 서버에서 미리 그리는 중이면 false
// 시간처럼 서버와 브라우저 값이 다른 숫자를 그릴 때, 첫 화면을 서버와 똑같이 맞추려고 쓴다
export function useIsClient() {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  );
}
