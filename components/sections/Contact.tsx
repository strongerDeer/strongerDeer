import { ChartColumn } from 'lucide-react';

import { ButtonLink } from '@/components/common/ButtonLink';
import { CopyEmailButton } from '@/components/common/CopyEmailButton';
import { Section } from '@/components/common/Section';
import { TypingText } from '@/components/common/TypingText';
import { VisitDashboardButton } from '@/components/common/VisitDashboardButton';
import { EMAIL } from '@/data/contact';

export function Contact() {
  return (
    <Section
      id='contact'
      title={
        <TypingText text='취향이 같아도 달라도, 같이 만들어볼 이야기가 궁금하지 않으세요?' />
      }
      titleSize='closing'
      // 페이지 마지막 장면: 연락 + 푸터가 딱 한 화면. 내용은 그 안에서 세로 가운데
      className='flex min-h-[calc(100svh-var(--header-h)-var(--footer-h))] flex-col justify-center'
    >
      <div className='mt-10 flex flex-wrap items-center justify-center gap-2'>
        <a
          id='contact-email'
          href={`mailto:${EMAIL}`}
          className='rounded-pill bg-background-soft px-4 py-2'
        >
          {EMAIL}
        </a>

        <CopyEmailButton emailElementId='contact-email' />
        <div className='flex flex-wrap gap-2'>
          <VisitDashboardButton size='sm'>
            <ChartColumn aria-hidden='true' className='size-[1.15em]' />내 방문
            기록 보기
          </VisitDashboardButton>

          <ButtonLink
            href='https://github.com/strongerDeer'
            target='_blank'
            rel='noopener noreferrer'
            size='sm'
            data-track='GitHub 열기'
          >
            GitHub
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
