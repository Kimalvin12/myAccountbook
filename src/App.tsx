// @ts-nocheck
import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  PieChart,
  Home,
  Settings,
  Plus,
  X,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Users,
  Check,
  RefreshCw,
  Calculator,
  Landmark,
  CreditCard,
  Building,
  Sparkles,
  Share2,
  Download,
  MessageSquarePlus,
  BarChart2,
  Image as ImageIcon,
  Camera,
  Search,
  Sun,
  Moon,
} from 'lucide-react';

// --- Firebase SDK 임포트 및 초기화 ---
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCsH1TacFaRYFpaQ_WdPjFUPGFxJHurp_I',
  authDomain: 'account-book-3147f.firebaseapp.com',
  projectId: 'account-book-3147f',
  storageBucket: 'account-book-3147f.firebasestorage.app',
  messagingSenderId: '89055387989',
  appId: '1:89055387989:web:caf2e258c97b170dc70fdc',
  measurementId: 'G-LG88WK67DQ',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 한국 주요 공휴일 (2026~2028년)
const HOLIDAYS = {
  '2026-01-01': '신정',
  '2026-02-16': '설연휴',
  '2026-02-17': '설날',
  '2026-02-18': '설연휴',
  '2026-03-01': '삼일절',
  '2026-03-02': '대체공휴일',
  '2026-05-05': '어린이날',
  '2026-05-24': '부처님오신날',
  '2026-05-25': '대체공휴일',
  '2026-06-06': '현충일',
  '2026-08-15': '광복절',
  '2026-08-17': '대체공휴일',
  '2026-09-24': '추석연휴',
  '2026-09-25': '추석',
  '2026-09-26': '추석연휴',
  '2026-10-03': '개천절',
  '2026-10-05': '대체공휴일',
  '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
  '2027-01-01': '신정',
  '2027-02-06': '설연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설연휴',
  '2027-02-09': '대체공휴일',
  '2027-03-01': '삼일절',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-08-15': '광복절',
  '2027-08-16': '대체공휴일',
  '2027-09-14': '추석연휴',
  '2027-09-15': '추석',
  '2027-09-16': '추석연휴',
  '2027-10-03': '개천절',
  '2027-10-04': '대체공휴일',
  '2027-10-09': '한글날',
  '2027-10-11': '대체공휴일',
  '2027-12-25': '성탄절',
  '2027-12-27': '대체공휴일',
  '2028-01-01': '신정',
  '2028-01-26': '설연휴',
  '2028-01-27': '설날',
  '2028-01-28': '설연휴',
  '2028-03-01': '삼일절',
  '2028-05-02': '부처님오신날',
  '2028-05-05': '어린이날',
  '2028-06-06': '현충일',
  '2028-08-15': '광복절',
  '2028-10-02': '추석연휴',
  '2028-10-03': '추석·개천절',
  '2028-10-04': '추석연휴',
  '2028-10-05': '대체공휴일',
  '2028-10-09': '한글날',
  '2028-12-25': '성탄절',
};

// 천 단위 콤마 포맷 및 숫자 파싱 공통 헬퍼
function formatCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits).toLocaleString('ko-KR') : '';
}

function parseCommaNumber(val) {
  const digits = String(val ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

// 소수점 허용 콤마 포맷 및 파싱 (달러 단가·소수점 수량용)
function formatDecimalCommaNumber(val, maxDecimals = 2) {
  const raw = String(val ?? '').replace(/,/g, '').replace(/[^0-9.]/g, '');
  if (!raw) return '';
  const dotIdx = raw.indexOf('.');
  if (dotIdx === -1) {
    const intPart = raw.replace(/^0+(?=\d)/, '');
    return intPart ? Number(intPart).toLocaleString('en-US') : '';
  }
  const intRaw = raw.slice(0, dotIdx).replace(/^0+(?=\d)/, '');
  const decRaw = raw.slice(dotIdx + 1).replace(/\./g, '').slice(0, maxDecimals);
  const intFormatted = intRaw ? Number(intRaw).toLocaleString('en-US') : '0';
  return `${intFormatted}.${decRaw}`;
}

function parseDecimalNumber(val) {
  const cleaned = String(val ?? '').replace(/,/g, '').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split('.');
  const normalized =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : parts[0];
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

// 미국 주식·ETF 판별, 달러 포맷 및 원화 환산 공통 헬퍼
const KNOWN_US_TICKER_SET = new Set([
  'QQQM', 'QQQ', 'SPYM', 'SPLG', 'VOO', 'SPY', 'IVV', 'SCHD',
  'VTI', 'VT', 'SOXX', 'SOXL', 'TQQQ', 'JEPI', 'JEPQ', 'DIA',
  'IWM', 'SCHG', 'SGOV', 'TLT', 'NVDA', 'AAPL', 'MSFT', 'TSLA',
  'AMZN', 'GOOGL', 'GOOG', 'META', 'AVGO', 'BRK.B',
]);

function isUsdStock(st) {
  if (!st) return false;
  const cur = String(st.currency || '').toUpperCase();
  if (cur === 'USD') return true;
  if (cur === 'KRW') return false;
  const codeUp = String(st.code || '').trim().toUpperCase();
  const nameUp = String(st.name || '').trim().toUpperCase();
  if (KNOWN_US_TICKER_SET.has(codeUp) || KNOWN_US_TICKER_SET.has(nameUp)) {
    return true;
  }
  if (
    st.reutersCode &&
    /[A-Z]/i.test(String(st.reutersCode)) &&
    !/^\d{6}$/.test(codeUp)
  ) {
    return true;
  }
  return false;
}

function formatUsd(val) {
  const n = Number(val || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatStockUnitPrice(price, st) {
  const n = Number(price || 0);
  if (isUsdStock(st)) return formatUsd(n);
  return `${Math.round(n).toLocaleString('ko-KR')}원`;
}

function formatStockSignedAmount(amount, st) {
  const n = Number(amount || 0);
  if (isUsdStock(st)) {
    return `${n >= 0 ? '+' : '-'}$${Math.abs(n).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${n >= 0 ? '+' : ''}${Math.round(n).toLocaleString('ko-KR')}원`;
}

function getStockFxRate(st, usdKrwRate) {
  if (!isUsdStock(st)) return 1;
  const r = Number(usdKrwRate || 0);
  return r > 500 && r < 3000 ? r : 1350;
}

function getStockEvalKrw(st, usdKrwRate) {
  const shares = Number(st?.shares || 0);
  const curP = Number(st?.currentPrice || st?.avgPrice || 0);
  return Math.round(shares * curP * getStockFxRate(st, usdKrwRate));
}

function getStockCostKrw(st, usdKrwRate) {
  const shares = Number(st?.shares || 0);
  const avgP = Number(st?.avgPrice || st?.currentPrice || 0);
  return Math.round(shares * avgP * getStockFxRate(st, usdKrwRate));
}

// 급여일 기준 월간 주기 범위 계산 공통 헬퍼 (예: 21일 ~ 다음 달 20일)
function getPaydayCycleRange(year, month, resetDay = 21) {
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  const safeDay = Math.min(28, Math.max(1, Number(resetDay) || 21));
  if (safeDay <= 1) {
    const startDt = new Date(year, month - 1, 1);
    const endDt = new Date(year, month, 0);
    return {
      startDt,
      endDt,
      startStr: fmt(startDt),
      endStr: fmt(endDt),
      label: `${startDt.getMonth() + 1}/1 ~ ${endDt.getMonth() + 1}/${endDt.getDate()}`,
      totalDays: endDt.getDate(),
    };
  }
  const startDt = new Date(year, month - 1, safeDay);
  const endDt = new Date(year, month, safeDay - 1);
  const totalDays = Math.round((endDt.getTime() - startDt.getTime()) / 86400000) + 1;
  return {
    startDt,
    endDt,
    startStr: fmt(startDt),
    endStr: fmt(endDt),
    label: `${startDt.getMonth() + 1}/${startDt.getDate()} ~ ${endDt.getMonth() + 1}/${endDt.getDate()}`,
    totalDays,
  };
}

// 순수 소비 지출 공통 기준 (대출상환 · 저축/투자 · 이체/카드대금 · 루틴 목적적립 제외)
function isRealExpenseTx(t) {
  if (!t || t.type !== '지출') return false;
  if (
    t.category === '이체/카드대금' ||
    t.category === '저축/투자' ||
    t.category === '대출상환'
  ) {
    return false;
  }
  if (t.fundingSource === '목적통장' && Boolean(t.isRoutineEntry)) {
    return false;
  }
  return true;
}

// 결제수단 정산 분류 옵션 및 기존 데이터 호환 매핑 헬퍼
const PAYMENT_METHODS = ['남편 카드', '남편 현금', '아내 카드', '아내 현금', '공동 통장'];

// 순수 변동 생활비 판별 공통 헬퍼 (고정비·주거/통신·목적통장·비정기 제외 · 생활비 카드와 100% 동일 기준)
function isPureLivingExpenseTx(t) {
  return (
    isRealExpenseTx(t) &&
    !t.isFixed &&
    !t.isSpecial &&
    t.fundingSource !== '목적통장' &&
    t.category !== '주거/통신'
  );
}

function getSettlementMethod(t) {
  const pm = String(t?.paymentMethod || '').trim();
  if (PAYMENT_METHODS.includes(pm)) return pm;
  if (pm === '체크카드' || pm === '현금·이체') {
    if (t?.owner === '남편') return '남편 현금';
    if (t?.owner === '아내') return '아내 현금';
    return '공동 통장';
  }
  return pm || '미분류';
}

// 카테고리별 색상 팔레트 (원형 도넛 그래프 및 범례용)
const CATEGORY_COLORS = {
  '식비': '#059669',
  '외식/카페': '#10b981',
  '교통/차량': '#3b82f6',
  '주거/통신': '#6366f1',
  '쇼핑/생활': '#f59e0b',
  '문화/여가': '#ec4899',
  '의료/건강': '#14b8a6',
  '경조사/선물': '#8b5cf6',
  '용돈/기타': '#64748b',
  '급여': '#059669',
  '부수입': '#34d399',
  '저축/투자': '#0d9488',
  '대출상환': '#7c3aed',
  '이체/카드대금': '#6366f1',
};

const EXPENSE_CATEGORIES = [
  '식비',
  '외식/카페',
  '교통/차량',
  '주거/통신',
  '쇼핑/생활',
  '문화/여가',
  '의료/건강',
  '경조사/선물',
  '용돈/기타',
];

const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  '저축/투자',
  '대출상환',
  '급여',
  '부수입',
  '이체/카드대금',
];

// 중복 내역 판별용 한글 자모 분해 · 편집거리 · 다중 신호 매칭 공통 헬퍼
function normalizeMemoForCompare(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\s()[\]㈜·.\-_]/g, '')
    .replace(/주식회사/g, '');
}

function decomposeHangul(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      const cho = Math.floor(idx / 588);
      const jung = Math.floor((idx % 588) / 28);
      const jong = idx % 28;
      out += String.fromCharCode(0x1100 + cho, 0x1161 + jung);
      if (jong > 0) out += String.fromCharCode(0x11a7 + jong);
    } else {
      out += str[i];
    }
  }
  return out;
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function isMemoSimilar(a, b) {
  const na = normalizeMemoForCompare(a);
  const nb = normalizeMemoForCompare(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const minLen = Math.min(na.length, nb.length);
  if (minLen >= 2 && (na.includes(nb) || nb.includes(na))) return true;
  if (minLen >= 3 && levenshteinDistance(na, nb) <= 1) return true;
  if (minLen >= 2) {
    const ja = decomposeHangul(na);
    const jb = decomposeHangul(nb);
    const maxJamo = Math.max(ja.length, jb.length);
    if (maxJamo > 0) {
      const sim = 1 - levenshteinDistance(ja, jb) / maxJamo;
      if (sim >= 0.72) return true;
    }
  }
  return false;
}

function findStrongDuplicateTx(list, candidate) {
  const cDate = String(candidate.date || '');
  const cAmt = Number(candidate.amount || 0);
  const cType = candidate.type || '지출';
  const cCat = String(candidate.category || '');
  const cOwner = String(candidate.owner || '');
  const cMethod = getSettlementMethod(candidate);

  for (const t of list) {
    if (
      String(t.date || '') !== cDate ||
      Number(t.amount || 0) !== cAmt ||
      (t.type || '지출') !== cType
    ) {
      continue;
    }
    // 신호 1: 오타·표현 유사도 매칭 (한글 자모/편집거리)
    if (isMemoSimilar(t.memo, candidate.memo)) {
      return { tx: t, reason: '비슷한 내용' };
    }
    // 신호 2: 같은 카테고리 + 같은 명의/결제수단 (내용 표현이 달라도 동일 결제 의심)
    const sameCategory = Boolean(cCat && t.category && t.category === cCat);
    if (sameCategory) {
      const tMethod = getSettlementMethod(t);
      const bothHaveMethod = tMethod !== '미분류' && cMethod !== '미분류';
      const sameActor = bothHaveMethod
        ? tMethod === cMethod
        : Boolean(cOwner && t.owner && t.owner === cOwner);
      if (sameActor) {
        return { tx: t, reason: '같은 카테고리·명의' };
      }
    }
  }
  return null;
}

// 문자·일상어 텍스트에서 명의(남편/아내/공동)와 결제수단(5종) 자동 추출 헬퍼
function extractOwnerAndPaymentMethod(rawText) {
  const text = String(rawText || '');
  const hasHusband = /(남편|신랑|오빠)/.test(text);
  const hasWife = /(아내|와이프|부인)/.test(text);
  const hasShared = /(공동|부부|공용|모임통장|생활비통장|공동통장)/.test(text);
  const hasCash = /(현금|체크카드|체크|체카|계좌이체|이체|현금영수증)/.test(text);
  const hasCard = !hasCash && /(카드|신카|신용카드)/.test(text);
  const hasSharedAccount = /(모임통장|생활비통장|공동통장|공동\s*통장|부부\s*통장)/.test(text);

  let owner = '';
  let paymentMethod = '';

  if (hasHusband && !hasWife) {
    owner = '남편';
    if (hasCash) paymentMethod = '남편 현금';
    else if (hasCard) paymentMethod = '남편 카드';
  } else if (hasWife && !hasHusband) {
    owner = '아내';
    if (hasCash) paymentMethod = '아내 현금';
    else if (hasCard) paymentMethod = '아내 카드';
  } else if (hasShared || hasSharedAccount) {
    owner = '공동';
    if (hasSharedAccount || hasCash || hasCard || /통장/.test(text)) {
      paymentMethod = '공동 통장';
    }
  }

  return { owner, paymentMethod };
}

// 원터치 추천 검색 태그 목록 (그림 없이 깔끔하고 세련된 미니멀 텍스트 칩)
const QUICK_FILTER_TAGS = [
  { id: '외식/카페', label: '외식·카페', type: 'category', value: '외식/카페' },
  { id: '식비', label: '식비', type: 'category', value: '식비' },
  { id: '쇼핑/생활', label: '쇼핑·생활', type: 'category', value: '쇼핑/생활' },
  { id: '의료/건강', label: '병원·약국', type: 'category', value: '의료/건강' },
  { id: '교통/차량', label: '교통·차량', type: 'category', value: '교통/차량' },
  { id: 'high50k', label: '5만원 이상', type: 'minAmount', value: 50000 },
];

// 날짜를 다정한 한국어 요일 표기로 변환 (예: "11월 5일 목요일")
function formatFriendlyDate(dateStr, short = false) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  if (short) return `${m}월 ${d}일 (${days[dt.getDay()]})`;
  return `${m}월 ${d}일 ${days[dt.getDay()]}요일`;
}

// 전월 공식 종가 헬퍼 (인위적인 고정값·추측값 전면 배제, 오직 네이버 실시간 API 응답 데이터만 사용)
const getStockPrevPrice = (st) => {
  if (st && typeof st.prevMonthPrice === 'number' && st.prevMonthPrice > 0) {
    return st.prevMonthPrice;
  }
  return null;
};

// 한국 가맹점명 스마트 카테고리 분류기 (AI 백업 및 즉시 분류용)
function classifyKoreanMerchant(storeName) {
  const s = (storeName || '').toLowerCase().replace(/\s+/g, '');

  // 0) 카드대금 / 이체 자동 감지 (지출 합계 및 도넛 차트에서 완전 제외)
  if (
    /카드대금|카드결제대금|신한카드출금|국민카드출금|삼성카드출금|현대카드출금|롯데카드출금|우리카드출금|하나카드출금|비씨카드출금|bc카드출금|카드값|결제대금|타행이체|계좌이체/.test(
      s
    )
  ) {
    return '이체/카드대금';
  }

  // 1) 주거/통신/공과금
  if (
    /lgu|유플러스|skt|에스케이텔레콤|kt|케이티|알뜰폰|통신|인터넷|관리비|아파트아이|도시가스|삼천리|서울가스|한국전력|한전|수도|보험|화재|생명|해상/.test(
      s
    )
  ) {
    return '주거/통신';
  }

  // 2) 교통/차량/주유
  if (
    /주유|칼텍스|sk에너지|에쓰오일|s-oil|오일뱅크|충전소|택시|카카오t|kakaot|우티|티머니|코레일|철도|srt|고속버스|시외버스|하이패스|도로공사|주차|파킹|쏘카|그린카|카센터|정비|오토큐|블루핸즈|세차/.test(
      s
    )
  ) {
    return '교통/차량';
  }

  // 3) 의료/건강
  if (
    /약국|병원|의원|치과|한의원|내과|외과|소아과|이비인후과|피부과|안과|정형외과|산부인과|비뇨기과|마취|통증|클리닉|메디컬|건강검진|헬스|피트니스|필라테스|요가/.test(
      s
    )
  ) {
    return '의료/건강';
  }

  // 4) 식비 (마트/장보기/편의점/정육/청과)
  if (
    /이마트|트레이더스|홈플러스|롯데마트|하나로마트|농협|식자재|마트|슈퍼|익스프레스|노브랜드|코스트코|컬리|마켓컬리|오아시스|편의점|gs25|지에스25|cu|씨유|세븐일레븐|이마트24|정육|식육|축산|수산|청과|과일|야채|채소|반찬|떡집|방앗간|쌀/.test(
      s
    )
  ) {
    return '식비';
  }

  // 5) 외식/카페 (식당/음식점/배달/카페/베이커리 업종 단어 대폭 포함)
  if (
    /스타벅스|투썸|메가커피|메가엠지씨|컴포즈|빽다방|이디야|폴바셋|할리스|파스쿠찌|블루보틀|커피|카페|cafe|라떼|티하우스|공차|쥬시|베이커리|파리바게뜨|뚜레쥬르|성심당|제과|빵|도넛|던킨|배달의민족|배민|우아한형제들|요기요|쿠팡이츠|식당|음식|한식|중식|일식|양식|분식|회관|식탁|밥상|키친|다이닝|비스트로|갈비|삼겹|구이|정식|백반|국밥|순대|설렁탕|곰탕|해장국|감자탕|부대찌개|김치찌개|된장|청국장|불고기|보쌈|족발|곱창|막창|양꼬치|마라|훠궈|샤브|초밥|스시|오마카세|회센타|횟집|참치|일식|돈까스|돈카츠|우동|소바|라멘|짜장|짬뽕|탕수육|반점|중화|치킨|통닭|교촌|bhc|bbq|굽네|푸라닭|피자|도미노|버거|맥도날드|버거킹|롯데리아|맘스터치|노브랜드버거|써브웨이|샌드위치|샐러드|김밥|떡볶이|엽기떡볶이|신전|청년다방|칼국수|수제비|냉면|막국수|콩나물|아구찜|해물|조개|장어|오리|닭갈비|찜닭|술집|포차|호프|맥주|비어|이자카야|바\(bar\)|펍/.test(
      s
    )
  ) {
    return '외식/카페';
  }

  // 6) 쇼핑/생활
  if (
    /쿠팡|coupang|네이버페이|네이버파이낸셜|카카오페이|11번가|지마켓|옥션|ssg|무신사|29cm|에이블리|지그재그|올리브영|다이소|모던하우스|이케아|오늘의집|백화점|아울렛|현대백화점|신세계|롯데백화점|유니클로|자라|h&m|탑텐|나이키|아디다스|뉴발란스|세탁|크린토피아|미용실|헤어|네일|바버샵|문구|알파|교보문고|영풍문고|예스24|알라딘/.test(
      s
    )
  ) {
    return '쇼핑/생활';
  }

  // 7) 문화/여가
  if (
    /cgv|메가박스|롯데시네마|영화|넷플릭스|유튜브|티빙|웨이브|디즈니|쿠팡플레이|멜론|스포티파이|넥슨|엔씨|넷마블|스팀|steam|닌텐도|플레이스테이션|게임|pc방|노래방|볼링|당구|골프|스크린|야구|축구|티켓|인터파크|여행|야놀자|여기어때|아고다|에어비앤비|호텔|리조트|펜션|항공|대한항공|아시아나|진에어|제주항공|티웨이/.test(
      s
    )
  ) {
    return '문화/여가';
  }

  // 8) 경조사/선물
  if (/꽃집|플라워|화원|선물|축의|부의|경조사|카카오선물/.test(s)) {
    return '경조사/선물';
  }

  return '용돈/기타';
}

export default function App() {
  // --- 오늘 날짜 자동 계산 헬퍼 ---
  const todayInfo = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(
      day
    ).padStart(2, '0')}`;
    return { year, month, dateStr };
  }, []);

  // --- 1) 새로고침해도 유지되는 탭 상태 (localStorage 연동) ---
  const [activeTab, setActiveTab] = useState(
    () => localStorage.getItem('activeTab') || 'calendar'
  );
  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // 다크모드 상태 (localStorage 영구 저장)
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('darkMode') === 'true'
  );
  useEffect(() => {
    localStorage.setItem('darkMode', String(darkMode));
    document.body.style.backgroundColor = darkMode ? '#0B1120' : '#F2F4F6';
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  // Pretendard 웹폰트 & 숫자 폭 정렬(tabular-nums) 자동 로드
  useEffect(() => {
    if (!document.getElementById('pretendard-font-link')) {
      const link = document.createElement('link');
      link.id = 'pretendard-font-link';
      link.rel = 'stylesheet';
      link.href =
        'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
      document.head.appendChild(link);
    }
    document.body.style.fontFamily =
      '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif';
    document.body.style.fontFeatureSettings = '"tnum"';
  }, []);

  const [ownerFilter, setOwnerFilter] = useState('전체');
  const [roomCode, setRoomCode] = useState(() => {
    const saved = localStorage.getItem('roomCode');
    if (!saved || saved === 'KKSWEETHOME') return 'KKsweethome';
    return saved;
  });
  const [tempRoomCode, setTempRoomCode] = useState(roomCode);
  const [syncStatus, setSyncStatus] = useState(`실시간 함께 쓰는 중 · ${roomCode}`);

  // --- 날짜 상태 (항상 오늘 날짜로 초기화되어 10/15 고정 문제 해결) ---
  const [currentYear, setCurrentYear] = useState(todayInfo.year);
  const [currentMonth, setCurrentMonth] = useState(todayInfo.month);
  const [selectedDate, setSelectedDate] = useState(todayInfo.dateStr);

  // 이전 달 / 다음 달 이동 핸들러 (연도 자동 변경 포함)
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // --- 클라우드 실데이터 기반 상태 (초기 더미 하드코딩 제거 · Firebase 로드 완료 전 쓰기 원천 차단) ---
  const isCloudReadyRef = React.useRef(false);
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [realEstates, setRealEstates] = useState([]);
  const [loans, setLoans] = useState([]);
  const [stocks, setStocks] = useState([]);

  const [targetAsset, setTargetAsset] = useState(1500000000);
  const [monthlyBudget, setMonthlyBudget] = useState(1000000);
  const [includeSpecial, setIncludeSpecial] = useState(true);

  // --- 모달 상태 ---
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [txForm, setTxForm] = useState({
    date: todayInfo.dateStr,
    type: '지출',
    category: '식비',
    amount: '',
    owner: '공동',
    paymentMethod: '',
    fundingSource: '생활비', // '생활비' | '고정지출' | '목적통장'
    fixedAccount: '', // '토스(남편고정)' | '우리(아내고정)' | '모임통장'
    linkedLoanId: '',
    linkedReId: '',
    linkedAccountId: '',
    useLivingBudget: false, // 남은 생활비 예산에서 빼서 투자/대출상환 시 true (중복 이월 방지)
    memo: '',
    note: '',
    isSpecial: false,
    isFixed: false,
    isExtra: false,
  });

  // 고정 루틴 마스터 데이터 (Firebase에서 실시간 로드)
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [fixedModal, setFixedModal] = useState({ open: false, item: null });
  const [reapplyConfirmOpen, setReapplyConfirmOpen] = useState(''); // '' | 'apply' | 'reapply'
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [cycleListModal, setCycleListModal] = useState({
    open: false,
    kind: 'expense', // 'income' | 'expense'
    sort: 'latest', // 'latest' | 'amount'
    methodFilter: '전체',
  });
  const [paycheckPlan, setPaycheckPlan] = useState(() => ({
      payday: 21,
      wifeIncome: '0',
      husbandIncome: '0',
      enableRollover: true,
    }));
  const [hasUnsavedRoutine, setHasUnsavedRoutine] = useState(false);
  const [routineSavedMsg, setRoutineSavedMsg] = useState('');
  const [taxProfile, setTaxProfile] = useState({
    husbandSalary: '',
    wifeSalary: '',
  });
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState('');
  const [pendingAssetTxId, setPendingAssetTxId] = useState(null);
  const [reflectModal, setReflectModal] = useState({
    open: false,
    tx: null,
    mode: 'stock', // 'stock' | 'account'
    targetId: '',
  });
  const [applyBannerMsg, setApplyBannerMsg] = useState('');
  const [isFixedAccordionOpen, setIsFixedAccordionOpen] = useState(false); // 디폴트 접힘!
  const [isSettingsRoutineOpen, setIsSettingsRoutineOpen] = useState(false); // 설정 탭 고정 루틴 접기/펼치기
  const stockCalcRef = React.useRef(null);

  // 급여일 주말 자동 보정 헬퍼 (토요일 -> 금요일 -1일, 일요일 -> 금요일 -2일)
  const getActualPayday = (year, month, baseDay = 21) => {
    const maxDay = new Date(year, month, 0).getDate();
    const clamped = Math.min(Math.max(1, Number(baseDay) || 21), maxDay);
    const dt = new Date(year, month - 1, clamped);
    const dow = dt.getDay(); // 0=일, 6=토
    let actualDay = clamped;
    let adjusted = false;
    if (dow === 6) {
      actualDay = Math.max(1, clamped - 1);
      adjusted = true;
    } else if (dow === 0) {
      actualDay = Math.max(1, clamped - 2);
      adjusted = true;
    }
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(
      actualDay
    ).padStart(2, '0')}`;
    const daysKor = ['일', '월', '화', '수', '목', '금', '토'];
    const actualDow = new Date(year, month - 1, actualDay).getDay();
    return {
      day: actualDay,
      dateStr,
      adjusted,
      label: `${month}/${actualDay}(${daysKor[actualDow]})`,
    };
  };

  // 카드 결제 문자/카톡/캡처 사진 스마트 분석 상태
  const [smsText, setSmsText] = useState('');
  const [isSmsParsing, setIsSmsParsing] = useState(false);
  const [isBulkSmsModalOpen, setIsBulkSmsModalOpen] = useState(false);
  const [bulkSmsText, setBulkSmsText] = useState('');
  const [bulkImages, setBulkImages] = useState([]);
  const [bulkOwner, setBulkOwner] = useState('공동');
  const [parsedBulkItems, setParsedBulkItems] = useState([]);
  const [isBulkSmsLoading, setIsBulkSmsLoading] = useState(false);
  const [customApiKey, setCustomApiKey] = useState(
    () => localStorage.getItem('userGeminiApiKey') || ''
  );

  const [accountModal, setAccountModal] = useState({ open: false, item: null });
  const [loanModal, setLoanModal] = useState({ open: false, item: null });
  const [reModal, setReModal] = useState({ open: false, item: null });
  const [stockModal, setStockModal] = useState({ open: false, item: null });
  const [stockModalCurrency, setStockModalCurrency] = useState('KRW');
  const [bulkPriceModal, setBulkPriceModal] = useState(false);
  const [bulkPriceDrafts, setBulkPriceDrafts] = useState({});

  // 주식 실시간 시세 및 원/달러 환율 연동 상태
  const [isStockSyncing, setIsStockSyncing] = useState(false);
  const [lastStockSyncTime, setLastStockSyncTime] = useState('');
  const [usdKrwRate, setUsdKrwRate] = useState(() => {
    const saved = Number(localStorage.getItem('lastUsdKrwRate') || 0);
    return saved > 500 && saved < 3000 ? saved : 1350;
  });

  useEffect(() => {
    if (stockModal.open) {
      setStockModalCurrency(isUsdStock(stockModal.item) ? 'USD' : 'KRW');
    }
  }, [stockModal.open, stockModal.item]);

  useEffect(() => {
    if (bulkPriceModal) {
      const drafts = {};
      stocks.forEach((st) => {
        drafts[st.id] = isUsdStock(st)
          ? st.currentPrice
            ? formatDecimalCommaNumber(st.currentPrice, 2)
            : ''
          : st.currentPrice
          ? Number(st.currentPrice).toLocaleString('ko-KR')
          : '';
      });
      setBulkPriceDrafts(drafts);
    }
  }, [bulkPriceModal]);

  // 앱 로드 시 실시간 원/달러 환율 최신화 (읽기 전용 조회, DB 쓰기 없음)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const isFileProtocol =
          typeof window !== 'undefined' && window.location?.protocol === 'file:';
        const apiUrl = isFileProtocol
          ? 'https://my-accountbook-chi.vercel.app/api/stock'
          : '/api/stock';
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data?.usdKrw > 500 && data?.usdKrw < 3000) {
            setUsdKrwRate(data.usdKrw);
            localStorage.setItem('lastUsdKrwRate', String(data.usdKrw));
          }
        }
      } catch (e) {
        // 환율 조회 실패 시 저장된 최신 환율 유지
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 바텀시트 제스처 드래그 상태
  const [sheetTranslateY, setSheetTranslateY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const dragStartYRef = React.useRef(0);

  const handleSheetTouchStart = (e) => {
    dragStartYRef.current = e.touches[0].clientY;
    setIsDraggingSheet(true);
  };

  const handleSheetTouchMove = (e) => {
    if (!isDraggingSheet) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - dragStartYRef.current;
    if (diff > 0) {
      setSheetTranslateY(diff);
    }
  };

  const handleSheetTouchEnd = () => {
    setIsDraggingSheet(false);
    if (sheetTranslateY > 120) {
      setIsTxModalOpen(false);
    }
    setSheetTranslateY(0);
  };

  // 평단가 물타기/불타기 계산기 상태 (보유 종목 로드 시 첫 종목 자동 선택)
  const [calcStockId, setCalcStockId] = useState('');
  const [addShares, setAddShares] = useState('10');
  const [addPrice, setAddPrice] = useState('');
  useEffect(() => {
    if (stocks.length > 0 && !stocks.some((s) => String(s.id) === String(calcStockId))) {
      setCalcStockId(stocks[0].id);
      if (!addPrice && stocks[0].currentPrice) {
        setAddPrice(
          isUsdStock(stocks[0])
            ? formatDecimalCommaNumber(stocks[0].currentPrice, 2)
            : formatCommaNumber(stocks[0].currentPrice)
        );
      }
    }
  }, [stocks, calcStockId]);

  // 리포트 탭: 내부 서브탭(소비 결산 / 고정비·비정기 / 연말정산·자산), 순자산 툴팁, 6개월 차트 기준월 독립
  const [reportSubTab, setReportSubTab] = useState('summary'); // 'summary' | 'fixed' | 'tax'
  const [chartEndYear, setChartEndYear] = useState(todayInfo.year);
  const [chartEndMonth, setChartEndMonth] = useState(todayInfo.month);
  const [selectedTrendIndex, setSelectedTrendIndex] = useState(5);
  const [isStockDetailOpen, setIsStockDetailOpen] = useState(false);

  const shiftChartWindow = (deltaMonths) => {
    const d = new Date(chartEndYear, chartEndMonth - 1 + deltaMonths, 1);
    setChartEndYear(d.getFullYear());
    setChartEndMonth(d.getMonth() + 1);
  };

  // 가계부 내역 검색 & 스마트 필터 상태
  const [searchQuery, setSearchQuery] = useState('');
  const [searchQuickTag, setSearchQuickTag] = useState('');
  const [searchScope, setSearchScope] = useState('month'); // 'month' | 'all'
  const [searchSort, setSearchSort] = useState('latest'); // 'latest' | 'amount'
  const [netWorthSnapshots, setNetWorthSnapshots] = useState([]); // [{ ym, netWorth, cash, stock, realEstate, loan, savedAt }]

  // --- Firebase 실시간 동기화 (방 코드별 고유 데이터 완전 분리 · 이전 방 데이터 즉시 초기화 · 로드 전 쓰기 차단) ---
  useEffect(() => {
    localStorage.setItem('roomCode', roomCode);
    setTempRoomCode(roomCode);

    // 1) 방 전환 즉시 클라우드 쓰기 잠금 및 이전 방 화면 상태 완전 초기화
    isCloudReadyRef.current = false;
    setSyncStatus(`데이터 불러오는 중 · ${roomCode}`);
    setTransactions([]);
    setAccounts([]);
    setRealEstates([]);
    setLoans([]);
    setStocks([]);
    setFixedExpenses([]);
    setNetWorthSnapshots([]);
    setPaycheckPlan({
      payday: 21,
      wifeIncome: '0',
      husbandIncome: '0',
      enableRollover: true,
    });
    setTaxProfile({ husbandSalary: '', wifeSalary: '' });
    setTargetAsset(1500000000);
    setMonthlyBudget(1000000);
    setCalcStockId('');
    setAddPrice('');
    setHasUnsavedRoutine(false);
    setRoutineSavedMsg('');

    // 방 코드별 AI 리포트·질답 기록 분리 로드
    const savedReport =
      localStorage.getItem(`lastAiReport_${roomCode}`) ??
      (roomCode === 'KKsweethome' ? localStorage.getItem('lastAiReport') || '' : '');
    setAiReport(savedReport);
    try {
      const savedFollowUps =
        localStorage.getItem(`lastAiFollowUps_${roomCode}`) ??
        (roomCode === 'KKsweethome' ? localStorage.getItem('lastAiFollowUps') : null);
      const parsedFollowUps = savedFollowUps ? JSON.parse(savedFollowUps) : [];
      setAiFollowUps(Array.isArray(parsedFollowUps) ? parsedFollowUps : []);
    } catch (e) {
      setAiFollowUps([]);
    }

    // 2) 새 방 문서 구독 (문서가 있으면 로드, 없으면 깨끗한 새 방으로 시작 · 자동 덮어쓰기 금지)
    const docRef = doc(db, 'budgets', roomCode);
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
          setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
          setRealEstates(Array.isArray(data.realEstates) ? data.realEstates : []);
          setLoans(Array.isArray(data.loans) ? data.loans : []);
          setStocks(Array.isArray(data.stocks) ? data.stocks : []);
          setFixedExpenses(Array.isArray(data.fixedExpenses) ? data.fixedExpenses : []);
          if (data.paycheckPlan && typeof data.paycheckPlan === 'object') {
            setPaycheckPlan({
              payday: 21,
              wifeIncome: '0',
              husbandIncome: '0',
              enableRollover: true,
              ...data.paycheckPlan,
            });
          } else {
            setPaycheckPlan({
              payday: 21,
              wifeIncome: '0',
              husbandIncome: '0',
              enableRollover: true,
            });
          }
          if (data.taxProfile && typeof data.taxProfile === 'object') {
            setTaxProfile({
              husbandSalary: data.taxProfile.husbandSalary ?? '',
              wifeSalary: data.taxProfile.wifeSalary ?? '',
            });
          } else {
            setTaxProfile({ husbandSalary: '', wifeSalary: '' });
          }
          setTargetAsset(typeof data.targetAsset === 'number' ? data.targetAsset : 1500000000);
          setMonthlyBudget(typeof data.monthlyBudget === 'number' ? data.monthlyBudget : 1000000);
          setNetWorthSnapshots(
            Array.isArray(data.netWorthSnapshots) ? data.netWorthSnapshots : []
          );
          isCloudReadyRef.current = true;
          setSyncStatus(`실시간 함께 쓰는 중 · ${roomCode}`);
        } else {
          isCloudReadyRef.current = true;
          setSyncStatus(`새 공유방 · ${roomCode}`);
        }
      },
      (error) => {
        console.error(error);
        setSyncStatus('오프라인 저장 모드');
      }
    );

    return () => unsubscribe();
  }, [roomCode]);

  const syncToCloud = async (overrides = {}) => {
    if (!isCloudReadyRef.current) {
      console.warn('클라우드 초기 로드 완료 전 쓰기 차단됨');
      return;
    }
    const payload = {};
    if (overrides.transactions !== undefined) payload.transactions = overrides.transactions;
    if (overrides.accounts !== undefined) payload.accounts = overrides.accounts;
    if (overrides.realEstates !== undefined) payload.realEstates = overrides.realEstates;
    if (overrides.loans !== undefined) payload.loans = overrides.loans;
    if (overrides.stocks !== undefined) payload.stocks = overrides.stocks;
    if (overrides.fixedExpenses !== undefined) payload.fixedExpenses = overrides.fixedExpenses;
    if (overrides.paycheckPlan !== undefined) payload.paycheckPlan = overrides.paycheckPlan;
    if (overrides.taxProfile !== undefined) payload.taxProfile = overrides.taxProfile;
    if (overrides.targetAsset !== undefined) payload.targetAsset = overrides.targetAsset;
    if (overrides.monthlyBudget !== undefined) payload.monthlyBudget = overrides.monthlyBudget;
    if (overrides.netWorthSnapshots !== undefined) payload.netWorthSnapshots = overrides.netWorthSnapshots;

    if (Object.keys(payload).length === 0) return;
    try {
      await setDoc(doc(db, 'budgets', roomCode), payload, { merge: true });
    } catch (e) {
      console.error('Cloud sync error:', e);
    }
  };

  // [설정] 탭 명시적 [고정 루틴 저장하기] 버튼 핸들러
  const handleSaveRoutineSettings = () => {
    const syncedPayday = Math.min(31, Math.max(1, Number(paycheckPlan.payday) || 21));
    const syncedFixed = fixedExpenses.map((fx) => ({ ...fx, day: syncedPayday }));
    setFixedExpenses(syncedFixed);
    syncToCloud({
      paycheckPlan: { ...paycheckPlan, payday: syncedPayday },
      fixedExpenses: syncedFixed,
      monthlyBudget,
    });
    setHasUnsavedRoutine(false);
    setRoutineSavedMsg(
      '고정 루틴 설정이 저장되었습니다! 리포트 탭과 다음 달 일괄 반영에 바로 적용됩니다.'
    );
    setTimeout(() => setRoutineSavedMsg(''), 4000);
  };

  // --- Gemini API 공통 호출 헬퍼 (모델 자동 폴백 및 이미지 Vision 지원) ---
  const getGeminiApiKey = () => {
    try {
      if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) {
        return import.meta.env.VITE_GEMINI_API_KEY;
      }
    } catch (e) {}
    return localStorage.getItem('userGeminiApiKey') || customApiKey || '';
  };

  // AI 응답에서 마크다운 기호(**, ### 등)가 화면에 날것으로 보이지 않도록 정리
  const cleanAiPlainText = (raw) =>
    String(raw || '')
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const callGeminiText = async (
    promptText,
    useSearch = false,
    imageParts = [],
    preferStandardFlash = false
  ) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      throw new Error('VITE_GEMINI_API_KEY 미설정 (설정 탭에서 API 키를 입력하거나 Vercel 환경변수를 확인해주세요)');
    }
    const tryModel = async (modelName) => {
      const parts = [{ text: promptText }, ...imageParts];
      const bodyObj = { contents: [{ parts }] };
      if (useSearch) bodyObj.tools = [{ google_search: {} }];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyObj),
        }
      );
      const data = await res.json();
      if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        if (preferStandardFlash) {
          const resolvedModel = data.modelVersion || modelName;
          setAiModelName(resolvedModel);
          try {
            localStorage.setItem('lastAiModelName', resolvedModel);
          } catch (e) {}
        }
        return data.candidates[0].content.parts[0].text;
      }
      throw new Error(data.error?.message || `HTTP ${res.status}`);
    };

    // 1단계: 브리핑/상담은 상위 Flash 우선, 캡처·문자 추출은 빠른 Flash-Lite 우선
    const primaryModels = preferStandardFlash
      ? ['gemini-flash-latest', 'gemini-flash-lite-latest']
      : ['gemini-flash-lite-latest', 'gemini-flash-latest'];
    let lastErr = null;
    for (const modelName of primaryModels) {
      try {
        return await tryModel(modelName);
      } catch (err) {
        lastErr = err;
      }
    }

    // 2단계: 별칭 호출 실패 시 Google API에서 현재 사용 가능한 텍스트 전용 Flash/Flash-Lite 모델을 자동 탐지
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const parseVer = (name) => {
          const m = name.match(/gemini-(\d+(?:\.\d+)?)/i);
          return m ? parseFloat(m[1]) : 0;
        };
        const liveFlash = (listData.models || [])
          .filter(
            (m) =>
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes('generateContent') &&
              /gemini.*flash/i.test(m.name) &&
              !/omni|live|video|vision|exp|tts|audio|image|robotics|computer|embedding|aqa|learnlm/i.test(
                m.name
              )
          )
          .map((m) => m.name.replace(/^models\//, ''))
          .sort((a, b) => {
            const aLite = /lite/i.test(a) ? 1 : 0;
            const bLite = /lite/i.test(b) ? 1 : 0;
            if (aLite !== bLite) {
              return preferStandardFlash ? aLite - bLite : bLite - aLite;
            }
            const diffVer = parseVer(b) - parseVer(a);
            if (diffVer !== 0) return diffVer;
            return b.localeCompare(a);
          });
        for (const autoModel of liveFlash.slice(0, 8)) {
          if (primaryModels.includes(autoModel)) continue;
          try {
            return await tryModel(autoModel);
          } catch (err) {
            lastErr = err;
          }
        }
      }
    } catch (discoverErr) {
      lastErr = discoverErr;
    }

    throw lastErr || new Error('Gemini 응답 실패');
  };

  // --- 실시간 Gemini AI 분석 리포트 호출 (방 코드별 독립 저장) ---
  const [aiReport, setAiReport] = useState(
    () =>
      localStorage.getItem(`lastAiReport_${roomCode}`) ??
      (roomCode === 'KKsweethome' ? localStorage.getItem('lastAiReport') || '' : '')
  );
  const [aiModelName, setAiModelName] = useState(
    () => localStorage.getItem('lastAiModelName') || 'gemini-flash-latest'
  );
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiFollowUps, setAiFollowUps] = useState(() => {
    try {
      const saved =
        localStorage.getItem(`lastAiFollowUps_${roomCode}`) ??
        (roomCode === 'KKsweethome' ? localStorage.getItem('lastAiFollowUps') : null);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  });
  const [aiFollowUpInput, setAiFollowUpInput] = useState('');
  const [isAiFollowUpLoading, setIsAiFollowUpLoading] = useState(false);

  // AI가 우리 집 가계부·자산·월급루틴 전체를 실시간으로 읽을 수 있도록 통합 스냅샷 생성
  const buildFullFinancialContext = () => {
    const remainingToTarget = Math.max(0, targetAsset - netWorth);
    const achievedPct = targetAsset > 0 ? ((netWorth / targetAsset) * 100).toFixed(1) : '0.0';
    const etaText =
      goalProjection.estimatedMonths === 0
        ? '목표 달성 완료'
        : goalProjection.estimatedMonths !== null
        ? `약 ${Math.floor(goalProjection.estimatedMonths / 12)}년 ${
            goalProjection.estimatedMonths % 12
          }개월 (총 ${goalProjection.estimatedMonths}개월)`
        : '산출 불가';

    const accountsDetail =
      accounts.length > 0
        ? accounts
            .map(
              (a) =>
                `[${a.owner}] ${a.bank} ${a.name}: ${Number(a.balance || 0).toLocaleString()}원${
                  a.rate ? ` (금리 ${a.rate}%)` : ''
                }`
            )
            .join('\n  - ')
        : '없음';

    const reDetail =
      realEstates.length > 0
        ? realEstates
            .map(
              (r) =>
                `[${r.owner}] ${r.name}: ${Number(r.amount || 0).toLocaleString()}원`
            )
            .join('\n  - ')
        : '없음';

    const loansDetail =
      loans.length > 0
        ? loans
            .map((l) => {
              const monthlyInt = Math.round(((l.amount || 0) * ((l.rate || 0) / 100)) / 12);
              return `[${l.owner}] ${l.name}: 잔액 ${Number(l.amount || 0).toLocaleString()}원 (연 ${
                l.rate || 0
              }%, 월이자 약 ${monthlyInt.toLocaleString()}원)`;
            })
            .join('\n  - ')
        : '없음';

    const stocksDetail =
      stocks.length > 0
        ? stocks
            .map((s) => {
              const curP = s.currentPrice || s.avgPrice || 0;
              const isUsd = isUsdStock(s);
              const fx = getStockFxRate(s, usdKrwRate);
              const evalRaw = (s.shares || 0) * curP;
              const evalKrw = Math.round(evalRaw * fx);
              const costKrw = Math.round((s.shares || 0) * (s.avgPrice || curP) * fx);
              const totalPct =
                costKrw > 0 ? (((evalKrw - costKrw) / costKrw) * 100).toFixed(1) : '0.0';
              const prevP = getStockPrevPrice(s);
              const momAmtKrw = prevP ? Math.round((curP - prevP) * (s.shares || 0) * fx) : null;
              const evalLabel = isUsd
                ? `${formatUsd(evalRaw)}(약 ${evalKrw.toLocaleString()}원)`
                : `${evalKrw.toLocaleString()}원`;
              return `[${s.owner}] ${s.name}: ${s.shares}주 · 평가 ${evalLabel} (총수익 ${
                Number(totalPct) >= 0 ? '+' : ''
              }${totalPct}%${
                momAmtKrw !== null
                  ? `, 전월비 ${momAmtKrw >= 0 ? '+' : ''}${Math.round(momAmtKrw / 10000).toLocaleString()}만원`
                  : ''
              })`;
            })
            .join('\n  - ')
        : '없음';

    const routineDetail =
      fixedExpenses.length > 0
        ? fixedExpenses
            .map((fx) => {
              const amt = getEffectiveFixedAmount(fx);
              return `[${fx.owner}/${fx.kind || '고정지출'}] ${fx.name}: ${amt.toLocaleString()}원 (${
                fx.accountTag || '-'
              }, ${fx.payType || '통장이체'})`;
            })
            .join('\n  - ')
        : '미등록';

    const catDetail =
      categoryBreakdown.length > 0
        ? categoryBreakdown
            .slice(0, 6)
            .map((c) => `${c.cat} ${c.amt.toLocaleString()}원(${c.pct}%)`)
            .join(', ')
        : '기록 없음';

    const monthLoanRepay = cyclePeriodTxs
      .filter((t) => t.type === '대출상환')
      .reduce((a, b) => a + b.amount, 0);
    const monthSaveInvest = cyclePeriodTxs
      .filter((t) => t.type === '저축/투자')
      .reduce((a, b) => a + b.amount, 0);

    return `[기준 시점: ${currentYear}년 ${currentMonth}월 (${paydayCycleInfo.label} 주기)]
1. 목표 및 순자산 요약
  - 목표 자산: ${targetAsset.toLocaleString()}원 / 현재 순자산: ${netWorth.toLocaleString()}원 (달성률 ${achievedPct}%, 남은 금액 ${remainingToTarget.toLocaleString()}원)
  - 자산 구성: 현금·예적금 ${totalCash.toLocaleString()}원 + 부동산·보증금 ${totalRealEstate.toLocaleString()}원 + 주식·ETF ${totalStockEval.toLocaleString()}원 - 대출 ${totalLoanAmt.toLocaleString()}원
  - 현재 현금흐름 페이스 기준 목표 도달 예상: ${etaText} (${goalProjection.baseSourceLabel} 월 순수익 약 ${goalProjection.totalMonthlyGrowth.toLocaleString()}원 = 월평균 수입 ${goalProjection.avgMonthlyIncome.toLocaleString()}원 - 월평균 소비 ${goalProjection.avgMonthlyExpense.toLocaleString()}원)

2. 부부 월급 루틴 및 고정 현금흐름 (매월 ${paycheckPlan.payday || 21}일 기준)
  - 고정 월급: 아내 ${paycheckSummary.wifeWon.toLocaleString()}원 / 남편 ${paycheckSummary.husbandWon.toLocaleString()}원 (합계 ${paycheckSummary.totalIncome.toLocaleString()}원)
  - 아내 월 배분: 고정지출 ${paycheckSummary.wooriTotal.toLocaleString()}원, 적금 ${paycheckSummary.wifeSavings.toLocaleString()}원, ETF·투자 ${paycheckSummary.wifeInvest.toLocaleString()}원
  - 남편 월 배분: 고정지출 ${paycheckSummary.tossTotal.toLocaleString()}원, 목적적립 ${paycheckSummary.kakaoPurpose.toLocaleString()}원, 모임 생활비 ${paycheckSummary.livingBudget.toLocaleString()}원, 적금 ${paycheckSummary.husbandSavings.toLocaleString()}원, 추가 투자·상환 여유금 ${paycheckSummary.husbandLeftover.toLocaleString()}원
  - 세부 항목 전체:
  - ${routineDetail}

3. 예적금 · 통장 전체
  - ${accountsDetail}

4. 부동산 · 보증금 전체
  - ${reDetail}

5. 대출 전체
  - ${loansDetail}

6. 주식 · ETF 보유 종목 전체 (총 전월비 ${stockMonthDiff >= 0 ? '+' : ''}${stockMonthDiff.toLocaleString()}원, ${stockMonthDiffRate >= 0 ? '+' : ''}${stockMonthDiffRate.toFixed(1)}%)
  - ${stocksDetail}

7. ${currentMonth}월 실제 가계부 실적
  - 수입: ${reportIncome.toLocaleString()}원 / 소비지출: ${reportExpense.toLocaleString()}원 / 저축·투자 기록: ${monthSaveInvest.toLocaleString()}원 / 대출상환 기록: ${monthLoanRepay.toLocaleString()}원
  - 가용 생활비: ${dailyBudgetInfo.effectiveBudget.toLocaleString()}원 (기본 ${dailyBudgetInfo.baseBudget.toLocaleString()}원 + 전월이월 ${dailyBudgetInfo.prevMonthRollover.toLocaleString()}원) 중 사용 ${dailyBudgetInfo.spent.toLocaleString()}원, 투자·상환 전환 ${dailyBudgetInfo.transferredToInvest.toLocaleString()}원, 잔액 ${dailyBudgetInfo.remain.toLocaleString()}원
  - 지출 카테고리 상위: ${catDetail}`;
  };

  const fetchAiReport = async () => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      alert('설정 탭에서 Gemini API 키를 입력하시거나 Vercel 환경 변수(VITE_GEMINI_API_KEY)를 확인해 주세요.');
      return;
    }
    setIsAiLoading(true);
    try {
      const fullContext = buildFullFinancialContext();
      const prompt = `아래는 30대 맞벌이 부부의 실제 가계부·자산 데이터입니다. 이 숫자를 직접 들여다보고 지금 가장 눈에 띄는 점과 현실적으로 짚어볼 만한 내용만 담백하게 정리해 주세요.

${fullContext}

작성 규칙:
- 인사말, 과장된 칭찬("훌륭합니다", "대단하시네요"), 뻔한 절약 훈계("커피값을 아끼세요", "꾸준히 모으세요"), 느낌표, 이모지, 마크다운 기호(별표 **, #, 번호 목록)를 절대 쓰지 마세요.
- 보고서처럼 딱딱하게 항목 제목을 달아 나열하지 말고, 같은 눈높이에서 담백하게 이야기하듯 짧은 문단 3개로만 작성하세요. (문단당 2~3문장)
- 1문단: 지금 순자산 흐름과 최근 실제 순수익 페이스에서 눈에 띄는 사실 1가지
- 2문단: 현재 대출 금리·보유 주식 변동·현금 비중 사이에서 현실적으로 고민해 볼 지점 1가지 (구체적 숫자 근거 포함)
- 3문단: 이번 달 소비 흐름과 남은 생활비 관점에서 바로 참고할 점 1가지
- 이미 데이터에 있는 숫자를 단순 복붙해 나열하지 말고, 숫자가 의미하는 실질적인 판단만 짧게 적어주세요.`;

      const rawText = await callGeminiText(prompt, false, [], true);
      const text = cleanAiPlainText(rawText);
      setAiReport(text);
      setAiFollowUps([]);
      localStorage.setItem(`lastAiReport_${roomCode}`, text);
      localStorage.removeItem(`lastAiFollowUps_${roomCode}`);
    } catch (e) {
      console.error('Gemini API Error:', e);
      alert(`[AI 오류 상세] ${e.message || e}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleClearAiFollowUps = () => {
    setAiFollowUps([]);
    localStorage.removeItem(`lastAiFollowUps_${roomCode}`);
  };

  const handleAskAiFollowUp = async (e) => {
    e.preventDefault();
    const question = aiFollowUpInput.trim();
    if (!question || isAiFollowUpLoading) return;
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      alert('설정 탭에서 Gemini API 키를 입력하시거나 Vercel 환경 변수(VITE_GEMINI_API_KEY)를 확인해 주세요.');
      return;
    }
    setIsAiFollowUpLoading(true);
    try {
      const fullContext = buildFullFinancialContext();
      const historyBlock =
        aiFollowUps.length > 0
          ? aiFollowUps
              .slice(-6)
              .map((item) => `사용자: ${item.q}\nAI: ${item.a}`)
              .join('\n\n')
          : '(없음)';

      const followUpPrompt = `아래 우리 집 가계부 실제 데이터와 직전 메모·대화 맥락을 바탕으로 사용자의 질문에 담백하고 솔직하게 답해 주세요.

${fullContext}

[직전 요약]
${aiReport}

[이전 질답]
${historyBlock}

[질문]
${question}

답변 규칙:
- 인사말, 과장된 칭찬, 느낌표, 이모지, 마크다운 기호(**, ###)를 쓰지 마세요.
- 실제 통장·대출 금리·주식 평가액·소비 숫자를 직접 근거로 들어 현실적인 장단점을 비교해 주세요.
- 핵심만 3~5문장으로 자연스러운 구어체로 답해 주세요.`;

      const rawAnswer = await callGeminiText(followUpPrompt, false, [], true);
      const answer = cleanAiPlainText(rawAnswer);
      const nextList = [...aiFollowUps, { id: Date.now(), q: question, a: answer }];
      setAiFollowUps(nextList);
      setAiFollowUpInput('');
      localStorage.setItem(`lastAiFollowUps_${roomCode}`, JSON.stringify(nextList));
    } catch (err) {
      console.error('Gemini Follow-up Error:', err);
      alert(`[AI 추가 질문 오류] ${err.message || err}`);
    } finally {
      setIsAiFollowUpLoading(false);
    }
  };

  // --- 2) 주식·ETF 실시간 시세 연동 로직 (자체 서버 API 0.2초 직결 + 네이버 실시간 폴링) ---
  const KNOWN_STOCK_CODES = {
    '삼성전자': '005930',
    '삼전': '005930',
    '삼성전자우': '005935',
    'sk하이닉스': '000660',
    '하이닉스': '000660',
    '현대차': '005380',
    '현대자동차': '005380',
    '기아': '000270',
    'naver': '035420',
    '네이버': '035420',
    '카카오': '035720',
    'lg에너지솔루션': '373220',
    '삼성바이오로직스': '207940',
    '셀트리온': '068270',
    '포스코홀딩스': '005490',
    'kb금융': '105560',
    '신한지주': '055550',
    '하나금융지주': '086790',
    '한화에어로스페이스': '012450',
    '두산에너빌리티': '034020',
    'tiger미국s&p500': '360750',
    '타이거미국s&p500': '360750',
    'kodex미국s&p500tr': '379800',
    'kodex미국s&p500': '379800',
    '코덱스미국s&p500': '379800',
    'kodex미국나스닥100tr': '379810',
    'kodex미국나스닥100': '379810',
    '코덱스미국나스닥100': '379810',
    'tiger미국나스닥100': '133690',
    '타이거미국나스닥100': '133690',
    'ace미국s&p500': '360200',
    'ace미국나스닥100': '367380',
    'ace미국배당다우존스': '402970',
    'tiger미국배당다우존스': '458730',
    '타이거미국배당다우존스': '458730',
    'sol미국배당다우존스': '446720',
    'kodex미국배당다우존스': '489250',
    'tiger미국필라델피아반도체나스닥': '381180',
    'tiger미국테크top10indxx': '381170',
    'kodex200': '069500',
    'tiger200': '102110',
  };

  const normalizeStockName = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[\s_\-.,()]/g, '');

  const fetchJsonWithProxy = async (targetUrl) => {
    const bustUrl =
      targetUrl + (targetUrl.includes('?') ? '&' : '?') + '_t=' + Date.now();
    const proxies = [
      (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
      (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
    ];
    for (const makeUrl of proxies) {
      try {
        const res = await fetch(makeUrl(bustUrl), { cache: 'no-store' });
        if (res.ok) {
          const text = await res.text();
          return JSON.parse(text);
        }
      } catch (e) {
        // 다음 프록시로 재시도
      }
    }
    throw new Error('프록시 응답 실패');
  };

  const fetchSingleStockPriceFallback = async (stock) => {
    const normName = normalizeStockName(stock.name);
    const preferUs = isUsdStock(stock);
    let code = !preferUs ? KNOWN_STOCK_CODES[normName] || '' : '';
    let usReuters = stock.reutersCode || '';
    let usTicker = '';

    const rawNameTrim = String(stock.name || '').trim();
    const rawCodeTrim = String(stock.code || '').trim();

    if (!code && !usReuters) {
      try {
        const searchQ =
          preferUs && rawCodeTrim && rawCodeTrim !== '-'
            ? rawCodeTrim.toUpperCase()
            : rawNameTrim.replace(/TR$/i, '').trim();
        const qUpper = searchQ.toUpperCase();
        const queryText = qUpper === 'SPLG' ? 'SPYM' : searchQ;
        const searchUrl = `https://ac.stock.naver.com/ac?q=${encodeURIComponent(
          queryText
        )}&target=stock,etf,index`;
        const searchData = await fetchJsonWithProxy(searchUrl);
        const items = (searchData?.items || []).filter((it) => it && it.category !== 'index');
        const exactUs = items.find(
          (it) =>
            it.nationCode === 'USA' &&
            String(it.code || '').toUpperCase() === queryText.toUpperCase()
        );
        const chosen = exactUs || (preferUs ? items.find((it) => it.nationCode === 'USA') : items[0]);
        if (chosen) {
          if (chosen.nationCode === 'USA') {
            usReuters = chosen.reutersCode || chosen.code;
            usTicker = String(chosen.code || '').toUpperCase();
          } else if (chosen.code) {
            code = chosen.code;
          }
        }
      } catch (e) {
        console.warn('종목코드 자동검색 실패:', stock.name);
      }
    }

    if (usReuters) {
      for (const kind of ['stock', 'etf']) {
        try {
          const usUrl = `https://api.stock.naver.com/${kind}/${encodeURIComponent(usReuters)}/basic`;
          const basicData = await fetchJsonWithProxy(usUrl);
          const rawPrice =
            basicData?.overMarketPriceInfo?.overMarketStatus === 'OPEN' &&
            basicData?.overMarketPriceInfo?.overPrice
              ? basicData.overMarketPriceInfo.overPrice
              : basicData?.closePrice || basicData?.nowVal;
          if (rawPrice) {
            const parsed = Number(String(rawPrice).replace(/,/g, ''));
            if (!isNaN(parsed) && parsed > 0) {
              return {
                price: Number(parsed.toFixed(2)),
                code: String(basicData?.symbolCode || usTicker || usReuters.replace(/\.[A-Z]+$/, '')).toUpperCase(),
                reutersCode: basicData?.reutersCode || usReuters,
                currency: basicData?.currencyType?.code || 'USD',
              };
            }
          }
        } catch (e) {}
      }
    }

    if (
      !code &&
      stock.code &&
      /^[0-9A-Z]{6}$/i.test(String(stock.code).trim())
    ) {
      code = String(stock.code).trim().toUpperCase();
    }

    if (code) {
      try {
        const basicUrl = `https://m.stock.naver.com/api/stock/${code}/basic`;
        const basicData = await fetchJsonWithProxy(basicUrl);
        const rawPrice =
          basicData?.overMarketPriceInfo?.overMarketStatus === 'OPEN' &&
          basicData?.overMarketPriceInfo?.overPrice
            ? basicData.overMarketPriceInfo.overPrice
            : basicData?.closePrice || basicData?.nowVal;
        if (rawPrice) {
          const parsed = Number(String(rawPrice).replace(/,/g, ''));
          if (!isNaN(parsed) && parsed > 0) {
            return { price: parsed, code, currency: 'KRW' };
          }
        }
      } catch (e) {
        console.warn('네이버 실시간 현재가 조회 실패:', code);
      }
    }
    return null;
  };

  const syncRealTimeStockPrices = async (silent = false, customStocks = null) => {
    const targetList = customStocks || stocks;
    if (!targetList || targetList.length === 0) return;
    setIsStockSyncing(true);
    try {
      let updatedCount = 0;
      let serverResults = null;

      // 1순위: 자체 서버 API (/api/stock)로 국내·미국 전 종목 + 원/달러 환율 일괄 조회
      try {
        const isFileProtocol =
          typeof window !== 'undefined' && window.location?.protocol === 'file:';
        const stockApiUrl = isFileProtocol
          ? 'https://my-accountbook-chi.vercel.app/api/stock'
          : '/api/stock';
        const res = await fetch(stockApiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stocks: targetList.map((s) => ({
              id: s.id,
              name: s.name,
              code: s.code,
              currency: s.currency || (isUsdStock(s) ? 'USD' : ''),
              reutersCode: s.reutersCode || '',
            })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.usdKrw > 500 && data?.usdKrw < 3000) {
            setUsdKrwRate(data.usdKrw);
            localStorage.setItem('lastUsdKrwRate', String(data.usdKrw));
          }
          if (data?.ok && data?.results) {
            serverResults = data.results;
          }
        }
      } catch (e) {
        console.warn('서버 API 호출 실패, 브라우저 직접 조회로 전환:', e);
      }

      const failedNames = [];
      const updatedStocks = await Promise.all(
        targetList.map(async (st) => {
          const fromServer = serverResults?.[st.id];
          if (fromServer && fromServer.price > 0) {
            updatedCount++;
            return {
              ...st,
              currentPrice: fromServer.price,
              prevMonthPrice: fromServer.prevMonthPrice || st.prevMonthPrice || null,
              code: fromServer.code || st.code || '-',
              currency:
                fromServer.currency || st.currency || (isUsdStock(st) ? 'USD' : 'KRW'),
              reutersCode: fromServer.reutersCode || st.reutersCode || '',
            };
          }

          const fallback = await fetchSingleStockPriceFallback(st);
          if (fallback && fallback.price > 0) {
            updatedCount++;
            return {
              ...st,
              currentPrice: fallback.price,
              code: fallback.code || st.code || '-',
              currency:
                fallback.currency || st.currency || (isUsdStock(st) ? 'USD' : 'KRW'),
              reutersCode: fallback.reutersCode || st.reutersCode || '',
            };
          }

          failedNames.push(st.name);
          return st;
        })
      );

      setStocks(updatedStocks);
      syncToCloud({ stocks: updatedStocks });
      const now = new Date();
      setLastStockSyncTime(
        `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')} 실시간`
      );
      if (!silent) {
        if (updatedCount === targetList.length) {
          alert(
            `전 종목(${updatedCount}개) 실시간 현재가가 즉시 반영되었습니다!`
          );
        } else if (updatedCount > 0) {
          alert(
            `${updatedCount}개 종목 반영 완료!\n(미반영 종목: ${failedNames.join(
              ', '
            )} - 종목명이나 종목코드·티커를 확인해 주세요)`
          );
        } else {
          alert(
            '시세를 불러오지 못했습니다. 종목명이나 종목코드·티커를 확인해 주세요.'
          );
        }
      }
    } catch (e) {
      console.error('실시간 시세 연동 오류:', e);
      if (!silent) alert('실시간 시세 연동 중 오류가 발생했습니다.');
    } finally {
      setIsStockSyncing(false);
    }
  };

  // --- 4) 카드 결제 문자/카톡 & 일상어 멀티 입력 스마트 파싱 ---
  const extractKoreanAmount = (text) => {
    const s = String(text || '');
    // 예: 3만5천원, 3만 5천원, 1.5만원, 9천원, 18,000원
    const manCheon = s.match(/(\d+(?:\.\d+)?)\s*만\s*(\d+(?:\.\d+)?)\s*천\s*원?/);
    if (manCheon) {
      return Math.round(Number(manCheon[1]) * 10000 + Number(manCheon[2]) * 1000);
    }
    const manOnly = s.match(/(\d+(?:\.\d+)?)\s*만\s*원?/);
    if (manOnly) {
      return Math.round(Number(manOnly[1]) * 10000);
    }
    const cheonOnly = s.match(/(\d+(?:\.\d+)?)\s*천\s*원?/);
    if (cheonOnly) {
      return Math.round(Number(cheonOnly[1]) * 1000);
    }
    const numWon = s.match(/([\d,]+)\s*원/);
    if (numWon) {
      const v = parseInt(numWon[1].replace(/,/g, ''), 10);
      if (v > 0) return v;
    }
    return 0;
  };

  const parseRawSmsBlocks = (rawText) => {
    const rawTrim = String(rawText || '').trim();
    if (!rawTrim) return [];

    // 빈 줄 기준 분리 후, 카드 알림 형식이 아닌 일상어 문장("점심 9천원, 커피 5,500원")은 쉼표/줄바꿈 단위로 추가 분리
    const rawParagraphs = rawTrim
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    const blocks = [];
    for (const para of rawParagraphs) {
      const isFormalSms =
        /Web발신|승인|일시불|할부|누적|가맹점|잔액|\[.*카드.*\]/.test(para);
      if (isFormalSms) {
        blocks.push(para);
      } else {
        // 줄바꿈이나 쉼표(단, 숫자 천단위 콤마 5,500은 제외!) 기준으로 분할
        const splitPieces = para
          .split(/\n|,(?!\d{3})/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (splitPieces.length > 1 && splitPieces.every((p) => extractKoreanAmount(p) > 0)) {
          blocks.push(...splitPieces);
        } else {
          blocks.push(para);
        }
      }
    }

    return blocks.map((block) => {
      // 1) 금액 추출 ("누적" 금액은 제외하고 결제 승인금액 우선 추출)
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      let amount = 0;
      for (const line of lines) {
        if (line.includes('누적') || line.includes('잔액')) continue;
        const val = extractKoreanAmount(line);
        if (val > 0) {
          amount = val;
          break;
        }
      }
      if (amount === 0) {
        amount = extractKoreanAmount(block);
      }

      // 2) 날짜 추출 (MM/DD 또는 YYYY-MM-DD 또는 MM월 DD일)
      let parsedDate = selectedDate || todayInfo.dateStr;
      const ymdMatch = block.match(/(20\d{2})[-./](\d{1,2})[-./](\d{1,2})/);
      const mdMatch = block.match(/(\d{1,2})[/.](\d{1,2})/);
      const krMdMatch = block.match(/(\d{1,2})월\s*(\d{1,2})일/);
      if (ymdMatch) {
        parsedDate = `${ymdMatch[1]}-${String(ymdMatch[2]).padStart(
          2,
          '0'
        )}-${String(ymdMatch[3]).padStart(2, '0')}`;
      } else if (mdMatch) {
        const m = Number(mdMatch[1]);
        const d = Number(mdMatch[2]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          parsedDate = `${currentYear}-${String(m).padStart(2, '0')}-${String(
            d
          ).padStart(2, '0')}`;
        }
      } else if (krMdMatch) {
        const m = Number(krMdMatch[1]);
        const d = Number(krMdMatch[2]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          parsedDate = `${currentYear}-${String(m).padStart(2, '0')}-${String(
            d
          ).padStart(2, '0')}`;
        }
      }

      // 3) 사용처(가맹점명) 추출
      let store = '';
      const labeledMatch = block.match(
        /(?:가맹점명|사용처|이용가맹점|가맹점)\s*[:：]\s*([^\n]+)/
      );
      if (labeledMatch) {
        store = labeledMatch[1].trim();
      } else {
        for (const line of lines) {
          if (
            line.includes('Web발신') ||
            line.includes('누적') ||
            line.includes('승인금액') ||
            line.includes('승인일시') ||
            /^\[.*카드.*\]$/.test(line)
          ) {
            continue;
          }
          // 날짜+시간 뒤에 가맹점이 같이 적힌 줄 (예: "10/22 10:58 (주)넥슨코리아" 또는 "10/22 19:52 송도갈비")
          const dateTimeLineMatch = line.match(
            /\d{1,2}[/.]\d{1,2}\s+\d{1,2}:\d{2}\s+(.+)/
          );
          if (dateTimeLineMatch) {
            store = dateTimeLineMatch[1].trim();
            break;
          }
        }
        // 여전히 못 찾았으면 금액/카드사/날짜 줄이 아닌 마지막 의미있는 줄 선택
        if (!store) {
          const candidateLines = lines.filter(
            (l) =>
              !l.includes('Web발신') &&
              !l.includes('누적') &&
              !l.includes('일시불') &&
              !l.includes('할부') &&
              !l.includes('승인') &&
              !/^[\d,]+원/.test(l)
          );
          if (candidateLines.length > 0) {
            store = candidateLines[candidateLines.length - 1]
              .replace(/^[-*•]\s*/, '')
              .trim();
          }
        }
      }

      // 명의(남편/아내/공동) 및 결제수단 자동 추출
      const { owner: detectedOwner, paymentMethod: detectedPm } =
        extractOwnerAndPaymentMethod(block);

      // 한 줄짜리 간편 입력 (예: "점심 9천원", "점심 김치찌개 11,000원 남편 카드로 결제") 처리
      if (!store || store === block) {
        store = block
          .replace(/\[Web발신\]/gi, '')
          .replace(/\d+(?:\.\d+)?\s*만\s*\d+(?:\.\d+)?\s*천\s*원?/g, '')
          .replace(/\d+(?:\.\d+)?\s*[만천]\s*원?/g, '')
          .replace(/[\d,]+\s*원/g, '')
          .replace(/\d{1,2}[/.]\d{1,2}(\s+\d{1,2}:\d{2})?/g, '')
          .replace(
            /(남편|신랑|오빠|아내|와이프|부인|공동|부부)\s*(신용카드|체크카드|카드|신카|체카|현금|통장|모임통장|계좌이체|이체)(?:로|으로|에서|에)?/g,
            ''
          )
          .replace(/(모임통장|생활비통장|공동통장|체크카드|신용카드|카드|현금|계좌이체)(?:로|으로|에서|에)?/g, '')
          .replace(/(일시불|할부|승인|결제|결재|지출|사용|냈음|냄|삼|샀음)/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      }

      const category = classifyKoreanMerchant(store || block);
      return {
        date: parsedDate,
        type: '지출',
        category,
        amount: amount || '',
        owner: detectedOwner || (ownerFilter === '전체' ? '공동' : ownerFilter),
        paymentMethod: detectedPm || '',
        memo: store || '카드 결제',
        note: '',
      };
    });
  };

  // 캡처·문자 일괄 입력 중복 감지 헬퍼 (기존 저장 내역 및 동일 배치 내 겹침 자동 판별)
  const annotateBulkDuplicates = (rawItems) => {
    const seenInBatch = [];
    return rawItems
      .filter((i) => Number(i.amount) > 0)
      .map((item) => {
        const itemType = item.type || '지출';
        const itemDate = String(item.date || '');
        const itemAmt = Number(item.amount || 0);
        const existingDup = findStrongDuplicateTx(transactions, {
          ...item,
          date: itemDate,
          amount: itemAmt,
          type: itemType,
        });
        const existingMatch = existingDup ? existingDup.tx : null;
        const batchMatch = !existingMatch
          ? seenInBatch.find(
              (prev) =>
                prev.date === itemDate &&
                prev.amount === itemAmt &&
                prev.type === itemType &&
                (isMemoSimilar(prev.memo, item.memo) ||
                  (!normalizeMemoForCompare(prev.memo) && !normalizeMemoForCompare(item.memo)))
            )
          : null;
        seenInBatch.push({
          date: itemDate,
          amount: itemAmt,
          type: itemType,
          memo: item.memo || '',
        });
        const isDuplicate = Boolean(existingMatch || batchMatch);
        const duplicateHint = existingMatch
          ? `기존 내역 중복 · ${existingDup.reason} (${existingMatch.memo || existingMatch.category})`
          : batchMatch
          ? '올린 캡처/문자 내 중복'
          : '';
        return {
          ...item,
          isDuplicate,
          duplicateHint,
          selected: !isDuplicate,
        };
      });
  };

  // 이미지 파일을 Base64 inline_data로 변환하는 헬퍼
  const fileToGenerativePart = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.split(',')[1] || '';
        resolve({
          inline_data: {
            mime_type: file.type || 'image/jpeg',
            data: base64Data,
          },
          previewUrl: dataUrl,
          name: file.name || '캡처 이미지',
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // 단건 모달에서 캡처 이미지 업로드 시 자동 분석 (1건이면 단건 폼에 채우고, 2건 이상이면 일괄 리스트 모달로 자동 전환)
  const handleSingleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!getGeminiApiKey()) {
      alert('캡처 사진 AI 분석을 위해 [설정] 탭 하단에서 Gemini API 키를 등록해 주세요.');
      return;
    }

    setIsSmsParsing(true);
    try {
      const part = await fileToGenerativePart(file);
      const prompt = `이 카드사 앱 결제내역, 은행 거래내역, 영수증 캡처 이미지에 보이는 **모든 거래 내역을 빠짐없이 전부 추출**해서 JSON 배열로만 답해줘. (항목이 1개든 10개든 보이는 모든 내역을 추출할 것)
허용 카테고리 목록: ${ALL_CATEGORIES.join(', ')}
- 식당, 밥집, 고깃집, 분식, 치킨, 배달, 카페, 빵집 등은 "외식/카페"
- 마트, 편의점, 식자재, 정육점, 반찬가게 등은 "식비"
- 통신사, 관리비, 가스, 전기, 보험은 "주거/통신"
- 주유소, 택시, 기차, 버스, 주차, 하이패스는 "교통/차량"
- 약국, 병원, 의원, 치과, 한의원은 "의료/건강"
- 온라인쇼핑(쿠팡, 네이버페이 등), 백화점, 다이소, 올리브영, 미용실 등은 "쇼핑/생활"
- 취소된 결제나 잔액 표시는 제외하고 실제 승인/결제/출금/입금 건만 추출해.

출력 형식 (순수 JSON 배열만 출력):
[{"date": "YYYY-MM-DD (연도가 안 보이면 ${currentYear}년 기준, 날짜가 전혀 안 보이면 ${
        selectedDate || todayInfo.dateStr
      })", "type": "지출 또는 수입", "amount": 숫자만, "memo": "가맹점명/사용처 깔끔하게", "note": "특이사항 있으면 간략히 없으면 빈문자열", "category": "위 허용 카테고리 중 하나"}]`;

      const aiResText = await callGeminiText(prompt, false, [
        { inline_data: part.inline_data },
      ]);
      const arrMatch = aiResText.match(/\[[\s\S]*\]/);
      let items = [];
      if (arrMatch) {
        try {
          const parsedArr = JSON.parse(arrMatch[0]);
          if (Array.isArray(parsedArr)) items = parsedArr;
        } catch (e) {}
      }

      if (items.length === 0) {
        // 단건 객체로 응답했을 경우에 대한 폴백
        const jsonMatch = aiResText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const single = JSON.parse(jsonMatch[0]);
            if (single && single.amount) items = [single];
          } catch (e) {}
        }
      }

      if (items.length > 1) {
        // 2건 이상인 경우: 사용자가 편리하게 일괄 검토할 수 있도록 일괄입력 모달을 자동으로 열어 리스트로 표시
        const formattedItems = items.map((it) => ({
          date:
            it.date && /^\d{4}-\d{2}-\d{2}$/.test(String(it.date))
              ? it.date
              : selectedDate || todayInfo.dateStr,
          type: it.type === '수입' ? '수입' : '지출',
          category: ALL_CATEGORIES.includes(it.category)
            ? it.category
            : classifyKoreanMerchant(it.memo),
          amount: Number(String(it.amount || 0).replace(/,/g, '')),
          owner: ownerFilter === '전체' ? '공동' : ownerFilter,
          memo: it.memo || '카드 결제',
          note: it.note || '',
          isSpecial: false,
        }));
        setIsTxModalOpen(false);
        setBulkImages([part]);
        setBulkSmsText('');
        setBulkOwner(ownerFilter === '전체' ? '공동' : ownerFilter);
        setParsedBulkItems(annotateBulkDuplicates(formattedItems));
        setIsBulkSmsModalOpen(true);
      } else if (items.length === 1) {
        // 1건인 경우 기존 단건 폼에 바로 채움
        const first = items[0];
        setTxForm((prev) => ({
          ...prev,
          date:
            first.date && /^\d{4}-\d{2}-\d{2}$/.test(String(first.date))
              ? first.date
              : prev.date,
          type: first.type === '수입' ? '수입' : '지출',
          category: ALL_CATEGORIES.includes(first.category)
            ? first.category
            : classifyKoreanMerchant(first.memo || ''),
          amount: first.amount
            ? formatCommaNumber(first.amount)
            : prev.amount,
          memo: first.memo || prev.memo,
          note: first.note || prev.note || '',
        }));
      } else {
        alert('사진에서 결제 내역을 찾지 못했습니다. 조금 더 선명한 캡처 사진으로 다시 시도해 주세요.');
      }
    } catch (err) {
      console.error('이미지 분석 오류:', err);
      alert('캡처 이미지 분석에 실패했습니다: ' + (err.message || err));
    } finally {
      setIsSmsParsing(false);
    }
  };

  // 일괄 모달에서 캡처 이미지 여러 장 추가
  const handleBulkImageSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';
    try {
      const converted = await Promise.all(files.map(fileToGenerativePart));
      setBulkImages((prev) => [...prev, ...converted]);
    } catch (err) {
      console.error('이미지 로드 실패:', err);
    }
  };

  // 클립보드 붙여넣기(Ctrl+V)로 캡처 이미지 바로 추가 지원
  const handleBulkPaste = async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles = items
      .filter((it) => it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imageFiles.length > 0) {
      e.preventDefault();
      const converted = await Promise.all(imageFiles.map(fileToGenerativePart));
      setBulkImages((prev) => [...prev, ...converted]);
    }
  };

  // 단건 문자/일상어 붙여넣기 분석 (2건 이상이면 일괄 입력 모달로 자동 전환)
  const handleAnalyzeSingleSms = async () => {
    if (!smsText.trim()) return;
    setIsSmsParsing(true);
    try {
      // 1차: 내장 스마트 파서로 즉시 추출
      const allParsed = parseRawSmsBlocks(smsText).filter((i) => Number(i.amount) > 0);
      if (allParsed.length > 1) {
        setIsTxModalOpen(false);
        setBulkSmsText(smsText);
        setBulkImages([]);
        setBulkOwner(ownerFilter === '전체' ? '공동' : ownerFilter);
        setBulkPaymentMethod(txForm.paymentMethod || '');
        setParsedBulkItems(
          annotateBulkDuplicates(
            allParsed.map((it) => ({
              ...it,
              isSpecial: false,
            }))
          )
        );
        setIsBulkSmsModalOpen(true);
        return;
      }
      const firstParsed = allParsed[0] || parseRawSmsBlocks(smsText)[0];
      const detectedMeta = extractOwnerAndPaymentMethod(smsText);
      let finalData = {
        ...firstParsed,
        owner: detectedMeta.owner || firstParsed?.owner || '',
        paymentMethod: detectedMeta.paymentMethod || firstParsed?.paymentMethod || '',
      };

      // 2차: Gemini API 키가 있으면 애매한 식당/상점 이름과 명의·결제수단까지 AI가 정확히 분류
      if (getGeminiApiKey()) {
        try {
          const prompt = `다음 한국 카드 결제 문자(또는 지출 메모)를 분석해서 JSON 객체로만 답해줘.
허용 카테고리 목록: ${EXPENSE_CATEGORIES.join(', ')}
허용 명의(owner) 목록: 남편, 아내, 공동 (문장에 언급이 전혀 없으면 빈 문자열 "")
허용 결제수단(paymentMethod) 목록: ${PAYMENT_METHODS.join(', ')} (문장에 언급이 전혀 없으면 빈 문자열 "")
- 식당, 밥집, 고깃집, 분식, 치킨, 배달, 카페, 빵집 등은 반드시 "외식/카페"로 분류할 것.
- 마트, 편의점, 식자재, 정육점, 반찬가게 등은 "식비"로 분류할 것.
- 통신사(LGU+, KT, SKT), 관리비, 가스, 전기, 보험은 "주거/통신"으로 분류할 것.
- 주유소, 택시, 기차, 버스, 주차, 하이패스는 "교통/차량"으로 분류할 것.
- 약국, 병원, 의원, 치과, 한의원은 "의료/건강"으로 분류할 것.
- "남편 카드"·"남편 신용카드"면 owner="남편", paymentMethod="남편 카드" / "남편 현금"·"남편 체크카드"면 owner="남편", paymentMethod="남편 현금" / "아내 카드"면 owner="아내", paymentMethod="아내 카드" / "아내 현금"·"아내 체크"면 owner="아내", paymentMethod="아내 현금" / "공동 통장"·"모임통장"이면 owner="공동", paymentMethod="공동 통장".
- memo에는 금액·결제수단·명의("남편 카드로 결제" 등)를 빼고 가맹점명·내용만 깔끔하게 적을 것.

입력 문자:
"""
${smsText.trim()}
"""

출력 형식 (순수 JSON만 출력):
{"date": "YYYY-MM-DD (연도가 없으면 ${currentYear}년 기준, 날짜가 아예 없으면 ${
            selectedDate || todayInfo.dateStr
          })", "amount": 숫자만, "memo": "가맹점명/사용처 깔끔하게", "category": "위 허용 카테고리 중 정확히 하나", "owner": "남편|아내|공동 또는 빈문자열", "paymentMethod": "남편 카드|남편 현금|아내 카드|아내 현금|공동 통장 또는 빈문자열"}`;

          const aiResText = await callGeminiText(prompt, false);
          const jsonMatch = aiResText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const aiParsed = JSON.parse(jsonMatch[0]);
            if (aiParsed.amount) finalData.amount = Number(aiParsed.amount);
            if (aiParsed.memo) finalData.memo = aiParsed.memo;
            if (
              aiParsed.category &&
              EXPENSE_CATEGORIES.includes(aiParsed.category)
            ) {
              finalData.category = aiParsed.category;
            }
            if (
              aiParsed.date &&
              /^\d{4}-\d{2}-\d{2}$/.test(String(aiParsed.date))
            ) {
              finalData.date = aiParsed.date;
            }
            if (
              aiParsed.owner &&
              ['남편', '아내', '공동'].includes(String(aiParsed.owner).trim())
            ) {
              finalData.owner = String(aiParsed.owner).trim();
            }
            if (
              aiParsed.paymentMethod &&
              PAYMENT_METHODS.includes(String(aiParsed.paymentMethod).trim())
            ) {
              finalData.paymentMethod = String(aiParsed.paymentMethod).trim();
              if (!finalData.owner || finalData.owner === '공동') {
                if (finalData.paymentMethod.startsWith('남편')) finalData.owner = '남편';
                else if (finalData.paymentMethod.startsWith('아내')) finalData.owner = '아내';
                else if (finalData.paymentMethod === '공동 통장') finalData.owner = '공동';
              }
            }
          }
        } catch (e) {
          console.warn('AI 문자 상세 분류 폴백(내장 사전 사용):', e);
        }
      }

      setTxForm((prev) => ({
        ...prev,
        date: finalData.date || prev.date,
        type: '지출',
        category: finalData.category || '식비',
        amount: finalData.amount ? formatCommaNumber(finalData.amount) : prev.amount,
        owner: finalData.owner || prev.owner,
        paymentMethod: finalData.paymentMethod || prev.paymentMethod,
        memo: finalData.memo || prev.memo,
      }));
    } finally {
      setIsSmsParsing(false);
    }
  };

  // 여러 건의 카드 문자 및 캡처 이미지 일괄 분석 핸들러
  const handleAnalyzeBulkSms = async () => {
    if (!bulkSmsText.trim() && bulkImages.length === 0) return;
    setIsBulkSmsLoading(true);
    try {
      let combinedItems = [];

      // 1) 캡처 이미지가 있는 경우 Gemini Vision으로 내역 추출
      if (bulkImages.length > 0) {
        if (!getGeminiApiKey()) {
          alert(
            '캡처 사진 분석을 위해 [설정] 탭 하단에서 Gemini API 키를 입력하거나 Vercel 환경변수를 설정해 주세요.'
          );
        } else {
          try {
            const imagePrompt = `첨부된 카드사 앱 결제내역, 은행 입출금 내역, 영수증, 또는 결제 알림 캡처 이미지에서 모든 거래 내역을 빠짐없이 추출해서 JSON 배열로만 답해줘.
허용 카테고리 목록: ${ALL_CATEGORIES.join(', ')}
- 동네 식당, 음식점, 술집, 카페, 치킨, 배달 등은 모두 "외식/카페"로 분류해.
- 마트, 편의점, 식자재, 정육점, 슈퍼마켓은 "식비"로 분류해.
- LGU+, SKT, KT, 관리비, 도시가스, 전기요금, 보험은 "주거/통신"으로 분류해.
- 주유소, 택시, 대중교통, 기차, 주차는 "교통/차량"으로 분류해.
- 약국, 병원, 의원, 치과, 헬스장은 "의료/건강"으로 분류해.
- 쿠팡, 네이버페이, 백화점, 다이소, 올리브영, 의류, 미용실 등은 "쇼핑/생활"로 분류해.
- 취소된 결제건이나 잔액 표시는 제외하고 실제 승인/출금/입금 내역만 추출해.

출력 JSON 배열 형식 (순수 JSON 배열만 출력):
[{"date": "YYYY-MM-DD (연도가 안 보이면 ${currentYear}년 기준, 날짜가 전혀 없으면 ${
              selectedDate || todayInfo.dateStr
            })", "type": "지출 또는 수입", "amount": 숫자만, "memo": "가맹점명/사용처 깔끔하게", "note": "", "category": "위 허용 카테고리 중 하나"}]`;

            const inlineParts = bulkImages.map((img) => ({
              inline_data: img.inline_data,
            }));
            const aiImgText = await callGeminiText(imagePrompt, false, inlineParts);
            const arrMatch = aiImgText.match(/\[[\s\S]*\]/);
            if (arrMatch) {
              const aiArr = JSON.parse(arrMatch[0]);
              if (Array.isArray(aiArr)) {
                const mappedImgItems = aiArr.map((it) => ({
                  date:
                    it.date && /^\d{4}-\d{2}-\d{2}$/.test(String(it.date))
                      ? it.date
                      : selectedDate || todayInfo.dateStr,
                  type: it.type === '수입' ? '수입' : '지출',
                  category: ALL_CATEGORIES.includes(it.category)
                    ? it.category
                    : classifyKoreanMerchant(it.memo),
                  amount: Number(String(it.amount || 0).replace(/,/g, '')),
                  owner: ownerFilter === '전체' ? '공동' : ownerFilter,
                  memo: it.memo || '카드 결제',
                  note: it.note || '',
                  isSpecial: false,
                }));
                combinedItems.push(...mappedImgItems);
              }
            }
          } catch (e) {
            console.error('캡처 이미지 AI 분석 오류:', e);
            alert('캡처 이미지 분석 중 오류가 발생했습니다: ' + (e.message || e));
          }
        }
      }

      // 2) 텍스트(문자/카톡)가 입력된 경우 분석
      if (bulkSmsText.trim()) {
        let textItems = parseRawSmsBlocks(bulkSmsText);

        if (getGeminiApiKey() && textItems.length > 0) {
          try {
            const prompt = `다음 카드 결제 문자 내역들을 분석해서 JSON 배열로만 답해줘.
허용 카테고리: ${EXPENSE_CATEGORIES.join(', ')}
- 동네 식당, 음식점, 술집, 카페, 치킨, 배달 등은 모두 "외식/카페"로 분류해.
- LGU+, SKT, KT, 관리비, 도시가스, 보험 등은 "주거/통신"으로 분류해.
- 마트, 편의점, 식자재는 "식비"로 분류해.
- 주유, 택시, 대중교통, 주차는 "교통/차량"으로 분류해.

입력 텍스트:
"""
${bulkSmsText.trim()}
"""

출력 JSON 배열 형식:
[{"date": "YYYY-MM-DD (연도 없으면 ${currentYear}년)", "amount": 숫자, "memo": "가맹점명", "category": "허용 카테고리 중 하나"}]`;

            const aiText = await callGeminiText(prompt, false);
            const arrMatch = aiText.match(/\[[\s\S]*\]/);
            if (arrMatch) {
              const aiArr = JSON.parse(arrMatch[0]);
              if (Array.isArray(aiArr) && aiArr.length > 0) {
                textItems = aiArr.map((it) => ({
                  date:
                    it.date && /^\d{4}-\d{2}-\d{2}$/.test(it.date)
                      ? it.date
                      : selectedDate || todayInfo.dateStr,
                  type: '지출',
                  category: EXPENSE_CATEGORIES.includes(it.category)
                    ? it.category
                    : classifyKoreanMerchant(it.memo),
                  amount: Number(String(it.amount || 0).replace(/,/g, '')),
                  owner: ownerFilter === '전체' ? '공동' : ownerFilter,
                  memo: it.memo || '카드 결제',
                  note: '',
                  isSpecial: false,
                }));
              }
            }
          } catch (e) {
            console.warn('일괄 문자 AI 보정 실패, 내장 파서 결과 사용:', e);
          }
        }
        combinedItems.push(...textItems);
      }

      setParsedBulkItems(annotateBulkDuplicates(combinedItems));
    } finally {
      setIsBulkSmsLoading(false);
    }
  };

  const handleSaveBulkSmsItems = () => {
    const selectedList = parsedBulkItems.filter(
      (item) => item.selected !== false && Number(item.amount) > 0
    );
    if (selectedList.length === 0) {
      alert('저장할 항목을 1건 이상 체크해 주세요.');
      return;
    }
    const now = Date.now();
    const newTxs = selectedList.map((item, idx) => ({
      id: now + idx,
      date: item.date,
      type: item.type || '지출',
      category: item.category,
      amount: Number(item.amount),
      owner: bulkOwner || item.owner || '공동',
      paymentMethod: bulkPaymentMethod || item.paymentMethod || '',
      fundingSource: item.type === '수입' ? '' : '생활비',
      memo: item.memo,
      note: item.note || '',
      isSpecial: false,
      isFixed: false,
    }));
    const updated = [...newTxs, ...transactions];
    setTransactions(updated);
    syncToCloud({ transactions: updated });
    setIsBulkSmsModalOpen(false);
    setBulkSmsText('');
    setBulkImages([]);
    setParsedBulkItems([]);
    const skippedCount = parsedBulkItems.length - selectedList.length;
    alert(
      skippedCount > 0
        ? `총 ${newTxs.length}건이 등록되었습니다! (체크 해제된 중복 의심 ${skippedCount}건 제외)`
        : `총 ${newTxs.length}건의 내역이 가계부에 등록되었습니다!`
    );
  };

  // --- 명의 필터링 헬퍼 ---
  const matchOwner = (itemOwner) => {
    if (ownerFilter === '전체') return true;
    return itemOwner === ownerFilter;
  };

  const monthPrefix = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
  const monthlyTxs = useMemo(() => {
    return transactions.filter(
      (t) => t.date.startsWith(monthPrefix) && matchOwner(t.owner)
    );
  }, [transactions, monthPrefix, ownerFilter]);

  // --- 가계부 검색 & 추천 태그 필터링 계산 ---
  const isSearching = Boolean(searchQuery.trim() || searchQuickTag);
  const filteredSearchTxs = useMemo(() => {
    if (!isSearching) return [];
    const baseList =
      searchScope === 'month'
        ? monthlyTxs
        : transactions.filter((t) => matchOwner(t.owner));

    const qRaw = searchQuery.trim().toLowerCase();
    const qNoSpace = qRaw.replace(/\s+/g, '');
    const activeTagObj = QUICK_FILTER_TAGS.find((tg) => tg.id === searchQuickTag);

    // 업종 및 동의어 키워드 사전 (예: "병원" 검색 시 병원 이름뿐만 아니라 '의료/건강' 카테고리도 자동 매칭)
    const categorySynonyms = {
      '외식/카페': ['외식', '카페', '식당', '커피', '음식점', '배달', '치킨', '술집', '고기', '맛집', '베이커리', '빵', '디저트'],
      '식비': ['식비', '마트', '장보기', '편의점', '슈퍼', '이마트', '홈플러스', '농협', '반찬', '정육'],
      '의료/건강': ['병원', '약국', '의원', '치과', '내과', '이비인후과', '피부과', '안과', '정형외과', '한의원', '클리닉', '진료', '처방', '의료', '건강', '헬스'],
      '교통/차량': ['교통', '차량', '주유', '주유소', '기름', '택시', '버스', '지하철', '기차', 'srt', 'ktx', '하이패스', '통행료', '주차', '세차', '정비'],
      '주거/통신': ['주거', '통신', '월세', '관리비', '도시가스', '가스비', '전기세', '수도세', '인터넷', '통신비', '핸드폰', '보험'],
      '쇼핑/생활': ['쇼핑', '생활', '쿠팡', '네이버페이', '택배', '배송', '옷', '의류', '다이소', '올리브영', '백화점', '미용실', '헤어'],
      '문화/여가': ['문화', '여가', '영화', '극장', '넷플릭스', '유튜브', '공연', '여행', '호텔', '숙소', '게임'],
      '경조사/선물': ['경조사', '선물', '축의금', '부의금', '화환', '꽃'],
    };

    const matched = baseList.filter((t) => {
      if (activeTagObj) {
        if (activeTagObj.type === 'category' && t.category !== activeTagObj.value) {
          return false;
        }
        if (activeTagObj.type === 'minAmount' && (!isRealExpenseTx(t) || t.amount < activeTagObj.value)) {
          return false;
        }
      }
      if (qRaw) {
        const rawHay = `${t.memo || ''} ${t.category || ''} ${t.note || ''} ${t.owner || ''} ${t.amount || ''}`.toLowerCase();
        const noSpaceHay = rawHay.replace(/\s+/g, '');

        // 1) 가맹점명(메모), 카테고리, 특이사항, 명의, 금액에 검색어가 직접 포함된 경우 (공백 포함 및 공백 제거 둘 다 지원)
        if (rawHay.includes(qRaw) || noSpaceHay.includes(qNoSpace)) {
          return true;
        }

        // 2) 업종 키워드 매칭 (예: "병원" 검색 시 병원 이름에 '병원'이 없어도 '의료/건강' 카테고리면 100% 매칭)
        const catSyns = categorySynonyms[t.category] || [];
        if (catSyns.some((syn) => syn.includes(qRaw) || qRaw.includes(syn))) {
          return true;
        }

        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (searchSort === 'amount') {
        return b.amount - a.amount;
      }
      return b.date.localeCompare(a.date) || b.id - a.id;
    });
  }, [isSearching, searchScope, monthlyTxs, transactions, ownerFilter, searchQuery, searchQuickTag, searchSort]);

  const searchSummary = useMemo(() => {
    const expList = filteredSearchTxs.filter(isRealExpenseTx);
    const incList = filteredSearchTxs.filter((t) => t.type === '수입');
    const totalExp = expList.reduce((acc, t) => acc + t.amount, 0);
    const totalInc = incList.reduce((acc, t) => acc + t.amount, 0);
    const avgExp = expList.length > 0 ? Math.round(totalExp / expList.length) : 0;
    return {
      count: filteredSearchTxs.length,
      expCount: expList.length,
      totalExp,
      totalInc,
      avgExp,
    };
  }, [filteredSearchTxs]);

  // --- 캘린더 및 급여일 기준 주기(21일 ~ 다음 달 20일) 계산 ---
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const firstDayOfWeek =
    (new Date(currentYear, currentMonth - 1, 1).getDay() + 6) % 7; // 월요일=0 기준

  const paydayCycleInfo = useMemo(
    () => getPaydayCycleRange(currentYear, currentMonth, paycheckPlan.payday || 21),
    [currentYear, currentMonth, paycheckPlan.payday]
  );

  const cyclePeriodTxs = useMemo(() => {
    return transactions.filter((t) => {
      const d = String(t.date || '');
      return d >= paydayCycleInfo.startStr && d <= paydayCycleInfo.endStr && matchOwner(t.owner);
    });
  }, [transactions, paydayCycleInfo, ownerFilter]);

  const totalMonthIncome = cyclePeriodTxs
    .filter((t) => t.type === '수입')
    .reduce((a, b) => a + b.amount, 0);
  const totalMonthExpense = cyclePeriodTxs
    .filter(isRealExpenseTx)
    .reduce((a, b) => a + b.amount, 0);
  const avgDailyExpense = Math.round(totalMonthExpense / Math.max(1, paydayCycleInfo.totalDays));

  const maxExpenseDayInfo = useMemo(() => {
    const map = {};
    cyclePeriodTxs
      .filter(isRealExpenseTx)
      .forEach((t) => {
        map[t.date] = (map[t.date] || 0) + t.amount;
      });
    let maxDate = '-';
    let maxAmt = 0;
    Object.entries(map).forEach(([d, amt]) => {
      if (amt > maxAmt) {
        maxAmt = amt;
        const parts = d.split('-');
        maxDate = `${Number(parts[1])}/${Number(parts[2])}`;
      }
    });
    return { maxDate, maxAmt };
  }, [cyclePeriodTxs]);

  // --- 리포트 계산 (가계부 탭과 동일하게 급여일 기준 21일 ~ 다음 달 20일 주기 통일) ---
  const reportTxs = useMemo(() => {
    return cyclePeriodTxs.filter((t) => (includeSpecial ? true : !t.isSpecial));
  }, [cyclePeriodTxs, includeSpecial]);

  const reportIncome = reportTxs
    .filter((t) => t.type === '수입')
    .reduce((a, b) => a + b.amount, 0);
  // 카드대금·대출상환·저축투자·루틴 목적적립 제외 (순수 소비 지출만 집계)
  const reportExpense = reportTxs
    .filter(isRealExpenseTx)
    .reduce((a, b) => a + b.amount, 0);
  const totalTransfer = reportTxs
    .filter((t) => t.type === '이체/카드대금' || t.category === '이체/카드대금')
    .reduce((a, b) => a + b.amount, 0);
  const savingsRate =
    reportIncome > 0
      ? Math.max(0, ((reportIncome - reportExpense) / reportIncome) * 100)
      : 0;

  // --- 추천 1) 실제 전월 대비 증감률 계산 & 최근 6개월 월별 소비 추이 데이터 (급여일 주기 기준) ---
  const sixMonthTrend = useMemo(() => {
    const resetDay = Number(paycheckPlan.payday) || 21;
    const result = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(chartEndYear, chartEndMonth - 1 - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const range = getPaydayCycleRange(y, m, resetDay);
      const txs = transactions.filter((t) => {
        const dt = String(t.date || '');
        return (
          dt >= range.startStr &&
          dt <= range.endStr &&
          matchOwner(t.owner) &&
          (includeSpecial ? true : !t.isSpecial)
        );
      });
      const inc = txs
        .filter((t) => t.type === '수입')
        .reduce((a, b) => a + b.amount, 0);
      const exp = txs
        .filter(isRealExpenseTx)
        .reduce((a, b) => a + b.amount, 0);
      result.push({
        year: y,
        month: m,
        label: `${m}월`,
        periodLabel: range.label,
        income: inc,
        expense: exp,
        surplus: inc - exp,
        isCurrent: y === currentYear && m === currentMonth,
      });
    }
    return result;
  }, [
    transactions,
    chartEndYear,
    chartEndMonth,
    currentYear,
    currentMonth,
    paycheckPlan.payday,
    ownerFilter,
    includeSpecial,
  ]);

  // 선택 월 기준 실제 전월 주기 지출 (차트 범위와 무관하게 정확히 직전 주기 계산)
  const prevMonthExpense = useMemo(() => {
    const prevD = new Date(currentYear, currentMonth - 2, 1);
    const prevRange = getPaydayCycleRange(
      prevD.getFullYear(),
      prevD.getMonth() + 1,
      paycheckPlan.payday || 21
    );
    return transactions
      .filter((t) => {
        const dt = String(t.date || '');
        return (
          dt >= prevRange.startStr &&
          dt <= prevRange.endStr &&
          matchOwner(t.owner) &&
          (includeSpecial ? true : !t.isSpecial) &&
          isRealExpenseTx(t)
        );
      })
      .reduce((a, b) => a + b.amount, 0);
  }, [
    transactions,
    currentYear,
    currentMonth,
    paycheckPlan.payday,
    ownerFilter,
    includeSpecial,
  ]);
  const momChangePct =
    prevMonthExpense > 0
      ? ((reportExpense - prevMonthExpense) / prevMonthExpense) * 100
      : null;

  // --- 순자산 및 투자 계산 (netWorthTrend보다 항상 먼저 선언되어야 함) ---
  const filteredAccounts = accounts.filter((a) => matchOwner(a.owner));
  const filteredRealEstates = realEstates.filter((r) => matchOwner(r.owner));
  const filteredLoans = loans.filter((l) => matchOwner(l.owner));
  const filteredStocks = stocks.filter((s) => matchOwner(s.owner));

  const totalCash = filteredAccounts.reduce((a, b) => a + b.balance, 0);
  const totalRealEstate = filteredRealEstates.reduce((a, b) => a + b.amount, 0);
  const totalLoanAmt = filteredLoans.reduce((a, b) => a + b.amount, 0);
  const totalStockEval = filteredStocks.reduce(
    (a, b) => a + getStockEvalKrw(b, usdKrwRate),
    0
  );
  const totalStockCost = filteredStocks.reduce(
    (a, b) => a + getStockCostKrw(b, usdKrwRate),
    0
  );
  const totalStockProfit = totalStockEval - totalStockCost;
  const totalStockRate =
    totalStockCost > 0 ? (totalStockProfit / totalStockCost) * 100 : 0;

  const netWorth = totalCash + totalRealEstate + totalStockEval - totalLoanAmt;
  const targetAchievementRate = Math.min(
    100,
    Math.max(0, (netWorth / targetAsset) * 100)
  );
  // 월 저축액 추정 (고정값 없이 실제 순저축 기반: 이번 달 수입 있으면 이번 달 순저축, 없으면 최근 수입 기록 월 평균 순저축)
  const { monthlySavingEst, savingEstLabel } = useMemo(() => {
    if (reportIncome > 0) {
      const curSurplus = reportIncome - reportExpense;
      return {
        monthlySavingEst: Math.max(0, curSurplus),
        savingEstLabel: '이번 달 순저축',
      };
    }
    // 최근 수입이 기록된 달들의 실제 순저축 평균 계산
    const byMonth = {};
    transactions
      .filter((t) => matchOwner(t.owner))
      .forEach((t) => {
        const ym = t.date.slice(0, 7);
        if (!byMonth[ym]) byMonth[ym] = { inc: 0, exp: 0 };
        if (t.type === '수입') byMonth[ym].inc += t.amount;
        else if (isRealExpenseTx(t)) {
          byMonth[ym].exp += t.amount;
        }
      });
    const validMonths = Object.values(byMonth).filter((m) => m.inc > 0);
    if (validMonths.length > 0) {
      const avgSurplus = Math.round(
        validMonths.reduce((acc, m) => acc + (m.inc - m.exp), 0) /
          validMonths.length
      );
      return {
        monthlySavingEst: Math.max(0, avgSurplus),
        savingEstLabel: '최근 평균 월 저축',
      };
    }
    return { monthlySavingEst: 0, savingEstLabel: '월 저축' };
  }, [reportIncome, reportExpense, transactions, ownerFilter]);

  const monthsToTarget =
    netWorth >= targetAsset
      ? 0
      : monthlySavingEst > 0
      ? Math.ceil((targetAsset - netWorth) / monthlySavingEst)
      : null;

  // 금융자산(주식·ETF) 전월 대비 증감 및 등락률 계산 (네이버 실시간 공식 전월 종가 + 달러 환율 반영)
  const stockMonthDiff = useMemo(() => {
    return stocks.reduce((acc, st) => {
      const prevPrice = getStockPrevPrice(st);
      if (!prevPrice || !st.currentPrice) return acc;
      const fx = getStockFxRate(st, usdKrwRate);
      const diff = (st.currentPrice - prevPrice) * (st.shares || 0) * fx;
      return acc + diff;
    }, 0);
  }, [stocks, usdKrwRate]);

  const stockMonthDiffRate = useMemo(() => {
    let totalPrevEval = 0;
    let totalCurrentEval = 0;
    stocks.forEach((st) => {
      const prevPrice = getStockPrevPrice(st);
      if (prevPrice && st.currentPrice && (st.shares || 0) > 0) {
        const fx = getStockFxRate(st, usdKrwRate);
        totalPrevEval += prevPrice * st.shares * fx;
        totalCurrentEval += st.currentPrice * st.shares * fx;
      }
    });
    return totalPrevEval > 0 ? ((totalCurrentEval - totalPrevEval) / totalPrevEval) * 100 : 0;
  }, [stocks, usdKrwRate]);

  // 최근 6개월 순자산 변동 추이 (저장된 월별 실제 스냅샷 최우선 반영 · 미기록 달만 추정치 보조)
  const netWorthTrend = useMemo(() => {
    const snapMap = {};
    netWorthSnapshots.forEach((s) => {
      if (s && s.ym) snapMap[s.ym] = s;
    });

    const len = sixMonthTrend.length;
    const estHistory = new Array(len);
    estHistory[len - 1] = netWorth;
    for (let i = len - 2; i >= 0; i--) {
      const nextSurplus = sixMonthTrend[i + 1].surplus;
      estHistory[i] = estHistory[i + 1] - (nextSurplus > 0 ? nextSurplus : 0);
    }

    return sixMonthTrend.map((item, idx) => {
      const ym = `${item.year}-${String(item.month).padStart(2, '0')}`;
      const snap = snapMap[ym];
      if (snap && ownerFilter === '전체') {
        return {
          ...item,
          ym,
          netWorth: Number(snap.netWorth || 0),
          isRealSnapshot: true,
          snapshotDetail: snap,
        };
      }
      return {
        ...item,
        ym,
        netWorth: estHistory[idx] || 0,
        isRealSnapshot: false,
        snapshotDetail: null,
      };
    });
  }, [sixMonthTrend, netWorth, netWorthSnapshots, ownerFilter]);

  const todayYm = `${todayInfo.year}-${String(todayInfo.month).padStart(2, '0')}`;
  const hasTodaySnapshot = useMemo(
    () => netWorthSnapshots.some((s) => s && s.ym === todayYm),
    [netWorthSnapshots, todayYm]
  );

  // 이번 달 실제 순자산 스냅샷 저장/갱신 (우리 집 전체 실제 자산 합계 기준)
  const handleSaveNetWorthSnapshot = () => {
    const fullCash = accounts.reduce((a, b) => a + Number(b.balance || 0), 0);
    const fullRealEstate = realEstates.reduce((a, b) => a + Number(b.amount || 0), 0);
    const fullLoan = loans.reduce((a, b) => a + Number(b.amount || 0), 0);
    const fullStock = stocks.reduce(
      (a, b) => a + getStockEvalKrw(b, usdKrwRate),
      0
    );
    const fullNetWorth = fullCash + fullRealEstate + fullStock - fullLoan;
    const entry = {
      ym: todayYm,
      netWorth: Math.round(fullNetWorth),
      cash: Math.round(fullCash),
      stock: Math.round(fullStock),
      realEstate: Math.round(fullRealEstate),
      loan: Math.round(fullLoan),
      savedAt: todayInfo.dateStr,
    };
    const next = [
      ...netWorthSnapshots.filter((s) => s && s.ym !== todayYm),
      entry,
    ].sort((a, b) => a.ym.localeCompare(b.ym));
    setNetWorthSnapshots(next);
    syncToCloud({ netWorthSnapshots: next });
    alert(
      `${todayInfo.year}년 ${todayInfo.month}월 실제 순자산 스냅샷(${entry.netWorth.toLocaleString()}원)이 저장되었습니다.`
    );
  };

  const handleDeleteNetWorthSnapshot = (ym) => {
    if (!window.confirm(`${ym} 월의 순자산 스냅샷 기록을 삭제할까요?`)) return;
    const next = netWorthSnapshots.filter((s) => s && s.ym !== ym);
    setNetWorthSnapshots(next);
    syncToCloud({ netWorthSnapshots: next });
  };

  const latestNetDiff = netWorthTrend.length >= 2
    ? netWorthTrend[netWorthTrend.length - 1].netWorth - netWorthTrend[netWorthTrend.length - 2].netWorth
    : 0;

  // 카테고리별 분석 (원형 도넛 그래프용 strokeDasharray 계산 포함 - 카드대금 제외)
  const categoryBreakdown = useMemo(() => {
    const map = {};
    reportTxs
      .filter(isRealExpenseTx)
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    const sorted = Object.entries(map)
      .map(([cat, amt]) => ({
        cat,
        amt,
        exactPct: reportExpense > 0 ? (amt / reportExpense) * 100 : 0,
        pct: reportExpense > 0 ? Math.round((amt / reportExpense) * 100) : 0,
        color: CATEGORY_COLORS[cat] || '#64748b',
      }))
      .sort((a, b) => b.amt - a.amt);

    let cumulativePct = 0;
    return sorted.map((item) => {
      const startPct = cumulativePct;
      cumulativePct += item.exactPct;
      return { ...item, startPct };
    });
  }, [reportTxs, reportExpense]);

  // --- [신규 1] 순수 변동 생활비 일일 권장 예산 (매월 급여일 기준 리셋 · 부부 전체 합산 단일 예산 기준) ---
  const dailyBudgetInfo = useMemo(() => {
    const isBudgetTransferTx = (t) =>
      (t.type === '저축/투자' || t.type === '대출상환') &&
      Boolean(t.useLivingBudget);

    const resetDay = Number(paycheckPlan.payday) || 21;
    const curRange = getPaydayCycleRange(currentYear, currentMonth, resetDay);
    const prevBase = new Date(currentYear, currentMonth - 2, 1);
    const prevRange = getPaydayCycleRange(
      prevBase.getFullYear(),
      prevBase.getMonth() + 1,
      resetDay
    );

    // 1) 직전 주기 부부 합산 순수 생활비 잔액 이월 계산 (상단 명의 필터와 무관하게 합산 100% 기준)
    let prevMonthRollover = 0;
    const rolloverEnabled = paycheckPlan.enableRollover !== false;
    if (rolloverEnabled) {
      const prevAllTxs = transactions.filter((t) => {
        const d = String(t.date || '');
        return d >= prevRange.startStr && d <= prevRange.endStr;
      });
      const prevLivingList = prevAllTxs.filter(
        (t) => isPureLivingExpenseTx(t) || isBudgetTransferTx(t)
      );
      if (prevLivingList.length > 0) {
        const prevUsed = prevLivingList.reduce((acc, t) => acc + t.amount, 0);
        prevMonthRollover = monthlyBudget - prevUsed;
      }
    }

    // 2) 이번 주기 부부 합산 가용 생활비 예산 = 기본 예산 + 전월 이월액
    const effectiveBudget = Math.max(0, monthlyBudget + prevMonthRollover);

    const curAllTxs = transactions.filter((t) => {
      const d = String(t.date || '');
      return d >= curRange.startStr && d <= curRange.endStr;
    });
    const allPureLivingList = curAllTxs.filter(isPureLivingExpenseTx);
    const allBudgetTransferList = curAllTxs.filter(isBudgetTransferTx);

    const totalSpentAll = allPureLivingList.reduce(
      (acc, t) => acc + t.amount,
      0
    );
    const transferredToInvest = allBudgetTransferList.reduce(
      (acc, t) => acc + t.amount,
      0
    );
    const totalUsedFromBudget = totalSpentAll + transferredToInvest;

    // 명의 필터 선택 시 해당 명의 사용액만 별도 표시 (단, 예산·잔액은 항상 부부 합산 단일 풀 기준)
    const isOwnerFiltered = ownerFilter !== '전체';
    const ownerLivingList = isOwnerFiltered
      ? allPureLivingList.filter((t) => t.owner === ownerFilter)
      : allPureLivingList;
    const displaySpent = isOwnerFiltered
      ? ownerLivingList.reduce((acc, t) => acc + t.amount, 0)
      : totalSpentAll;
    const displayCount = ownerLivingList.length;
    const ownerSharePct =
      effectiveBudget > 0 ? Math.round((displaySpent / effectiveBudget) * 100) : 0;

    const remain = effectiveBudget - totalUsedFromBudget;
    const todayStr = todayInfo.dateStr;
    const isCurrentPeriod =
      todayStr >= curRange.startStr && todayStr <= curRange.endStr;
    const isPastMonth = todayStr > curRange.endStr;
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const todayDt = new Date(ty, tm - 1, td);
    const remainDays = isCurrentPeriod
      ? Math.max(1, Math.round((curRange.endDt.getTime() - todayDt.getTime()) / 86400000) + 1)
      : isPastMonth
      ? 0
      : curRange.totalDays;
    const dailyAllowance =
      remainDays > 0 && remain > 0 ? Math.floor(remain / remainDays) : 0;
    const usedPct =
      effectiveBudget > 0
        ? Math.min(100, Math.round((totalUsedFromBudget / effectiveBudget) * 100))
        : 0;
    return {
      spent: totalSpentAll,
      displaySpent,
      displayCount,
      isOwnerFiltered,
      ownerSharePct,
      transferredToInvest,
      totalUsedFromBudget,
      count: allPureLivingList.length,
      baseBudget: monthlyBudget,
      prevMonthRollover,
      effectiveBudget,
      rolloverEnabled,
      remain,
      remainDays,
      dailyAllowance,
      usedPct,
      isPastMonth,
      periodLabel: curRange.label,
    };
  }, [
    transactions,
    monthlyBudget,
    paycheckPlan.payday,
    paycheckPlan.enableRollover,
    currentYear,
    currentMonth,
    todayInfo,
    ownerFilter,
  ]);

  // --- [신규 2] 고정비 · 변동비 · 목적통장 · 비정기 · 저축투자 분리 집계 (21일 주기 통일) ---
  const expenseStructure = useMemo(() => {
    const validExpenses = cyclePeriodTxs.filter(isRealExpenseTx);
    const savingsList = cyclePeriodTxs.filter((t) => t.type === '저축/투자');
    const purposeList = validExpenses.filter(
      (t) => t.fundingSource === '목적통장'
    );
    const irregularList = validExpenses.filter(
      (t) => t.fundingSource !== '목적통장' && Boolean(t.isSpecial)
    );
    const fixedList = validExpenses.filter(
      (t) =>
        t.fundingSource !== '목적통장' &&
        !t.isSpecial &&
        (Boolean(t.isFixed) || t.category === '주거/통신')
    );
    const variableList = validExpenses.filter(
      (t) =>
        t.fundingSource !== '목적통장' &&
        !t.isSpecial &&
        !t.isFixed &&
        t.category !== '주거/통신'
    );
    const fixedTotal = fixedList.reduce((a, b) => a + b.amount, 0);
    const variableTotal = variableList.reduce((a, b) => a + b.amount, 0);
    const purposeTotal = purposeList.reduce((a, b) => a + b.amount, 0);
    const irregularTotal = irregularList.reduce((a, b) => a + b.amount, 0);
    const savingsTotal = savingsList.reduce((a, b) => a + b.amount, 0);
    const fixedRatio =
      totalMonthIncome > 0 ? (fixedTotal / totalMonthIncome) * 100 : null;
    const netSurplus =
      totalMonthIncome - fixedTotal - variableTotal - irregularTotal - purposeTotal;

    const fixedItems = fixedList.map((t) => ({
      id: t.id,
      name: t.memo || t.category,
      category: t.category,
      amount: t.amount,
      paymentMethod: t.paymentMethod || '',
      fixedAccount: t.fixedAccount || '',
      incomePct:
        totalMonthIncome > 0 ? (t.amount / totalMonthIncome) * 100 : null,
    }));

    return {
      fixedList,
      variableList,
      purposeList,
      irregularList,
      savingsList,
      fixedTotal,
      variableTotal,
      purposeTotal,
      irregularTotal,
      savingsTotal,
      fixedRatio,
      netSurplus,
      fixedItems,
    };
  }, [cyclePeriodTxs, totalMonthIncome]);

  const yearlyIrregular = useMemo(() => {
    const yearPrefix = `${currentYear}-`;
    const list = transactions
      .filter(
        (t) =>
          t.date.startsWith(yearPrefix) &&
          matchOwner(t.owner) &&
          t.type === '지출' &&
          Boolean(t.isSpecial)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const total = list.reduce((a, b) => a + b.amount, 0);
    return { list, total };
  }, [transactions, currentYear, ownerFilter]);

  // --- [신규 3] 연말정산 누구 카드가 유리할까? (부부 25% 문턱 실시간 계산) ---
  const taxSimInfo = useMemo(() => {
    const yearPrefix = `${currentYear}-`;
    const yearExpenses = transactions.filter(
      (t) => t.date.startsWith(yearPrefix) && isRealExpenseTx(t)
    );
    let husbandCard = 0;
    let wifeCard = 0;
    let checkCash = 0;
    let unassigned = 0;

    yearExpenses.forEach((t) => {
      if (t.paymentMethod === '남편 카드') husbandCard += t.amount;
      else if (t.paymentMethod === '아내 카드') wifeCard += t.amount;
      else if (
        t.paymentMethod === '체크카드' ||
        t.paymentMethod === '현금·이체' ||
        t.paymentMethod === '남편 현금' ||
        t.paymentMethod === '아내 현금' ||
        t.paymentMethod === '공동 통장'
      ) {
        checkCash += t.amount;
      } else {
        unassigned += t.amount;
      }
    });

    const hSalWon = Number(taxProfile.husbandSalary || 0) * 10000;
    const wSalWon = Number(taxProfile.wifeSalary || 0) * 10000;
    const hThreshold = Math.round(hSalWon * 0.25);
    const wThreshold = Math.round(wSalWon * 0.25);
    const hPct =
      hThreshold > 0 ? Math.min(100, Math.round((husbandCard / hThreshold) * 100)) : 0;
    const wPct =
      wThreshold > 0 ? Math.min(100, Math.round((wifeCard / wThreshold) * 100)) : 0;

    let recommendation = '';
    if (hSalWon > 0 && wSalWon > 0) {
      const hRemain = Math.max(0, hThreshold - husbandCard);
      const wRemain = Math.max(0, wThreshold - wifeCard);
      if (hRemain === 0 && wRemain === 0) {
        recommendation =
          '두 분 모두 25% 문턱을 넘었습니다. 이제부터는 공제율(30%)이 더 높은 체크카드·현금영수증 사용이 유리합니다.';
      } else if (hRemain > 0 && wRemain > 0) {
        if (hRemain <= wRemain) {
          recommendation = `남편 카드가 25% 문턱까지 ${Math.round(
            hRemain / 10000
          ).toLocaleString()}만원 남아 더 가깝습니다. 남편 카드로 몰아 쓰는 편이 공제 달성에 유리합니다.`;
        } else {
          recommendation = `아내 카드가 25% 문턱까지 ${Math.round(
            wRemain / 10000
          ).toLocaleString()}만원 남아 더 가깝습니다. 아내 카드로 몰아 쓰는 편이 공제 달성에 유리합니다.`;
        }
      } else if (hRemain === 0) {
        recommendation =
          '남편 카드는 이미 25% 기준을 돌파해 초과분 공제가 적용 중입니다. 남편 체크카드·현금영수증이나 아내 카드 집중 사용을 검토해 보세요.';
      } else {
        recommendation =
          '아내 카드는 이미 25% 기준을 돌파해 초과분 공제가 적용 중입니다. 아내 체크카드·현금영수증이나 남편 카드 집중 사용을 검토해 보세요.';
      }
    }

    return {
      husbandCard,
      wifeCard,
      checkCash,
      unassigned,
      hSalWon,
      wSalWon,
      hThreshold,
      wThreshold,
      hPct,
      wPct,
      recommendation,
    };
  }, [transactions, currentYear, taxProfile]);

  // --- [신규 4] 자산 구성비 도넛 & 부부 명의별 비중 바 (100% 실제 자산 합산) ---
  const assetPortfolioCharts = useMemo(() => {
    const grossTotal = totalRealEstate + totalStockEval + totalCash;
    const rawSlices = [
      { label: '부동산/보증금', amt: totalRealEstate, color: '#3b82f6' },
      { label: '주식/ETF', amt: totalStockEval, color: '#10b981' },
      { label: '예·적금/현금', amt: totalCash, color: '#f59e0b' },
    ].filter((s) => s.amt > 0);

    let cum = 0;
    const slices = rawSlices.map((s) => {
      const exactPct = grossTotal > 0 ? (s.amt / grossTotal) * 100 : 0;
      const startPct = cum;
      cum += exactPct;
      return {
        ...s,
        exactPct,
        pct: Math.round(exactPct),
        startPct,
      };
    });

    // 명의별 총자산 (통장 + 부동산 + 주식)
    const ownerTotals = { 남편: 0, 아내: 0, 공동: 0 };
    accounts.forEach((a) => {
      if (ownerTotals[a.owner] !== undefined) ownerTotals[a.owner] += a.balance;
    });
    realEstates.forEach((r) => {
      if (ownerTotals[r.owner] !== undefined) ownerTotals[r.owner] += r.amount;
    });
    stocks.forEach((s) => {
      if (ownerTotals[s.owner] !== undefined) {
        ownerTotals[s.owner] += getStockEvalKrw(s, usdKrwRate);
      }
    });
    const allOwnerGross =
      ownerTotals['남편'] + ownerTotals['아내'] + ownerTotals['공동'];
    const ownerShares = [
      {
        owner: '남편',
        amt: ownerTotals['남편'],
        pct: allOwnerGross > 0 ? (ownerTotals['남편'] / allOwnerGross) * 100 : 0,
        color: '#3b82f6',
      },
      {
        owner: '아내',
        amt: ownerTotals['아내'],
        pct: allOwnerGross > 0 ? (ownerTotals['아내'] / allOwnerGross) * 100 : 0,
        color: '#ec4899',
      },
      {
        owner: '공동',
        amt: ownerTotals['공동'],
        pct: allOwnerGross > 0 ? (ownerTotals['공동'] / allOwnerGross) * 100 : 0,
        color: '#10b981',
      },
    ];

    return { grossTotal, slices, ownerShares, allOwnerGross };
  }, [totalRealEstate, totalStockEval, totalCash, accounts, realEstates, stocks, usdKrwRate]);

  // --- [신규 5] 대출 금리 실시간 연동 + 아내/남편 좌우 분리 월급루틴 + 카드값 정산 + Extra 트래커 ---
  const getEffectiveFixedAmount = (fx) => {
    if (fx?.linkedLoanId) {
      const targetLoan = loans.find((l) => String(l.id) === String(fx.linkedLoanId));
      if (targetLoan && targetLoan.amount >= 0 && targetLoan.rate >= 0) {
        return Math.round((targetLoan.amount * (targetLoan.rate / 100)) / 12);
      }
    }
    return Number(fx?.amount || 0);
  };

  const currentPaydayInfo = useMemo(
    () => getActualPayday(currentYear, currentMonth, paycheckPlan.payday || 21),
    [currentYear, currentMonth, paycheckPlan.payday]
  );

  const paycheckSummary = useMemo(() => {
    const wifeWon = Number(paycheckPlan.wifeIncome || 0) * 10000;
    const husbandWon = Number(paycheckPlan.husbandIncome || 0) * 10000;
    const totalIncome = wifeWon + husbandWon;

    // 아내 쪽 배분
    let wooriBank = 0;
    let wooriCard = 0;
    let wifeSavings = 0;
    let wifeInvest = 0;

    // 남편 쪽 배분
    let tossBank = 0;
    let tossCard = 0;
    let kakaoPurpose = 0;
    let husbandSavings = 0;
    let husbandInvest = 0;
    let linkedLoanInterestTotal = 0;

    fixedExpenses.forEach((fx) => {
      const kind = fx.kind || '고정지출';
      const amt = getEffectiveFixedAmount(fx);
      if (fx.linkedLoanId) linkedLoanInterestTotal += amt;

      if (kind === '저축투자') {
        const isEtf = /qqq|spy|s&p|나스닥|etf|주식|투자|금/i.test(fx.name || '');
        if (fx.owner === '아내') {
          if (isEtf) wifeInvest += amt;
          else wifeSavings += amt;
        } else {
          if (isEtf) husbandInvest += amt;
          else husbandSavings += amt;
        }
      } else if (kind === '목적적립' || fx.accountTag === '카카오(경조사/부모님)') {
        kakaoPurpose += amt;
      } else if (fx.accountTag === '우리(아내고정)' || fx.owner === '아내') {
        if (fx.payType === '카드결제') wooriCard += amt;
        else wooriBank += amt;
      } else {
        if (fx.payType === '카드결제') tossCard += amt;
        else tossBank += amt;
      }
    });

    const tossTotal = tossBank + tossCard;
    const wooriTotal = wooriBank + wooriCard;
    const wifeTotalOut = wooriTotal + wifeSavings + wifeInvest;
    const wifeLeftover = wifeWon - wifeTotalOut;

    const husbandTotalOut =
      tossTotal + kakaoPurpose + monthlyBudget + husbandSavings + husbandInvest;
    const husbandLeftover = husbandWon - husbandTotalOut;

    const savingsInvest =
      wifeSavings + wifeInvest + husbandSavings + husbandInvest;
    const totalAllocated = wifeTotalOut + husbandTotalOut;
    const leftover = totalIncome - totalAllocated;
    const planSavingsRate =
      totalIncome > 0
        ? ((savingsInvest + Math.max(0, leftover)) / totalIncome) * 100
        : 0;

    // 가계부에 실제 입력된 이번 주기 수입이 고정 기준보다 많으면 추가수입(야근수당/보너스) 자동 감지!
    const actualMonthIncome = cyclePeriodTxs
      .filter((t) => t.type === '수입')
      .reduce((a, b) => a + b.amount, 0);
    const extraIncomeOverPlan =
      totalIncome > 0 && actualMonthIncome > totalIncome
        ? actualMonthIncome - totalIncome
        : 0;

    return {
      wifeWon,
      husbandWon,
      totalIncome,
      tossBank,
      tossCard,
      tossTotal,
      wooriBank,
      wooriCard,
      wooriTotal,
      wifeSavings,
      wifeInvest,
      wifeTotalOut,
      wifeLeftover,
      husbandSavings,
      husbandInvest,
      husbandTotalOut,
      husbandLeftover,
      kakaoPurpose,
      savingsInvest,
      livingBudget: monthlyBudget,
      totalAllocated,
      leftover,
      planSavingsRate,
      linkedLoanInterestTotal,
      actualMonthIncome,
      extraIncomeOverPlan,
    };
  }, [paycheckPlan, fixedExpenses, monthlyBudget, loans, cyclePeriodTxs]);

  // --- [신규 6] 최근 3개월 실제 순수익(수입 - 순수소비) 평균 기반 목표 도달 계산기 ---
  const goalProjection = useMemo(() => {
    const byMonth = {};
    transactions
      .filter((t) => matchOwner(t.owner) && t.date)
      .forEach((t) => {
        const ym = String(t.date).slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(ym)) return;
        if (!byMonth[ym]) byMonth[ym] = { ym, inc: 0, exp: 0 };
        if (t.type === '수입') byMonth[ym].inc += t.amount;
        else if (isRealExpenseTx(t)) byMonth[ym].exp += t.amount;
      });

    // 실제 수입 기록이 존재하는 최신 최대 3개월 추출
    const recentMonths = Object.values(byMonth)
      .filter((m) => m.inc > 0)
      .sort((a, b) => b.ym.localeCompare(a.ym))
      .slice(0, 3);

    const usedMonthsCount = recentMonths.length;
    const avgMonthlyIncome =
      usedMonthsCount > 0
        ? Math.round(
            recentMonths.reduce((acc, m) => acc + m.inc, 0) / usedMonthsCount
          )
        : 0;
    const avgMonthlyExpense =
      usedMonthsCount > 0
        ? Math.round(
            recentMonths.reduce((acc, m) => acc + m.exp, 0) / usedMonthsCount
          )
        : 0;
    const avgMonthlyNet = avgMonthlyIncome - avgMonthlyExpense;
    const totalMonthlyGrowth = Math.max(0, avgMonthlyNet);
    const baseSourceLabel =
      usedMonthsCount > 0
        ? `최근 ${usedMonthsCount}개월 실제 평균`
        : '실제 기록 없음';

    const remainingTarget = Math.max(0, targetAsset - netWorth);
    const estimatedMonths =
      remainingTarget === 0
        ? 0
        : totalMonthlyGrowth > 0
        ? Math.ceil(remainingTarget / totalMonthlyGrowth)
        : null;

    return {
      usedMonthsCount,
      avgMonthlyIncome,
      avgMonthlyExpense,
      avgMonthlyNet,
      baseMonthlySave: totalMonthlyGrowth,
      baseSourceLabel,
      monthlyLoanRepayAvg: 0,
      monthlyExtraAvg: 0,
      totalMonthlyGrowth,
      estimatedMonths,
    };
  }, [transactions, ownerFilter, targetAsset, netWorth]);

  // 카드값 통장별 정산 도우미 (실제 이번 주기 카드 결제 내역 + 고정비 카드 결제 예정액 자동 분리)
  const cardSettlementInfo = useMemo(() => {
    const cardTxs = cyclePeriodTxs.filter(
      (t) =>
        isRealExpenseTx(t) &&
        (t.paymentMethod === '남편 카드' || t.paymentMethod === '아내 카드')
    );

    let actualTossFixedCard = 0;
    let actualWooriFixedCard = 0;
    let actualLivingCard = 0;
    let actualPurposeCard = 0;

    cardTxs.forEach((t) => {
      if (t.fundingSource === '목적통장') {
        actualPurposeCard += t.amount;
      } else if (t.isFixed || t.category === '주거/통신') {
        if (t.fixedAccount === '우리(아내고정)' || t.owner === '아내') {
          actualWooriFixedCard += t.amount;
        } else {
          actualTossFixedCard += t.amount;
        }
      } else {
        actualLivingCard += t.amount;
      }
    });

    const totalActualCard =
      actualTossFixedCard +
      actualWooriFixedCard +
      actualLivingCard +
      actualPurposeCard;

    return {
      actualTossFixedCard,
      actualWooriFixedCard,
      actualLivingCard,
      actualPurposeCard,
      totalActualCard,
      plannedTossCard: paycheckSummary.tossCard,
      plannedWooriCard: paycheckSummary.wooriCard,
      txCount: cardTxs.length,
    };
  }, [cyclePeriodTxs, paycheckSummary]);

  // 올해 Extra(성과급/보너스) 투자 재원 자동 집계
  const extraIncomeSummary = useMemo(() => {
    const yearPrefix = `${currentYear}-`;
    const list = transactions
      .filter(
        (t) =>
          t.date.startsWith(yearPrefix) &&
          t.type === '수입' &&
          (Boolean(t.isExtra) || /성과급|보너스|인센티브|extra|ps|pi/i.test(t.memo || ''))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const wifeTotal = list
      .filter((t) => t.owner === '아내')
      .reduce((a, b) => a + b.amount, 0);
    const husbandTotal = list
      .filter((t) => t.owner === '남편')
      .reduce((a, b) => a + b.amount, 0);
    const jointTotal = list
      .filter((t) => t.owner === '공동')
      .reduce((a, b) => a + b.amount, 0);
    return {
      list,
      wifeTotal,
      husbandTotal,
      jointTotal,
      total: wifeTotal + husbandTotal + jointTotal,
    };
  }, [transactions, currentYear]);

  // --- 고정비/루틴 템플릿 저장/삭제/이번 달 월급·루틴 일괄등록 핸들러 ---
  const saveFixedExpense = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const kind = form.get('kind') || '고정지출';
    const payType = form.get('payType') || '통장이체';
    const owner = form.get('owner') || '공동';
    const linkedLoanId = String(form.get('linkedLoanId') || '').trim();
    const targetAccountId = String(form.get('targetAccountId') || '').trim();
    const matchedTargetAcc = targetAccountId
      ? accounts.find((a) => String(a.id) === targetAccountId)
      : null;
    const targetAccountName = matchedTargetAcc
      ? `${matchedTargetAcc.bank ? matchedTargetAcc.bank + ' ' : ''}${matchedTargetAcc.name}`.trim()
      : '';
    const autoAccountTag =
      kind === '저축투자'
        ? '적금/투자'
        : kind === '목적적립'
        ? '카카오(경조사/부모님)'
        : owner === '아내'
        ? '우리(아내고정)'
        : '토스(남편고정)';
    const accountTag = autoAccountTag;
    let rawAmount = parseCommaNumber(form.get('amount'));
    if (linkedLoanId) {
      const ln = loans.find((l) => String(l.id) === linkedLoanId);
      if (ln) rawAmount = Math.round((ln.amount * (ln.rate / 100)) / 12);
    }
    const item = {
      id: fixedModal.item?.id || Date.now(),
      name: String(form.get('name') || '').trim(),
      category:
        kind === '저축투자'
          ? '저축/투자'
          : form.get('category') || '주거/통신',
      amount: rawAmount,
      linkedLoanId,
      targetAccountId,
      targetAccountName,
      day: Math.min(31, Math.max(1, Number(form.get('day') || paycheckPlan.payday || 21))),
      owner,
      kind,
      payType,
      accountTag,
      paymentMethod:
        form.get('paymentMethod') ||
        (payType === '카드결제'
          ? owner === '아내'
            ? '아내 카드'
            : '남편 카드'
          : owner === '아내'
          ? '아내 현금'
          : owner === '남편'
          ? '남편 현금'
          : '공동 통장'),
    };
    if (!item.name || (item.amount <= 0 && !linkedLoanId)) return;
    const updated = fixedModal.item
      ? fixedExpenses.map((f) => (f.id === item.id ? item : f))
      : [...fixedExpenses, item];
    setFixedExpenses(updated);
    syncToCloud({ fixedExpenses: updated });
    setHasUnsavedRoutine(false);
    setFixedModal({ open: false, item: null });
    setRoutineSavedMsg(`[${item.name}] 항목이 저장되어 리포트에 반영되었습니다.`);
    setTimeout(() => setRoutineSavedMsg(''), 3000);
  };

  const deleteFixedExpense = (id) => {
    const target = fixedExpenses.find((f) => f.id === id);
    if (!window.confirm(`[${target?.name || '고정 항목'}]을 삭제하시겠습니까?`))
      return;
    const updated = fixedExpenses.filter((f) => f.id !== id);
    setFixedExpenses(updated);
    syncToCloud({ fixedExpenses: updated });
    setHasUnsavedRoutine(false);
    setRoutineSavedMsg(`[${target?.name || '항목'}]이 삭제·반영되었습니다.`);
    setTimeout(() => setRoutineSavedMsg(''), 3000);
  };

  const handleApplyFixedExpensesToMonth = () => {
    if (fixedExpenses.length === 0 && paycheckSummary.totalIncome === 0) {
      setApplyBannerMsg(
        '먼저 [설정] 탭에서 월급과 고정 항목을 등록한 뒤 [고정 루틴 저장하기]를 눌러주세요.'
      );
      return;
    }
    setReapplyConfirmOpen('apply');
  };

  // 월급·고정 루틴 거래 생성 공통 헬퍼 (일괄 반영 / 재반영 공용)
  const buildMonthRoutineEntries = (existingKeys = null) => {
    const now = Date.now();
    const toAdd = [];
    const paydayObj = getActualPayday(
      currentYear,
      currentMonth,
      paycheckPlan.payday || 21
    );

    if (
      paycheckSummary.wifeWon > 0 &&
      (!existingKeys || !existingKeys.has('수입|아내|아내 월급'))
    ) {
      toAdd.push({
        id: now + 1,
        date: paydayObj.dateStr,
        type: '수입',
        category: '급여',
        amount: paycheckSummary.wifeWon,
        owner: '아내',
        memo: '아내 월급',
        note: paydayObj.adjusted ? '주말 보정(직전 금요일)' : '고정 월급',
        isSpecial: false,
        isFixed: false,
        isExtra: false,
        isRoutineEntry: true,
      });
    }
    if (
      paycheckSummary.husbandWon > 0 &&
      (!existingKeys || !existingKeys.has('수입|남편|남편 월급'))
    ) {
      toAdd.push({
        id: now + 2,
        date: paydayObj.dateStr,
        type: '수입',
        category: '급여',
        amount: paycheckSummary.husbandWon,
        owner: '남편',
        memo: '남편 월급',
        note: paydayObj.adjusted ? '주말 보정(직전 금요일)' : '고정 월급',
        isSpecial: false,
        isFixed: false,
        isExtra: false,
        isRoutineEntry: true,
      });
    }

    fixedExpenses.forEach((fx, idx) => {
      const kind = fx.kind || '고정지출';
      const txType = kind === '저축투자' ? '저축/투자' : '지출';
      const key = `${txType}|${fx.owner || '공동'}|${fx.name}`;
      if (existingKeys && existingKeys.has(key)) return;
      const effAmount = getEffectiveFixedAmount(fx);
      const usePayday = Number(fx.day) === Number(paycheckPlan.payday || 21);
      const safeDay = usePayday
        ? paydayObj.day
        : Math.min(fx.day || paydayObj.day, daysInMonth);
      const dateStr = `${currentYear}-${String(currentMonth).padStart(
        2,
        '0'
      )}-${String(safeDay).padStart(2, '0')}`;
      const targetAcc = fx.targetAccountId
        ? accounts.find((a) => String(a.id) === String(fx.targetAccountId))
        : null;
      const targetAccLabel = targetAcc
        ? `${targetAcc.bank ? targetAcc.bank + ' ' : ''}${targetAcc.name}`.trim()
        : fx.targetAccountName || '';
      const baseNote = fx.linkedLoanId
        ? `대출 금리 자동연동 · ${fx.accountTag || '고정'}`
        : `${fx.accountTag || '고정'} · ${fx.payType || '통장이체'}`;
      toAdd.push({
        id: now + 10 + idx,
        date: dateStr,
        type: txType,
        category:
          kind === '저축투자' ? '저축/투자' : fx.category || '주거/통신',
        amount: effAmount,
        owner: fx.owner || '공동',
        paymentMethod: fx.paymentMethod || '',
        fundingSource: kind === '목적적립' ? '목적통장' : '고정지출',
        fixedAccount: fx.accountTag || '',
        targetAccountId: targetAcc ? String(targetAcc.id) : '',
        targetAccountName: targetAccLabel,
        accountBalanceApplied: Boolean(targetAcc && effAmount > 0),
        memo: fx.name,
        note: targetAccLabel ? `${baseNote} · → ${targetAccLabel}` : baseNote,
        isSpecial: false,
        isFixed: kind === '고정지출',
        isRoutineEntry: true,
      });
    });

    return { toAdd, paydayObj };
  };

  const executeApplyFixedExpensesToMonth = () => {
    setReapplyConfirmOpen('');
    if (fixedExpenses.length === 0 && paycheckSummary.totalIncome === 0) {
      setApplyBannerMsg(
        '먼저 [설정] 탭에서 월급과 고정 항목을 등록한 뒤 [고정 루틴 저장하기]를 눌러주세요.'
      );
      return;
    }
    const existingKeys = new Set(
      transactions
        .filter((t) => String(t.date || '').startsWith(monthPrefix))
        .map((t) => `${t.type}|${t.owner}|${t.memo}`)
    );
    const { toAdd, paydayObj } = buildMonthRoutineEntries(existingKeys);

    if (toAdd.length === 0) {
      setApplyBannerMsg(
        `${currentMonth}월 가계부에 이미 월급과 고정루틴이 모두 반영되어 있습니다.`
      );
      return;
    }

    const accDeltaMap = {};
    toAdd.forEach((t) => {
      if (t.accountBalanceApplied && t.targetAccountId && t.amount > 0) {
        accDeltaMap[t.targetAccountId] = (accDeltaMap[t.targetAccountId] || 0) + t.amount;
      }
    });
    const hasAccDelta = Object.keys(accDeltaMap).length > 0;
    const nextAccounts = hasAccDelta
      ? accounts.map((a) => {
          const delta = accDeltaMap[String(a.id)] || 0;
          return delta !== 0 ? { ...a, balance: Math.max(0, (a.balance || 0) + delta) } : a;
        })
      : accounts;

    const updated = [...toAdd, ...transactions];
    setTransactions(updated);
    if (hasAccDelta) {
      setAccounts(nextAccounts);
      syncToCloud({ transactions: updated, accounts: nextAccounts });
    } else {
      syncToCloud({ transactions: updated });
    }
    setSelectedDate(paydayObj.dateStr);
    const totalAccAdded = Object.values(accDeltaMap).reduce((a, b) => a + b, 0);
    setApplyBannerMsg(
      totalAccAdded > 0
        ? `${currentMonth}월 가계부(${paydayObj.label} 급여일)에 총 ${toAdd.length}건 반영 및 연결 통장 +${totalAccAdded.toLocaleString()}원 합산 완료!`
        : `${currentMonth}월 가계부(${paydayObj.label} 급여일)에 총 ${toAdd.length}건이 반영되었습니다!`
    );
  };

  // 이번 달 고정 수입·지출 아코디언용 목록 (isRoutineEntry 또는 고정지출)
  const monthRoutineTxs = useMemo(() => {
    return monthlyTxs
      .filter((t) => Boolean(t.isRoutineEntry) || Boolean(t.isFixed))
      .sort((a, b) => {
        const order = { 수입: 0, 지출: 1, '저축/투자': 2 };
        return (order[a.type] ?? 3) - (order[b.type] ?? 3) || b.amount - a.amount;
      });
  }, [monthlyTxs]);

  // 해당 월 고정 수입·지출 한 번에 일괄 삭제
  const handleDeleteMonthRoutine = () => {
    const targetIds = new Set(
      transactions
        .filter(
          (t) =>
            String(t.date || '').startsWith(monthPrefix) &&
            (Boolean(t.isRoutineEntry) || Boolean(t.isFixed))
        )
        .map((t) => t.id)
    );
    if (targetIds.size === 0) {
      alert(`${currentMonth}월에 삭제할 고정 수입·지출 내역이 없습니다.`);
      return;
    }
    if (
      !window.confirm(
        `${currentMonth}월 고정 수입·지출 ${targetIds.size}건을 한 번에 삭제할까요?\n(직접 입력한 일상 생활비 내역은 그대로 유지됩니다.)`
      )
    ) {
      return;
    }
    const removedTxs = transactions.filter((t) => targetIds.has(t.id));
    const accDeltaMap = {};
    removedTxs.forEach((t) => {
      if (t.accountBalanceApplied && t.targetAccountId && t.amount > 0) {
        accDeltaMap[t.targetAccountId] = (accDeltaMap[t.targetAccountId] || 0) - t.amount;
      }
    });
    const hasAccDelta = Object.keys(accDeltaMap).length > 0;
    const nextAccounts = hasAccDelta
      ? accounts.map((a) => {
          const delta = accDeltaMap[String(a.id)] || 0;
          return delta !== 0 ? { ...a, balance: Math.max(0, (a.balance || 0) + delta) } : a;
        })
      : accounts;

    const updated = transactions.filter((t) => !targetIds.has(t.id));
    setTransactions(updated);
    if (hasAccDelta) {
      setAccounts(nextAccounts);
      syncToCloud({ transactions: updated, accounts: nextAccounts });
    } else {
      syncToCloud({ transactions: updated });
    }
    setApplyBannerMsg(
      hasAccDelta
        ? `${currentMonth}월 고정 수입·지출 ${targetIds.size}건 삭제 및 연결 통장 반영분 원복 완료.`
        : `${currentMonth}월 고정 수입·지출 ${targetIds.size}건이 일괄 삭제되었습니다.`
    );
  };

  // 해당 월 고정 수입·지출 최신 설정으로 1초 갈아끼우기 (O/X 확인창 우선 표시)
  const handleReapplyMonthRoutine = () => {
    if (fixedExpenses.length === 0 && paycheckSummary.totalIncome === 0) {
      alert('먼저 [설정] 또는 [월급루틴]에서 고정 수입·지출을 설정해 주세요.');
      return;
    }
    setReapplyConfirmOpen('reapply');
  };

  const executeReapplyMonthRoutine = () => {
    setReapplyConfirmOpen('');
    if (fixedExpenses.length === 0 && paycheckSummary.totalIncome === 0) {
      alert('먼저 [설정] 또는 [월급루틴]에서 고정 수입·지출을 설정해 주세요.');
      return;
    }
    const targetIds = new Set(
      transactions
        .filter(
          (t) =>
            String(t.date || '').startsWith(monthPrefix) &&
            (Boolean(t.isRoutineEntry) || Boolean(t.isFixed))
        )
        .map((t) => t.id)
    );
    const removedTxs = transactions.filter((t) => targetIds.has(t.id));
    const cleaned = transactions.filter((t) => !targetIds.has(t.id));
    const { toAdd } = buildMonthRoutineEntries(null);

    // 기존 반영분 차감 후 새 반영분 합산 (중복 합산 원천 방지)
    const accDeltaMap = {};
    removedTxs.forEach((t) => {
      if (t.accountBalanceApplied && t.targetAccountId && t.amount > 0) {
        accDeltaMap[t.targetAccountId] = (accDeltaMap[t.targetAccountId] || 0) - t.amount;
      }
    });
    toAdd.forEach((t) => {
      if (t.accountBalanceApplied && t.targetAccountId && t.amount > 0) {
        accDeltaMap[t.targetAccountId] = (accDeltaMap[t.targetAccountId] || 0) + t.amount;
      }
    });
    const hasAccDelta = Object.values(accDeltaMap).some((v) => v !== 0);
    const nextAccounts = hasAccDelta
      ? accounts.map((a) => {
          const delta = accDeltaMap[String(a.id)] || 0;
          return delta !== 0 ? { ...a, balance: Math.max(0, (a.balance || 0) + delta) } : a;
        })
      : accounts;

    const updated = [...toAdd, ...cleaned];
    setTransactions(updated);
    if (hasAccDelta) {
      setAccounts(nextAccounts);
      syncToCloud({ transactions: updated, accounts: nextAccounts });
    } else {
      syncToCloud({ transactions: updated });
    }
    const netAccDelta = Object.values(accDeltaMap).reduce((a, b) => a + b, 0);
    setApplyBannerMsg(
      hasAccDelta
        ? `${currentMonth}월 고정 내역 최신 설정(${toAdd.length}건) 반영 및 연결 통장 잔액(${netAccDelta >= 0 ? '+' : ''}${netAccDelta.toLocaleString()}원) 업데이트 완료!`
        : `${currentMonth}월 고정 수입·지출이 최신 설정(${toAdd.length}건)으로 업데이트되었습니다!`
    );
  };

  // --- 영수증 추가/수정/삭제 핸들러 ---
  const openAddTxModal = (dateStr) => {
    setEditingTx(null);
    setSmsText('');
    setTxForm({
      date: dateStr || selectedDate || todayInfo.dateStr,
      type: '지출',
      category: '식비',
      amount: '',
      owner: ownerFilter === '전체' ? '공동' : ownerFilter,
      paymentMethod: '',
      fundingSource: '생활비',
      fixedAccount: '',
      linkedLoanId: loans[0] ? String(loans[0].id) : '',
      linkedReId: realEstates[0] ? String(realEstates[0].id) : '',
      linkedAccountId: '',
      useLivingBudget: false,
      memo: '',
      note: '',
      isSpecial: false,
      isFixed: false,
      isExtra: false,
    });
    setIsTxModalOpen(true);
  };

  // 가계부 상단 배너 [남은 돈 투자·상환] 원클릭 모달 오픈 (중복 이월 자동 방지)
  const handleOpenSurplusInvestModal = () => {
    setEditingTx(null);
    setSmsText('');
    const remainAmt = Math.max(0, dailyBudgetInfo.remain);
    setTxForm({
      date: selectedDate || todayInfo.dateStr,
      type: '저축/투자',
      category: '저축/투자',
      amount: remainAmt > 0 ? remainAmt.toLocaleString('ko-KR') : '',
      owner: '공동',
      paymentMethod: '',
      fundingSource: '저축투자',
      fixedAccount: '',
      linkedLoanId: loans[0] ? String(loans[0].id) : '',
      linkedReId: realEstates[0] ? String(realEstates[0].id) : '',
      linkedAccountId: '',
      useLivingBudget: true,
      memo: '남은 생활비 투자·상환 전환',
      note: '생활비 잔액 투자 전환',
      isSpecial: false,
      isFixed: false,
      isExtra: false,
    });
    setIsTxModalOpen(true);
  };

  const openEditTxModal = (tx) => {
    setEditingTx(tx);
    setSmsText('');
    setTxForm({
      ...tx,
      paymentMethod: tx.paymentMethod || '',
      fundingSource: tx.fundingSource || (tx.isFixed ? '고정지출' : '생활비'),
      fixedAccount: tx.fixedAccount || '',
      linkedLoanId: tx.linkedLoanId || (loans[0] ? String(loans[0].id) : ''),
      linkedReId: tx.linkedReId || (realEstates[0] ? String(realEstates[0].id) : ''),
      linkedAccountId: tx.linkedAccountId || '',
      useLivingBudget: Boolean(tx.useLivingBudget),
      isFixed: Boolean(tx.isFixed),
      isExtra: Boolean(tx.isExtra),
      note: tx.note || '',
      amount: tx.amount ? Number(tx.amount).toLocaleString('ko-KR') : '',
    });
    setIsTxModalOpen(true);
  };

  const handleSaveTx = (e) => {
    e.preventDefault();
    const rawNum = Number(String(txForm.amount || '').replace(/,/g, ''));
    if (!rawNum || isNaN(rawNum)) {
      alert('금액을 올바르게 입력해 주세요.');
      return;
    }

    // 단건 신규 저장 시 다중 신호 중복 사전 감지 (오타·자모 유사도 + 카테고리·명의/결제수단 조합)
    if (!editingTx) {
      const dupResult = findStrongDuplicateTx(transactions, {
        date: txForm.date,
        amount: rawNum,
        type: txForm.type,
        category: txForm.category,
        owner: txForm.owner,
        paymentMethod: txForm.paymentMethod,
        memo: txForm.memo,
      });
      if (dupResult) {
        const duplicateTx = dupResult.tx;
        const dupMsg = [
          `이미 중복으로 보이는 내역이 있어요 (${dupResult.reason}). 그래도 새로 저장할까요?`,
          '',
          `• 기존 내역: ${duplicateTx.date} · ${duplicateTx.memo || duplicateTx.category} · ${Number(duplicateTx.amount || 0).toLocaleString()}원 (${duplicateTx.category} / ${duplicateTx.owner}${duplicateTx.paymentMethod ? ' · ' + duplicateTx.paymentMethod : ''})`,
          `• 입력 내역: ${txForm.date} · ${txForm.memo || txForm.category} · ${rawNum.toLocaleString()}원 (${txForm.category} / ${txForm.owner}${txForm.paymentMethod ? ' · ' + txForm.paymentMethod : ''})`,
        ].join('\n');
        if (!window.confirm(dupMsg)) return;
      }
    }

    // 대출 원금 상환 및 목적통장 출금 자동 연동
    let nextLoans = loans;
    let nextRealEstates = realEstates;
    let nextAccounts = accounts;
    let loanDeltaNotice = '';
    let accDeductNotice = '';
    const syncPayload = {};

    // 목적통장 출금 연동 (지출 입력/수정 시 선택 통장 잔액 자동 차감 · 수정 시 기존 차감분 원복 후 재계산)
    const accDeltaMap = {};
    if (
      editingTx?.type === '지출' &&
      editingTx.linkedAccountId &&
      editingTx.accountDeductApplied
    ) {
      const prevAccId = String(editingTx.linkedAccountId);
      accDeltaMap[prevAccId] = (accDeltaMap[prevAccId] || 0) + Number(editingTx.amount || 0);
    }
    const activeLinkedAccount =
      txForm.type === '지출' && txForm.linkedAccountId
        ? accounts.find((a) => String(a.id) === String(txForm.linkedAccountId))
        : null;
    if (activeLinkedAccount) {
      const curAccId = String(activeLinkedAccount.id);
      accDeltaMap[curAccId] = (accDeltaMap[curAccId] || 0) - rawNum;
    }
    if (Object.values(accDeltaMap).some((v) => v !== 0)) {
      nextAccounts = accounts.map((a) => {
        const delta = accDeltaMap[String(a.id)] || 0;
        return delta !== 0 ? { ...a, balance: Math.max(0, (a.balance || 0) + delta) } : a;
      });
      setAccounts(nextAccounts);
      syncPayload.accounts = nextAccounts;
      if (activeLinkedAccount) {
        const updatedAcc = nextAccounts.find(
          (a) => String(a.id) === String(activeLinkedAccount.id)
        );
        const accLabel = `${activeLinkedAccount.bank ? activeLinkedAccount.bank + ' ' : ''}${activeLinkedAccount.name}`.trim();
        accDeductNotice = `[${accLabel}] ${rawNum.toLocaleString()}원 출금 반영 완료!\n• 남은 통장 잔액: ${(updatedAcc?.balance ?? 0).toLocaleString()}원`;
      }
    }

    if (txForm.type === '대출상환' && txForm.linkedLoanId) {
      const targetLoan = loans.find(
        (l) => String(l.id) === String(txForm.linkedLoanId)
      );
      if (targetLoan) {
        const prevAmt =
          editingTx?.type === '대출상환' &&
          String(editingTx.linkedLoanId) === String(txForm.linkedLoanId)
            ? Number(editingTx.amount || 0)
            : 0;
        const delta = rawNum - prevAmt;
        const newLoanBalance = Math.max(0, targetLoan.amount - delta);
        const oldInterest = Math.round(
          (targetLoan.amount * (targetLoan.rate / 100)) / 12
        );
        const newInterest = Math.round(
          (newLoanBalance * (targetLoan.rate / 100)) / 12
        );
        const savedMonthlyInt = Math.max(0, oldInterest - newInterest);
        nextLoans = loans.map((l) =>
          String(l.id) === String(targetLoan.id)
            ? { ...l, amount: newLoanBalance }
            : l
        );
        setLoans(nextLoans);
        syncPayload.loans = nextLoans;

        let reLine = '';
        if (txForm.linkedReId) {
          const targetRe = realEstates.find(
            (r) => String(r.id) === String(txForm.linkedReId)
          );
          if (targetRe) {
            const newReAmount = Math.max(0, targetRe.amount + delta);
            nextRealEstates = realEstates.map((r) =>
              String(r.id) === String(targetRe.id)
                ? { ...r, amount: newReAmount }
                : r
            );
            setRealEstates(nextRealEstates);
            syncPayload.realEstates = nextRealEstates;
            reLine = `\n• ${targetRe.name}: ${newReAmount.toLocaleString()}원 (+${delta.toLocaleString()}원 증가)`;
          }
        }

        if (delta > 0) {
          loanDeltaNotice = `[${targetLoan.name}] ${delta.toLocaleString()}원 상환 반영 완료!\n• 남은 대출 잔액: ${newLoanBalance.toLocaleString()}원${reLine}\n• 매월 이자 절감: 약 ${savedMonthlyInt.toLocaleString()}원/월`;
        }
      }
    }

    const allowLivingTransfer =
      txForm.type === '저축/투자' || txForm.type === '대출상환';
    const linkedAccLabel = activeLinkedAccount
      ? `${activeLinkedAccount.bank ? activeLinkedAccount.bank + ' ' : ''}${activeLinkedAccount.name}`.trim()
      : '';
    const finalTxData =
      txForm.type === '대출상환'
        ? {
            ...txForm,
            owner: '공동',
            category: '대출상환',
            paymentMethod: '',
            linkedAccountId: '',
            linkedAccountName: '',
            accountDeductApplied: false,
            isFixed: false,
            isSpecial: false,
            useLivingBudget: Boolean(txForm.useLivingBudget),
            memo:
              txForm.memo ||
              (loans.find((l) => String(l.id) === String(txForm.linkedLoanId))?.name
                ? `${loans.find((l) => String(l.id) === String(txForm.linkedLoanId)).name} 원금 상환`
                : '대출 원금 상환'),
          }
        : {
            ...txForm,
            fundingSource: activeLinkedAccount
              ? '목적통장'
              : txForm.fundingSource || (txForm.isFixed ? '고정지출' : '생활비'),
            linkedAccountId: activeLinkedAccount ? String(activeLinkedAccount.id) : '',
            linkedAccountName: linkedAccLabel,
            accountDeductApplied: Boolean(activeLinkedAccount),
            useLivingBudget: allowLivingTransfer
              ? Boolean(txForm.useLivingBudget)
              : false,
          };

    let updated;
    if (editingTx) {
      updated = transactions.map((t) =>
        t.id === editingTx.id
          ? { ...finalTxData, id: editingTx.id, amount: rawNum }
          : t
      );
    } else {
      updated = [
        { ...finalTxData, id: Date.now(), amount: rawNum },
        ...transactions,
      ];
    }
    setTransactions(updated);
    syncToCloud({ ...syncPayload, transactions: updated });
    setIsTxModalOpen(false);
    if (loanDeltaNotice) alert(loanDeltaNotice);
    else if (accDeductNotice) alert(accDeductNotice);
  };

  const handleDeleteTx = (id) => {
    const target = transactions.find((t) => t.id === id);
    const label = target ? `[${target.memo || target.category} - ${Number(target.amount).toLocaleString()}원]` : '이 내역';
    if (!window.confirm(`${label}을(를) 정말 삭제하시겠습니까?`)) return;

    // 대출 상환 내역 삭제 시 대출 잔액 & 보증금 동시 원복 여부 확인
    const syncPayload = {};
    if (target?.type === '대출상환' && target.linkedLoanId) {
      const targetLoan = loans.find(
        (l) => String(l.id) === String(target.linkedLoanId)
      );
      if (
        targetLoan &&
        window.confirm(
          `[${targetLoan.name}] 잔액과 연동된 보증금도 ${Number(target.amount).toLocaleString()}원 원상복구할까요?`
        )
      ) {
        const restoredLoans = loans.map((l) =>
          String(l.id) === String(targetLoan.id)
            ? { ...l, amount: l.amount + Number(target.amount) }
            : l
        );
        setLoans(restoredLoans);
        syncPayload.loans = restoredLoans;

        if (target.linkedReId) {
          const restoredRe = realEstates.map((r) =>
            String(r.id) === String(target.linkedReId)
              ? { ...r, amount: Math.max(0, r.amount - Number(target.amount)) }
              : r
          );
          setRealEstates(restoredRe);
          syncPayload.realEstates = restoredRe;
        }
      }
    }

    // 목적통장 출금 내역 삭제 시 해당 통장 잔액 원복 여부 확인
    if (
      target?.type === '지출' &&
      target.linkedAccountId &&
      target.accountDeductApplied
    ) {
      const targetAcc = accounts.find(
        (a) => String(a.id) === String(target.linkedAccountId)
      );
      if (
        targetAcc &&
        window.confirm(
          `[${targetAcc.bank ? targetAcc.bank + ' ' : ''}${targetAcc.name}] 잔액도 ${Number(target.amount).toLocaleString()}원 원상복구할까요?`
        )
      ) {
        const restoredAccounts = accounts.map((a) =>
          String(a.id) === String(targetAcc.id)
            ? { ...a, balance: (a.balance || 0) + Number(target.amount) }
            : a
        );
        setAccounts(restoredAccounts);
        syncPayload.accounts = restoredAccounts;
      }
    }

    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    syncToCloud({ ...syncPayload, transactions: updated });
  };

  // 달력 '저축·투자' 내역 -> [자산] 탭 주식·ETF / 예적금 통장 선택·신규등록 원클릭 반영 모달 열기
  const handleJumpToAssetReflect = (tx) => {
    const memoStr = String(tx.memo || '');
    const isDepositTx = /적금|예금|청약|파킹|통장|비상금|cma/i.test(memoStr);
    const isStockTx =
      !isDepositTx &&
      /qqq|spy|s&p|나스닥|etf|주식|배당|하이닉스|삼성|테슬라|애플|금|골드|매수|투자/i.test(
        memoStr
      );
    if (isStockTx) {
      const matched = stocks.find((s) => {
        const sn = normalizeStockName(s.name);
        const tm = normalizeStockName(memoStr);
        if (/s&p|spy/.test(tm) && /s&p|spy/.test(sn)) return true;
        if (/나스닥|qqq/.test(tm) && /나스닥|qqq/.test(sn)) return true;
        return sn && tm && (tm.includes(sn) || sn.includes(tm));
      });
      setReflectModal({
        open: true,
        tx,
        mode: 'stock',
        primaryMode: 'stock',
        targetId: matched ? String(matched.id) : stocks[0] ? String(stocks[0].id) : '',
      });
    } else {
      const tm = normalizeStockName(memoStr);
      const matchedAcc =
        accounts.find((a) => {
          const an = normalizeStockName(`${a.bank} ${a.name}`);
          if (tm.includes('적금') && an.includes('적금') && a.owner === tx.owner) return true;
          return an && tm && (an.includes(tm) || tm.includes(an));
        }) ||
        accounts.find((a) => a.owner === tx.owner) ||
        accounts[0];
      setReflectModal({
        open: true,
        tx,
        mode: 'account',
        primaryMode: 'account',
        targetId: matchedAcc ? String(matchedAcc.id) : '',
      });
    }
  };

  const handleConfirmReflectExisting = () => {
    const { tx, mode, targetId } = reflectModal;
    if (!tx) return;
    if (mode === 'stock') {
      const matched = stocks.find((s) => String(s.id) === String(targetId));
      if (!matched) {
        alert('반영할 종목을 선택하거나 아래 [새 종목으로 바로 등록]을 눌러주세요.');
        return;
      }
      const curP = matched.currentPrice || matched.avgPrice || 1;
      const isUsd = isUsdStock(matched);
      const unitKrw = curP * getStockFxRate(matched, usdKrwRate);
      const estShares = isUsd
        ? Number(Math.max(0.01, tx.amount / unitKrw).toFixed(2))
        : Math.max(1, Math.floor(tx.amount / curP));
      setCalcStockId(matched.id);
      setAddPrice(
        isUsd ? formatDecimalCommaNumber(curP, 2) : formatCommaNumber(curP)
      );
      setAddShares(String(estShares));
      setPendingAssetTxId(tx.id);
      setReflectModal({ open: false, tx: null, mode: 'stock', targetId: '' });
      setActiveTab('home');
      setTimeout(() => {
        stockCalcRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    } else {
      const targetAcc = accounts.find((a) => String(a.id) === String(targetId));
      if (!targetAcc) {
        alert('반영할 통장을 선택하거나 아래 [새 적금·통장으로 바로 등록]을 눌러주세요.');
        return;
      }
      const nextAccs = accounts.map((a) =>
        a.id === targetAcc.id ? { ...a, balance: a.balance + tx.amount } : a
      );
      const nextTxs = transactions.map((t) =>
        t.id === tx.id ? { ...t, assetApplied: true } : t
      );
      setAccounts(nextAccs);
      setTransactions(nextTxs);
      syncToCloud({ accounts: nextAccs, transactions: nextTxs });
      setReflectModal({ open: false, tx: null, mode: 'account', targetId: '' });
      alert(
        `[${targetAcc.bank} ${targetAcc.name}] 잔액에 +${tx.amount.toLocaleString()}원이 반영되었습니다.\n(현재 잔액: ${(targetAcc.balance + tx.amount).toLocaleString()}원)`
      );
    }
  };

  const handleReflectCreateNew = () => {
    const { tx, mode } = reflectModal;
    if (!tx) return;
    setPendingAssetTxId(tx.id);
    setReflectModal({ open: false, tx: null, mode, targetId: '' });
    if (mode === 'stock') {
      const cleanName = String(tx.memo || '')
        .replace(/적립매수|정기매수|매수/g, '')
        .trim();
      setStockModal({
        open: true,
        item: {
          owner: tx.owner || '공동',
          name: cleanName || tx.memo || '',
          code: '',
          shares: '',
          avgPrice: '',
          currentPrice: '',
        },
      });
    } else {
      setAccountModal({
        open: true,
        item: {
          owner: tx.owner || '공동',
          bank: '',
          name: tx.memo || '적금 통장',
          balance: tx.amount || 0,
          rate: '',
        },
      });
    }
  };

  // --- 자산 항목 저장/삭제 핸들러 ---
  const saveAccount = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const isEditingExisting = Boolean(accountModal.item?.id);
    const item = {
      id: accountModal.item?.id || Date.now(),
      owner: form.get('owner'),
      bank: form.get('bank'),
      name: form.get('name'),
      balance: parseCommaNumber(form.get('balance')),
      rate: Number(form.get('rate') || 0),
    };
    const updated = isEditingExisting
      ? accounts.map((a) => (a.id === item.id ? item : a))
      : [...accounts, item];
    setAccounts(updated);
    const syncPayload = { accounts: updated };
    if (pendingAssetTxId && !isEditingExisting) {
      const nextTxs = transactions.map((t) =>
        t.id === pendingAssetTxId ? { ...t, assetApplied: true } : t
      );
      setTransactions(nextTxs);
      syncPayload.transactions = nextTxs;
      setPendingAssetTxId(null);
    }
    syncToCloud(syncPayload);
    setAccountModal({ open: false, item: null });
  };

  const deleteAccount = (id) => {
    const target = accounts.find((a) => a.id === id);
    const label = target ? `[${target.bank} - ${target.name}]` : '이 통장 계좌';
    if (!window.confirm(`${label} 항목을 정말 삭제하시겠습니까?`)) return;
    const updated = accounts.filter((a) => a.id !== id);
    setAccounts(updated);
    syncToCloud({ accounts: updated });
  };

  const saveLoan = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const item = {
      id: loanModal.item?.id || Date.now(),
      owner: form.get('owner'),
      name: form.get('name'),
      amount: parseCommaNumber(form.get('amount')),
      rate: Number(form.get('rate') || 0),
    };
    const updated = loanModal.item
      ? loans.map((l) => (l.id === item.id ? item : l))
      : [...loans, item];
    setLoans(updated);
    syncToCloud({ loans: updated });
    setLoanModal({ open: false, item: null });
  };

  const deleteLoan = (id) => {
    const target = loans.find((l) => l.id === id);
    const label = target ? `[${target.name} - ${Number(target.amount).toLocaleString()}원]` : '이 대출';
    if (!window.confirm(`${label} 항목을 정말 삭제하시겠습니까?`)) return;
    const updated = loans.filter((l) => l.id !== id);
    setLoans(updated);
    syncToCloud({ loans: updated });
  };

  const saveRealEstate = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const item = {
      id: reModal.item?.id || Date.now(),
      owner: form.get('owner'),
      name: form.get('name'),
      amount: parseCommaNumber(form.get('amount')),
    };
    const updated = reModal.item
      ? realEstates.map((r) => (r.id === item.id ? item : r))
      : [...realEstates, item];
    setRealEstates(updated);
    syncToCloud({ realEstates: updated });
    setReModal({ open: false, item: null });
  };

  const deleteRealEstate = (id) => {
    const target = realEstates.find((r) => r.id === id);
    const label = target ? `[${target.name}]` : '이 부동산/보증금';
    if (!window.confirm(`${label} 항목을 정말 삭제하시겠습니까?`)) return;
    const updated = realEstates.filter((r) => r.id !== id);
    setRealEstates(updated);
    syncToCloud({ realEstates: updated });
  };

  const saveStock = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const nameStr = String(form.get('name') || '').trim();
    const inputCode = String(form.get('code') || '').trim();
    const currency = stockModalCurrency === 'USD' ? 'USD' : 'KRW';
    const normName = normalizeStockName(nameStr);
    const nameChanged =
      stockModal.item &&
      normalizeStockName(stockModal.item.name) !== normName;
    const codeUnchangedFromOld =
      stockModal.item && inputCode === String(stockModal.item.code || '');

    const autoCode =
      (currency === 'KRW' ? KNOWN_STOCK_CODES[normName] : '') ||
      (!nameChanged || !codeUnchangedFromOld ? inputCode.toUpperCase() : '') ||
      '-';

    const isEditingExisting = Boolean(stockModal.item?.id);
    const parsedShares = parseDecimalNumber(form.get('shares'));
    const parsedAvg =
      currency === 'USD'
        ? parseDecimalNumber(form.get('avgPrice'))
        : parseCommaNumber(form.get('avgPrice'));
    const parsedCurrent =
      currency === 'USD'
        ? parseDecimalNumber(form.get('currentPrice'))
        : parseCommaNumber(form.get('currentPrice'));

    const item = {
      id: stockModal.item?.id || Date.now(),
      owner: form.get('owner'),
      name: nameStr,
      code: autoCode,
      currency,
      reutersCode:
        !nameChanged && codeUnchangedFromOld ? stockModal.item?.reutersCode || '' : '',
      prevMonthPrice:
        !nameChanged && codeUnchangedFromOld ? stockModal.item?.prevMonthPrice || null : null,
      shares: parsedShares,
      avgPrice: parsedAvg,
      currentPrice: parsedCurrent || parsedAvg,
    };
    const updated = isEditingExisting
      ? stocks.map((s) => (s.id === item.id ? item : s))
      : [...stocks, item];
    setStocks(updated);
    const syncPayload = { stocks: updated };
    if (pendingAssetTxId && !isEditingExisting) {
      const nextTxs = transactions.map((t) =>
        t.id === pendingAssetTxId ? { ...t, assetApplied: true } : t
      );
      setTransactions(nextTxs);
      syncPayload.transactions = nextTxs;
      setPendingAssetTxId(null);
    }
    syncToCloud(syncPayload);
    setStockModal({ open: false, item: null });
    setTimeout(() => syncRealTimeStockPrices(true, updated), 100);
  };

  const deleteStock = (id) => {
    const target = stocks.find((s) => s.id === id);
    const label = target ? `[${target.name}]` : '이 주식 종목';
    if (!window.confirm(`${label} 종목을 정말 삭제하시겠습니까?`)) return;
    const updated = stocks.filter((s) => s.id !== id);
    setStocks(updated);
    syncToCloud({ stocks: updated });
  };

  // 평단가 계산기 대상 종목 및 포트폴리오 실제 반영 핸들러
  const targetCalcStock =
    stocks.find((s) => s.id === Number(calcStockId)) || stocks[0];
  const isCalcStockUsd = isUsdStock(targetCalcStock);
  const parsedAddShares = parseDecimalNumber(addShares);
  const parsedAddPrice = isCalcStockUsd
    ? parseDecimalNumber(addPrice)
    : parseCommaNumber(addPrice);
  const newTotalShares = targetCalcStock
    ? Number((Number(targetCalcStock.shares || 0) + parsedAddShares).toFixed(4))
    : 0;
  const rawNewAvgPrice =
    targetCalcStock && newTotalShares > 0
      ? (Number(targetCalcStock.shares || 0) * Number(targetCalcStock.avgPrice || 0) +
          parsedAddShares * parsedAddPrice) /
        newTotalShares
      : 0;
  const newAvgPrice = isCalcStockUsd
    ? Number(rawNewAvgPrice.toFixed(2))
    : Math.round(rawNewAvgPrice);

  const handleApplyAddBuyToPortfolio = () => {
    if (!targetCalcStock) return;
    if (parsedAddShares <= 0 || parsedAddPrice <= 0) {
      alert('추가 매수 수량과 매수 단가를 정확히 입력해 주세요.');
      return;
    }
    const updated = stocks.map((s) =>
      s.id === targetCalcStock.id
        ? {
            ...s,
            shares: newTotalShares,
            avgPrice: newAvgPrice,
          }
        : s
    );
    setStocks(updated);
    if (pendingAssetTxId) {
      const nextTxs = transactions.map((t) =>
        t.id === pendingAssetTxId ? { ...t, assetApplied: true } : t
      );
      setTransactions(nextTxs);
      syncToCloud({ stocks: updated, transactions: nextTxs });
      setPendingAssetTxId(null);
    } else {
      syncToCloud({ stocks: updated });
    }
    alert(
      `[${targetCalcStock.name}] 추가 매수(${parsedAddShares.toLocaleString()}주 · ${formatStockUnitPrice(parsedAddPrice, targetCalcStock)})가 포트폴리오에 반영되었습니다!\n• 변경 후 보유수량: ${newTotalShares.toLocaleString()}주\n• 변경 후 평단가: ${formatStockUnitPrice(newAvgPrice, targetCalcStock)}`
    );
  };

  return (
    <div
      className={`min-h-screen pb-28 transition-colors duration-200 ${
        darkMode
          ? 'app-dark bg-[#0B1120] text-slate-100'
          : 'bg-[#F2F4F6] text-[#191F28]'
      }`}
    >
      {darkMode && (
        <style>{`
          .app-dark header {
            background-color: rgba(21, 30, 46, 0.92) !important;
            border-color: rgba(51, 65, 85, 0.75) !important;
          }
          .app-dark nav > div {
            background-color: rgba(21, 30, 46, 0.94) !important;
            border-color: rgba(51, 65, 85, 0.8) !important;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45) !important;
          }
          .app-dark .bg-white,
          .app-dark .bg-white\\/95,
          .app-dark .bg-white\\/92,
          .app-dark .bg-white\\/90,
          .app-dark .bg-white\\/85 {
            background-color: #151E2E !important;
          }
          .app-dark .bg-\\[\\#F2F4F6\\] .bg-white,
          .app-dark .bg-slate-100 .bg-white {
            background-color: #273549 !important;
          }
          .app-dark .bg-\\[\\#F2F4F6\\],
          .app-dark .bg-\\[\\#F8FAFC\\],
          .app-dark .bg-\\[\\#f8fbfa\\],
          .app-dark .bg-slate-50,
          .app-dark .bg-slate-100,
          .app-dark .bg-gray-50,
          .app-dark .bg-gray-100 {
            background-color: #1E293B !important;
          }
          .app-dark .hover\\:bg-slate-50:hover,
          .app-dark .hover\\:bg-slate-100:hover,
          .app-dark .hover\\:bg-slate-200\\/70:hover,
          .app-dark .hover\\:bg-gray-50:hover {
            background-color: #273549 !important;
          }
          .app-dark .bg-slate-200,
          .app-dark .bg-slate-200\\/70 {
            background-color: #334155 !important;
          }
          .app-dark .border-slate-100,
          .app-dark .border-slate-200,
          .app-dark .border-slate-200\\/60,
          .app-dark .border-slate-200\\/70,
          .app-dark .border-slate-200\\/80,
          .app-dark .border-gray-100,
          .app-dark .border-gray-200 {
            border-color: #263348 !important;
          }
          .app-dark .divide-slate-100 > :not([hidden]) ~ :not([hidden]),
          .app-dark .divide-gray-100 > :not([hidden]) ~ :not([hidden]) {
            border-color: #263348 !important;
          }
          .app-dark .text-\\[\\#191F28\\],
          .app-dark .text-slate-900,
          .app-dark .text-gray-900 {
            color: #F1F5F9 !important;
          }
          .app-dark .text-slate-800,
          .app-dark .text-gray-800 {
            color: #E2E8F0 !important;
          }
          .app-dark .text-slate-700,
          .app-dark .text-gray-700 {
            color: #CBD5E1 !important;
          }
          .app-dark .text-slate-600,
          .app-dark .text-gray-600 {
            color: #94A3B8 !important;
          }
          .app-dark .text-slate-500,
          .app-dark .text-gray-500 {
            color: #94A3B8 !important;
          }
          .app-dark .text-slate-400,
          .app-dark .text-gray-400 {
            color: #64748B !important;
          }
          .app-dark .bg-\\[\\#191F28\\],
          .app-dark .bg-slate-900 {
            background-color: #253349 !important;
            border-color: #334155 !important;
          }
          .app-dark .bg-emerald-50,
          .app-dark .bg-emerald-50\\/70,
          .app-dark .bg-emerald-50\\/50 {
            background-color: rgba(16, 185, 129, 0.14) !important;
          }
          .app-dark .bg-rose-50,
          .app-dark .bg-rose-50\\/70,
          .app-dark .bg-red-50 {
            background-color: rgba(244, 63, 94, 0.14) !important;
          }
          .app-dark .bg-blue-50,
          .app-dark .bg-blue-50\\/70,
          .app-dark .bg-sky-50 {
            background-color: rgba(59, 130, 246, 0.15) !important;
          }
          .app-dark .bg-amber-50,
          .app-dark .bg-amber-50\\/70,
          .app-dark .bg-yellow-50 {
            background-color: rgba(245, 158, 11, 0.15) !important;
          }
          .app-dark .bg-purple-50,
          .app-dark .bg-purple-50\\/70,
          .app-dark .bg-indigo-50,
          .app-dark .bg-indigo-50\\/70 {
            background-color: rgba(139, 92, 246, 0.16) !important;
          }
          .app-dark .border-emerald-100,
          .app-dark .border-emerald-200,
          .app-dark .border-emerald-200\\/70 {
            border-color: rgba(16, 185, 129, 0.35) !important;
          }
          .app-dark .border-rose-100,
          .app-dark .border-rose-200,
          .app-dark .border-red-100,
          .app-dark .border-red-200 {
            border-color: rgba(244, 63, 94, 0.35) !important;
          }
          .app-dark .border-blue-100,
          .app-dark .border-blue-200 {
            border-color: rgba(59, 130, 246, 0.35) !important;
          }
          .app-dark .border-amber-100,
          .app-dark .border-amber-200 {
            border-color: rgba(245, 158, 11, 0.35) !important;
          }
          .app-dark .border-purple-200,
          .app-dark .border-purple-200\\/70,
          .app-dark .border-indigo-200 {
            border-color: rgba(139, 92, 246, 0.35) !important;
          }
          .app-dark .text-emerald-700,
          .app-dark .text-emerald-800 {
            color: #34D399 !important;
          }
          .app-dark .text-rose-600,
          .app-dark .text-rose-700,
          .app-dark .text-red-600,
          .app-dark .text-red-700 {
            color: #FB7185 !important;
          }
          .app-dark .text-blue-700,
          .app-dark .text-blue-800 {
            color: #60A5FA !important;
          }
          .app-dark .text-amber-700,
          .app-dark .text-amber-800 {
            color: #FBBF24 !important;
          }
          .app-dark .text-purple-700,
          .app-dark .text-purple-800,
          .app-dark .text-indigo-700 {
            color: #C084FC !important;
          }
          .app-dark input,
          .app-dark select,
          .app-dark textarea {
            background-color: #0F172A !important;
            color: #F1F5F9 !important;
            border-color: #334155 !important;
          }
          .app-dark input::placeholder,
          .app-dark textarea::placeholder {
            color: #64748B !important;
          }
          .app-dark option {
            background-color: #0F172A;
            color: #F1F5F9;
          }
        `}</style>
      )}
      {/* 1. 상단 공통 헤더 & 부부 명의 필터 (신형 미니멀 핀테크 스타일) */}
      <header className="bg-white/85 backdrop-blur-xl border-b border-slate-200/60 sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 pt-3.5 pb-3 flex flex-col gap-3">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-2xl bg-[#191F28] text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                <Home size={15} className="text-emerald-400" />
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="text-[15px] font-black text-[#191F28] tracking-tight leading-tight">
                  우리 집 가계부
                </h1>
                <span className="text-[10px] font-semibold text-slate-400 leading-tight">
                  부부 공동 자산 · 소비 관리
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={darkMode ? '라이트모드로 전환' : '다크모드로 전환'}
                title={darkMode ? '라이트모드' : '다크모드'}
                className="w-7 h-7 rounded-full bg-[#F2F4F6] text-slate-600 flex items-center justify-center hover:bg-slate-200/70 transition"
              >
                {darkMode ? (
                  <Sun size={14} className="text-amber-400" />
                ) : (
                  <Moon size={14} />
                )}
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className="text-[11px] px-2.5 py-1 bg-[#F2F4F6] text-slate-600 font-bold rounded-full flex items-center gap-1.5 hover:bg-slate-200/70 transition"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {syncStatus}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 bg-[#F2F4F6] p-1 rounded-2xl text-xs font-bold">
            {['전체', '남편', '아내', '공동'].map((owner) => (
              <button
                key={owner}
                onClick={() => setOwnerFilter(owner)}
                className={`py-1.5 rounded-xl transition-all ${
                  ownerFilter === owner
                    ? 'bg-white text-[#191F28] shadow-[0_1px_4px_rgba(0,0,0,0.06)] font-extrabold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {owner}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* 메인 컨테이너 */}
      <main className="max-w-lg mx-auto p-4 flex flex-col gap-4">
        {/* ==================== 2. 가계부(캘린더) 탭 ==================== */}
        {activeTab === 'calendar' && (
          <div className="flex flex-col gap-4">
            {/* 순수 변동 생활비 남은 예산 & 전월 이월(Rollover) & 남은 돈 투자·상환 전환 배너 */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-2.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 block">
                    {dailyBudgetInfo.isOwnerFiltered
                      ? `${currentMonth}월 ${ownerFilter} 생활비 (${dailyBudgetInfo.periodLabel}) · 합산 예산 기준`
                      : `${currentMonth}월 순수 생활비 (${dailyBudgetInfo.periodLabel})`}
                    {!dailyBudgetInfo.isOwnerFiltered &&
                      (dailyBudgetInfo.prevMonthRollover !== 0
                        ? ` · 전월 이월 ${dailyBudgetInfo.prevMonthRollover >= 0 ? '+' : ''}${Math.round(dailyBudgetInfo.prevMonthRollover / 10000).toLocaleString()}만 반영`
                        : ' · 고정비 제외')}
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-[22px] font-black text-[#191F28] tracking-tight">
                      {dailyBudgetInfo.displaySpent.toLocaleString()}원
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {dailyBudgetInfo.displayCount}건
                      {dailyBudgetInfo.isOwnerFiltered
                        ? ` · 예산의 ${dailyBudgetInfo.ownerSharePct}%`
                        : ''}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {dailyBudgetInfo.remain > 0 && (
                    <button
                      type="button"
                      onClick={handleOpenSurplusInvestModal}
                      className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#191F28] text-emerald-300 hover:bg-slate-800 transition"
                    >
                      남은 돈 투자·상환
                    </button>
                  )}
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                      dailyBudgetInfo.remain >= 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {dailyBudgetInfo.usedPct}%
                  </span>
                </div>
              </div>

              <div className="w-full h-2 bg-[#F2F4F6] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    dailyBudgetInfo.remain >= 0
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${dailyBudgetInfo.usedPct}%` }}
                />
              </div>

              <div className="flex flex-col gap-0.5 text-xs">
                <span className="font-bold text-slate-700">
                  {dailyBudgetInfo.isOwnerFiltered ? '합산 가용 생활비 ' : '가용 생활비 '}
                  {dailyBudgetInfo.effectiveBudget.toLocaleString()}원 중{' '}
                  <b
                    className={
                      dailyBudgetInfo.remain >= 0
                        ? 'text-emerald-600'
                        : 'text-rose-500'
                    }
                  >
                    {Math.abs(dailyBudgetInfo.remain).toLocaleString()}원{' '}
                    {dailyBudgetInfo.remain >= 0 ? '남았어요' : '초과했어요'}
                  </b>
                </span>
                {dailyBudgetInfo.isOwnerFiltered && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    부부 합산 사용 {dailyBudgetInfo.spent.toLocaleString()}원 ({dailyBudgetInfo.count}건)
                  </span>
                )}
                {dailyBudgetInfo.prevMonthRollover !== 0 && (
                  <span className="text-[11px] font-semibold text-slate-400">
                    기본 목표 {dailyBudgetInfo.baseBudget.toLocaleString()}원{' '}
                    {dailyBudgetInfo.prevMonthRollover >= 0 ? '+' : '−'} 전월 이월{' '}
                    {Math.abs(dailyBudgetInfo.prevMonthRollover).toLocaleString()}원
                  </span>
                )}
              </div>

              {dailyBudgetInfo.transferredToInvest > 0 && (
                <span className="text-[11px] font-bold text-teal-600 -mt-1">
                  남은 생활비 중 {dailyBudgetInfo.transferredToInvest.toLocaleString()}원 투자·상환 전환 완료 (중복 이월 제외됨)
                </span>
              )}

              {!dailyBudgetInfo.isPastMonth && dailyBudgetInfo.remainDays > 0 && (
                <span className="text-[11px] font-semibold text-slate-400 -mt-1">
                  {dailyBudgetInfo.remain > 0
                    ? `남은 ${dailyBudgetInfo.remainDays}일, 하루 ${dailyBudgetInfo.dailyAllowance.toLocaleString()}원씩 쓰면 딱 맞아요`
                    : `남은 ${dailyBudgetInfo.remainDays}일 동안 변동 지출을 조절해 보세요`}
                </span>
              )}

              {/* 별도 관리 항목 1줄 요약 (생활비 예산과 섞이지 않음) */}
              {(expenseStructure.fixedTotal > 0 ||
                expenseStructure.purposeTotal > 0 ||
                expenseStructure.savingsTotal > 0) && (
                <div className="pt-2 mt-0.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-400 flex-wrap gap-1.5">
                  <span>별도 분리 집계:</span>
                  <div className="flex items-center gap-2.5">
                    <span>고정 {Math.round(expenseStructure.fixedTotal / 10000).toLocaleString()}만</span>
                    <span>목적통장 {Math.round(expenseStructure.purposeTotal / 10000).toLocaleString()}만</span>
                    <span className="text-emerald-600">저축·투자 {Math.round(expenseStructure.savingsTotal / 10000).toLocaleString()}만</span>
                  </div>
                </div>
              )}
            </div>

            {/* 🔍 스마트 내역 검색 & 원터치 필터 바 (평소엔 접힘 · 돋보기 클릭 시 펼침) */}
            {(isSearchOpen || isSearching) && (
            <div className="bg-white rounded-3xl p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-3">
              <div className="relative flex items-center">
                <Search
                  size={16}
                  className="absolute left-3.5 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="쿠팡, 병원, 택시, 메모 등 내역 검색..."
                  className="w-full pl-9 pr-20 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery || searchQuickTag) {
                      setSearchQuery('');
                      setSearchQuickTag('');
                    } else {
                      setIsSearchOpen(false);
                    }
                  }}
                  className="absolute right-2.5 text-[11px] bg-slate-200/80 hover:bg-slate-300 text-slate-600 font-bold px-2 py-1 rounded-xl flex items-center gap-0.5 transition"
                >
                  <X size={12} /> {searchQuery || searchQuickTag ? '초기화' : '닫기'}
                </button>
              </div>

              {/* 원터치 추천 태그 칩 */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {QUICK_FILTER_TAGS.map((tag) => {
                  const active = searchQuickTag === tag.id;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() =>
                        setSearchQuickTag(active ? '' : tag.id)
                      }
                      className={`shrink-0 text-[11px] px-2.5 py-1.5 rounded-full font-extrabold border transition-all ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                      }`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>

              {/* 검색 또는 태그 활성화 시: 범위/정렬 스위치 + 미니 통계 요약 카드 + 검색 결과 리스트 */}
              {isSearching && (
                <div className="pt-2 border-t border-slate-100 flex flex-col gap-3">
                  {/* 검색 범위 (이번 달 vs 전체 기간) & 정렬 기준 (최신순 vs 금액 높은 순) */}
                  <div className="flex justify-between items-center gap-2 flex-wrap">
                    <div className="inline-flex bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setSearchScope('month')}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          searchScope === 'month'
                            ? 'bg-white text-slate-900 shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {currentMonth}월 내역만
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchScope('all')}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          searchScope === 'all'
                            ? 'bg-white text-slate-900 shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        전체 기간
                      </button>
                    </div>

                    <div className="inline-flex bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setSearchSort('latest')}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          searchSort === 'latest'
                            ? 'bg-white text-slate-900 shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        최신순
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchSort('amount')}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          searchSort === 'amount'
                            ? 'bg-white text-slate-900 shadow-sm font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        금액 높은 순
                      </button>
                    </div>
                  </div>

                  {/* 검색 결과 상단 미니 통계 요약 배너 */}
                  <div className="bg-gradient-to-r from-emerald-50/90 to-teal-50/70 border border-emerald-200/70 rounded-2xl p-3.5 flex justify-between items-center">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-extrabold text-emerald-800">
                        검색 결과 총 {searchSummary.count}건
                        {searchScope === 'month' ? ` (${currentMonth}월)` : ' (전체 기간)'}
                      </span>
                      <span className="text-[11px] text-emerald-700/80 font-semibold">
                        {searchSummary.expCount > 0
                          ? `건당 평균 지출 ${searchSummary.avgExp.toLocaleString()}원`
                          : '일치하는 지출 내역이 없어요'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        합계 금액
                      </span>
                      <span className="text-base font-black text-red-500">
                        {searchSummary.totalExp > 0
                          ? `-${searchSummary.totalExp.toLocaleString()}원`
                          : searchSummary.totalInc > 0
                          ? `+${searchSummary.totalInc.toLocaleString()}원`
                          : '0원'}
                      </span>
                    </div>
                  </div>

                  {/* 검색된 내역 리스트 (그림 없이 깔끔하고 세련된 텍스트 UI) */}
                  <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-0.5">
                    {filteredSearchTxs.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-400 font-medium">
                        조건에 맞는 내역을 찾지 못했어요 🔍
                      </div>
                    ) : (
                      filteredSearchTxs.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => {
                            const [y, m] = t.date.split('-').map(Number);
                            if (y && m) {
                              setCurrentYear(y);
                              setCurrentMonth(m);
                            }
                            setSelectedDate(t.date);
                          }}
                          className="flex justify-between items-center p-3.5 bg-slate-50/80 hover:bg-slate-100/80 rounded-2xl border border-slate-100 cursor-pointer transition"
                        >
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                {t.owner}
                              </span>
                              <span className="text-xs font-extrabold text-slate-900 truncate">
                                {t.memo || t.category}
                              </span>
                              {t.isSpecial && (
                                <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                  용돈/특별
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-medium truncate">
                              {formatFriendlyDate(t.date, true)} · {t.category}
                              {t.note ? ` · ${t.note}` : ''}
                            </span>
                          </div>
                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span
                              className={`text-sm font-black ${
                                t.type === '수입' ? 'text-emerald-600' : 'text-red-500'
                              }`}
                            >
                              {t.type === '수입' ? '+' : '-'}
                              {t.amount.toLocaleString()}원
                            </span>
                            <button
                              onClick={() => openEditTxModal(t)}
                              className="text-gray-400 hover:text-emerald-700 p-1"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteTx(t.id)}
                              className="text-gray-400 hover:text-red-500 p-1"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            )}

            {/* 상단 타이틀 및 월 이동 바 */}
            <div className="bg-white rounded-3xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-3">
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 block">
                    이번 달 소비 흐름
                  </span>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-xl font-black text-slate-900">가계부 달력</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentYear(todayInfo.year);
                        setCurrentMonth(todayInfo.month);
                        setSelectedDate(todayInfo.dateStr);
                      }}
                      className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold hover:bg-slate-200 transition"
                    >
                      오늘
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSearchOpen((prev) => !prev)}
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 transition ${
                        isSearchOpen || isSearching
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Search size={11} /> 검색
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full text-xs font-extrabold text-slate-700">
                  <button
                    onClick={handlePrevMonth}
                    className="hover:text-emerald-600 transition"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span>
                    {currentYear}년 {currentMonth}월
                  </span>
                  <button
                    onClick={handleNextMonth}
                    className="hover:text-emerald-600 transition"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* 요일 헤더 (월~일) */}
              <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 pt-2 border-t border-slate-100">
                {['월', '화', '수', '목', '금', '토', '일'].map((d, idx) => (
                  <div
                    key={d}
                    className={
                      idx === 5
                        ? 'text-blue-500'
                        : idx === 6
                        ? 'text-red-500'
                        : ''
                    }
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* 날짜 그리드 */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-16" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const dateStr = `${currentYear}-${String(
                    currentMonth
                  ).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = selectedDate === dateStr;
                  const isToday = todayInfo.dateStr === dateStr;
                  const holidayName = HOLIDAYS[dateStr];
                  const dayOfWeek = (firstDayOfWeek + i) % 7;
                  const isSundayOrHoliday =
                    dayOfWeek === 6 || Boolean(holidayName);

                  const dayTxs = monthlyTxs.filter((t) => t.date === dateStr);
                  const dayInc = dayTxs
                    .filter((t) => t.type === '수입')
                    .reduce((a, b) => a + b.amount, 0);
                  const dayExp = dayTxs
                    .filter(isRealExpenseTx)
                    .reduce((a, b) => a + b.amount, 0);
                  const hasRecord = dayInc > 0 || dayExp > 0;

                  return (
                    <div
                      key={day}
                      onClick={() => setSelectedDate(dateStr)}
                      className={`h-16 p-1 rounded-2xl flex flex-col justify-between items-center cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 shadow-sm'
                          : hasRecord
                          ? 'bg-slate-50/80 border-transparent hover:bg-slate-100/70'
                          : 'bg-white border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <span
                          className={`text-xs font-extrabold w-6 h-6 flex items-center justify-center rounded-full ${
                            isSelected
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : isToday
                              ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-400'
                              : isSundayOrHoliday
                              ? 'text-red-500'
                              : dayOfWeek === 5
                              ? 'text-blue-500'
                              : 'text-slate-700'
                          }`}
                        >
                          {day}
                        </span>
                      </div>
                      <div className="w-full flex flex-col items-center leading-tight">
                        {dayInc > 0 && (
                          <span className="text-[9px] tracking-tighter font-extrabold text-emerald-600 truncate max-w-full">
                            +{dayInc.toLocaleString()}
                          </span>
                        )}
                        {dayExp > 0 && (
                          <span className="text-[9px] tracking-tighter font-extrabold text-red-500 truncate max-w-full">
                            -{dayExp.toLocaleString()}
                          </span>
                        )}
                        {!hasRecord && holidayName && (
                          <span className="text-[8px] text-red-400 font-bold truncate max-w-full">
                            {holidayName}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 달력 바로 아래 2x2 요약 카드 (21일 ~ 다음 달 20일 주기 통일 · 수입/소비 클릭 시 전체 리스트) */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setCycleListModal({
                    open: true,
                    kind: 'income',
                    sort: 'latest',
                    methodFilter: '전체',
                  })
                }
                className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50/30 active:scale-[0.99] transition text-left"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-gray-400 font-bold truncate">
                    수입 ({paydayCycleInfo.label})
                  </span>
                  <ChevronRight size={13} className="text-slate-300 shrink-0" />
                </div>
                <span className="text-base font-black text-emerald-600 block mt-0.5">
                  +{totalMonthIncome.toLocaleString()}원
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setCycleListModal({
                    open: true,
                    kind: 'expense',
                    sort: 'latest',
                    methodFilter: '전체',
                  })
                }
                className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100 hover:border-rose-200 hover:bg-rose-50/30 active:scale-[0.99] transition text-left"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-gray-400 font-bold truncate">
                    소비 지출 ({paydayCycleInfo.label})
                  </span>
                  <ChevronRight size={13} className="text-slate-300 shrink-0" />
                </div>
                <span className="text-base font-black text-red-500 block mt-0.5">
                  -{totalMonthExpense.toLocaleString()}원
                </span>
              </button>
              <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold block">
                  하루 평균 소비
                </span>
                <span className="text-base font-black text-gray-800">
                  {avgDailyExpense.toLocaleString()}원
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold block">
                  가장 많이 쓴 날 ({maxExpenseDayInfo.maxDate})
                </span>
                <span className="text-base font-black text-gray-800">
                  {maxExpenseDayInfo.maxAmt.toLocaleString()}원
                </span>
              </div>
            </div>

            {/* ★ [신규] 이번 달 고정 수입·지출 아코디언 (3색 요약 + 그룹별 분리 표시) */}
            {(() => {
              const routineIncome = monthRoutineTxs.filter((t) => t.type === '수입');
              const routineFixedExp = monthRoutineTxs.filter(
                (t) =>
                  t.type === '지출' &&
                  !(t.fundingSource === '목적통장' && Boolean(t.isRoutineEntry))
              );
              const routinePurpose = monthRoutineTxs.filter(
                (t) =>
                  t.type === '지출' &&
                  t.fundingSource === '목적통장' &&
                  Boolean(t.isRoutineEntry)
              );
              const routineSavings = monthRoutineTxs.filter(
                (t) => t.type === '저축/투자'
              );
              const incSum = routineIncome.reduce((a, b) => a + b.amount, 0);
              const fixedSum = routineFixedExp.reduce((a, b) => a + b.amount, 0);
              const purposeSum = routinePurpose.reduce((a, b) => a + b.amount, 0);
              const savingsSum = routineSavings.reduce((a, b) => a + b.amount, 0);

              const routineSections = [
                {
                  key: 'fixed',
                  title: '고정 소비',
                  items: routineFixedExp,
                  sum: fixedSum,
                  badgeClass: 'bg-rose-50 text-rose-600',
                  amtClass: 'text-rose-600',
                  sign: '-',
                },
                {
                  key: 'purpose',
                  title: '목적적립 (통장 이동)',
                  items: routinePurpose,
                  sum: purposeSum,
                  badgeClass: 'bg-amber-50 text-amber-700',
                  amtClass: 'text-amber-700',
                  sign: '',
                },
                {
                  key: 'savings',
                  title: '저축 · 투자',
                  items: routineSavings,
                  sum: savingsSum,
                  badgeClass: 'bg-teal-50 text-teal-700',
                  amtClass: 'text-teal-700',
                  sign: '',
                },
                {
                  key: 'income',
                  title: '고정 수입 (월급)',
                  items: routineIncome,
                  sum: incSum,
                  badgeClass: 'bg-emerald-50 text-emerald-700',
                  amtClass: 'text-emerald-600',
                  sign: '+',
                },
              ].filter((sec) => sec.items.length > 0);

              return (
                <div className="bg-white rounded-[26px] p-4 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsFixedAccordionOpen(!isFixedAccordionOpen)}
                    className="w-full flex justify-between items-center text-left gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-[#F2F4F6] text-[#191F28] flex items-center justify-center shrink-0">
                        <Landmark size={14} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-black text-[#191F28]">
                            {currentMonth}월 고정 수입 · 지출 · 적립
                          </span>
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#F2F4F6] text-slate-600">
                            {monthRoutineTxs.length}건
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold block truncate">
                          {monthRoutineTxs.length > 0
                            ? incSum > 0
                              ? `고정 월급 +${Math.round(incSum / 10000).toLocaleString()}만원 · 눌러서 상세 보기`
                              : '고정 소비 · 목적적립 · 저축 내역 보기'
                            : '아직 반영된 고정 내역 없음 · 눌러서 일괄 반영'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-500 px-2.5 py-1 rounded-xl bg-[#F2F4F6] shrink-0">
                      {isFixedAccordionOpen ? '접기 ▲' : '펼치기 ▼'}
                    </span>
                  </button>

                  {/* 접혀 있을 때도 한눈에 보이는 3색 요약 카드 (고정 소비 / 목적적립 / 저축·투자) */}
                  {monthRoutineTxs.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="bg-rose-50/70 border border-rose-100/80 rounded-2xl px-2.5 py-2">
                        <span className="text-[10px] font-bold text-rose-500 block">
                          고정 소비 ({routineFixedExp.length})
                        </span>
                        <span className="text-xs font-black text-rose-600 block mt-0.5">
                          {fixedSum.toLocaleString()}원
                        </span>
                      </div>
                      <div className="bg-amber-50/70 border border-amber-100/80 rounded-2xl px-2.5 py-2">
                        <span className="text-[10px] font-bold text-amber-600 block">
                          목적적립 ({routinePurpose.length})
                        </span>
                        <span className="text-xs font-black text-amber-700 block mt-0.5">
                          {purposeSum.toLocaleString()}원
                        </span>
                      </div>
                      <div className="bg-teal-50/70 border border-teal-100/80 rounded-2xl px-2.5 py-2">
                        <span className="text-[10px] font-bold text-teal-600 block">
                          저축·투자 ({routineSavings.length})
                        </span>
                        <span className="text-xs font-black text-teal-700 block mt-0.5">
                          {savingsSum.toLocaleString()}원
                        </span>
                      </div>
                    </div>
                  )}

                  {isFixedAccordionOpen && (
                    <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={handleReapplyMonthRoutine}
                          className="flex-1 text-[11px] bg-[#191F28] hover:bg-slate-800 text-white py-2 px-3 rounded-xl font-extrabold transition"
                        >
                          {monthRoutineTxs.length > 0
                            ? '최신 설정으로 일괄 재반영'
                            : `${currentMonth}월 월급·고정 일괄 반영`}
                        </button>
                        {monthRoutineTxs.length > 0 && (
                          <button
                            type="button"
                            onClick={handleDeleteMonthRoutine}
                            className="text-[11px] bg-rose-50 hover:bg-rose-100 text-rose-600 py-2 px-3 rounded-xl font-extrabold transition shrink-0"
                          >
                            {currentMonth}월 고정 일괄 삭제
                          </button>
                        )}
                      </div>

                      {monthRoutineTxs.length === 0 ? (
                        <div className="text-[11px] text-slate-400 font-medium bg-[#F8FAFC] rounded-2xl p-3.5 text-center">
                          [설정] 또는 [리포트 &gt; 월급루틴]에서 고정 항목을 설정한 뒤 위 버튼을 누르면 {currentMonth}월 급여일({currentPaydayInfo.label}) 기준으로 한 번에 반영됩니다.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-0.5">
                          {routineSections.map((sec) => (
                            <div key={sec.key} className="flex flex-col gap-1.5">
                              <div className="flex items-center justify-between px-1">
                                <span
                                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${sec.badgeClass}`}
                                >
                                  {sec.title} · {sec.items.length}건
                                </span>
                                <span className={`text-[11px] font-black ${sec.amtClass}`}>
                                  {sec.sign}
                                  {sec.sum.toLocaleString()}원
                                </span>
                              </div>
                              {sec.items.map((t) => (
                                <div
                                  key={t.id}
                                  className="flex justify-between items-center px-3 py-2 bg-[#F8FAFC] rounded-2xl text-xs gap-2"
                                >
                                  <div className="flex flex-col min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                                        {t.owner}
                                      </span>
                                      <span className="font-bold text-[#191F28] truncate">
                                        {t.memo || t.category}
                                      </span>
                                      {t.useLivingBudget && (
                                        <span className="text-[9px] bg-blue-50 text-blue-700 font-extrabold px-1.5 py-0.5 rounded">
                                          생활비 전환
                                        </span>
                                      )}
                                      {t.type === '저축/투자' &&
                                        (t.assetApplied ? (
                                          <span className="text-[9px] bg-emerald-50 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded">
                                            반영됨
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => handleJumpToAssetReflect(t)}
                                            className="text-[9px] bg-[#191F28] text-white px-1.5 py-0.5 rounded font-extrabold"
                                          >
                                            자산 반영
                                          </button>
                                        ))}
                                    </div>
                                    <span className="text-[10px] text-slate-400 truncate">
                                      {t.date.slice(5)} · {t.note || t.category}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className={`text-xs font-black ${sec.amtClass}`}>
                                      {sec.sign}
                                      {t.amount.toLocaleString()}원
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => openEditTxModal(t)}
                                      className="text-slate-400 hover:text-emerald-600 p-0.5"
                                    >
                                      <Edit2 size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTx(t.id)}
                                      className="text-slate-400 hover:text-rose-500 p-0.5"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 선택 날짜 상세 내역 (직접 기록한 일상 내역만 깔끔하게 표시 · 고정 루틴 중복 노출 제거) */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-slate-900">
                    {formatFriendlyDate(selectedDate)}
                  </span>
                  {HOLIDAYS[selectedDate] && (
                    <span className="text-[10px] bg-red-50 text-red-500 font-bold px-2 py-0.5 rounded-full">
                      {HOLIDAYS[selectedDate]}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setBulkSmsText('');
                      setBulkImages([]);
                      setBulkOwner(ownerFilter === '전체' ? '공동' : ownerFilter);
                      setParsedBulkItems([]);
                      setIsBulkSmsModalOpen(true);
                    }}
                    className="text-[11px] bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl font-bold hover:bg-slate-200 transition flex items-center gap-1"
                  >
                    <Camera size={13} /> 사진·문자 등록
                  </button>
                  <button
                    onClick={() => openAddTxModal(selectedDate)}
                    className="text-xs bg-slate-900 text-white px-3.5 py-1.5 rounded-xl font-bold hover:bg-slate-800 transition"
                  >
                    + 내역 추가
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {monthlyTxs.filter(
                  (t) => t.date === selectedDate && !t.isRoutineEntry
                ).length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 font-medium">
                    이 날짜에 직접 기록된 일상 내역이 없어요
                    {monthlyTxs.some(
                      (t) => t.date === selectedDate && t.isRoutineEntry
                    ) && (
                      <button
                        type="button"
                        onClick={() => setIsFixedAccordionOpen(true)}
                        className="block mx-auto text-[10px] text-emerald-600 hover:underline font-bold mt-1"
                      >
                        위 &apos;{currentMonth}월 고정 수입 · 지출 · 적립&apos; 펼쳐서 확인하기
                      </button>
                    )}
                  </div>
                ) : (
                  monthlyTxs
                    .filter((t) => t.date === selectedDate && !t.isRoutineEntry)
                    .map((t) => (
                      <div
                        key={t.id}
                        className="flex justify-between items-center p-3.5 bg-slate-50/70 rounded-2xl border border-slate-100/80"
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                              {t.owner}
                            </span>
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {t.memo || t.category}
                            </span>
                            {t.type === '대출상환' && (
                              <span className="text-[9px] bg-purple-50 text-purple-700 font-bold px-1.5 py-0.5 rounded">
                                대출상환
                              </span>
                            )}
                            {t.type === '저축/투자' && (
                              <span className="text-[9px] bg-teal-50 text-teal-700 font-bold px-1.5 py-0.5 rounded">
                                저축·투자
                              </span>
                            )}
                            {t.useLivingBudget && (
                              <span className="text-[9px] bg-blue-50 text-blue-700 font-extrabold px-1.5 py-0.5 rounded">
                                생활비 전환
                              </span>
                            )}
                            {t.type === '저축/투자' &&
                              (t.assetApplied ? (
                                <span className="text-[9px] bg-emerald-50 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded">
                                  반영됨
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleJumpToAssetReflect(t)}
                                  className="text-[9px] bg-[#191F28] text-white hover:bg-slate-700 font-extrabold px-2 py-0.5 rounded-md transition"
                                >
                                  자산 반영
                                </button>
                              ))}
                            {t.fundingSource === '목적통장' && (
                              <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                {t.linkedAccountName
                                  ? `목적통장 · ${t.linkedAccountName}`
                                  : '목적통장'}
                              </span>
                            )}
                            {t.isFixed && (
                              <span className="text-[9px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded">
                                고정비
                              </span>
                            )}
                            {t.isSpecial && (
                              <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                비정기/특별
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-400 font-medium truncate">
                            {t.category}
                            {t.paymentMethod ? ` · ${t.paymentMethod}` : ''}
                            {t.note ? ` · ${t.note}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-sm font-black ${
                              t.type === '수입'
                                ? 'text-emerald-600'
                                : t.type === '대출상환'
                                ? 'text-purple-600'
                                : t.type === '저축/투자'
                                ? 'text-teal-600'
                                : 'text-red-500'
                            }`}
                          >
                            {t.type === '수입'
                              ? '+'
                              : t.type === '저축/투자' || t.type === '대출상환'
                              ? ''
                              : '-'}
                            {t.amount.toLocaleString()}원
                          </span>
                          <button
                            onClick={() => openEditTxModal(t)}
                            className="text-gray-400 hover:text-emerald-700 p-1"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteTx(t.id)}
                            className="text-gray-400 hover:text-red-500 p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 3. 월간 리포트 탭 (신형 3단 서브탭 구조) ==================== */}
        {activeTab === 'report' && (
          <div className="flex flex-col gap-4">
            {/* 상단 월 선택 & 3단 서브탭 컨트롤 */}
            <div className="bg-white rounded-[26px] p-4 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrevMonth}
                    className="w-7 h-7 rounded-full bg-[#F2F4F6] hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="text-[15px] font-black text-[#191F28] tracking-tight">
                    {currentYear}년 {currentMonth}월
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    ({paydayCycleInfo.label})
                  </span>
                  <button
                    onClick={handleNextMonth}
                    className="w-7 h-7 rounded-full bg-[#F2F4F6] hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
                  >
                    <ChevronRight size={15} />
                  </button>
                  {(currentYear !== todayInfo.year || currentMonth !== todayInfo.month) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentYear(todayInfo.year);
                        setCurrentMonth(todayInfo.month);
                      }}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      이번 달
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-slate-500">
                    <span>특별 포함</span>
                    <input
                      type="checkbox"
                      checked={includeSpecial}
                      onChange={(e) => setIncludeSpecial(e.target.checked)}
                      className="accent-emerald-600 w-3.5 h-3.5"
                    />
                  </label>
                  <button
                    onClick={() => window.print()}
                    className="text-[11px] bg-[#F2F4F6] text-slate-600 px-2.5 py-1 rounded-xl font-bold flex items-center gap-1 hover:bg-slate-200/80 transition"
                  >
                    <Download size={12} /> 인쇄
                  </button>
                </div>
              </div>

              {/* 알약형 3단 리포트 서브탭 */}
              <div className="grid grid-cols-3 bg-[#F2F4F6] p-1 rounded-2xl text-xs font-bold">
                {[
                  { id: 'summary', label: '소비 결산' },
                  { id: 'fixed', label: '월급루틴·카드정산' },
                  { id: 'tax', label: '연말정산' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReportSubTab(tab.id)}
                    className={`py-2 rounded-xl transition-all ${
                      reportSubTab === tab.id
                        ? 'bg-white text-[#191F28] shadow-[0_1px_4px_rgba(0,0,0,0.06)] font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ==================== [서브탭 1] 소비 결산 ==================== */}
            {reportSubTab === 'summary' && (
              <div className="flex flex-col gap-4">
                {/* 1) 이번 달 부부 결산 히어로 카드 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-slate-400 block">
                        {currentMonth}월 순저축 (남는 돈)
                      </span>
                      <span
                        className={`text-[26px] font-black tracking-tight block mt-0.5 ${
                          expenseStructure.netSurplus >= 0
                            ? 'text-[#191F28]'
                            : 'text-rose-500'
                        }`}
                      >
                        {expenseStructure.netSurplus >= 0 ? '+' : '-'}
                        {Math.abs(expenseStructure.netSurplus).toLocaleString()}원
                      </span>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                      저축률 {savingsRate.toFixed(1)}%
                    </span>
                  </div>

                  {/* 수입 / 지출 2단 요약 */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-[#F8FAFC] rounded-2xl p-3.5">
                      <span className="text-[11px] font-bold text-slate-400 block">
                        총수입
                      </span>
                      <span className="text-[15px] font-black text-emerald-600 block mt-0.5">
                        +{reportIncome.toLocaleString()}원
                      </span>
                    </div>
                    <div className="bg-[#F8FAFC] rounded-2xl p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400">
                          순수 지출
                        </span>
                        {momChangePct !== null && (
                          <span
                            className={`text-[10px] font-extrabold ${
                              momChangePct > 0 ? 'text-rose-500' : 'text-blue-500'
                            }`}
                          >
                            전월비 {momChangePct >= 0 ? '+' : ''}
                            {momChangePct.toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <span className="text-[15px] font-black text-rose-500 block mt-0.5">
                        -{reportExpense.toLocaleString()}원
                      </span>
                    </div>
                  </div>

                  {/* 고정비 / 변동비 / 비정기 3단 바 */}
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                    <div className="pt-2">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        고정비
                      </span>
                      <span className="text-xs font-black text-[#191F28] block mt-0.5">
                        {expenseStructure.fixedTotal.toLocaleString()}원
                      </span>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        변동 생활비
                      </span>
                      <span className="text-xs font-black text-[#191F28] block mt-0.5">
                        {expenseStructure.variableTotal.toLocaleString()}원
                      </span>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] font-bold text-slate-400 block">
                        비정기·특별
                      </span>
                      <span className="text-xs font-black text-[#191F28] block mt-0.5">
                        {expenseStructure.irregularTotal.toLocaleString()}원
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2) 카테고리별 소비 비율 도넛 카드 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <PieChart size={14} />
                      </span>
                      카테고리별 지출 비중
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {categoryBreakdown.length}개 항목
                    </span>
                  </div>

                  {categoryBreakdown.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 font-medium">
                      이번 달 지출 내역이 아직 없습니다.
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
                      <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 42 42" className="w-full h-full -rotate-90">
                          <circle
                            cx="21"
                            cy="21"
                            r="15.9155"
                            fill="transparent"
                            stroke="#F2F4F6"
                            strokeWidth="6"
                          />
                          {categoryBreakdown.map((item) => (
                            <circle
                              key={item.cat}
                              cx="21"
                              cy="21"
                              r="15.9155"
                              fill="transparent"
                              stroke={item.color}
                              strokeWidth="6"
                              strokeDasharray={`${item.exactPct} ${100 - item.exactPct}`}
                              strokeDashoffset={-item.startPct}
                            />
                          ))}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                          <span className="text-[10px] text-slate-400 font-bold">
                            총지출
                          </span>
                          <span className="text-sm font-black text-[#191F28]">
                            {Math.round(reportExpense / 10000).toLocaleString()}만
                          </span>
                          {categoryBreakdown[0] && (
                            <span className="text-[9px] font-extrabold text-emerald-600 mt-0.5">
                              {categoryBreakdown[0].cat} {categoryBreakdown[0].pct}%
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 w-full flex flex-col gap-2.5">
                        {categoryBreakdown.map((item) => (
                          <div
                            key={item.cat}
                            className="flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="font-bold text-slate-700">
                                {item.cat}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className="text-slate-500 font-semibold text-[11px]">
                                {item.amt.toLocaleString()}원
                              </span>
                              <span className="font-black text-[#191F28] w-9 text-right">
                                {item.pct}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3) 6개월 월별 소비·수입 비교 (앞뒤 자유 이동 + 클릭 시 범위 고정!) */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <BarChart2 size={14} />
                      </span>
                      6개월 수입·지출 비교
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => shiftChartWindow(-3)}
                        className="w-6 h-6 rounded-lg bg-[#F2F4F6] hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
                        title="이전 3개월 보기"
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChartEndYear(todayInfo.year);
                          setChartEndMonth(todayInfo.month);
                          setCurrentYear(todayInfo.year);
                          setCurrentMonth(todayInfo.month);
                        }}
                        className="text-[10px] font-bold px-2 py-1 rounded-lg bg-[#F2F4F6] hover:bg-slate-200 text-slate-600 transition"
                      >
                        최근
                      </button>
                      <button
                        type="button"
                        onClick={() => shiftChartWindow(3)}
                        className="w-6 h-6 rounded-lg bg-[#F2F4F6] hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
                        title="다음 3개월 보기"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const maxVal = Math.max(
                      100000,
                      ...sixMonthTrend.map((m) => Math.max(m.income, m.expense))
                    );
                    return (
                      <div className="grid grid-cols-6 gap-1.5 pt-4 pb-2 px-2 bg-[#F8FAFC] rounded-2xl">
                        {sixMonthTrend.map((item) => {
                          const incHeight = Math.round((item.income / maxVal) * 78);
                          const expHeight = Math.round((item.expense / maxVal) * 78);
                          return (
                            <div
                              key={`${item.year}-${item.month}`}
                              onClick={() => {
                                setCurrentYear(item.year);
                                setCurrentMonth(item.month);
                              }}
                              className={`flex flex-col items-center cursor-pointer rounded-xl py-1.5 px-1 transition-all ${
                                item.isCurrent
                                  ? 'bg-white shadow-[0_2px_8px_rgba(15,23,42,0.08)] ring-1 ring-[#191F28]/15'
                                  : 'hover:bg-white/70'
                              }`}
                            >
                              <div className="h-24 flex items-end gap-1">
                                <div
                                  title={`수입: ${item.income.toLocaleString()}원`}
                                  className="w-2.5 bg-emerald-500 rounded-t-md transition-all"
                                  style={{ height: `${Math.max(4, incHeight)}px` }}
                                />
                                <div
                                  title={`지출: ${item.expense.toLocaleString()}원`}
                                  className="w-2.5 bg-rose-400 rounded-t-md transition-all"
                                  style={{ height: `${Math.max(4, expHeight)}px` }}
                                />
                              </div>
                              <span
                                className={`text-[11px] mt-1.5 font-extrabold ${
                                  item.isCurrent ? 'text-[#191F28]' : 'text-slate-400'
                                }`}
                              >
                                {item.label}
                              </span>
                              <span className="text-[9px] text-slate-400 font-bold">
                                {item.expense > 0
                                  ? `${Math.round(item.expense / 10000)}만`
                                  : '-'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold px-1">
                    <span>막대를 누르면 해당 월 상세를 바로 볼 수 있어요</span>
                    <div className="flex items-center gap-2.5">
                      <span className="flex items-center gap-1 text-emerald-600 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>수입
                      </span>
                      <span className="flex items-center gap-1 text-rose-500 font-bold">
                        <span className="w-2 h-2 rounded-full bg-rose-400"></span>지출
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4) AI 소비 심층 분석 (최신 공식 Gemini 2.5 Flash 연동) */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0">
                        <Sparkles size={13} />
                      </span>
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-[#191F28] leading-tight">
                          AI 부부 자산·목표 브리핑
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold leading-tight mt-0.5">
                          {aiModelName}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={fetchAiReport}
                      disabled={isAiLoading}
                      className="px-3 py-1.5 bg-[#191F28] text-white hover:bg-slate-800 active:scale-[0.98] transition rounded-xl text-[11px] font-bold disabled:opacity-50"
                    >
                      {isAiLoading ? '분석 중...' : '실시간 AI 브리핑'}
                    </button>
                  </div>
                  {!getGeminiApiKey() && (
                    <div className="bg-amber-50/80 border border-amber-200/70 rounded-2xl p-3 flex justify-between items-center gap-2">
                      <span className="text-[11px] font-bold text-amber-900">
                        {typeof window !== 'undefined' && window.location?.protocol === 'file:'
                          ? '로컬 미리보기에서는 Vercel 서버 키가 연결되지 않습니다 (운영 사이트에서는 자동 작동)'
                          : '실시간 AI 분석을 쓰려면 Gemini API 키 연결이 필요해요.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="text-[11px] bg-white text-amber-900 border border-amber-300 px-2.5 py-1 rounded-xl font-extrabold shrink-0 hover:bg-amber-100 transition"
                      >
                        키 입력하기
                      </button>
                    </div>
                  )}
                  {aiReport ? (
                    <div className="flex flex-col gap-2.5">
                      <div className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-line bg-[#F8FAFC] p-4 rounded-2xl">
                        {aiReport}
                      </div>

                      {/* 추가 질문 대화 내역 */}
                      {aiFollowUps.length > 0 && (
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="flex justify-between items-center px-1">
                            <span className="text-[10px] font-extrabold text-slate-400">
                              추가 질문 ({aiFollowUps.length}건)
                            </span>
                            <button
                              type="button"
                              onClick={handleClearAiFollowUps}
                              className="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition"
                            >
                              대화 지우기
                            </button>
                          </div>
                          {aiFollowUps.map((item) => (
                            <div key={item.id} className="flex flex-col gap-1.5">
                              <div className="self-end max-w-[88%] bg-[#191F28] text-white text-xs font-semibold px-3 py-2 rounded-2xl rounded-tr-sm leading-relaxed">
                                {item.q}
                              </div>
                              <div className="self-start max-w-[95%] bg-emerald-50/70 border border-emerald-100 text-slate-700 text-xs font-medium px-3.5 py-2.5 rounded-2xl rounded-tl-sm leading-relaxed whitespace-pre-line">
                                {item.a}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 추가 질문 입력칸 */}
                      <form
                        onSubmit={handleAskAiFollowUp}
                        className="flex items-center gap-1.5 pt-1"
                      >
                        <input
                          type="text"
                          value={aiFollowUpInput}
                          onChange={(e) => setAiFollowUpInput(e.target.value)}
                          disabled={isAiFollowUpLoading}
                          placeholder="추가로 궁금한 점을 입력해 주세요"
                          className="flex-1 min-w-0 bg-[#F8FAFC] border border-slate-200 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-medium text-[#191F28] outline-none disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={isAiFollowUpLoading || !aiFollowUpInput.trim()}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shrink-0 transition disabled:opacity-40"
                        >
                          {isAiFollowUpLoading ? '답변중...' : '질문'}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed font-medium bg-[#F8FAFC] p-3.5 rounded-2xl">
                      매월 저축·투자, 대출 상환, 성과급·추가수입과 실시간 주식 평가손익을 모두 반영해{' '}
                      <b className="text-[#191F28]">목표 자산까지 남은 기간과 배분 전략</b>을 브리핑해 드립니다.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ==================== [서브탭 2] 월급루틴 · 카드정산 ==================== */}
            {reportSubTab === 'fixed' && (
              <div className="flex flex-col gap-4">
                {/* 1) 월급날 통장 쪼개기 플랜 (아내 vs 남편 좌우 완벽 분리 + 21일 주말보정 + 대출이자 자동연동) */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#191F28] text-emerald-400 flex items-center justify-center">
                          <Landmark size={13} />
                        </span>
                        월급날 통장 쪼개기
                      </span>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-400">
                          매월 {paycheckPlan.payday || 21}일 급여
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {currentMonth}월 급여일: {currentPaydayInfo.label}
                          {currentPaydayInfo.adjusted ? ' · 주말보정' : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="text-[11px] bg-[#F2F4F6] hover:bg-slate-200 text-[#191F28] px-2.5 py-1.5 rounded-xl font-extrabold transition shrink-0"
                    >
                      설정에서 수정
                    </button>
                  </div>

                  {/* 아내(좌) vs 남편(우) 2단 완벽 분리 흐름표 ([설정] 탭 저장값 실시간 연동) */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {/* 좌측: 아내 월급 흐름 */}
                    <div className="bg-pink-50/40 border border-pink-100/80 rounded-2xl p-3.5 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-black text-pink-600">아내 고정수입</span>
                      </div>
                      <div className="text-base font-black text-[#191F28]">
                        {Number(paycheckPlan.wifeIncome || 0).toLocaleString()}만원
                      </div>

                      <div className="flex flex-col gap-1.5 pt-1 border-t border-pink-100 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">우리 고정지출</span>
                          <span className="font-extrabold text-[#191F28]">
                            {Math.round(paycheckSummary.wooriTotal / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-400 -mt-1 text-right">
                          통장 {Math.round(paycheckSummary.wooriBank / 10000)}만 · 카드 {Math.round(paycheckSummary.wooriCard / 10000)}만
                        </span>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">적금</span>
                          <span className="font-extrabold text-teal-700">
                            {Math.round(paycheckSummary.wifeSavings / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">투자 (ETF)</span>
                          <span className="font-extrabold text-emerald-600">
                            {Math.round(paycheckSummary.wifeInvest / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <div className="flex justify-between pt-1.5 border-t border-pink-100">
                          <span className="font-bold text-slate-600">아내 잔여</span>
                          <span
                            className={`font-black ${
                              paycheckSummary.wifeLeftover >= 0 ? 'text-[#191F28]' : 'text-rose-500'
                            }`}
                          >
                            {paycheckSummary.wifeLeftover >= 0 ? '+' : ''}
                            {paycheckSummary.wifeLeftover.toLocaleString()}원
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 우측: 남편 월급 흐름 */}
                    <div className="bg-blue-50/40 border border-blue-100/80 rounded-2xl p-3.5 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-black text-blue-600">남편 고정수입</span>
                      </div>
                      <div className="text-base font-black text-[#191F28]">
                        {Number(paycheckPlan.husbandIncome || 0).toLocaleString()}만원
                      </div>

                      <div className="flex flex-col gap-1.5 pt-1 border-t border-blue-100 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">토스 고정지출</span>
                          <span className="font-extrabold text-[#191F28]">
                            {paycheckSummary.tossTotal.toLocaleString()}원
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-400 -mt-1 text-right">
                          통장 {paycheckSummary.tossBank.toLocaleString()} · 카드 {Math.round(paycheckSummary.tossCard / 10000)}만
                        </span>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">카카오 목적적립</span>
                          <span className="font-extrabold text-amber-600">
                            {Math.round(paycheckSummary.kakaoPurpose / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">모임 생활비</span>
                          <span className="font-extrabold text-[#191F28]">
                            {Math.round(paycheckSummary.livingBudget / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-semibold">남편 적금</span>
                          <span className="font-extrabold text-teal-700">
                            {Math.round(paycheckSummary.husbandSavings / 10000).toLocaleString()}만
                          </span>
                        </div>
                        <div className="flex justify-between pt-1.5 border-t border-blue-100">
                          <span className="font-bold text-blue-700">투자·상환 여유</span>
                          <span
                            className={`font-black ${
                              paycheckSummary.husbandLeftover >= 0 ? 'text-blue-600' : 'text-rose-500'
                            }`}
                          >
                            {paycheckSummary.husbandLeftover >= 0 ? '+' : ''}
                            {paycheckSummary.husbandLeftover.toLocaleString()}원
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 대출이자 자동 연동 안내 (원금 상환 시 여유금 자동 증가) */}
                  {paycheckSummary.linkedLoanInterestTotal > 0 && (
                    <div className="bg-indigo-50/70 rounded-2xl px-3.5 py-2.5 flex justify-between items-center text-[11px]">
                      <span className="font-bold text-indigo-800">
                        대출이자 실시간 금리 연동 중
                      </span>
                      <span className="font-black text-indigo-700">
                        월 {paycheckSummary.linkedLoanInterestTotal.toLocaleString()}원
                      </span>
                    </div>
                  )}

                  {/* 달력에서 실제 월급을 초과 수정(야근수당/성과급)했을 때 자동 감지 배너 */}
                  {paycheckSummary.extraIncomeOverPlan > 0 && (
                    <div className="bg-emerald-50 rounded-2xl px-3.5 py-2.5 flex justify-between items-center text-[11px]">
                      <span className="font-bold text-emerald-800">
                        {currentMonth}월 고정 기준 초과 추가 수입 감지
                      </span>
                      <span className="font-black text-emerald-700">
                        +{paycheckSummary.extraIncomeOverPlan.toLocaleString()}원 추가 저축 가능
                      </span>
                    </div>
                  )}

                  {/* 부부 합산 저축·투자 및 일괄 반영 */}
                  <div className="bg-[#191F28] text-white rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300 font-bold">
                        부부 월 저축 · 투자 합계
                      </span>
                      <span className="font-black text-emerald-400 text-sm">
                        {Math.round(paycheckSummary.savingsInvest / 10000).toLocaleString()}만원
                        {paycheckSummary.totalIncome > 0 && (
                          <span className="text-[11px] font-bold text-emerald-200 ml-1">
                            (여유금 포함 {paycheckSummary.planSavingsRate.toFixed(0)}%)
                          </span>
                        )}
                      </span>
                    </div>
                    {paycheckSummary.totalIncome > 0 && (
                      <div className="flex justify-between items-center text-[11px] pt-2 border-t border-white/10">
                        <span className="text-slate-400 font-medium">
                          고정수입 {Math.round(paycheckSummary.totalIncome / 10000)}만 − 배분{' '}
                          {(paycheckSummary.totalAllocated / 10000).toFixed(1)}만
                        </span>
                        <span
                          className={`font-extrabold ${
                            paycheckSummary.leftover >= 0
                              ? 'text-white'
                              : 'text-rose-400'
                          }`}
                        >
                          추가 투자·상환 가능{' '}
                          {paycheckSummary.leftover >= 0 ? '+' : ''}
                          {paycheckSummary.leftover.toLocaleString()}원
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="flex-1 bg-[#F2F4F6] hover:bg-slate-200 text-[#191F28] py-2.5 rounded-2xl text-xs font-extrabold transition"
                    >
                      루틴 수정 (설정)
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyFixedExpensesToMonth}
                      className="flex-[1.7] bg-[#191F28] hover:bg-slate-800 text-white py-2.5 rounded-2xl text-xs font-extrabold transition"
                    >
                      {currentMonth}월 월급·루틴 일괄 반영
                    </button>
                  </div>
                  {applyBannerMsg && (
                    <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl px-3.5 py-2.5 flex justify-between items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-900">{applyBannerMsg}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setApplyBannerMsg('');
                          setActiveTab('calendar');
                        }}
                        className="text-[11px] bg-emerald-600 text-white px-2.5 py-1 rounded-xl font-extrabold shrink-0 hover:bg-emerald-700 transition"
                      >
                        달력 보기
                      </button>
                    </div>
                  )}
                </div>

                {/* 2) ★ 카드값 정산 (세련된 문구 적용: 통장별로 나눠 낼 카드 결제 금액) */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <CreditCard size={14} />
                        </span>
                        {currentMonth}월 카드값 정산
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium block mt-0.5">
                        통장별로 나눠 낼 카드 결제 금액
                      </span>
                    </div>
                    <span className="text-sm font-black text-indigo-600">
                      {cardSettlementInfo.totalActualCard.toLocaleString()}원
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex justify-between items-center p-3.5 bg-[#F8FAFC] rounded-2xl">
                      <div>
                        <span className="font-extrabold text-[#191F28] block">
                          토스 · 남편 고정비
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          카드 자동결제 고정비 (예정 {Math.round(cardSettlementInfo.plannedTossCard / 10000)}만원)
                        </span>
                      </div>
                      <span className="font-black text-blue-600">
                        {cardSettlementInfo.actualTossFixedCard.toLocaleString()}원
                      </span>
                    </div>

                    <div className="flex justify-between items-center p-3.5 bg-[#F8FAFC] rounded-2xl">
                      <div>
                        <span className="font-extrabold text-[#191F28] block">
                          우리 · 아내 고정비
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          카드 자동결제 고정비 (예정 {Math.round(cardSettlementInfo.plannedWooriCard / 10000)}만원)
                        </span>
                      </div>
                      <span className="font-black text-pink-600">
                        {cardSettlementInfo.actualWooriFixedCard.toLocaleString()}원
                      </span>
                    </div>

                    <div className="flex justify-between items-center p-3.5 bg-emerald-50/60 rounded-2xl">
                      <div>
                        <span className="font-extrabold text-[#191F28] block">
                          모임통장 · 생활비
                        </span>
                        <span className="text-[10px] text-emerald-700 font-medium">
                          카드로 쓴 일상 지출
                        </span>
                      </div>
                      <span className="font-black text-emerald-700">
                        {cardSettlementInfo.actualLivingCard.toLocaleString()}원
                      </span>
                    </div>

                    {cardSettlementInfo.actualPurposeCard > 0 && (
                      <div className="flex justify-between items-center p-3.5 bg-amber-50/60 rounded-2xl">
                        <span className="font-extrabold text-[#191F28]">
                          카카오 · 경조사/부모님
                        </span>
                        <span className="font-black text-amber-700">
                          {cardSettlementInfo.actualPurposeCard.toLocaleString()}원
                        </span>
                      </div>
                    )}
                  </div>

                  {cardSettlementInfo.totalActualCard === 0 && (
                    <div className="text-[11px] text-slate-400 font-medium bg-[#F8FAFC] rounded-2xl p-3 text-center">
                      위 &apos;{currentMonth}월 월급·루틴 일괄 반영&apos;을 누르거나 카드로 생활비를 기록하면 자동 합산됩니다.
                    </div>
                  )}
                </div>

                {/* 3) 올해 비정기·특별 지출 모아보기 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-sm font-black text-[#191F28]">
                        {currentYear}년 비정기·특별 지출
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium block mt-0.5">
                        경조사·명절·가전 등 가끔 나가는 큰돈 누적
                      </span>
                    </div>
                    <span className="text-base font-black text-amber-600">
                      {yearlyIrregular.total.toLocaleString()}원
                    </span>
                  </div>
                  {yearlyIrregular.list.length === 0 ? (
                    <div className="text-xs text-slate-400 font-medium bg-[#F8FAFC] rounded-2xl p-4 text-center">
                      올해 비정기·특별 지출로 표시된 내역이 없습니다.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                      {yearlyIrregular.list.map((t) => (
                        <div
                          key={t.id}
                          className="flex justify-between items-center text-xs px-3.5 py-2.5 bg-[#F8FAFC] rounded-2xl"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[11px] font-bold text-slate-400 shrink-0">
                              {t.date.slice(5)}
                            </span>
                            <span className="font-bold text-slate-800 truncate">
                              {t.memo || t.category}
                            </span>
                          </div>
                          <span className="font-black text-[#191F28] shrink-0">
                            {t.amount.toLocaleString()}원
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== [서브탭 3] 연말정산 · 자산 ==================== */}
            {reportSubTab === 'tax' && (
              <div className="flex flex-col gap-4">
                {/* 맞벌이 부부 연말정산 카드 공제 미리보기 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                  <div>
                    <span className="text-sm font-black text-[#191F28]">
                      {currentYear}년 연말정산 카드 공제 미리보기
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block mt-0.5">
                      총급여 25% 초과분 공제 · 결제수단별 실제 누적액 기준
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-[#F8FAFC] rounded-2xl p-3">
                      <label className="text-[10px] font-extrabold text-blue-600 block mb-1.5">
                        남편 세전 연봉 (만원)
                      </label>
                      <input
                        type="number"
                        placeholder="미입력"
                        value={taxProfile.husbandSalary}
                        onChange={(e) => {
                          const next = { ...taxProfile, husbandSalary: e.target.value };
                          setTaxProfile(next);
                          syncToCloud({ taxProfile: next });
                        }}
                        className="w-full bg-white border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-extrabold text-right text-[#191F28] outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="bg-[#F8FAFC] rounded-2xl p-3">
                      <label className="text-[10px] font-extrabold text-pink-600 block mb-1.5">
                        아내 세전 연봉 (만원)
                      </label>
                      <input
                        type="number"
                        placeholder="미입력"
                        value={taxProfile.wifeSalary}
                        onChange={(e) => {
                          const next = { ...taxProfile, wifeSalary: e.target.value };
                          setTaxProfile(next);
                          syncToCloud({ taxProfile: next });
                        }}
                        className="w-full bg-white border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-extrabold text-right text-[#191F28] outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 text-xs">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-600">남편 카드 누적</span>
                        <span className="text-[#191F28]">
                          {taxSimInfo.husbandCard.toLocaleString()}원
                          {taxSimInfo.hThreshold > 0 && (
                            <span className="text-slate-400 font-semibold">
                              {' '}
                              / {taxSimInfo.hThreshold.toLocaleString()}원 ({taxSimInfo.hPct}%)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F2F4F6] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all"
                          style={{ width: `${taxSimInfo.hPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-600">아내 카드 누적</span>
                        <span className="text-[#191F28]">
                          {taxSimInfo.wifeCard.toLocaleString()}원
                          {taxSimInfo.wThreshold > 0 && (
                            <span className="text-slate-400 font-semibold">
                              {' '}
                              / {taxSimInfo.wThreshold.toLocaleString()}원 ({taxSimInfo.wPct}%)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F2F4F6] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-pink-500 rounded-full transition-all"
                          style={{ width: `${taxSimInfo.wPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-400 font-semibold">
                      <span>체크카드·현금: {taxSimInfo.checkCash.toLocaleString()}원</span>
                      {taxSimInfo.unassigned > 0 && (
                        <span>수단 미지정: {taxSimInfo.unassigned.toLocaleString()}원</span>
                      )}
                    </div>
                  </div>

                  {taxSimInfo.recommendation ? (
                    <div className="bg-emerald-50 rounded-2xl p-3.5 text-xs font-bold text-emerald-900 leading-relaxed">
                      {taxSimInfo.recommendation}
                    </div>
                  ) : (
                    <div className="bg-[#F8FAFC] rounded-2xl p-3.5 text-[11px] font-semibold text-slate-500 text-center">
                      두 분의 세전 연봉을 입력하면 25% 공제 기준과 유리한 카드를 바로 계산해 드립니다.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. 홈 탭 (우리 집 순자산 & 투자) ==================== */}
        {activeTab === 'home' && (
          <div className="flex flex-col gap-4">
            {/* 총 순자산 & 목표 달성 계산기 */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 shadow-xl border border-slate-800/80 flex flex-col gap-3.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-300">
                  우리 집 총 순자산 ({ownerFilter} 기준)
                </span>
                <span className="text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold">
                  목표 {(targetAsset / 100000000).toFixed(1)}억 달성률{' '}
                  {targetAchievementRate.toFixed(1)}%
                </span>
              </div>
              <div className="text-3xl font-black tracking-tight text-white">
                {netWorth.toLocaleString()}원
              </div>

              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full"
                  style={{ width: `${targetAchievementRate}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-300 font-medium flex justify-between items-center gap-2">
                <span>
                  {goalProjection.usedMonthsCount > 0 && goalProjection.totalMonthlyGrowth > 0
                    ? `최근 ${goalProjection.usedMonthsCount}개월 평균 월 ${Math.round(goalProjection.totalMonthlyGrowth / 10000).toLocaleString()}만원 순수익 시`
                    : goalProjection.usedMonthsCount > 0
                    ? `최근 ${goalProjection.usedMonthsCount}개월 평균 순수익 ${Math.round(goalProjection.avgMonthlyNet / 10000).toLocaleString()}만원`
                    : '수입·지출 기록 시 최근 3개월 평균으로 자동 계산'}
                </span>
                <span className="font-extrabold text-emerald-300 shrink-0">
                  {goalProjection.estimatedMonths === 0
                    ? '목표 달성 완료'
                    : goalProjection.estimatedMonths !== null
                    ? `약 ${Math.floor(goalProjection.estimatedMonths / 12)}년 ${goalProjection.estimatedMonths % 12}개월 후`
                    : '-'}
                </span>
              </div>
              {/* 최근 3개월 실제 수입 · 소비 · 순수익 평균 요약 + 주식 전월비 */}
              {(goalProjection.usedMonthsCount > 0 || stockMonthDiff !== 0) && (
                <div className="bg-white/5 border border-white/10 rounded-2xl px-3 py-2 text-[10px] text-slate-300 flex justify-between items-center flex-wrap gap-1.5">
                  {goalProjection.usedMonthsCount > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>월평균 수입 {Math.round(goalProjection.avgMonthlyIncome / 10000).toLocaleString()}만</span>
                      <span>· 소비 {Math.round(goalProjection.avgMonthlyExpense / 10000).toLocaleString()}만</span>
                      <span className={goalProjection.avgMonthlyNet >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                        · 순수익 {goalProjection.avgMonthlyNet >= 0 ? '+' : ''}{Math.round(goalProjection.avgMonthlyNet / 10000).toLocaleString()}만
                      </span>
                    </div>
                  )}
                  {stockMonthDiff !== 0 && (
                    <span className={stockMonthDiff >= 0 ? 'text-emerald-300 font-bold' : 'text-blue-300 font-bold'}>
                      주식 전월비 {stockMonthDiff >= 0 ? '+' : ''}{(stockMonthDiff / 10000).toFixed(1)}만
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] block font-medium">
                    금융(예적금+주식)
                  </span>
                  <span className="font-extrabold text-white">
                    {(totalCash + totalStockEval).toLocaleString()}원
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block font-medium">
                    부동산/보증금
                  </span>
                  <span className="font-extrabold text-white">
                    {totalRealEstate.toLocaleString()}원
                  </span>
                </div>
                <div>
                  <span className="text-red-200 text-[10px] block">
                    대출 총액
                  </span>
                  <span className="font-extrabold text-red-200">
                    -{totalLoanAmt.toLocaleString()}원
                  </span>
                </div>
              </div>
            </div>

            {/* 순자산 성장 흐름 곡선 차트 (실제 월별 스냅샷 기반 · 자산 탭 통합) */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-400 block">
                    순자산 성장 흐름
                    {netWorthSnapshots.length > 0 && (
                      <span className="text-emerald-600 ml-1">
                        · 스냅샷 {netWorthSnapshots.length}개월 기록됨
                      </span>
                    )}
                  </span>
                  <span className="text-xl font-black text-[#191F28] tracking-tight">
                    {Math.round(netWorth / 10000).toLocaleString()}만원
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveNetWorthSnapshot}
                    className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#191F28] text-emerald-300 hover:bg-slate-800 transition"
                  >
                    {hasTodaySnapshot
                      ? `${todayInfo.month}월 스냅샷 갱신`
                      : `${todayInfo.month}월 스냅샷 저장`}
                  </button>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      latestNetDiff >= 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    전월비 {latestNetDiff >= 0 ? '+' : '-'}
                    {Math.abs(latestNetDiff / 10000).toFixed(0)}만원
                  </span>
                </div>
              </div>

              {(() => {
                const minNet = Math.min(...netWorthTrend.map((n) => n.netWorth));
                const maxNet = Math.max(...netWorthTrend.map((n) => n.netWorth));
                const range = Math.max(100000, maxNet - minNet);
                const pts = netWorthTrend.map((item, i) => {
                  const x = 25 + i * 54;
                  const ratio = range > 0 ? (item.netWorth - minNet) / range : 0.5;
                  const y = 90 - ratio * 60;
                  return { ...item, x, y, idx: i };
                });
                const pathD = pts.reduce((acc, p, i, a) => {
                  if (i === 0) return `M ${p.x} ${p.y}`;
                  const prev = a[i - 1];
                  const cx1 = prev.x + (p.x - prev.x) / 2;
                  const cx2 = prev.x + (p.x - prev.x) / 2;
                  return `${acc} C ${cx1} ${prev.y}, ${cx2} ${p.y}, ${p.x} ${p.y}`;
                }, '');
                const areaD = `${pathD} L ${pts[pts.length - 1].x} 110 L ${pts[0].x} 110 Z`;
                const curSel = pts[selectedTrendIndex] || pts[pts.length - 1];

                return (
                  <div className="bg-[#F8FAFC] rounded-2xl p-3.5 flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs px-1 gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-slate-500">
                          {curSel.label} 순자산
                        </span>
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                            curSel.isRealSnapshot
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {curSel.isRealSnapshot ? '실제 기록' : '추정치'}
                        </span>
                      </div>
                      <span className="font-black text-[#191F28]">
                        {curSel.netWorth.toLocaleString()}원
                      </span>
                    </div>
                    {curSel.isRealSnapshot && curSel.snapshotDetail && (
                      <div className="flex justify-between items-center text-[10px] text-slate-500 px-1 flex-wrap gap-1">
                        <span>
                          현금 {Math.round(curSel.snapshotDetail.cash / 10000).toLocaleString()}만 · 주식{' '}
                          {Math.round(curSel.snapshotDetail.stock / 10000).toLocaleString()}만 · 보증금{' '}
                          {Math.round(curSel.snapshotDetail.realEstate / 10000).toLocaleString()}만 · 대출 -
                          {Math.round(curSel.snapshotDetail.loan / 10000).toLocaleString()}만
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteNetWorthSnapshot(curSel.ym)}
                          className="text-rose-400 hover:text-rose-600 font-bold"
                        >
                          기록 삭제
                        </button>
                      </div>
                    )}
                    <div className="relative w-full h-28 pt-1">
                      <svg viewBox="0 0 320 120" className="w-full h-full overflow-visible">
                        <defs>
                          <linearGradient id="cleanNetGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        <path d={areaD} fill="url(#cleanNetGrad)" />
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {pts.map((p) => {
                          const isSelected = selectedTrendIndex === p.idx;
                          return (
                            <g
                              key={p.idx}
                              className="cursor-pointer"
                              onClick={() => setSelectedTrendIndex(p.idx)}
                            >
                              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={isSelected ? '5.5' : p.isRealSnapshot ? '4.5' : '3'}
                                fill={
                                  isSelected
                                    ? '#191F28'
                                    : p.isRealSnapshot
                                    ? '#059669'
                                    : '#94a3b8'
                                }
                                stroke="#ffffff"
                                strokeWidth="2"
                              />
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                    <div className="grid grid-cols-6 text-center pt-1">
                      {pts.map((p) => (
                        <button
                          key={p.idx}
                          type="button"
                          onClick={() => setSelectedTrendIndex(p.idx)}
                          className={`text-[11px] font-bold transition-all ${
                            selectedTrendIndex === p.idx
                              ? 'text-[#191F28] font-black'
                              : p.isRealSnapshot
                              ? 'text-emerald-700 hover:text-emerald-900'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 금융자산(주식·ETF) 전월 대비 변동 카드 (자산 탭으로 통합) */}
            <div className="bg-[#191F28] text-white rounded-[26px] p-5 shadow-[0_8px_24px_rgba(25,31,40,0.12)] flex flex-col gap-3.5">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className="text-emerald-400" />
                  <span className="text-xs font-extrabold text-white">
                    금융자산(주식·ETF) 전월 대비 변동
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => syncRealTimeStockPrices(false)}
                    disabled={isStockSyncing}
                    className="text-[11px] bg-white/10 hover:bg-white/20 text-emerald-300 font-bold px-2.5 py-1 rounded-full transition flex items-center gap-1 disabled:opacity-40"
                  >
                    <RefreshCw size={11} className={isStockSyncing ? 'animate-spin' : ''} />
                    {isStockSyncing ? '조회중' : '시세 갱신'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsStockDetailOpen(!isStockDetailOpen)}
                    className="text-[11px] bg-white/10 hover:bg-white/20 text-white/80 font-bold px-2.5 py-1 rounded-full transition"
                  >
                    {isStockDetailOpen ? '접기' : '종목별'}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-end">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    지난달 대비 평가손익
                  </span>
                  <span
                    className={`text-xl font-black tracking-tight ${
                      stockMonthDiff >= 0 ? 'text-emerald-400' : 'text-blue-400'
                    }`}
                  >
                    {stockMonthDiff >= 0 ? '+' : ''}
                    {(stockMonthDiff / 10000).toFixed(1)}만원 (
                    {stockMonthDiffRate >= 0 ? '+' : ''}
                    {stockMonthDiffRate.toFixed(1)}%)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block font-medium">
                    총 평가금액
                  </span>
                  <span className="text-sm font-extrabold text-white">
                    {Math.round(
                      stocks.reduce(
                        (acc, s) => acc + getStockEvalKrw(s, usdKrwRate),
                        0
                      ) / 10000
                    ).toLocaleString()}
                    만원
                  </span>
                </div>
              </div>

              {isStockDetailOpen && (
                <div className="mt-1 pt-3 border-t border-white/10 flex flex-col gap-2">
                  {stocks.map((st) => {
                    const isUsd = isUsdStock(st);
                    const prevPrice = getStockPrevPrice(st);
                    const hasPrev = typeof prevPrice === 'number' && prevPrice > 0;
                    const diffRaw =
                      hasPrev && st.currentPrice
                        ? (st.currentPrice - prevPrice) * (st.shares || 0)
                        : null;
                    const diffKrw =
                      diffRaw !== null ? diffRaw * getStockFxRate(st, usdKrwRate) : null;
                    const rate =
                      hasPrev && st.currentPrice
                        ? ((st.currentPrice - prevPrice) / prevPrice) * 100
                        : null;
                    return (
                      <div
                        key={st.id}
                        className="flex justify-between items-center text-xs bg-white/5 px-3 py-2.5 rounded-2xl"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white">{st.name}</span>
                            {isUsd && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                USD
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {st.shares}주{' '}
                            {hasPrev
                              ? `· 전월 ${formatStockUnitPrice(prevPrice, st)}`
                              : ''}
                          </span>
                        </div>
                        <div className="text-right">
                          {hasPrev && diffRaw !== null ? (
                            <>
                              <span
                                className={`font-black text-xs block ${
                                  diffRaw >= 0 ? 'text-emerald-400' : 'text-blue-400'
                                }`}
                              >
                                {isUsd
                                  ? `${formatStockSignedAmount(diffRaw, st)}`
                                  : `${diffKrw >= 0 ? '+' : ''}${(diffKrw / 10000).toFixed(1)}만원`}{' '}
                                ({rate >= 0 ? '+' : ''}
                                {rate.toFixed(1)}%)
                              </span>
                              <span className="text-[10px] text-slate-400">
                                현재 {formatStockUnitPrice(st.currentPrice, st)}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-300 font-medium">
                              현재{' '}
                              {st.currentPrice
                                ? formatStockUnitPrice(st.currentPrice, st)
                                : '-'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ★ [신규] 우리 집 자산 구성비 도넛 & 명의별 비중 바 */}
            {assetPortfolioCharts.grossTotal > 0 && (
              <div className="bg-white rounded-3xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-black text-slate-900">
                    자산 구성비 ({ownerFilter})
                  </span>
                  <span className="text-xs font-extrabold text-slate-500">
                    총자산 {Math.round(assetPortfolioCharts.grossTotal / 10000).toLocaleString()}만원
                  </span>
                </div>

                <div className="flex items-center gap-5">
                  <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 42 42" className="w-full h-full -rotate-90">
                      <circle
                        cx="21"
                        cy="21"
                        r="15.9155"
                        fill="transparent"
                        stroke="#f1f5f9"
                        strokeWidth="6.5"
                      />
                      {assetPortfolioCharts.slices.map((sl) => (
                        <circle
                          key={sl.label}
                          cx="21"
                          cy="21"
                          r="15.9155"
                          fill="transparent"
                          stroke={sl.color}
                          strokeWidth="6.5"
                          strokeDasharray={`${sl.exactPct} ${100 - sl.exactPct}`}
                          strokeDashoffset={-sl.startPct}
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-bold text-slate-400">총자산</span>
                      <span className="text-xs font-black text-slate-900">
                        {(assetPortfolioCharts.grossTotal / 100000000).toFixed(1)}억
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-2 text-xs">
                    {assetPortfolioCharts.slices.map((sl) => (
                      <div key={sl.label} className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: sl.color }}
                          />
                          <span className="font-bold text-slate-700">{sl.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900">
                            {Math.round(sl.amt / 10000).toLocaleString()}만
                          </span>
                          <span className="text-[11px] font-bold text-slate-400 w-8 text-right">
                            {sl.pct}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 부부 명의별 비중 가로 바 */}
                {assetPortfolioCharts.allOwnerGross > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                    <span className="text-[11px] font-extrabold text-slate-500">
                      명의별 총자산 비중
                    </span>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      {assetPortfolioCharts.ownerShares.map(
                        (os) =>
                          os.pct > 0 && (
                            <div
                              key={os.owner}
                              style={{
                                width: `${os.pct}%`,
                                backgroundColor: os.color,
                              }}
                              className="h-full transition-all"
                            />
                          )
                      )}
                    </div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-600 flex-wrap gap-1">
                      {assetPortfolioCharts.ownerShares.map((os) => (
                        <span key={os.owner} className="flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full inline-block"
                            style={{ backgroundColor: os.color }}
                          />
                          {os.owner}{' '}
                          <b className="text-slate-900">
                            {Math.round(os.amt / 10000).toLocaleString()}만
                          </b>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 우리 부부 통장 */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Landmark size={14} />
                  </span>
                  우리 부부 통장
                </span>
                <button
                  onClick={() => setAccountModal({ open: true, item: null })}
                  className="text-xs bg-[#F2F4F6] text-[#191F28] hover:bg-slate-200 px-3 py-1.5 rounded-xl font-bold transition"
                >
                  + 통장 추가
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {filteredAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex justify-between items-center p-3 bg-[#f8fbfa] rounded-xl border border-gray-100"
                  >
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-emerald-700">
                          [{acc.owner}] {acc.bank}
                        </span>
                        <span className="text-xs font-extrabold text-gray-800">
                          {acc.name}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 mt-0.5">
                        이율 연 {acc.rate}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-gray-900">
                        {acc.balance.toLocaleString()}원
                      </span>
                      <button
                        onClick={() =>
                          setAccountModal({ open: true, item: acc })
                        }
                        className="text-gray-400 hover:text-emerald-700"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => deleteAccount(acc.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 주거 자산 · 대출 */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Building size={14} />
                  </span>
                  주거 자산 · 대출
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setReModal({ open: true, item: null })}
                    className="text-[11px] bg-[#F2F4F6] text-slate-700 hover:bg-slate-200 px-2.5 py-1.5 rounded-xl font-bold transition"
                  >
                    + 보증금
                  </button>
                  <button
                    onClick={() => setLoanModal({ open: true, item: null })}
                    className="text-[11px] bg-rose-50 text-rose-600 hover:bg-rose-100 px-2.5 py-1.5 rounded-xl font-bold transition"
                  >
                    + 대출
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {filteredRealEstates.map((re) => (
                  <div
                    key={re.id}
                    className="flex justify-between items-center p-3 bg-emerald-50/40 rounded-xl border border-emerald-100"
                  >
                    <span className="text-xs font-bold text-gray-800">
                      [{re.owner}] {re.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-emerald-700">
                        {re.amount.toLocaleString()}원
                      </span>
                      <button
                        onClick={() => setReModal({ open: true, item: re })}
                        className="text-gray-400 hover:text-emerald-700"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => deleteRealEstate(re.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {filteredLoans.map((ln) => (
                  <div
                    key={ln.id}
                    className="flex justify-between items-center p-3 bg-red-50/40 rounded-xl border border-red-100"
                  >
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-gray-800">
                        [{ln.owner}] {ln.name}
                      </span>
                      <span className="text-[10px] text-red-400 font-semibold">
                        금리 연 {ln.rate}% (월 이자 약{' '}
                        {Math.round(
                          (ln.amount * (ln.rate / 100)) / 12
                        ).toLocaleString()}
                        원)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-red-600">
                        -{ln.amount.toLocaleString()}원
                      </span>
                      <button
                        onClick={() => setLoanModal({ open: true, item: ln })}
                        className="text-gray-400 hover:text-gray-700"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => deleteLoan(ln.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 주식·ETF 포트폴리오 (실시간 시세 API 연동 버튼 포함) */}
            <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center">
                        <TrendingUp size={13} />
                      </span>
                      주식·ETF 포트폴리오
                    </span>
                    {lastStockSyncTime && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                        {lastStockSyncTime}
                      </span>
                    )}
                    {stocks.some((s) => isUsdStock(s)) && (
                      <span className="text-[10px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded font-bold">
                        $1 = {Math.round(usdKrwRate).toLocaleString()}원
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs font-extrabold ${
                      totalStockProfit >= 0 ? 'text-red-500' : 'text-blue-500'
                    }`}
                  >
                    총 평가손익: {totalStockProfit >= 0 ? '+' : ''}
                    {totalStockProfit.toLocaleString()}원 (
                    {totalStockRate >= 0 ? '+' : ''}
                    {totalStockRate.toFixed(2)}%)
                  </span>
                </div>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <button
                    onClick={() => syncRealTimeStockPrices(false)}
                    disabled={isStockSyncing}
                    className="text-[11px] bg-slate-100 text-emerald-700 px-2.5 py-1.5 rounded-lg font-extrabold flex items-center gap-1 hover:bg-slate-200 transition disabled:opacity-50"
                  >
                    <RefreshCw
                      size={12}
                      className={isStockSyncing ? 'animate-spin' : ''}
                    />
                    {isStockSyncing ? '시세 연동중...' : '실시간 시세 연동'}
                  </button>
                  <button
                    onClick={() => setBulkPriceModal(true)}
                    className="text-[11px] bg-gray-100 text-gray-700 px-2 py-1.5 rounded-lg font-bold"
                  >
                    수동수정
                  </button>
                  <button
                    onClick={() => setStockModal({ open: true, item: null })}
                    className="text-[11px] bg-slate-900 text-white hover:bg-slate-800 transition px-2.5 py-1.5 rounded-lg font-bold"
                  >
                    + 종목추가
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {filteredStocks.map((st) => {
                  const isUsd = isUsdStock(st);
                  const evalRaw = (st.shares || 0) * (st.currentPrice || 0);
                  const costRaw = (st.shares || 0) * (st.avgPrice || 0);
                  const profitRaw = evalRaw - costRaw;
                  const rate = costRaw > 0 ? (profitRaw / costRaw) * 100 : 0;
                  const evalKrw = getStockEvalKrw(st, usdKrwRate);
                  return (
                    <div
                      key={st.id}
                      className="p-3 bg-[#f8fbfa] rounded-xl border border-gray-100 flex justify-between items-center gap-2"
                    >
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-emerald-700">
                            {st.owner}
                          </span>
                          {isUsd && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">
                              USD
                            </span>
                          )}
                          <span className="text-xs font-extrabold text-gray-900 truncate">
                            {st.name}
                          </span>
                          {st.code && st.code !== '-' && (
                            <span className="text-[10px] text-gray-400 font-semibold">
                              ({st.code})
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-gray-500 mt-0.5">
                          보유 {st.shares}주 · 평단{' '}
                          {formatStockUnitPrice(st.avgPrice, st)} · 현재가{' '}
                          <b className="text-gray-800">
                            {formatStockUnitPrice(st.currentPrice, st)}
                          </b>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-xs font-black text-gray-900 block">
                            {isUsd
                              ? formatUsd(evalRaw)
                              : `${Math.round(evalRaw).toLocaleString()}원`}
                          </span>
                          <span
                            className={`text-[11px] font-extrabold block ${
                              profitRaw >= 0 ? 'text-red-500' : 'text-blue-500'
                            }`}
                          >
                            {formatStockSignedAmount(profitRaw, st)} (
                            {rate >= 0 ? '+' : ''}
                            {rate.toFixed(2)}%)
                          </span>
                          {isUsd && (
                            <span className="text-[10px] text-gray-400 font-semibold block">
                              ≈ {evalKrw.toLocaleString()}원
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() =>
                            setStockModal({ open: true, item: st })
                          }
                          className="text-gray-400 hover:text-emerald-700"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => deleteStock(st.id)}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 추가 매수 평단가 자동 계산기 */}
              {stocks.length > 0 && (
                <div
                  ref={stockCalcRef}
                  className="mt-2 p-3.5 bg-slate-100 rounded-2xl flex flex-col gap-2.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-emerald-700 flex items-center gap-1">
                      <Calculator size={14} /> 추가 매수 평단가 계산기
                    </span>
                    {pendingAssetTxId && (
                      <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold">
                        달력 매수건 연동됨 · 수량 확인 후 반영
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <select
                      value={calcStockId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setCalcStockId(nextId);
                        const nextSt = stocks.find(
                          (s) => String(s.id) === String(nextId)
                        );
                        if (nextSt?.currentPrice) {
                          setAddPrice(
                            isUsdStock(nextSt)
                              ? formatDecimalCommaNumber(nextSt.currentPrice, 2)
                              : formatCommaNumber(nextSt.currentPrice)
                          );
                        }
                      }}
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200"
                    >
                      {stocks.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                          {isUsdStock(s) ? ' ($)' : ''}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      value={addShares}
                      onChange={(e) => setAddShares(e.target.value)}
                      placeholder="추가 수량"
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200"
                    />
                    <input
                      type="text"
                      inputMode={isCalcStockUsd ? 'decimal' : 'numeric'}
                      value={
                        isCalcStockUsd
                          ? formatDecimalCommaNumber(addPrice, 2)
                          : formatCommaNumber(addPrice)
                      }
                      onChange={(e) =>
                        setAddPrice(
                          isCalcStockUsd
                            ? formatDecimalCommaNumber(e.target.value, 2)
                            : formatCommaNumber(e.target.value)
                        )
                      }
                      placeholder={isCalcStockUsd ? '매수 단가 ($)' : '매수 단가 (원)'}
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200 text-right"
                    />
                  </div>
                  {targetCalcStock && (
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-gray-700 font-medium flex justify-between items-center bg-white/80 px-3 py-2 rounded-lg">
                        <span>
                          기존 평단:{' '}
                          <b>
                            {formatStockUnitPrice(
                              targetCalcStock.avgPrice,
                              targetCalcStock
                            )}
                          </b>{' '}
                          ({targetCalcStock.shares}주)
                        </span>
                        <span className="text-emerald-700 font-black">
                          ➔ 예상 평단:{' '}
                          {formatStockUnitPrice(newAvgPrice, targetCalcStock)} (총{' '}
                          {newTotalShares}주)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyAddBuyToPortfolio}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-xl text-xs font-extrabold transition shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Check size={14} className="text-emerald-400" />
                        추가 매수 내역 포트폴리오에 반영하기
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 5. 설정 탭 ==================== */}
        {activeTab === 'settings' && (
          <div className="flex flex-col gap-4">
            {/* 부부 실시간 공유방 코드 설정 */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col gap-3">
              <span className="text-sm font-black text-gray-900">
                🔗 부부 실시간 클라우드 공유 코드
              </span>
              <p className="text-xs text-gray-500">
                남편과 아내가 동일한 방 코드를 입력하면 모든 가계부·통장·주식
                내역이 1초 만에 실시간 연동됩니다.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tempRoomCode}
                  onChange={(e) => setTempRoomCode(e.target.value)}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm font-extrabold text-emerald-700 bg-[#f8fbfa]"
                />
                <button
                  onClick={() => {
                    const nextCode = String(tempRoomCode || '').trim();
                    if (!nextCode) {
                      alert('공유 코드를 입력해 주세요.');
                      return;
                    }
                    if (nextCode === roomCode) {
                      alert(`이미 [${nextCode}] 공유방을 사용 중이에요.`);
                      return;
                    }
                    setRoomCode(nextCode);
                    alert(
                      `공유 코드가 [${nextCode}]로 변경되었습니다.\n이전 방 데이터는 그대로 안전하게 보관되며, [${nextCode}]의 고유 데이터를 불러옵니다.`
                    );
                  }}
                  className="bg-slate-900 text-white hover:bg-slate-800 transition px-4 py-2 rounded-xl text-xs font-bold"
                >
                  코드 변경
                </button>
              </div>
            </div>

            {/* 목표 금액 및 월 생활비 예산 설정 */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col gap-3">
              <span className="text-sm font-black text-gray-900">
                🎯 목표 순자산 및 월 예산 설정
              </span>
              <div className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-600">
                    목표 순자산 (원)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={targetAsset ? Number(targetAsset).toLocaleString('ko-KR') : ''}
                    onChange={(e) => {
                      const v = parseCommaNumber(e.target.value);
                      setTargetAsset(v);
                      syncToCloud({ targetAsset: v });
                    }}
                    className="border rounded-lg px-3 py-1.5 font-extrabold text-right w-44"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-600">
                    월 생활비 목표 예산 (원)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={monthlyBudget ? Number(monthlyBudget).toLocaleString('ko-KR') : ''}
                    onChange={(e) => {
                      const v = parseCommaNumber(e.target.value);
                      setMonthlyBudget(v);
                      syncToCloud({ monthlyBudget: v });
                    }}
                    className="border rounded-lg px-3 py-1.5 font-extrabold text-right w-44"
                  />
                </div>
              </div>
            </div>

            {/* 월급날 루틴 · 고정지출 마스터 관리 (접기/펼치기 지원) */}
            <div className="bg-white rounded-[24px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
              <div className="flex justify-between items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsRoutineOpen((prev) => !prev)}
                  className="flex-1 text-left min-w-0"
                >
                  <span className="text-sm font-black text-[#191F28] flex items-center gap-1.5 flex-wrap">
                    월급날 루틴 · 고정지출 설정
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#F2F4F6] text-slate-600">
                      {fixedExpenses.length}건
                    </span>
                    {hasUnsavedRoutine && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-extrabold">
                        저장 필요
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium block mt-0.5 truncate">
                    매월 {paycheckPlan.payday || 21}일 기준 · 고정수입 {Number(paycheckPlan.wifeIncome || 0) + Number(paycheckPlan.husbandIncome || 0)}만 · 항목 {fixedExpenses.length}건
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isSettingsRoutineOpen && (
                    <button
                      type="button"
                      onClick={() => setFixedModal({ open: true, item: null })}
                      className="text-[11px] bg-[#191F28] text-white hover:bg-slate-800 px-2.5 py-1.5 rounded-xl font-extrabold transition"
                    >
                      + 추가
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsSettingsRoutineOpen((prev) => !prev)}
                    className="text-[11px] font-extrabold text-slate-500 px-2.5 py-1.5 rounded-xl bg-[#F2F4F6] hover:bg-slate-200 transition"
                  >
                    {isSettingsRoutineOpen ? '접기 ▲' : '펼치기 ▼'}
                  </button>
                </div>
              </div>

              {isSettingsRoutineOpen && (
                <>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-[#F8FAFC] rounded-xl p-2.5">
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">
                    급여일 (매월)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={paycheckPlan.payday || 21}
                    onChange={(e) => {
                      const next = {
                        ...paycheckPlan,
                        payday: Math.min(31, Math.max(1, Number(e.target.value) || 21)),
                      };
                      setPaycheckPlan(next);
                      setHasUnsavedRoutine(true);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 font-extrabold text-right"
                  />
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-2.5">
                  <label className="text-[10px] font-bold text-pink-600 block mb-1">
                    아내 고정수입(만)
                  </label>
                  <input
                    type="number"
                    value={paycheckPlan.wifeIncome}
                    onChange={(e) => {
                      setPaycheckPlan({ ...paycheckPlan, wifeIncome: e.target.value });
                      setHasUnsavedRoutine(true);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 font-extrabold text-right"
                  />
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-2.5">
                  <label className="text-[10px] font-bold text-blue-600 block mb-1">
                    남편 고정수입(만)
                  </label>
                  <input
                    type="number"
                    value={paycheckPlan.husbandIncome}
                    onChange={(e) => {
                      setPaycheckPlan({ ...paycheckPlan, husbandIncome: e.target.value });
                      setHasUnsavedRoutine(true);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1 font-extrabold text-right"
                  />
                </div>
              </div>

              {/* 생활비 전월 잔액 자동 이월 (Rollover) ON/OFF 토글 */}
              <label className="flex items-center justify-between bg-[#F8FAFC] rounded-2xl px-3.5 py-2.5 cursor-pointer">
                <div>
                  <span className="text-xs font-extrabold text-[#191F28] block">
                    생활비 전월 잔액 자동 이월
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    전달에 덜 쓴 생활비(예: 80만 사용 시 +20만)를 다음 달 예산에 합산
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={paycheckPlan.enableRollover !== false}
                  onChange={(e) => {
                    setPaycheckPlan({ ...paycheckPlan, enableRollover: e.target.checked });
                    setHasUnsavedRoutine(true);
                  }}
                  className="accent-emerald-600 w-4 h-4 shrink-0"
                />
              </label>

              {fixedExpenses.length === 0 ? (
                <div className="text-xs text-slate-400 bg-[#F8FAFC] rounded-2xl p-3.5 text-center font-medium">
                  등록된 고정 항목이 없습니다. 우측 상단 &apos;+ 항목 추가&apos;로 등록해 주세요.
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {fixedExpenses.map((fx) => {
                    const liveAmt = getEffectiveFixedAmount(fx);
                    return (
                      <div
                        key={fx.id}
                        className="flex justify-between items-center text-xs px-3 py-2 bg-[#F8FAFC] rounded-xl gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#191F28] truncate block">
                            [{fx.owner}] {fx.name}
                            {fx.linkedLoanId ? ' (금리연동)' : ''}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {fx.kind || '고정지출'} · {fx.accountTag || '-'} · {fx.payType || '통장이체'}
                          </span>
                          {fx.targetAccountId && (
                            <span className="text-[10px] font-bold text-emerald-600 block">
                              → {(() => {
                                const acc = accounts.find((a) => String(a.id) === String(fx.targetAccountId));
                                return acc
                                  ? `${acc.bank ? acc.bank + ' ' : ''}${acc.name}`
                                  : fx.targetAccountName || '연결 통장';
                              })()} 자동 합산
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black text-[#191F28]">
                            {liveAmt.toLocaleString()}원
                          </span>
                          <button
                            type="button"
                            onClick={() => setFixedModal({ open: true, item: fx })}
                            className="text-emerald-600 font-bold"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteFixedExpense(fx.id)}
                            className="text-rose-500 font-bold"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 명확한 [고정 루틴 저장하기] 버튼 */}
              <button
                type="button"
                onClick={handleSaveRoutineSettings}
                className="w-full py-3 rounded-2xl bg-[#191F28] hover:bg-slate-800 active:scale-[0.99] text-white text-xs font-extrabold transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <Check size={14} className="text-emerald-400" />
                고정 루틴 저장하기
              </button>
              {routineSavedMsg && (
                <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl px-3.5 py-2.5 flex justify-between items-center gap-2 text-xs">
                  <span className="font-bold text-emerald-900">{routineSavedMsg}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('report');
                      setReportSubTab('fixed');
                    }}
                    className="text-[11px] bg-emerald-600 text-white px-2.5 py-1 rounded-xl font-extrabold shrink-0"
                  >
                    리포트 보기
                  </button>
                </div>
              )}
                </>
              )}
            </div>

            {/* Gemini AI API 키 설정 (실시간 AI 소비 분석 & 캡처 사진 자동 인식용) */}
            <div className="bg-white rounded-[24px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black text-[#191F28] flex items-center gap-1.5">
                  <Sparkles size={15} className="text-emerald-600" />
                  Gemini AI API 키 설정
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    getGeminiApiKey()
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {getGeminiApiKey() ? '연결됨' : '미설정'}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                실시간 AI 소비 분석과 영수증·결제 캡처 사진 자동 인식에 사용됩니다. 입력한 키는 현재 기기 브라우저에만 안전하게 저장됩니다.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                  placeholder="AIza... 형식의 Gemini API 키 입력"
                  className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 bg-[#F8FAFC] outline-none focus:border-emerald-500 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem('userGeminiApiKey', customApiKey.trim());
                    alert('Gemini API 키가 저장되었습니다. 이제 실시간 AI 분석을 바로 사용하실 수 있습니다.');
                  }}
                  className="bg-[#191F28] text-white hover:bg-slate-800 transition px-4 py-2 rounded-xl text-xs font-bold shrink-0"
                >
                  저장
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================== 하단 플로팅 유리 독 네비게이션 ==================== */}
      <nav className="fixed bottom-3 left-0 right-0 z-40 px-4 pointer-events-none">
        <div className="max-w-lg mx-auto h-16 bg-white/92 backdrop-blur-xl border border-slate-200/70 rounded-[28px] shadow-[0_8px_32px_rgba(15,23,42,0.10)] grid grid-cols-5 items-center px-2 pointer-events-auto">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center gap-0.5 transition-all ${
              activeTab === 'home' ? 'text-[#191F28] font-black scale-105' : 'text-slate-400 hover:text-slate-600 font-semibold'
            }`}
          >
            <Home size={20} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[10px]">자산</span>
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`flex flex-col items-center gap-0.5 transition-all ${
              activeTab === 'calendar' ? 'text-[#191F28] font-black scale-105' : 'text-slate-400 hover:text-slate-600 font-semibold'
            }`}
          >
            <CalendarIcon size={20} strokeWidth={activeTab === 'calendar' ? 2.5 : 2} />
            <span className="text-[10px]">가계부</span>
          </button>

          <div className="flex justify-center">
            <button
              onClick={() => openAddTxModal(selectedDate)}
              className="w-12 h-12 bg-[#191F28] text-white rounded-2xl shadow-[0_6px_18px_rgba(25,31,40,0.28)] hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center"
            >
              <Plus size={22} strokeWidth={2.5} className="text-emerald-400" />
            </button>
          </div>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex flex-col items-center gap-0.5 transition-all ${
              activeTab === 'report' ? 'text-[#191F28] font-black scale-105' : 'text-slate-400 hover:text-slate-600 font-semibold'
            }`}
          >
            <PieChart size={20} strokeWidth={activeTab === 'report' ? 2.5 : 2} />
            <span className="text-[10px]">리포트</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-0.5 transition-all ${
              activeTab === 'settings' ? 'text-[#191F28] font-black scale-105' : 'text-slate-400 hover:text-slate-600 font-semibold'
            }`}
          >
            <Settings size={20} strokeWidth={activeTab === 'settings' ? 2.5 : 2} />
            <span className="text-[10px]">설정</span>
          </button>
        </div>
      </nav>

      {/* ==================== 모달창 영역 ==================== */}
      {/* 1) 영수증 입력/수정 모달 (토스/카카오뱅크 스타일 바텀시트 + 터치 스와이프 닫기 & 새로고침 원천차단) */}
      {isTxModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTxModalOpen(false);
          }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end justify-center transition-all touch-none select-none"
          style={{ overscrollBehavior: 'contain' }}
        >
          <form
            onSubmit={handleSaveTx}
            style={{
              transform: `translateY(${sheetTranslateY}px)`,
              transition: isDraggingSheet ? 'none' : 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              overscrollBehavior: 'contain',
            }}
            className="bg-white rounded-t-[32px] p-5 sm:p-6 w-full max-w-lg flex flex-col gap-3.5 shadow-[0_-12px_48px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-y-auto"
          >
            {/* 바텀시트 전용 상단 그립 핸들 터치 영역 (손가락으로 아래로 슥 내리면 부드럽게 닫힘) */}
            <div
              onTouchStart={handleSheetTouchStart}
              onTouchMove={handleSheetTouchMove}
              onTouchEnd={handleSheetTouchEnd}
              className="w-full pt-1 pb-3 flex justify-center cursor-grab active:cursor-grabbing touch-none -mt-2"
            >
              <div className="w-12 h-1.5 bg-slate-300 hover:bg-slate-400 active:bg-slate-500 rounded-full transition-colors" />
            </div>

            <div className="flex justify-between items-center pb-2 border-b border-slate-100 shrink-0">
              <span className="font-black text-slate-900 text-base">
                {editingTx ? '내역 수정' : '새 가계부 내역 입력'}
              </span>
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* 캡처 사진 또는 카드 결제 문자 자동 완성 박스 */}
            {!editingTx && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex justify-between items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Sparkles size={12} className="text-emerald-600 shrink-0" /> 캡처·문자 자동입력
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <label className="cursor-pointer text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-1 rounded-lg font-bold hover:bg-slate-100 transition flex items-center gap-1 whitespace-nowrap shrink-0">
                      <Camera size={12} className="text-emerald-600 shrink-0" />
                      <span>사진 선택</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSingleImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleAnalyzeSingleSms}
                      disabled={isSmsParsing || !smsText.trim()}
                      className="text-[11px] bg-slate-900 text-white px-2.5 py-1 rounded-lg font-bold hover:bg-slate-800 disabled:opacity-40 transition whitespace-nowrap shrink-0"
                    >
                      {isSmsParsing ? 'AI 분석중...' : '⚡ 자동채우기'}
                    </button>
                  </div>
                </div>
                <textarea
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  placeholder="예: 점심 9천원, 커피 5,500원 또는 결제 알림 문자·캡처 사진"
                  rows={2}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-medium resize-none focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>
            )}

            <div>
              <label className="font-extrabold text-slate-600 block mb-1.5 text-[11px]">거래 구분</label>
              <div className="grid grid-cols-5 gap-1">
                {[
                  {
                    key: 'living',
                    label: '생활비',
                    active: txForm.type === '지출' && !txForm.isFixed,
                    color: 'bg-rose-500 text-white',
                    onClick: () =>
                      setTxForm({
                        ...txForm,
                        type: '지출',
                        isFixed: false,
                        fundingSource: '생활비',
                        fixedAccount: '',
                      }),
                  },
                  {
                    key: 'fixed',
                    label: '고정지출',
                    active: txForm.type === '지출' && txForm.isFixed,
                    color: 'bg-blue-600 text-white',
                    onClick: () =>
                      setTxForm({
                        ...txForm,
                        type: '지출',
                        isFixed: true,
                        fundingSource: '고정지출',
                      }),
                  },
                  {
                    key: 'saving',
                    label: '저축·투자',
                    active: txForm.type === '저축/투자',
                    color: 'bg-teal-600 text-white',
                    onClick: () =>
                      setTxForm({
                        ...txForm,
                        type: '저축/투자',
                        isFixed: false,
                        fundingSource: '저축투자',
                      }),
                  },
                  {
                    key: 'loanrepay',
                    label: '대출상환',
                    active: txForm.type === '대출상환',
                    color: 'bg-purple-600 text-white',
                    onClick: () =>
                      setTxForm({
                        ...txForm,
                        type: '대출상환',
                        isFixed: false,
                        fundingSource: '대출상환',
                        category: '대출상환',
                        linkedLoanId: txForm.linkedLoanId || (loans[0] ? String(loans[0].id) : ''),
                        linkedReId: txForm.linkedReId || (realEstates[0] ? String(realEstates[0].id) : ''),
                        memo: txForm.memo || (loans[0] ? `${loans[0].name} 원금 상환` : '대출 원금 상환'),
                      }),
                  },
                  {
                    key: 'income',
                    label: '수입',
                    active: txForm.type === '수입',
                    color: 'bg-emerald-600 text-white',
                    onClick: () =>
                      setTxForm({
                        ...txForm,
                        type: '수입',
                        isFixed: false,
                        category: '급여',
                      }),
                  },
                ].map((t) => (
                  <button
                    type="button"
                    key={t.key}
                    onClick={t.onClick}
                    className={`py-2 rounded-xl text-[11px] font-extrabold transition ${
                      t.active ? t.color : 'bg-[#F2F4F6] text-slate-500 hover:bg-slate-200/70'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {txForm.type === '대출상환' && (
                <div className="mt-2 bg-purple-50/70 border border-purple-200/70 rounded-2xl p-3 flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-extrabold text-purple-800">
                      상환할 대출 (잔액 자동 차감 · 월 이자 자동 감소)
                    </label>
                    <select
                      value={txForm.linkedLoanId || ''}
                      onChange={(e) =>
                        setTxForm({ ...txForm, linkedLoanId: e.target.value })
                      }
                      className="bg-white border border-purple-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#191F28] outline-none"
                    >
                      {loans.length === 0 ? (
                        <option value="">등록된 대출 없음</option>
                      ) : (
                        loans.map((ln) => (
                          <option key={ln.id} value={String(ln.id)}>
                            {ln.name} (잔액 {(ln.amount / 10000).toLocaleString()}만 · 연 {ln.rate}%)
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-extrabold text-emerald-700">
                      함께 늘릴 보증금 (상환액만큼 내 보증금 자동 증가)
                    </label>
                    <select
                      value={txForm.linkedReId || ''}
                      onChange={(e) =>
                        setTxForm({ ...txForm, linkedReId: e.target.value })
                      }
                      className="bg-white border border-emerald-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#191F28] outline-none"
                    >
                      <option value="">보증금 연동 안 함</option>
                      {realEstates.map((re) => (
                        <option key={re.id} value={String(re.id)}>
                          {re.name} (현재 {(re.amount / 10000).toLocaleString()}만원)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* 금액 입력칸 (실시간 천 단위 콤마 서식 적용) */}
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                placeholder="금액 (원)"
                value={txForm.amount}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^\d]/g, '');
                  const formatted = raw ? Number(raw).toLocaleString('ko-KR') : '';
                  setTxForm({ ...txForm, amount: formatted });
                }}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-extrabold text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                required
              />
              <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">원</span>
            </div>

            <input
              type="text"
              placeholder="내용 (예: 마트 장보기, 식당 이름)"
              value={txForm.memo}
              onChange={(e) => {
                const newMemo = e.target.value;
                const guessed = classifyKoreanMerchant(newMemo);
                setTxForm((prev) => ({
                  ...prev,
                  memo: newMemo,
                  category:
                    guessed !== '용돈/기타' ? guessed : prev.category,
                }));
              }}
              className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
            />

            <input
              type="text"
              placeholder="특이사항 (선택)"
              value={txForm.note || ''}
              onChange={(e) => setTxForm({ ...txForm, note: e.target.value })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
            />

            <input
              type="date"
              value={txForm.date}
              onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
              required
            />

            {txForm.type !== '대출상환' && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={txForm.owner}
                  onChange={(e) =>
                    setTxForm({ ...txForm, owner: e.target.value })
                  }
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-white"
                >
                  <option value="공동">공동</option>
                  <option value="남편">남편</option>
                  <option value="아내">아내</option>
                </select>
                <select
                  value={txForm.category}
                  onChange={(e) =>
                    setTxForm({ ...txForm, category: e.target.value })
                  }
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-white"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 결제수단 원터치 선택 (연말정산 카드 공제 자동 집계 연동) */}
            {txForm.type === '지출' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold text-slate-600">
                  결제수단 (선택)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = txForm.paymentMethod === pm;
                    return (
                      <button
                        type="button"
                        key={pm}
                        onClick={() =>
                          setTxForm({
                            ...txForm,
                            paymentMethod: active ? '' : pm,
                          })
                        }
                        className={`py-2 rounded-xl text-[11px] font-extrabold transition border ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pm}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 목적통장(출금 통장) 연동: 부모님 용돈 · 경조사비 등 적립 통장에서 출금 시 잔액 자동 차감 */}
            {txForm.type === '지출' && accounts.length > 0 && (
              <div className="flex flex-col gap-1 bg-amber-50/70 border border-amber-200/70 rounded-2xl p-3">
                <label className="text-[11px] font-extrabold text-amber-800">
                  목적통장에서 출금 (선택 · 통장 잔액 자동 차감)
                </label>
                <select
                  value={txForm.linkedAccountId || ''}
                  onChange={(e) => {
                    const nextAccId = e.target.value;
                    setTxForm({
                      ...txForm,
                      linkedAccountId: nextAccId,
                      fundingSource: nextAccId
                        ? '목적통장'
                        : txForm.isFixed
                        ? '고정지출'
                        : '생활비',
                      isFixed: nextAccId ? false : txForm.isFixed,
                    });
                  }}
                  className="bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#191F28] outline-none"
                >
                  <option value="">선택 안 함 (일반 지출 · 잔액 연동 없음)</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={String(acc.id)}>
                      {acc.bank ? `${acc.bank} · ` : ''}{acc.name} (잔액 {acc.balance.toLocaleString()}원)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 고정지출일 때 담당 통장 선택 (카드값 통장별 정산 연동) */}
            {txForm.type === '지출' && txForm.isFixed && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold text-slate-600">
                  담당 고정지출 통장
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {['토스(남편고정)', '우리(아내고정)'].map((acc) => {
                    const active = txForm.fixedAccount === acc;
                    return (
                      <button
                        type="button"
                        key={acc}
                        onClick={() =>
                          setTxForm({
                            ...txForm,
                            fixedAccount: active ? '' : acc,
                          })
                        }
                        className={`py-2 rounded-xl text-[11px] font-extrabold transition border ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {acc}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 저축·투자 또는 대출상환일 때: 남은 생활비 예산에서 빼서 쓰기 (다음 달 중복 이월 방지!) */}
            {(txForm.type === '저축/투자' || txForm.type === '대출상환') && (
              <label className="flex items-center gap-2 text-xs font-bold text-teal-800 bg-teal-50/70 border border-teal-200/70 px-3 py-2.5 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={txForm.useLivingBudget || false}
                  onChange={(e) =>
                    setTxForm({ ...txForm, useLivingBudget: e.target.checked })
                  }
                  className="accent-teal-600 w-4 h-4 shrink-0"
                />
                <span>
                  남은 생활비 예산에서 빼서 쓰기{' '}
                  <span className="text-[10px] text-teal-600 font-semibold block">
                    체크 시 이번 달 생활비 잔액에서 차감되어 다음 달 중복 이월 방지
                  </span>
                </span>
              </label>
            )}

            {/* 수입일 때 성과급(Extra) 체크 (아내 SPY / 남편 금 투자 재원 자동 집계) */}
            {txForm.type === '수입' && (
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50/70 px-3 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={txForm.isExtra || false}
                  onChange={(e) =>
                    setTxForm({ ...txForm, isExtra: e.target.checked })
                  }
                  className="accent-emerald-600"
                />
                성과급 · 추가 수입으로 분류 (목표 달성 계산기에 반영)
              </label>
            )}

            {txForm.type === '지출' && (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="flex items-center gap-2 text-xs font-bold text-gray-600">
                  <input
                    type="checkbox"
                    checked={txForm.isFixed || false}
                    onChange={(e) =>
                      setTxForm({ ...txForm, isFixed: e.target.checked })
                    }
                    className="accent-emerald-600"
                  />
                  매달 나가는 고정비
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-gray-600">
                  <input
                    type="checkbox"
                    checked={txForm.isSpecial}
                    onChange={(e) =>
                      setTxForm({ ...txForm, isSpecial: e.target.checked })
                    }
                    className="accent-emerald-600"
                  />
                  비정기 · 특별 지출
                </label>
              </div>
            )}
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98] transition py-3 rounded-2xl text-xs font-extrabold shadow-md mt-1"
            >
              저장하기
            </button>
          </form>
        </div>
      )}

      {/* 1-2) 캡처 이미지 및 카드 결제 문자 여러 건 일괄 입력 모달 */}
      {isBulkSmsModalOpen && (
        <div
          onPaste={handleBulkPaste}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl p-6 w-full max-w-md flex flex-col gap-3.5 shadow-2xl max-h-[90vh] overflow-y-auto text-xs border border-slate-100">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <span className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                <Sparkles size={16} className="text-emerald-600" /> 캡처 사진 · 결제 문자 일괄 입력
              </span>
              <button onClick={() => setIsBulkSmsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-slate-500 leading-relaxed font-medium">
              카드 앱·통장 내역 캡처 사진을 올리거나(Ctrl+V 붙여넣기 가능) 승인 문자를 붙여넣으시면 자동으로 리스트로 정리합니다.
            </p>

            {/* 캡처 이미지 업로드 영역 */}
            <div className="flex flex-col gap-2">
              <label className="cursor-pointer border-2 border-dashed border-slate-200 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/30 rounded-2xl p-3.5 flex flex-col items-center justify-center gap-1.5 transition">
                <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-emerald-600">
                  <ImageIcon size={16} />
                </div>
                <span className="font-extrabold text-slate-700 text-xs">
                  결제 내역 캡처본 사진 추가 (여러 장 가능)
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  클릭해서 사진 선택 또는 화면 캡처 후 Ctrl+V 붙여넣기
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleBulkImageSelect}
                  className="hidden"
                />
              </label>

              {bulkImages.length > 0 && (
                <div className="flex gap-2 overflow-x-auto py-1">
                  {bulkImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 group"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setBulkImages((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 hover:bg-red-500 transition"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <textarea
              value={bulkSmsText}
              onChange={(e) => setBulkSmsText(e.target.value)}
              rows={4}
              placeholder={`[문자 입력 예시 - 사진만 올리실 경우 비워두셔도 됩니다]\n[신한체크] 11/03 13:20 현대백화점 54,000원 승인\n[KB국민] 11/03 20:15 쿠팡 38,500원`}
              className="w-full border border-slate-200 rounded-2xl p-3 text-xs font-medium resize-y focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={handleAnalyzeBulkSms}
              disabled={
                isBulkSmsLoading ||
                (!bulkSmsText.trim() && bulkImages.length === 0)
              }
              className="bg-slate-900 text-white py-2.5 rounded-xl font-extrabold hover:bg-slate-800 disabled:opacity-40 transition shadow-sm"
            >
              {isBulkSmsLoading
                ? '🤖 캡처·문자 내역 AI 분석 및 리스트 정리 중...'
                : '🔍 내역 자동 분석해서 리스트 정리하기'}
            </button>

            {parsedBulkItems.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
                  <div className="flex flex-col">
                    <span className="font-extrabold text-gray-800 text-xs">
                      자동 정리된 내역 ({parsedBulkItems.length}건)
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      저장할 명의를 선택해 주세요.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-600">명의:</span>
                    <div className="flex bg-white p-0.5 rounded-xl border border-slate-200">
                      {['공동', '남편', '아내'].map((ow) => (
                        <button
                          type="button"
                          key={ow}
                          onClick={() => setBulkOwner(ow)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all ${
                            bulkOwner === ow
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {ow}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {/* 일괄 등록 결제수단 원터치 선택 (카드값 정산 자동 연동) */}
                <div className="flex items-center justify-between gap-1.5 bg-slate-50 px-2.5 py-2 rounded-2xl border border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-600 shrink-0">결제수단:</span>
                  <div className="flex gap-1 flex-wrap justify-end">
                    {PAYMENT_METHODS.map((pm) => {
                      const active = bulkPaymentMethod === pm;
                      return (
                        <button
                          type="button"
                          key={pm}
                          onClick={() => setBulkPaymentMethod(active ? '' : pm)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition border ${
                            active
                              ? 'bg-[#191F28] text-white border-[#191F28]'
                              : 'bg-white text-slate-500 border-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {pm}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {/* 중복 의심 자동 감지 안내 배너 */}
                {(() => {
                  const dupCount = parsedBulkItems.filter((it) => it.isDuplicate).length;
                  if (dupCount === 0) return null;
                  return (
                    <div className="bg-amber-50 border border-amber-200/80 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-amber-900">
                        중복 의심 {dupCount}건이 자동 체크 해제되었습니다.
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setParsedBulkItems((prev) =>
                              prev.map((it) => ({ ...it, selected: !it.isDuplicate }))
                            )
                          }
                          className="text-[10px] font-extrabold bg-white border border-amber-300 text-amber-800 px-2 py-0.5 rounded-lg hover:bg-amber-100 transition"
                        >
                          중복 제외만
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setParsedBulkItems((prev) =>
                              prev.map((it) => ({ ...it, selected: true }))
                            )
                          }
                          className="text-[10px] font-extrabold bg-amber-600 text-white px-2 py-0.5 rounded-lg hover:bg-amber-700 transition"
                        >
                          전체 선택
                        </button>
                      </div>
                    </div>
                  );
                })()}
                {parsedBulkItems.map((item, idx) => {
                  const isChecked = item.selected !== false;
                  return (
                  <div
                    key={idx}
                    className={`flex flex-col gap-1.5 p-3 rounded-2xl border transition ${
                      item.isDuplicate
                        ? isChecked
                          ? 'bg-amber-50/70 border-amber-300'
                          : 'bg-amber-50/40 border-amber-200/70 opacity-65'
                        : isChecked
                        ? 'bg-[#f8fbfa] border-gray-100'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    {item.isDuplicate && (
                      <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-700">
                        <span>중복 의심 · {item.duplicateHint}</span>
                        <span>{isChecked ? '포함됨' : '저장 제외'}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = { ...next[idx], selected: e.target.checked };
                          setParsedBulkItems(next);
                        }}
                        className="accent-emerald-600 w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={item.memo}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = { ...next[idx], memo: e.target.value };
                          setParsedBulkItems(next);
                        }}
                        className="font-bold text-slate-800 placeholder:font-medium placeholder:text-slate-400 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs flex-1 min-w-0"
                        placeholder="내용"
                      />
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = {
                            ...next[idx],
                            category: e.target.value,
                          };
                          setParsedBulkItems(next);
                        }}
                        className="border border-slate-200 rounded-lg px-2 py-1 font-bold text-xs text-slate-800 bg-white shrink-0"
                      >
                        {ALL_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setParsedBulkItems((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-slate-400 hover:text-red-500 p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = { ...next[idx], date: e.target.value };
                          setParsedBulkItems(next);
                        }}
                        className="text-xs text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1 font-bold"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.amount ? Number(item.amount).toLocaleString('ko-KR') : ''}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = {
                            ...next[idx],
                            amount: parseCommaNumber(e.target.value),
                          };
                          setParsedBulkItems(next);
                        }}
                        className="text-xs text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1 font-bold w-24 text-right placeholder:font-medium placeholder:text-slate-400"
                      />
                      <input
                        type="text"
                        value={item.note || ''}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = { ...next[idx], note: e.target.value };
                          setParsedBulkItems(next);
                        }}
                        placeholder="특이사항 (선택)"
                        className="text-xs text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1 font-bold placeholder:font-medium placeholder:text-slate-400 flex-1 min-w-0"
                      />
                    </div>
                  </div>
                  );
                })}
                {(() => {
                  const selectedCount = parsedBulkItems.filter(
                    (it) => it.selected !== false && Number(it.amount) > 0
                  ).length;
                  return (
                    <button
                      type="button"
                      onClick={handleSaveBulkSmsItems}
                      disabled={selectedCount === 0}
                      className="bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition py-2.5 rounded-xl font-extrabold mt-1"
                    >
                      선택한 {selectedCount}건 가계부에 일괄 저장하기
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2) 통장 수정/추가 모달 */}
      {accountModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={saveAccount}
            className="bg-white rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm">
                통장·계좌 {accountModal.item ? '수정' : '추가'}
              </span>
              <button
                type="button"
                onClick={() => setAccountModal({ open: false, item: null })}
              >
                <X size={18} />
              </button>
            </div>
            <select
              name="owner"
              defaultValue={accountModal.item?.owner || '공동'}
              className="border rounded-xl px-3 py-2 font-bold"
            >
              <option value="남편">남편</option>
              <option value="아내">아내</option>
              <option value="공동">공동</option>
            </select>
            <input
              name="bank"
              defaultValue={accountModal.item?.bank || ''}
              placeholder="은행명 (예: 신한은행, 토스뱅크)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="name"
              defaultValue={accountModal.item?.name || ''}
              placeholder="통장 별칭 (예: 부부 생활비 통장)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="balance"
              type="text"
              inputMode="numeric"
              defaultValue={
                accountModal.item?.balance
                  ? Number(accountModal.item.balance).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value = formatCommaNumber(e.target.value);
              }}
              placeholder="현재 잔액 (원)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="rate"
              type="number"
              step="0.1"
              defaultValue={accountModal.item?.rate || 0.1}
              placeholder="연 이율 (%)"
              className="border rounded-xl px-3 py-2 font-bold"
            />
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold"
            >
              저장
            </button>
          </form>
        </div>
      )}

      {/* 3) 대출 수정/추가 모달 */}
      {loanModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={saveLoan}
            className="bg-white rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm">
                대출 항목 {loanModal.item ? '수정' : '추가'}
              </span>
              <button
                type="button"
                onClick={() => setLoanModal({ open: false, item: null })}
              >
                <X size={18} />
              </button>
            </div>
            <select
              name="owner"
              defaultValue={loanModal.item?.owner || '공동'}
              className="border rounded-xl px-3 py-2 font-bold"
            >
              <option value="공동">공동</option>
              <option value="남편">남편</option>
              <option value="아내">아내</option>
            </select>
            <input
              name="name"
              defaultValue={loanModal.item?.name || ''}
              placeholder="대출명 (예: 전세자금대출)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="amount"
              type="text"
              inputMode="numeric"
              defaultValue={
                loanModal.item?.amount
                  ? Number(loanModal.item.amount).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value = formatCommaNumber(e.target.value);
              }}
              placeholder="대출 잔액 (원)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="rate"
              type="number"
              step="0.01"
              defaultValue={loanModal.item?.rate || 3.5}
              placeholder="대출 금리 (%)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold"
            >
              저장
            </button>
          </form>
        </div>
      )}

      {/* 4) 부동산/보증금 모달 */}
      {reModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={saveRealEstate}
            className="bg-white rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm">
                부동산·보증금 {reModal.item ? '수정' : '추가'}
              </span>
              <button
                type="button"
                onClick={() => setReModal({ open: false, item: null })}
              >
                <X size={18} />
              </button>
            </div>
            <select
              name="owner"
              defaultValue={reModal.item?.owner || '공동'}
              className="border rounded-xl px-3 py-2 font-bold"
            >
              <option value="공동">공동</option>
              <option value="남편">남편</option>
              <option value="아내">아내</option>
            </select>
            <input
              name="name"
              defaultValue={reModal.item?.name || ''}
              placeholder="자산명 (예: 송도 아파트 전세보증금)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="amount"
              type="text"
              inputMode="numeric"
              defaultValue={
                reModal.item?.amount
                  ? Number(reModal.item.amount).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value = formatCommaNumber(e.target.value);
              }}
              placeholder="금액 (원)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold"
            >
              저장
            </button>
          </form>
        </div>
      )}

      {/* 5) 주식/ETF 개별 수정/추가 모달 (국내 6자리 코드 & 미국 티커·달러 지원) */}
      {stockModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            key={stockModal.item?.id || 'new'}
            onSubmit={saveStock}
            className="bg-white rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm">
                주식·ETF 종목 {stockModal.item ? '수정' : '추가'}
              </span>
              <button
                type="button"
                onClick={() => setStockModal({ open: false, item: null })}
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setStockModalCurrency('KRW')}
                className={`py-1.5 rounded-lg font-extrabold transition ${
                  stockModalCurrency === 'KRW'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                국내 · 원화 (₩)
              </button>
              <button
                type="button"
                onClick={() => setStockModalCurrency('USD')}
                className={`py-1.5 rounded-lg font-extrabold transition ${
                  stockModalCurrency === 'USD'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                미국 · 달러 ($)
              </button>
            </div>
            <select
              name="owner"
              defaultValue={stockModal.item?.owner || '공동'}
              className="border rounded-xl px-3 py-2 font-bold"
            >
              <option value="남편">남편</option>
              <option value="아내">아내</option>
              <option value="공동">공동</option>
            </select>
            <input
              name="name"
              defaultValue={stockModal.item?.name || ''}
              onBlur={(e) => {
                if (!stockModal.item?.id) {
                  const val = e.target.value.trim().toUpperCase();
                  if (KNOWN_US_TICKER_SET.has(val)) {
                    setStockModalCurrency('USD');
                  }
                }
              }}
              placeholder={
                stockModalCurrency === 'USD'
                  ? '미국 종목명 또는 티커 (QQQM, SPYM, VOO)'
                  : '종목명 (삼성전자, TIGER 미국S&P500)'
              }
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="code"
              defaultValue={
                stockModal.item?.code && stockModal.item?.code !== '-'
                  ? stockModal.item.code
                  : ''
              }
              placeholder={
                stockModalCurrency === 'USD'
                  ? '미국 티커 (선택, 비워두면 이름으로 자동검색)'
                  : '종목코드 6자리 (선택, 비워두면 이름으로 자동검색)'
              }
              className="border rounded-xl px-3 py-2 font-bold"
            />
            <input
              name="shares"
              type="number"
              step="any"
              defaultValue={stockModal.item?.shares || ''}
              placeholder="보유 수량 (소수점 입력 가능)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="avgPrice"
              type="text"
              inputMode={stockModalCurrency === 'USD' ? 'decimal' : 'numeric'}
              defaultValue={
                stockModal.item?.avgPrice
                  ? stockModalCurrency === 'USD'
                    ? formatDecimalCommaNumber(stockModal.item.avgPrice, 2)
                    : Number(stockModal.item.avgPrice).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value =
                  stockModalCurrency === 'USD'
                    ? formatDecimalCommaNumber(e.target.value, 2)
                    : formatCommaNumber(e.target.value);
              }}
              placeholder={
                stockModalCurrency === 'USD'
                  ? '매수 평단가 (달러 $, 소수점 입력 가능)'
                  : '매수 평단가 (원)'
              }
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="currentPrice"
              type="text"
              inputMode={stockModalCurrency === 'USD' ? 'decimal' : 'numeric'}
              defaultValue={
                stockModal.item?.currentPrice
                  ? stockModalCurrency === 'USD'
                    ? formatDecimalCommaNumber(stockModal.item.currentPrice, 2)
                    : Number(stockModal.item.currentPrice).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value =
                  stockModalCurrency === 'USD'
                    ? formatDecimalCommaNumber(e.target.value, 2)
                    : formatCommaNumber(e.target.value);
              }}
              placeholder={
                stockModalCurrency === 'USD'
                  ? '현재가 (달러 $, 저장 후 실시간 자동갱신)'
                  : '현재가 (원, 저장 후 실시간 시세연동 가능)'
              }
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold"
            >
              저장
            </button>
          </form>
        </div>
      )}

      {/* 6) 주식 현재가 일괄 수정 모달 */}
      {bulkPriceModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs">
            <div className="flex justify-between items-center">
              <span className="font-black text-sm">
                ⚡ 보유 종목 현재가 수동 업데이트
              </span>
              <button onClick={() => setBulkPriceModal(false)}>
                <X size={18} />
              </button>
            </div>
            {stocks.map((st) => {
              const isUsd = isUsdStock(st);
              return (
                <div
                  key={st.id}
                  className="flex justify-between items-center gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-gray-800 truncate">
                      {st.name}
                    </span>
                    {isUsd && (
                      <span className="text-[9px] font-extrabold px-1 py-0.5 rounded bg-sky-100 text-sky-700 shrink-0">
                        $
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode={isUsd ? 'decimal' : 'numeric'}
                    value={bulkPriceDrafts[st.id] ?? ''}
                    onChange={(e) => {
                      const nextVal = isUsd
                        ? formatDecimalCommaNumber(e.target.value, 2)
                        : formatCommaNumber(e.target.value);
                      setBulkPriceDrafts((prev) => ({
                        ...prev,
                        [st.id]: nextVal,
                      }));
                    }}
                    className="border rounded-lg px-2.5 py-1.5 w-32 font-extrabold text-right"
                  />
                </div>
              );
            })}
            <button
              onClick={() => {
                const updated = stocks.map((s) => {
                  const rawDraft = bulkPriceDrafts[s.id];
                  if (rawDraft === undefined) return s;
                  const parsed = isUsdStock(s)
                    ? parseDecimalNumber(rawDraft)
                    : parseCommaNumber(rawDraft);
                  return { ...s, currentPrice: parsed };
                });
                setStocks(updated);
                syncToCloud({ stocks: updated });
                setBulkPriceModal(false);
              }}
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold mt-1"
            >
              저장
            </button>
          </div>
        </div>
      )}

      {/* 5-2) 달력 '저축·투자' -> [자산] 탭 종목/적금 통장 선택 또는 신규 등록 모달 */}
      {reflectModal.open && reflectModal.tx && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] p-5 w-full max-w-sm flex flex-col gap-3.5 shadow-xl text-xs">
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="font-black text-sm text-[#191F28] block">
                  [자산] 탭에 반영하기
                </span>
                <span className="text-[11px] text-slate-400 font-medium block mt-0.5">
                  {reflectModal.tx.memo || reflectModal.tx.category} ·{' '}
                  <b className="text-teal-700">
                    {Number(reflectModal.tx.amount || 0).toLocaleString()}원
                  </b>
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setReflectModal({ open: false, tx: null, mode: 'stock', targetId: '' })
                }
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-[#F2F4F6] p-1 rounded-2xl">
              {(reflectModal.primaryMode === 'account'
                ? [
                    { key: 'account', label: '예적금 · 통장 반영' },
                    { key: 'stock', label: '주식 · ETF 반영' },
                  ]
                : [
                    { key: 'stock', label: '주식 · ETF 반영' },
                    { key: 'account', label: '예적금 · 통장 반영' },
                  ]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    setReflectModal((prev) => ({
                      ...prev,
                      mode: tab.key,
                      targetId:
                        tab.key === 'stock'
                          ? stocks[0]
                            ? String(stocks[0].id)
                            : ''
                          : accounts[0]
                          ? String(accounts[0].id)
                          : '',
                    }))
                  }
                  className={`py-2 rounded-xl text-[11px] font-extrabold transition ${
                    reflectModal.mode === tab.key
                      ? 'bg-white text-[#191F28] shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {reflectModal.mode === 'stock' ? (
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-slate-500">
                  기존 보유 종목 선택 (평단가 계산기로 이동)
                </label>
                {stocks.length > 0 ? (
                  <select
                    value={reflectModal.targetId}
                    onChange={(e) =>
                      setReflectModal((prev) => ({ ...prev, targetId: e.target.value }))
                    }
                    className="border border-slate-200 rounded-xl px-3 py-2.5 font-bold bg-[#F8FAFC] text-[#191F28]"
                  >
                    {stocks.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        [{s.owner}] {s.name} ({s.shares}주 · 현재 {formatStockUnitPrice(s.currentPrice || s.avgPrice || 0, s)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-[11px] text-slate-400 bg-[#F8FAFC] rounded-xl p-3 text-center">
                    등록된 종목이 없습니다. 아래 버튼으로 바로 등록해 보세요.
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-slate-500">
                  잔액을 더할 통장 · 적금 선택
                </label>
                {accounts.length > 0 ? (
                  <select
                    value={reflectModal.targetId}
                    onChange={(e) =>
                      setReflectModal((prev) => ({ ...prev, targetId: e.target.value }))
                    }
                    className="border border-slate-200 rounded-xl px-3 py-2.5 font-bold bg-[#F8FAFC] text-[#191F28]"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        [{a.owner}] {a.bank} {a.name} (현재 {Number(a.balance || 0).toLocaleString()}원)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-[11px] text-slate-400 bg-[#F8FAFC] rounded-xl p-3 text-center">
                    등록된 통장이 없습니다. 아래 버튼으로 바로 등록해 보세요.
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmReflectExisting}
                disabled={
                  (reflectModal.mode === 'stock' && stocks.length === 0) ||
                  (reflectModal.mode === 'account' && accounts.length === 0)
                }
                className="w-full py-2.5 rounded-xl bg-[#191F28] text-white hover:bg-slate-800 font-extrabold transition disabled:opacity-40"
              >
                {reflectModal.mode === 'stock'
                  ? '선택한 종목에 수량 반영하기'
                  : '선택한 통장에 금액 더하기'}
              </button>
              <button
                type="button"
                onClick={handleReflectCreateNew}
                className="w-full py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200/80 hover:bg-teal-100 font-extrabold transition"
              >
                {reflectModal.mode === 'stock'
                  ? '+ [자산] 탭에 새 종목으로 바로 등록'
                  : '+ [자산] 탭에 새 적금·통장으로 바로 등록'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6) 월간 고정 루틴(고정지출·목적적립·저축투자) 등록/수정 모달 */}
      {fixedModal.open && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={saveFixedExpense}
            className="bg-white rounded-[28px] p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm text-[#191F28]">
                월간 고정 루틴 {fixedModal.item ? '수정' : '추가'}
              </span>
              <button
                type="button"
                onClick={() => setFixedModal({ open: false, item: null })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                name="kind"
                defaultValue={fixedModal.item?.kind || '고정지출'}
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-white"
              >
                <option value="고정지출">고정지출</option>
                <option value="목적적립">목적적립 (차보험/경조사/부모님)</option>
                <option value="저축투자">저축·투자 (적금/ETF)</option>
              </select>
              <select
                name="payType"
                defaultValue={fixedModal.item?.payType || '통장이체'}
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-white"
              >
                <option value="통장이체">통장 직접이체</option>
                <option value="카드결제">카드 자동결제</option>
              </select>
            </div>
            <input
              name="name"
              defaultValue={fixedModal.item?.name || ''}
              placeholder="항목명 (예: 관리비, 보험료, 경조사 적립, S&P500)"
              className="border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none focus:border-emerald-500"
              required
            />
            <input
              name="amount"
              type="text"
              inputMode="numeric"
              defaultValue={
                fixedModal.item?.amount
                  ? Number(fixedModal.item.amount).toLocaleString('ko-KR')
                  : ''
              }
              onInput={(e) => {
                e.target.value = formatCommaNumber(e.target.value);
              }}
              placeholder="매월 금액 (원 · 대출 연동 시 자동 계산)"
              className="border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none focus:border-emerald-500"
            />
            {loans.length > 0 && (
              <div className="flex flex-col gap-1 bg-indigo-50/60 rounded-xl p-2.5">
                <label className="text-[10px] font-extrabold text-indigo-700">
                  대출 이자 자동 연동 (선택 · 원금 상환 시 월 이자 자동 감소)
                </label>
                <select
                  name="linkedLoanId"
                  defaultValue={fixedModal.item?.linkedLoanId || ''}
                  className="border border-indigo-200 rounded-lg px-2.5 py-1.5 font-bold bg-white text-xs"
                >
                  <option value="">연동 안 함 (위 금액 직접 사용)</option>
                  {loans.map((ln) => (
                    <option key={ln.id} value={String(ln.id)}>
                      {ln.name} · 월 이자 {Math.round((ln.amount * (ln.rate / 100)) / 12).toLocaleString()}원
                    </option>
                  ))}
                </select>
              </div>
            )}
            {accounts.length > 0 && (
              <div className="flex flex-col gap-1 bg-emerald-50/70 rounded-xl p-2.5">
                <label className="text-[10px] font-extrabold text-emerald-700">
                  입금 통장 선택 (선택 · 루틴 반영 시 해당 통장 잔액에 자동 합산)
                </label>
                <select
                  name="targetAccountId"
                  defaultValue={fixedModal.item?.targetAccountId || ''}
                  className="border border-emerald-200 rounded-lg px-2.5 py-1.5 font-bold bg-white text-xs"
                >
                  <option value="">연동 안 함 (잔액 자동 합산 없음)</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={String(acc.id)}>
                      {acc.bank ? `${acc.bank} · ` : ''}{acc.name} ({acc.owner})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <input
                name="day"
                type="number"
                min="1"
                max="31"
                defaultValue={fixedModal.item?.day || paycheckPlan.payday || 21}
                placeholder="결제일"
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold"
                required
              />
              <select
                name="owner"
                defaultValue={fixedModal.item?.owner || '공동'}
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-white"
              >
                <option value="공동">공동</option>
                <option value="남편">남편</option>
                <option value="아내">아내</option>
              </select>
              <select
                name="category"
                defaultValue={fixedModal.item?.category || '주거/통신'}
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="bg-[#191F28] text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold mt-1"
            >
              저장하기
            </button>
          </form>
        </div>
      )}

      {/* 7) 월급·고정 루틴 반영/재반영 O/X 확인 모달 (가계부 · 리포트 양쪽 공통) */}
      {Boolean(reapplyConfirmOpen) && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] p-5 w-full max-w-sm flex flex-col gap-3.5 shadow-xl text-xs">
            <div className="flex justify-between items-center">
              <span className="font-black text-sm text-[#191F28]">
                {reapplyConfirmOpen === 'reapply' && monthRoutineTxs.length > 0
                  ? `${currentMonth}월 최신 설정으로 재반영할까요?`
                  : `${currentMonth}월 월급·고정을 일괄 반영할까요?`}
              </span>
              <button
                type="button"
                onClick={() => setReapplyConfirmOpen('')}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="bg-[#F8FAFC] rounded-2xl p-3.5 text-slate-600 leading-relaxed font-medium">
              {reapplyConfirmOpen === 'reapply' && monthRoutineTxs.length > 0 ? (
                <>
                  현재 {currentMonth}월에 반영된 고정 수입·지출{' '}
                  <b className="text-[#191F28]">{monthRoutineTxs.length}건</b>이 최신 설정으로 덮어씌워집니다.
                  <br />
                  직접 수정해 둔 금액이 있다면 초기화되니 확인 후 선택해 주세요.
                </>
              ) : (
                <>
                  {currentMonth}월 가계부({currentPaydayInfo.label} 급여일 기준)에 아직 등록되지 않은 월급·고정 루틴 항목을 일괄 반영합니다.
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReapplyConfirmOpen('')}
                className="py-2.5 rounded-xl font-extrabold bg-[#F2F4F6] text-slate-700 hover:bg-slate-200 transition"
              >
                X 취소
              </button>
              <button
                type="button"
                onClick={() =>
                  reapplyConfirmOpen === 'apply'
                    ? executeApplyFixedExpensesToMonth()
                    : executeReapplyMonthRoutine()
                }
                className="py-2.5 rounded-xl font-extrabold bg-[#191F28] text-white hover:bg-slate-800 transition"
              >
                O 반영하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8) 주기별 수입 / 전체 소비 / 생활비 전체 내역 모달 (결제수단·명의별 정산 필터 포함) */}
      {cycleListModal.open && (() => {
        const isInc = cycleListModal.kind === 'income';
        const isLiving = cycleListModal.kind === 'living';
        const baseList = cyclePeriodTxs.filter((t) =>
          isInc
            ? t.type === '수입'
            : isLiving
            ? isPureLivingExpenseTx(t)
            : isRealExpenseTx(t)
        );
        const activeMethod = isInc ? '전체' : cycleListModal.methodFilter || '전체';

        // 소비 지출 / 생활비 정산 분류별 금액·건수 자동 집계
        const bucketStats = {};
        if (!isInc) {
          PAYMENT_METHODS.forEach((m) => {
            bucketStats[m] = { amt: 0, count: 0 };
          });
          bucketStats['미분류'] = { amt: 0, count: 0 };
          baseList.forEach((t) => {
            const key = getSettlementMethod(t);
            if (!bucketStats[key]) bucketStats[key] = { amt: 0, count: 0 };
            bucketStats[key].amt += Number(t.amount || 0);
            bucketStats[key].count += 1;
          });
        }
        const totalBaseAmt = baseList.reduce((acc, t) => acc + Number(t.amount || 0), 0);

        const filtered = baseList
          .filter((t) =>
            isInc || activeMethod === '전체'
              ? true
              : getSettlementMethod(t) === activeMethod
          )
          .sort((a, b) =>
            cycleListModal.sort === 'amount'
              ? b.amount - a.amount || String(b.date).localeCompare(String(a.date))
              : String(b.date).localeCompare(String(a.date)) || b.id - a.id
          );
        const totalAmt = filtered.reduce((acc, t) => acc + Number(t.amount || 0), 0);

        const filterOrder = [
          ...PAYMENT_METHODS,
          ...(bucketStats['미분류']?.count > 0 ? ['미분류'] : []),
        ];

        return (
          <div
            onClick={() => setCycleListModal((prev) => ({ ...prev, open: false }))}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-t-[28px] sm:rounded-[28px] p-5 w-full max-w-md max-h-[86vh] flex flex-col gap-3 shadow-2xl text-xs"
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 block">
                    {paydayCycleInfo.label} · {ownerFilter} 기준
                  </span>
                  <h3 className="text-base font-black text-[#191F28]">
                    {isInc
                      ? '수입 전체 내역'
                      : isLiving
                      ? '순수 생활비 내역'
                      : '소비 지출 전체 내역'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCycleListModal((prev) => ({ ...prev, open: false }))}
                  className="text-slate-400 hover:text-slate-700 p-1"
                >
                  <X size={18} />
                </button>
              </div>

              {/* 수입 / 전체 소비 / 생활비 3단 탭 + 정렬 스위치 */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex bg-[#F2F4F6] p-1 rounded-xl font-bold text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({
                        ...prev,
                        kind: 'income',
                        methodFilter: '전체',
                      }))
                    }
                    className={`px-2.5 py-1 rounded-lg transition ${
                      isInc
                        ? 'bg-white text-emerald-600 shadow-sm font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    수입
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({
                        ...prev,
                        kind: 'expense',
                        methodFilter: '전체',
                      }))
                    }
                    className={`px-2.5 py-1 rounded-lg transition ${
                      !isInc && !isLiving
                        ? 'bg-white text-rose-500 shadow-sm font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    전체 소비
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({
                        ...prev,
                        kind: 'living',
                        methodFilter: '전체',
                      }))
                    }
                    className={`px-2.5 py-1 rounded-lg transition ${
                      isLiving
                        ? 'bg-white text-blue-600 shadow-sm font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    생활비
                  </button>
                </div>
                <div className="inline-flex bg-[#F2F4F6] p-1 rounded-xl font-bold text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({ ...prev, sort: 'latest' }))
                    }
                    className={`px-2.5 py-1 rounded-lg transition ${
                      cycleListModal.sort === 'latest'
                        ? 'bg-white text-[#191F28] shadow-sm font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    최신순
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({ ...prev, sort: 'amount' }))
                    }
                    className={`px-2.5 py-1 rounded-lg transition ${
                      cycleListModal.sort === 'amount'
                        ? 'bg-white text-[#191F28] shadow-sm font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    금액순
                  </button>
                </div>
              </div>

              {/* 소비 지출 정산 분류별 요약 & 원터치 필터 */}
              {!isInc && (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCycleListModal((prev) => ({ ...prev, methodFilter: '전체' }))
                    }
                    className={`px-2.5 py-2 rounded-xl border text-left transition ${
                      activeMethod === '전체'
                        ? 'bg-[#191F28] text-white border-[#191F28] shadow-sm'
                        : 'bg-[#F8FAFC] text-slate-600 border-slate-200/70 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold block ${
                        activeMethod === '전체' ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      전체 ({baseList.length}건)
                    </span>
                    <span className="text-[11px] font-black block mt-0.5 truncate">
                      {totalBaseAmt.toLocaleString()}원
                    </span>
                  </button>
                  {filterOrder.map((methodKey) => {
                    const stat = bucketStats[methodKey] || { amt: 0, count: 0 };
                    const isActive = activeMethod === methodKey;
                    const isUnassigned = methodKey === '미분류';
                    return (
                      <button
                        key={methodKey}
                        type="button"
                        onClick={() =>
                          setCycleListModal((prev) => ({
                            ...prev,
                            methodFilter: isActive ? '전체' : methodKey,
                          }))
                        }
                        className={`px-2.5 py-2 rounded-xl border text-left transition ${
                          isActive
                            ? 'bg-[#191F28] text-white border-[#191F28] shadow-sm'
                            : isUnassigned
                            ? 'bg-amber-50/80 text-amber-800 border-amber-200 hover:bg-amber-100/70'
                            : stat.count > 0
                            ? 'bg-[#F8FAFC] text-slate-700 border-slate-200/70 hover:bg-slate-100'
                            : 'bg-slate-50/50 text-slate-400 border-slate-100'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold block truncate ${
                            isActive
                              ? 'text-slate-300'
                              : isUnassigned
                              ? 'text-amber-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {methodKey} ({stat.count})
                        </span>
                        <span className="text-[11px] font-black block mt-0.5 truncate">
                          {stat.amt.toLocaleString()}원
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 합계 요약 바 */}
              <div className="bg-[#F8FAFC] rounded-2xl px-3.5 py-2.5 flex justify-between items-center">
                <span className="font-bold text-slate-500">
                  {!isInc && activeMethod !== '전체' ? `[${activeMethod}] ` : ''}
                  총 <b className="text-[#191F28]">{filtered.length}건</b>
                </span>
                <span
                  className={`text-sm font-black ${
                    isInc ? 'text-emerald-600' : 'text-rose-500'
                  }`}
                >
                  {isInc ? '+' : '-'}
                  {totalAmt.toLocaleString()}원
                </span>
              </div>

              {/* 내역 스크롤 목록 */}
              <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-0.5 min-h-[140px]">
                {filtered.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 font-semibold">
                    {!isInc && activeMethod !== '전체'
                      ? `[${activeMethod}] 분류에 해당하는 내역이 없습니다.`
                      : `해당 기간에 등록된 ${isInc ? '수입' : '소비 지출'} 내역이 없습니다.`}
                  </div>
                ) : (
                  filtered.map((t) => {
                    const dParts = String(t.date || '').split('-');
                    const shortDate =
                      dParts.length === 3
                        ? `${Number(dParts[1])}/${Number(dParts[2])}`
                        : t.date;
                    const methodLabel = !isInc ? getSettlementMethod(t) : '';
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setCycleListModal((prev) => ({ ...prev, open: false }));
                          openEditTxModal(t);
                        }}
                        className="w-full flex justify-between items-center gap-2 px-3 py-2.5 bg-[#F8FAFC] hover:bg-slate-100 rounded-2xl transition text-left"
                      >
                        <div className="flex flex-col min-w-0 gap-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-extrabold text-slate-400 shrink-0">
                              {shortDate}
                            </span>
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                              {t.owner}
                            </span>
                            <span className="font-bold text-[#191F28] truncate">
                              {t.memo || t.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 flex-wrap">
                            <span>{t.category}</span>
                            {!isInc && (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  methodLabel === '미분류'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-200/70 text-slate-700'
                                }`}
                              >
                                {methodLabel}
                              </span>
                            )}
                            {t.isFixed && (
                              <span className="text-[9px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded">
                                고정비
                              </span>
                            )}
                            {t.fundingSource === '목적통장' && (
                              <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                {t.linkedAccountName || '목적통장'}
                              </span>
                            )}
                            {t.isSpecial && (
                              <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                비정기
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`font-black shrink-0 ${
                            isInc ? 'text-emerald-600' : 'text-[#191F28]'
                          }`}
                        >
                          {isInc ? '+' : '-'}
                          {Number(t.amount || 0).toLocaleString()}원
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}