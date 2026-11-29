// 방문자가 어떤 환경으로 들어왔는지, 브라우저가 이미 알고 있는 값만 읽는다 (어디에도 보내지 않음)
// 대시보드 '들어온 환경' 칸에서 쓴다. 브라우저에서만 불러야 한다 (window·navigator 사용)

export type DeviceKind = 'mobile' | 'tablet' | 'desktop';

export type VisitEnvironment = {
  device: DeviceKind;
  os: string;
  browser: string;
  screen: string; // '390 × 844 · 3x'
  theme: string; // '다크 모드' / '라이트 모드' (+ 동작 줄이기)
  source: string; // 들어온 경로
  enteredAt: string; // 들어온 시각
};

// 이 폭보다 좁은 터치 기기는 휴대폰으로 본다
const TABLET_MIN_WIDTH = 768;

// 검색으로 들어온 경우를 알아볼 주소 → 화면에 보일 이름
const SEARCH_ENGINES: Record<string, string> = {
  google: '구글',
  naver: '네이버',
  daum: '다음',
  bing: '빙',
};

// 최신 크롬 계열만 있는 값 (TypeScript 기본 타입에 아직 없어서 필요한 것만 적었다)
type UserAgentData = { platform: string };

// 기기: 손가락으로 누르는 화면(pointer: coarse)인지 + 화면 폭으로 나눈다
function readDevice(): DeviceKind {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch) return 'desktop';
  return window.innerWidth < TABLET_MIN_WIDTH ? 'mobile' : 'tablet';
}

function readOs(userAgent: string) {
  const { userAgentData } = navigator as Navigator & {
    userAgentData?: UserAgentData;
  };
  // 크롬 계열은 정리된 값을 바로 준다
  if (userAgentData?.platform) {
    return userAgentData.platform === 'macOS'
      ? 'macOS'
      : userAgentData.platform;
  }
  // 그 밖에는 userAgent 문자열에서 찾는다 (순서 중요: iPhone 문자열에도 'Mac'이 들어 있다)
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iOS';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Windows/.test(userAgent)) return 'Windows';
  // 아이패드 사파리는 Mac인 척하므로, 터치 화면이면 iPadOS로 본다
  if (/Mac/.test(userAgent)) {
    return window.matchMedia('(pointer: coarse)').matches ? 'iPadOS' : 'macOS';
  }
  if (/Linux/.test(userAgent)) return 'Linux';
  return '알 수 없음';
}

// userAgent 문자열에서 브라우저 찾기. 거의 모든 브라우저가 'Chrome'·'Safari'를 같이 적어서
// 더 구체적인 것(인앱·Edge·웨일)부터 확인한다
function readBrowser(userAgent: string) {
  if (/KAKAOTALK/i.test(userAgent)) return '카카오톡 안 브라우저';
  if (/NAVER\(inapp/i.test(userAgent)) return '네이버 앱';
  if (/Edg\//.test(userAgent)) return 'Edge';
  if (/Whale\//.test(userAgent)) return '웨일';
  if (/SamsungBrowser\//.test(userAgent)) return '삼성 인터넷';
  if (/Firefox\/|FxiOS\//.test(userAgent)) return 'Firefox';
  if (/Chrome\/|CriOS\//.test(userAgent)) return 'Chrome';
  if (/Safari\//.test(userAgent)) return 'Safari';
  return '알 수 없음';
}

function readScreen() {
  // devicePixelRatio: 화면 1px을 실제 점 몇 개로 그리나 (레티나 = 2x 이상)
  const pixelRatio = Math.round(window.devicePixelRatio * 10) / 10;
  return `${window.innerWidth} × ${window.innerHeight} · ${pixelRatio}x`;
}

// 화면 설정에서 테마를 직접 골랐으면 <html data-theme>가 있고, 없으면 기기 설정을 따른다
function readTheme() {
  const chosenTheme = document.documentElement.dataset.theme;
  const isDark = chosenTheme
    ? chosenTheme === 'dark'
    : window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = `${isDark ? '다크 모드' : '라이트 모드'} (${chosenTheme ? '직접 고름' : '기기 설정'})`;

  const reducesMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  return reducesMotion ? `${theme} · 동작 줄이기` : theme;
}

// 들어온 경로: 바로 전 페이지 주소(referrer)로 판단한다
function readSource() {
  if (!document.referrer) return '주소 직접 입력 · 북마크';

  const { hostname } = new URL(document.referrer);
  if (hostname === window.location.hostname) return '이 사이트 안에서 이동';

  const searchEngine = Object.keys(SEARCH_ENGINES).find((name) =>
    hostname.includes(name)
  );
  if (searchEngine) return `${SEARCH_ENGINES[searchEngine]} 검색`;

  return `링크 (${hostname.replace(/^www\./, '')})`;
}

// 들어온 시각 = 지금 시각 − 들어온 뒤 지난 시간
function readEnteredAt() {
  const enteredAt = new Date(Date.now() - performance.now());
  const weekday = enteredAt.toLocaleDateString('ko-KR', { weekday: 'long' }); // '일요일'
  const time = enteredAt.toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
  }); // '오후 2:31'
  return `${weekday} ${time}`;
}

export function readVisitEnvironment(): VisitEnvironment {
  const { userAgent } = navigator;
  return {
    device: readDevice(),
    os: readOs(userAgent),
    browser: readBrowser(userAgent),
    screen: readScreen(),
    theme: readTheme(),
    source: readSource(),
    enteredAt: readEnteredAt(),
  };
}
