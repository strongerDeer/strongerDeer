import { formatDuration } from '@/lib/formatDuration';
import type { VisitEvent } from '@/lib/visitStore';

type EventLogProps = {
  events: VisitEvent[];
};

// 이벤트 기록: 최근 것부터, '들어온 지 몇 초 · 무엇을' 한 줄씩
export function EventLog({ events }: EventLogProps) {
  // 저장소 배열은 오래된 것부터 쌓여 있다. 원본을 건드리지 않게 복사본을 뒤집는다
  const latestFirst = events.toReversed();

  return (
    // 기록이 길어지면 이 칸 안에서만 스크롤(PC는 옆 칸 높이에 맞춰 조금 낮게). tabIndex=0: 키보드로도 이 목록에 와서 화살표로 스크롤할 수 있게
    <ol
      tabIndex={0}
      aria-label='이벤트 기록, 최근 것부터'
      className='flex max-h-56 flex-col gap-1 overflow-y-auto text-sm lg:max-h-48'
    >
      {latestFirst.map(({ id, name, kind, at }) => (
        // 저절로 생긴 기록(페이지 열기·탭 떠남)은 흐리게, 누른 것은 진하게
        <li
          key={id}
          className={`flex gap-2.5 ${kind === 'page' ? 'text-foreground-muted' : ''}`}
        >
          <span className='w-10 shrink-0 text-right text-foreground-muted tabular-nums'>
            {formatDuration(at)}
          </span>
          <span className='min-w-0'>{name}</span>
        </li>
      ))}
    </ol>
  );
}
