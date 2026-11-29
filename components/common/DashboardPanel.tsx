import { ReactNode, useId } from 'react';

type DashboardPanelProps = {
  title: string;
  hint: string; // 제목 아래 한 줄 설명
  children: ReactNode;
  className?: string;
};

// 방문 대시보드 안의 칸 하나 (제목 + 설명 + 내용)
export function DashboardPanel({
  title,
  hint,
  children,
  className = '',
}: DashboardPanelProps) {
  // 칸마다 제목 id가 겹치지 않게 React가 만들어 주는 id를 쓴다
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={`rounded-tile border border-line bg-background-card p-3.5 ${className}`}
    >
      <h3 id={titleId} className='font-bold'>
        {title}
      </h3>
      <p className='mt-0.5 mb-2.5 text-sm text-foreground-muted'>{hint}</p>
      {children}
    </section>
  );
}
