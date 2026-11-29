'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/common/Button';
import { CopyEmailButton } from '@/components/common/CopyEmailButton';
import { DemoCard } from '@/components/sections/demoSections/DemoCard';
import { HjFigure } from '@/components/sections/demoSections/HjFigure';
import { TagList } from '@/components/sections/demoSections/TagList';
import { EMAIL, EMAIL_COPIED_TOAST } from '@/data/contact';
import { SHOP_TAGS } from '@/data/shop';
import { useHjSequence } from '@/hooks/useHjSequence';
import { copyText } from '@/lib/copyText';
import { showToast } from '@/lib/toastStore';

const GUIDE_NOTE = '연타해 보세요. 담는 중에 누른 건 한 번으로 쳐요.';
// 좋아요를 켜면 화면 아래 토스트로 잠깐 띄운다 (버튼 아래 안내 줄은 장바구니 안내용으로 남겨 둔다)
const LIKED_TOAST = '아앗 감사합니다! 💜';
const ALREADY_IN_CART_NOTE = '이미 담겨 있어요. 메일로 편하게 연락 주세요.';

// 좋아요를 켜면 버튼 가운데에서 작은 하트들이 위쪽 부채꼴로 터져 나간다
// 왼쪽(-165°)부터 오른쪽(-15°)까지 고르게 나눠 놓고, 거리·크기·기울기를 번갈아 달리해 뭉쳐 보이지 않게 한다
// (아래쪽으로 퍼지면 '좋아요' 글자와 안내 문구를 가려서 위쪽으로만)
const BURST_COUNT = 7;
const BURST_START_ANGLE_DEG = -165;
const BURST_END_ANGLE_DEG = -15;
const BURST_DISTANCES_PX = [54, 40]; // 멀리·가까이 번갈아
const BURST_SIZES_PX = [11, 8]; // 크게·작게 번갈아
const BURST_TILTS_DEG = [-18, 14, -8, 20]; // 날아가며 살짝 기울기

const BURST_HEARTS = Array.from({ length: BURST_COUNT }, (_, index) => {
  const angleStep =
    (BURST_END_ANGLE_DEG - BURST_START_ANGLE_DEG) / (BURST_COUNT - 1);
  const angleRad =
    ((BURST_START_ANGLE_DEG + angleStep * index) * Math.PI) / 180;
  const distance = BURST_DISTANCES_PX[index % BURST_DISTANCES_PX.length];
  return {
    x: Math.round(Math.cos(angleRad) * distance),
    y: Math.round(Math.sin(angleRad) * distance),
    size: BURST_SIZES_PX[index % BURST_SIZES_PX.length],
    tilt: BURST_TILTS_DEG[index % BURST_TILTS_DEG.length],
  };
});
// 하트가 한꺼번에 뜨지 않게 하나씩 늦추는 간격
const BURST_STAGGER_MS = 20;

// 서버에 담기 요청을 보낸 척 기다리는 시간
const FAKE_REQUEST_MS = 900;

type CartStatus = 'idle' | 'pending' | 'added';

const CART_LABEL: Record<CartStatus, string> = {
  idle: '장바구니 담기',
  pending: '담는 중…',
  added: '담김 ✓',
};

function pendingNote(clickCount: number, requestCount: number) {
  return `담는 중… (클릭 ${clickCount}번 · 요청 ${requestCount}번)`;
}

function addedNote(clickCount: number, requestCount: number) {
  return `클릭 ${clickCount}번, 요청은 ${requestCount}번만 나갔어요.`;
}

