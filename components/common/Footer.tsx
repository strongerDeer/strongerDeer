import Image from 'next/image';

import { FloatingVisitButton } from '@/components/common/FloatingVisitButton';
import logo from '@/public/strongerDeer.svg';

export function Footer() {
  return (
    <footer className='border-t border-line'>
      <div className='mx-auto flex h-(--footer-h) w-full max-w-page items-center justify-between gap-2 px-4 text-sm text-foreground-muted'>
        <p>
          <Image src={logo} alt='strongerDeer' className='h-5 w-auto' />
        </p>
        <p>
          <code>
            De<span className='text-accent'>{'{sign || velop}'}</span>er
          </code>
        </p>
        <FloatingVisitButton />
      </div>
    </footer>
  );
}
