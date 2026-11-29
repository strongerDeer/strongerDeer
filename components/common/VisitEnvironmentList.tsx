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

import { type DeviceKind, readVisitEnvironment } from '@/lib/visitEnvironment';

const DEVICE: Record<DeviceKind, { icon: LucideIcon; label: string }> = {
  mobile: { icon: Smartphone, label: '휴대폰' },
  tablet: { icon: Tablet, label: '태블릿' },
  desktop: { icon: Monitor, label: '컴퓨터' },
};

// 대시보드 '들어온 환경' 칸. 팝업이 열릴 때(브라우저에서만) 한 번 읽는다
export function VisitEnvironmentList() {
  // 처음 그릴 때 한 번만 읽는다 (매초 다시 그려져도 다시 읽지 않게 useState 초기값 함수로)
  const [environment] = useState(readVisitEnvironment);
  const device = DEVICE[environment.device];

  const rows = [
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

  return (
    <dl className='grid grid-cols-2 gap-x-4 gap-y-2.5 md:grid-cols-3'>
      {rows.map(({ icon: Icon, label, value }) => (
        <div key={label} className='flex items-start gap-2.5'>
          <Icon
            aria-hidden='true'
            className='mt-0.5 size-4 shrink-0 text-accent'
          />
          <div className='min-w-0'>
            <dt className='text-xs text-foreground-muted'>{label}</dt>
            <dd className='text-sm font-bold break-words'>{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