export function Shop() {
  const {
    targetRef: hjTargetRef,
    face: hjFace,
    caption: hjCaption,
    restart: restartHj,
  } = useHjSequence<HTMLButtonElement>();
  const [isLiked, setIsLiked] = useState(false);
  // 좋아요를 켠 횟수. 하트 애니메이션의 key로 써서, 켤 때마다 새로 그려 다시 재생한다
  const [likeCount, setLikeCount] = useState(0);
  // 버튼 아래 한 줄 안내 (장바구니 담기 진행 상황)
  const [note, setNote] = useState(GUIDE_NOTE);

  const [cartStatus, setCartStatus] = useState<CartStatus>('idle');
  // 연타 잠금은 ref로 한다. state는 다음 렌더 전까지 값이 안 바뀌어서
  // 같은 순간 여러 번 눌리면 모두 'idle'로 읽고 요청이 여러 번 나간다
  const isPendingRef = useRef(false);
  // 화면에 바로 그리지 않고 문구 만들 때만 읽는 숫자라 ref에 둔다
  const clickCountRef = useRef(0);
  const requestCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 담긴 뒤 이메일 주소가 복사됐는지. 막히면 주소와 복사 버튼을 대신 보여 준다
  const [isEmailCopied, setIsEmailCopied] = useState(false);

  // 담는 중에 섹션이 사라지면 타이머 정리
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function addToCart() {
    clickCountRef.current += 1;

    if (cartStatus === 'added') {
      setNote(ALREADY_IN_CART_NOTE);
      return;
    }
    // 담는 중 클릭은 요청을 보내지 않고 횟수만 센다
    if (isPendingRef.current) {
      setNote(pendingNote(clickCountRef.current, requestCountRef.current));
      return;
    }

    isPendingRef.current = true;
    requestCountRef.current += 1;
    setCartStatus('pending');
    setNote(pendingNote(clickCountRef.current, requestCountRef.current));

    // 복사는 클릭한 순간에 시작해야 한다 (0.9초 뒤면 사파리가 거부)
    const copyPromise = copyText(EMAIL);

    timerRef.current = setTimeout(async () => {
      isPendingRef.current = false;
      const isCopied = await copyPromise;
      setIsEmailCopied(isCopied);
      if (isCopied) showToast(EMAIL_COPIED_TOAST);
      setCartStatus('added');
      // ref는 늘 최신 값이라 기다리는 동안 늘어난 클릭 수까지 읽힌다
      setNote(addedNote(clickCountRef.current, requestCountRef.current));
    }, FAKE_REQUEST_MS);
  }

  function toggleLike() {
    const nextIsLiked = !isLiked;
    setIsLiked(nextIsLiked);
    // 끌 때는 조용히, 켤 때만 고맙다는 토스트와 함께 하트가 튄다
    if (nextIsLiked) {
      showToast(LIKED_TOAST);
      setLikeCount((count) => count + 1);
    }
  }

  return (
    <DemoCard
      index={2}
      id='shop'
      category='NOVERA Shop · 쇼핑몰'
      title='이 개발자, 장바구니에 담아 보실래요?'
      direction='col'
    >
      <div className='grid grid-cols-[150px_minmax(0,1fr)] items-start gap-x-3.5 gap-y-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-stretch sm:gap-5'>
        {/* 그림 칸: 버튼 위에 'NEW'·말풍선 글자를 겹쳐 놓는다
            글자를 버튼 '밖'(형제)에 두는 이유: 버튼 안에 보이는 글자가 있으면 음성으로 "NEW 눌러" 했을 때
            버튼 이름('그림 처음부터 다시 보기')과 달라 못 찾는다. 겹친 글자는 클릭이 버튼으로 통과되게(pointer-events-none) */}
        <div className='relative col-start-1 row-span-4 row-start-1 aspect-square sm:row-span-1'>
          {/* 누르면 첫 표정부터 다시 */}
          <button
            ref={hjTargetRef}
            type='button'
            aria-label='그림 처음부터 다시 보기'
            onClick={restartHj}
            data-track='그림 다시 보기'
            className='relative size-full cursor-pointer overflow-hidden rounded-2xl bg-background-soft'
          >
            <HjFigure face={hjFace} />
          </button>
          <span
            aria-hidden='true'
            className='pointer-events-none absolute top-3 left-3 rounded-lg bg-accent px-2 py-0.5 text-xs font-extrabold text-on-accent'
          >
            NEW
          </span>
          <span
            aria-hidden='true'
            className='pointer-events-none absolute right-2.5 bottom-2.5 rounded-lg bg-white/85 px-2 py-0.5 text-xs font-bold text-[#3a3340]'
          >
            {hjCaption}
          </span>
        </div>

        <div className='contents sm:flex sm:flex-col sm:gap-2.5'>
          <p className='col-start-2 row-start-1 text-[13px] font-bold text-foreground-muted'>
            strongerDeer
          </p>
          <h4 className='col-start-2 row-start-2 text-lg font-bold sm:text-[22px]'>
            강혜진 · 프론트엔드 개발자
          </h4>

          <div className='col-span-2 row-start-5'>
            <TagList tags={SHOP_TAGS} />
          </div>

          <dl className='col-start-2 row-start-3 flex flex-col gap-1 text-sm sm:my-1 sm:text-[15px]'>
            <div className='flex flex-col sm:flex-row sm:gap-3'>
              <dt className='text-foreground-muted sm:w-12 sm:shrink-0'>
                연봉
              </dt>
              <dd className='font-bold'>협의</dd>
            </div>
            <div className='flex flex-col sm:flex-row sm:gap-3'>
              <dt className='text-foreground-muted sm:w-12 sm:shrink-0'>
                구성
              </dt>
              <dd className='font-bold'>디자인 보는 눈 + 개발하는 손</dd>
            </div>
          </dl>

          <div className='col-span-2 row-start-6 flex gap-2 sm:mt-auto'>
            <Button
              // relative: 터지는 하트들의 출발점을 버튼 가운데로 잡는다
              className='relative flex-1 aria-pressed:border-accent aria-pressed:text-accent'
              aria-pressed={isLiked}
              onClick={toggleLike}
              data-track='좋아요 누름'
            >
              {/* key가 좋아요 켠 횟수라서, 켤 때마다 새로 그려져 애니메이션이 처음부터 다시 돈다
                  relative: 물결의 가운데를 하트 아이콘에 맞춘다 */}
              <span key={likeCount} className='relative inline-flex'>
                <span
                  className={`inline-flex ${isLiked ? 'motion-safe:animate-heart-pop' : ''}`}
                >
                  <Heart isFilled={isLiked} />
                </span>
                {isLiked && <HeartRing />}
              </span>
              좋아요
              {isLiked && <HeartBurst key={`burst-${likeCount}`} />}
            </Button>
            <Button
              className='flex-1 aria-busy:cursor-progress'
              variant='solid'
              aria-busy={cartStatus === 'pending'}
              onClick={addToCart}
              data-track='장바구니 담기'
            >
              {CART_LABEL[cartStatus]}
            </Button>
          </div>
          <p
            aria-live='polite'
            className='col-span-2 row-start-7 min-h-[1.6em] text-[13px] text-foreground-muted'
          >
            {note}
          </p>
          {/* 복사에 성공하면 토스트로 알리고, 막혔을 때만 주소와 복사 버튼을 보여 준다 */}
          {cartStatus === 'added' && !isEmailCopied && (
            <p className='col-span-2 row-start-8 flex flex-wrap items-center gap-2 text-sm'>
              메일 주세요 ✉️
              <span id='shop-email' className='font-bold'>
                {EMAIL}
              </span>
              <CopyEmailButton emailElementId='shop-email' />
            </p>
          )}
        </div>
      </div>
    </DemoCard>
  );
}

