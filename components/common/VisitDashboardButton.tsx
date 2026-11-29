'use client';

import { ComponentProps } from 'react';

import { Button } from '@/components/common/Button';
import { openVisitDashboard } from '@/lib/visitDashboardStore';

// 방문 대시보드를 여는 버튼. 어디에 두든 레이아웃의 팝업 하나가 열린다
export function VisitDashboardButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      onClick={openVisitDashboard}
      data-track='내 방문 대시보드 열기'
      {...props}
    />
  );
}
