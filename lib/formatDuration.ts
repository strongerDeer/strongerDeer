// ms → '분:초' (예: 83000 → '1:23'). 한 시간을 넘으면 분이 60보다 커진다 (예: '75:02')
export function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
