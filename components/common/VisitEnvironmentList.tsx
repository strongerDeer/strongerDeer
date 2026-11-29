import {
  Clock,
  Globe,
  type LucideIcon,
  Monitor,
  MoonStar,
  MousePointerClick,
  Scan,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { useState } from 'react';

import {
  type DeviceKind,
  readVisitEnvironment,
  type VisitEnvironment,
} from '@/lib/visitEnvironment';

const DEVICE: Record<DeviceKind, { icon: LucideIcon; label: string }> = {
  mobile: { icon: Smartphone, label: '휴대폰' },
  tablet: { icon: Tablet, label: '태블릿' },
  desktop: { icon: Monitor, label: '컴퓨터' },
};

// 환경 값 → 화면에 보여 줄 줄 목록 (아이콘 · 이름 · 값). 대시보드 팝업과 카드 미리보기가 같이 쓴다
export function toEnvironmentRows(environment: VisitEnvironment) {
  const device = DEVICE[environment.device];
  return [
    {
      icon: device.icon,
      label: '기기',
      value: `${device.label} · ${environment.os}`,
    },
    { icon: Globe, label: '브라우저', value: environment.browser },
    { icon: Scan, label: '화면', value: environment.screen },
    { icon: MoonStar, label: '테마', value: environment.theme },
    {
      icon: MousePointerClick,
      label: '들어온 경로',
      value: environment.source,
    },
    { icon: Clock, label: '들어온 시각', value: environment.enteredAt },
  ];
}

// 대시보드 '들어온 환경' 칸. 팝업이 열릴 때(브라우저에서만) 한 번 읽는다
export function VisitEnvironmentList() {
  // 처음 그릴 때 한 번만 읽는다 (매초 다시 그려져도 다시 읽지 않게 useState 초기값 함수로)
  const [environment] = useState(readVisitEnvironment);
  const rows = toEnvironmentRows(environment);

  return (
    <dl className='grid grid-cols-2 gap-x-4 gap-y-2.5 md:grid-cols-3 lg:grid-cols-1 lg:gap-y-2'>
      {rows.map(({ icon: Icon, label, value }) => (
        // <dl> 안에는 <div>로 묶은 dt·dd 한 쌍만 둘 수 있다 (사이에 다른 div를 끼우면 규칙 위반)
        // 그래서 아이콘은 dt 안에 넣고, 왼쪽 여백(pl-6.5) 자리에 absolute로 띄운다
        // 좁은 칸(PC 3칸 배치)에서는 이름 | 값을 한 줄로 놓아 높이를 줄인다
        <div
          key={label}
          className='relative min-w-0 pl-6.5 lg:flex lg:items-baseline lg:gap-2'
        >
          <dt className='text-xs text-foreground-muted lg:w-16 lg:shrink-0'>
            <Icon
              aria-hidden='true'
              className='absolute top-0.5 left-0 size-4 text-accent'
            />
            {label}
          </dt>
          <dd className='text-sm font-bold break-words'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