// 하트 아이콘 가운데에서 동그란 물결이 지름 40px 원으로 커지며 옅어진다
function HeartRing() {
  return (
    <span
      aria-hidden='true'
      className='pointer-events-none absolute top-1/2 left-1/2 -mt-5 -ml-5 size-10 animate-heart-ring rounded-full border-accent motion-reduce:hidden'
    />
  );
}

// 버튼 가운데에서 작은 하트들이 위쪽으로 터졌다가 살짝 떠오르며 사라진다
// 애니메이션이 끝나면 투명하게 남아 있다가, 다음에 켤 때 key가 바뀌면서 새로 그려진다
// '동작 줄이기' 설정이면 아예 그리지 않는다(motion-reduce:hidden)
function HeartBurst() {
  return (
    <span
      aria-hidden='true'
      className='pointer-events-none absolute top-1/2 left-1/2 text-accent motion-reduce:hidden'
    >
      {BURST_HEARTS.map(({ x, y, size, tilt }, index) => (
        <span
          key={`${x},${y}`}
          className='absolute flex animate-heart-burst'
          style={
            {
              // 하트 자기 크기의 절반만큼 당겨서, 하트의 가운데가 출발점에 오게
              width: size,
              height: size,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              '--burst-x': `${x}px`,
              '--burst-y': `${y}px`,
              '--burst-tilt': `${tilt}deg`,
              animationDelay: `${index * BURST_STAGGER_MS}ms`,
            } as CSSProperties
          }
        >
          <Heart isFilled />
        </span>
      ))}
    </span>
  );
}

function Heart({ isFilled }: { isFilled: boolean }) {
  return (
    <svg
      viewBox='0 0 24 24'
      className='size-[1em]'
      fill={isFilled ? 'currentColor' : 'none'}
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
    >
      <path d='M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' />
    </svg>
  );
}
