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

// 한국 공휴일 예시
const HOLIDAYS = {
  '2026-01-01': '신정',
  '2026-03-01': '삼일절',
  '2026-05-05': '어린이날',
  '2026-06-06': '현충일',
  '2026-08-15': '광복절',
  '2026-10-03': '개천절',
  '2026-10-05': '대체공휴일',
  '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
};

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

const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, '급여', '부수입', '이체/카드대금'];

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

  // --- 기본 데이터 상태 (KKsweethome 실데이터와 100% 일치시켜 로딩 전/오프라인 시에도 실제 자산 표시) ---
  const [transactions, setTransactions] = useState([
    {
      id: 1793800462176,
      date: '2026-11-02',
      type: '지출',
      category: '쇼핑/생활',
      amount: 22000,
      owner: '공동',
      memo: '주식회사놀유니버',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793800462177,
      date: '2026-11-03',
      type: '지출',
      category: '교통/차량',
      amount: 5900,
      owner: '공동',
      memo: '카카오T일반택시',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793800462178,
      date: '2026-11-04',
      type: '지출',
      category: '쇼핑/생활',
      amount: 25900,
      owner: '공동',
      memo: '씨제이올리브영',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793800462179,
      date: '2026-11-04',
      type: '지출',
      category: '교통/차량',
      amount: 12600,
      owner: '공동',
      memo: '카카오_택시_9',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793424697079,
      date: '2026-10-29',
      type: '지출',
      category: '외식/카페',
      amount: 41700,
      owner: '공동',
      memo: '리미니 연수 스퀘어원',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793424673150,
      date: '2026-10-31',
      type: '지출',
      category: '쇼핑/생활',
      amount: 317200,
      owner: '공동',
      memo: '쿠첸',
      note: '',
      isSpecial: false,
    },
    {
      id: 1793060182320,
      date: '2026-10-27',
      type: '지출',
      category: '식비',
      amount: 3900,
      owner: '남편',
      memo: '메가마트 스팟마트',
      note: '',
      isSpecial: false,
    },
    {
      id: 1792994946756,
      date: '2026-10-22',
      type: '지출',
      category: '주거/통신',
      amount: 550000,
      owner: '남편',
      memo: '월세',
      note: '',
      isSpecial: false,
    },
    {
      id: 1792990501272,
      date: '2026-10-25',
      type: '지출',
      category: '교통/차량',
      amount: 6400,
      owner: '아내',
      memo: '카카오T일반택시',
      note: '',
      isSpecial: false,
    },
    {
      id: 1792852096983,
      date: '2026-10-24',
      type: '지출',
      category: '외식/카페',
      amount: 10500,
      owner: '공동',
      memo: '아이스크림',
      note: '',
      isSpecial: false,
    },
    {
      id: 1792852082459,
      date: '2026-10-24',
      type: '지출',
      category: '외식/카페',
      amount: 77000,
      owner: '공동',
      memo: '딘타이펑',
      note: '',
      isSpecial: false,
    },
    {
      id: 1792782474750,
      date: '2026-10-21',
      type: '수입',
      category: '급여',
      amount: 4200000,
      owner: '남편',
      memo: '월급',
      note: '',
      isSpecial: false,
    },
  ]);

  const [accounts, setAccounts] = useState([
    {
      id: 1,
      owner: '남편',
      bank: 'SC제일은행',
      name: '남편 메인통장',
      balance: 1000000,
      rate: 0.1,
    },
    {
      id: 2,
      owner: '아내',
      bank: '토스뱅크',
      name: '아내 파킹통장',
      balance: 6200000,
      rate: 2.0,
    },
    {
      id: 3,
      owner: '공동',
      bank: '카카오모임통장',
      name: '우리부부 생활비',
      balance: 750000,
      rate: 0.1,
    },
  ]);

  const [realEstates, setRealEstates] = useState([
    {
      id: 1792782331058,
      owner: '남편',
      name: '송도 아파트 전세보증금',
      amount: 100000000,
    },
  ]);

  const [loans, setLoans] = useState([
    {
      id: 1793830003166,
      name: '토스전세자금대출',
      amount: 320000000,
      rate: 4.46,
      owner: '남편',
    },
  ]);

  const [stocks, setStocks] = useState([
    {
      id: 2,
      name: 'TIGER 미국S&P500',
      code: '360750',
      shares: 300,
      avgPrice: 16500,
      currentPrice: 25075,
      prevMonthPrice: 25310,
      owner: '아내',
    },
    {
      id: 1792781574566,
      name: 'SK하이닉스',
      code: '000660',
      shares: 2,
      avgPrice: 1436000,
      currentPrice: 1420000,
      prevMonthPrice: 1391000,
      owner: '남편',
    },
    {
      id: 1792782417948,
      name: 'ACE미국배당다우존스',
      code: '402970',
      shares: 2280,
      avgPrice: 12669,
      currentPrice: 15320,
      prevMonthPrice: 15450,
      owner: '남편',
    },
  ]);

  const [targetAsset, setTargetAsset] = useState(1500000000);
  const [monthlyBudget, setMonthlyBudget] = useState(2500000);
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
    memo: '',
    note: '',
    isSpecial: false,
    isFixed: false,
  });

  // 고정비 템플릿 & 연말정산 부부 연봉 프로필 (초기값 빈 상태 - 하드코딩 없음)
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [fixedModal, setFixedModal] = useState({ open: false, item: null });
  const [taxProfile, setTaxProfile] = useState({
    husbandSalary: '',
    wifeSalary: '',
  });
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState('');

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
  const [bulkPriceModal, setBulkPriceModal] = useState(false);

  // 주식 실시간 시세 연동 상태
  const [isStockSyncing, setIsStockSyncing] = useState(false);
  const [lastStockSyncTime, setLastStockSyncTime] = useState('');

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

  // 평단가 물타기/불타기 계산기 상태
  const [calcStockId, setCalcStockId] = useState(1);
  const [addShares, setAddShares] = useState('50');
  const [addPrice, setAddPrice] = useState('205000');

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

  // --- Firebase 실시간 동기화 (방 문서가 있을 때만 안전하게 읽어오며 절대 초기값으로 덮어쓰지 않음) ---
  useEffect(() => {
    localStorage.setItem('roomCode', roomCode);
    const docRef = doc(db, 'budgets', roomCode);
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data.transactions)) setTransactions(data.transactions);
          if (Array.isArray(data.accounts)) setAccounts(data.accounts);
          if (Array.isArray(data.realEstates)) setRealEstates(data.realEstates);
          if (Array.isArray(data.loans)) setLoans(data.loans);
          if (Array.isArray(data.stocks)) setStocks(data.stocks);
          if (Array.isArray(data.fixedExpenses)) setFixedExpenses(data.fixedExpenses);
          if (data.taxProfile && typeof data.taxProfile === 'object') {
            setTaxProfile({
              husbandSalary: data.taxProfile.husbandSalary ?? '',
              wifeSalary: data.taxProfile.wifeSalary ?? '',
            });
          }
          if (typeof data.targetAsset === 'number') setTargetAsset(data.targetAsset);
          if (typeof data.monthlyBudget === 'number') setMonthlyBudget(data.monthlyBudget);
          setSyncStatus(`실시간 함께 쓰는 중 · ${roomCode}`);
        } else {
          setSyncStatus(`연동 대기중 · ${roomCode}`);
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
    const payload = {};
    if (overrides.transactions !== undefined) payload.transactions = overrides.transactions;
    if (overrides.accounts !== undefined) payload.accounts = overrides.accounts;
    if (overrides.realEstates !== undefined) payload.realEstates = overrides.realEstates;
    if (overrides.loans !== undefined) payload.loans = overrides.loans;
    if (overrides.stocks !== undefined) payload.stocks = overrides.stocks;
    if (overrides.fixedExpenses !== undefined) payload.fixedExpenses = overrides.fixedExpenses;
    if (overrides.taxProfile !== undefined) payload.taxProfile = overrides.taxProfile;
    if (overrides.targetAsset !== undefined) payload.targetAsset = overrides.targetAsset;
    if (overrides.monthlyBudget !== undefined) payload.monthlyBudget = overrides.monthlyBudget;

    if (Object.keys(payload).length === 0) return;
    try {
      await setDoc(doc(db, 'budgets', roomCode), payload, { merge: true });
    } catch (e) {
      console.error('Cloud sync error:', e);
    }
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

  const callGeminiText = async (promptText, useSearch = false, imageParts = []) => {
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
        return data.candidates[0].content.parts[0].text;
      }
      throw new Error(data.error?.message || `HTTP ${res.status}`);
    };

    // 1단계: 공식 자동 최신 별칭(gemini-flash-latest) 및 현재 안정 모델 순차 시도
    const primaryModels = [
      'gemini-flash-latest',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ];
    let lastErr = null;
    for (const modelName of primaryModels) {
      try {
        return await tryModel(modelName);
      } catch (err) {
        lastErr = err;
      }
    }

    // 2단계: 미래에 모델 버전이 개정되어 위 목록이 만료된 경우, Google API에서 사용 가능한 최신 Flash 모델을 스스로 자동 탐지
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const liveFlash = (listData.models || [])
          .filter(
            (m) =>
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes('generateContent') &&
              /gemini.*flash/i.test(m.name) &&
              !/vision|exp|tts|audio|image/i.test(m.name)
          )
          .map((m) => m.name.replace(/^models\//, ''))
          .sort()
          .reverse();
        for (const autoModel of liveFlash.slice(0, 3)) {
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

  // --- 실시간 Gemini AI 분석 리포트 호출 ---
  const [aiReport, setAiReport] = useState(() => localStorage.getItem('lastAiReport') || '');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const fetchAiReport = async () => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      alert('설정 탭에서 Gemini API 키를 입력하시거나 Vercel 환경 변수(VITE_GEMINI_API_KEY)를 확인해 주세요.');
      return;
    }
    setIsAiLoading(true);
    try {
      const topCat = categoryBreakdown[0] ? categoryBreakdown[0].cat : '식비';
      const topCatAmt = categoryBreakdown[0] ? categoryBreakdown[0].amt : 0;
      const saving10Pct = Math.round((topCatAmt * 0.1) / 10000);

      const prompt = `우리 부부의 ${currentYear}년 ${currentMonth}월 가계부 재무 현황 데이터입니다:
- 총수입: ${reportIncome.toLocaleString()}원
- 순수 생활지출(카드대금 제외): ${reportExpense.toLocaleString()}원
- 카드대금(지출 분리완료): ${totalTransfer.toLocaleString()}원
- 부부 저축률: ${savingsRate.toFixed(1)}%
- 총 순자산: ${Math.round(netWorth / 10000).toLocaleString()}만원
- 금융자산(주식·ETF) 전월비 평가손익: ${stockMonthDiff >= 0 ? '+' : ''}${Math.round(stockMonthDiff / 10000).toLocaleString()}만원 (${stockMonthDiffRate.toFixed(1)}%)
- 이번 달 최다 지출 항목: ${topCat} (${topCatAmt.toLocaleString()}원)

[작성 지침 - 절대 준수]
1. 가벼운 농담, 과도한 감탄사/이모지, 불필요한 서론·인사말은 일체 작성하지 마세요.
2. 품격 있고 신뢰감 넘치는 금융 PB 전문가의 단정하고 명쾌한 어조를 유지하세요.
3. 반드시 아래의 4개 불릿 구조로만 간결하게 작성하세요:

💡 [AI 부부 자산관리 진단]
• 부부 저축률 진단: 이번 달 저축률(${savingsRate.toFixed(1)}%)에 대한 객관적 재무 건전성 평가 (1~2줄)
• 카드대금 분리 검증: 카드대금(${totalTransfer.toLocaleString()}원)을 생활비에서 분리하여 순수 생활비(${reportExpense.toLocaleString()}원)가 중복 없이 정확히 집계되었음을 확인 (1줄)
• 순자산 및 투자 평가: 순자산 성장 흐름과 금융자산 변동(${stockMonthDiff >= 0 ? '+' : ''}${Math.round(stockMonthDiff / 10000).toLocaleString()}만원)에 따른 자산 증식 진단 (1줄)
• 핀셋 절약 제안: ${topCat} 지출을 전월 대비 10%만 절감할 경우 매월 약 ${saving10Pct}만원의 투자 자금을 추가 확보할 수 있다는 구체적 조언 (1줄)`;

      const text = await callGeminiText(prompt, false);
      setAiReport(text);
      localStorage.setItem('lastAiReport', text);
    } catch (e) {
      console.error('Gemini API Error:', e);
      alert(`[AI 오류 상세] ${e.message || e}`);
    } finally {
      setIsAiLoading(false);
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
    let code = KNOWN_STOCK_CODES[normName] || '';

    if (!code && stock.name) {
      try {
        const q = stock.name.replace(/TR$/i, '').trim();
        const searchUrl = `https://ac.stock.naver.com/ac?q=${encodeURIComponent(
          q
        )}&target=stock,etf,index`;
        const searchData = await fetchJsonWithProxy(searchUrl);
        const firstItem = searchData?.items?.[0];
        if (firstItem?.code) {
          code = firstItem.code;
        }
      } catch (e) {
        console.warn('종목코드 자동검색 실패:', stock.name);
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
            return { price: parsed, code };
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

      // 1순위: 자체 Vercel 서버 API (/api/stock)로 0.2초 만에 전 종목 실시간 조회
      try {
        const res = await fetch('/api/stock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stocks: targetList.map((s) => ({
              id: s.id,
              name: s.name,
              code: s.code,
            })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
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
            };
          }

          const fallback = await fetchSingleStockPriceFallback(st);
          if (fallback && fallback.price > 0) {
            updatedCount++;
            return {
              ...st,
              currentPrice: fallback.price,
              code: fallback.code || st.code || '-',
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
            `전 종목(${updatedCount}개) 네이버 실시간 현재가가 즉시 반영되었습니다!`
          );
        } else if (updatedCount > 0) {
          alert(
            `${updatedCount}개 종목 반영 완료!\n(미반영 종목: ${failedNames.join(
              ', '
            )} - 종목명이나 6자리 종목코드를 확인해주세요)`
          );
        } else {
          alert(
            '시세를 불러오지 못했습니다. 종목명이나 6자리 종목코드(예: 000660)를 확인해 주세요.'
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

      // 한 줄짜리 간편 입력 (예: "점심 9천원", "커피 5,500원") 처리
      if (!store || store === block) {
        store = block
          .replace(/\[Web발신\]/gi, '')
          .replace(/\d+(?:\.\d+)?\s*만\s*\d+(?:\.\d+)?\s*천\s*원?/g, '')
          .replace(/\d+(?:\.\d+)?\s*[만천]\s*원?/g, '')
          .replace(/[\d,]+\s*원/g, '')
          .replace(/\d{1,2}[/.]\d{1,2}(\s+\d{1,2}:\d{2})?/g, '')
          .replace(/(일시불|할부|승인|결제|결재)/g, '')
          .trim();
      }

      const category = classifyKoreanMerchant(store || block);
      return {
        date: parsedDate,
        type: '지출',
        category,
        amount: amount || '',
        owner: ownerFilter === '전체' ? '공동' : ownerFilter,
        memo: store || '카드 결제',
        note: '',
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
        setParsedBulkItems(formattedItems.filter((i) => Number(i.amount) > 0));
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
            ? String(Number(String(first.amount).replace(/,/g, '')))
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
          allParsed.map((it) => ({
            ...it,
            isSpecial: false,
          }))
        );
        setIsBulkSmsModalOpen(true);
        return;
      }
      const firstParsed = allParsed[0] || parseRawSmsBlocks(smsText)[0];
      let finalData = { ...firstParsed };

      // 2차: Gemini API 키가 있으면 애매한 식당/상점 이름까지 AI가 정확히 카테고리 분류
      if (getGeminiApiKey()) {
        try {
          const prompt = `다음 한국 카드 결제 문자(또는 지출 메모)를 분석해서 JSON 객체로만 답해줘.
허용 카테고리 목록: ${EXPENSE_CATEGORIES.join(', ')}
- 식당, 밥집, 고깃집, 분식, 치킨, 배달, 카페, 빵집 등은 반드시 "외식/카페"로 분류할 것.
- 마트, 편의점, 식자재, 정육점, 반찬가게 등은 "식비"로 분류할 것.
- 통신사(LGU+, KT, SKT), 관리비, 가스, 전기, 보험은 "주거/통신"으로 분류할 것.
- 주유소, 택시, 기차, 버스, 주차, 하이패스는 "교통/차량"으로 분류할 것.
- 약국, 병원, 의원, 치과, 한의원은 "의료/건강"으로 분류할 것.

입력 문자:
"""
${smsText.trim()}
"""

출력 형식 (순수 JSON만 출력):
{"date": "YYYY-MM-DD (연도가 없으면 ${currentYear}년 기준, 날짜가 아예 없으면 ${
            selectedDate || todayInfo.dateStr
          })", "amount": 숫자만, "memo": "가맹점명/사용처 깔끔하게", "category": "위 허용 카테고리 중 정확히 하나"}`;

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
        amount: finalData.amount ? String(finalData.amount) : prev.amount,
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

      setParsedBulkItems(combinedItems.filter((i) => Number(i.amount) > 0));
    } finally {
      setIsBulkSmsLoading(false);
    }
  };

  const handleSaveBulkSmsItems = () => {
    if (parsedBulkItems.length === 0) return;
    const now = Date.now();
    const newTxs = parsedBulkItems.map((item, idx) => ({
      id: now + idx,
      date: item.date,
      type: item.type || '지출',
      category: item.category,
      amount: Number(item.amount),
      owner: bulkOwner || item.owner || '공동',
      paymentMethod: bulkPaymentMethod || item.paymentMethod || '',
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
    alert(`총 ${newTxs.length}건의 내역이 가계부에 등록되었습니다!`);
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
        if (activeTagObj.type === 'minAmount' && (t.type !== '지출' || t.amount < activeTagObj.value)) {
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
    const expList = filteredSearchTxs.filter((t) => t.type === '지출');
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

  // --- 캘린더 계산 ---
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const firstDayOfWeek =
    (new Date(currentYear, currentMonth - 1, 1).getDay() + 6) % 7; // 월요일=0 기준

  const totalMonthIncome = monthlyTxs
    .filter((t) => t.type === '수입')
    .reduce((a, b) => a + b.amount, 0);
  const totalMonthExpense = monthlyTxs
    .filter((t) => t.type === '지출')
    .reduce((a, b) => a + b.amount, 0);
  const avgDailyExpense = Math.round(totalMonthExpense / daysInMonth);

  const maxExpenseDayInfo = useMemo(() => {
    const map = {};
    monthlyTxs
      .filter((t) => t.type === '지출')
      .forEach((t) => {
        map[t.date] = (map[t.date] || 0) + t.amount;
      });
    let maxDate = '-';
    let maxAmt = 0;
    Object.entries(map).forEach(([d, amt]) => {
      if (amt > maxAmt) {
        maxAmt = amt;
        maxDate = `${Number(d.split('-')[2])}일`;
      }
    });
    return { maxDate, maxAmt };
  }, [monthlyTxs]);

  // --- 리포트 계산 ---
  const reportTxs = useMemo(() => {
    return monthlyTxs.filter((t) => (includeSpecial ? true : !t.isSpecial));
  }, [monthlyTxs, includeSpecial]);

  const reportIncome = reportTxs
    .filter((t) => t.type === '수입')
    .reduce((a, b) => a + b.amount, 0);
  // 카드대금 납부 건은 순수 생활 지출 및 도넛 차트에서 완전 제외 (이중 지출 방지)
  const reportExpense = reportTxs
    .filter((t) => t.type === '지출' && t.category !== '이체/카드대금')
    .reduce((a, b) => a + b.amount, 0);
  const totalTransfer = reportTxs
    .filter((t) => t.type === '이체/카드대금' || t.category === '이체/카드대금')
    .reduce((a, b) => a + b.amount, 0);
  const savingsRate =
    reportIncome > 0
      ? Math.max(0, ((reportIncome - reportExpense) / reportIncome) * 100)
      : 0;
  const remainingBudget = monthlyBudget - reportExpense;
  const budgetProgress = Math.min(
    100,
    Math.round((reportExpense / monthlyBudget) * 100)
  );

  // --- 추천 1) 실제 전월 대비 증감률 계산 & 최근 6개월 월별 소비 추이 데이터 (기준월 독립으로 앞뒤 자유 이동) ---
  const sixMonthTrend = useMemo(() => {
    const result = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(chartEndYear, chartEndMonth - 1 - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const prefix = `${y}-${String(m).padStart(2, '0')}`;
      const txs = transactions.filter(
        (t) =>
          t.date.startsWith(prefix) &&
          matchOwner(t.owner) &&
          (includeSpecial ? true : !t.isSpecial)
      );
      const inc = txs
        .filter((t) => t.type === '수입')
        .reduce((a, b) => a + b.amount, 0);
      const exp = txs
        .filter((t) => t.type === '지출' && t.category !== '이체/카드대금')
        .reduce((a, b) => a + b.amount, 0);
      result.push({
        year: y,
        month: m,
        label: `${m}월`,
        income: inc,
        expense: exp,
        surplus: inc - exp,
        isCurrent: y === currentYear && m === currentMonth,
      });
    }
    return result;
  }, [transactions, chartEndYear, chartEndMonth, currentYear, currentMonth, ownerFilter, includeSpecial]);

  // 선택 월 기준 실제 전월 지출 (차트 범위와 무관하게 정확히 전월 계산)
  const prevMonthExpense = useMemo(() => {
    const prevD = new Date(currentYear, currentMonth - 2, 1);
    const prevPrefix = `${prevD.getFullYear()}-${String(
      prevD.getMonth() + 1
    ).padStart(2, '0')}`;
    return transactions
      .filter(
        (t) =>
          t.date.startsWith(prevPrefix) &&
          matchOwner(t.owner) &&
          (includeSpecial ? true : !t.isSpecial) &&
          t.type === '지출' &&
          t.category !== '이체/카드대금'
      )
      .reduce((a, b) => a + b.amount, 0);
  }, [transactions, currentYear, currentMonth, ownerFilter, includeSpecial]);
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
    (a, b) => a + b.shares * b.currentPrice,
    0
  );
  const totalStockCost = filteredStocks.reduce(
    (a, b) => a + b.shares * b.avgPrice,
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
        else if (t.type === '지출' && t.category !== '이체/카드대금') {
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

  // 금융자산(주식·ETF) 전월 대비 증감 및 등락률 계산 (네이버 실시간 공식 전월 종가 기반)
  const stockMonthDiff = useMemo(() => {
    return stocks.reduce((acc, st) => {
      const prevPrice = getStockPrevPrice(st);
      if (!prevPrice || !st.currentPrice) return acc;
      const diff = (st.currentPrice - prevPrice) * (st.shares || 0);
      return acc + diff;
    }, 0);
  }, [stocks]);

  const stockMonthDiffRate = useMemo(() => {
    let totalPrevEval = 0;
    let totalCurrentEval = 0;
    stocks.forEach((st) => {
      const prevPrice = getStockPrevPrice(st);
      if (prevPrice && st.currentPrice && (st.shares || 0) > 0) {
        totalPrevEval += prevPrice * st.shares;
        totalCurrentEval += st.currentPrice * st.shares;
      }
    });
    return totalPrevEval > 0 ? ((totalCurrentEval - totalPrevEval) / totalPrevEval) * 100 : 0;
  }, [stocks]);

  // 최근 6개월 순자산 변동 추이 (자동 연산 - 이제 netWorth가 정상 참조됨)
  const netWorthTrend = useMemo(() => {
    const len = sixMonthTrend.length;
    const history = new Array(len);
    history[len - 1] = netWorth;
    for (let i = len - 2; i >= 0; i--) {
      const nextSurplus = sixMonthTrend[i + 1].surplus;
      history[i] = history[i + 1] - (nextSurplus > 0 ? nextSurplus : 0);
    }
    return sixMonthTrend.map((item, idx) => ({
      ...item,
      netWorth: history[idx] || 0,
    }));
  }, [sixMonthTrend, netWorth]);

  const latestNetDiff = netWorthTrend.length >= 2
    ? netWorthTrend[netWorthTrend.length - 1].netWorth - netWorthTrend[netWorthTrend.length - 2].netWorth
    : 0;

  // 카테고리별 분석 (원형 도넛 그래프용 strokeDasharray 계산 포함 - 카드대금 제외)
  const categoryBreakdown = useMemo(() => {
    const map = {};
    reportTxs
      .filter((t) => t.type === '지출' && t.category !== '이체/카드대금')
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

  // --- [신규 1] 일일 권장 생활비 코칭 (100% 실제 월 예산 & 지출 기준 동적 계산) ---
  const dailyBudgetInfo = useMemo(() => {
    const pureMonthlyExpense = monthlyTxs
      .filter((t) => t.type === '지출' && t.category !== '이체/카드대금')
      .reduce((acc, t) => acc + t.amount, 0);
    const pureCount = monthlyTxs.filter(
      (t) => t.type === '지출' && t.category !== '이체/카드대금'
    ).length;
    const remain = monthlyBudget - pureMonthlyExpense;
    const isCurrentRealMonth =
      currentYear === todayInfo.year && currentMonth === todayInfo.month;
    const isPastMonth =
      currentYear < todayInfo.year ||
      (currentYear === todayInfo.year && currentMonth < todayInfo.month);
    const remainDays = isCurrentRealMonth
      ? Math.max(1, daysInMonth - Number(todayInfo.dateStr.split('-')[2]) + 1)
      : isPastMonth
      ? 0
      : daysInMonth;
    const dailyAllowance =
      remainDays > 0 && remain > 0 ? Math.floor(remain / remainDays) : 0;
    const usedPct =
      monthlyBudget > 0
        ? Math.min(100, Math.round((pureMonthlyExpense / monthlyBudget) * 100))
        : 0;
    return {
      spent: pureMonthlyExpense,
      count: pureCount,
      remain,
      remainDays,
      dailyAllowance,
      usedPct,
      isPastMonth,
    };
  }, [monthlyTxs, monthlyBudget, currentYear, currentMonth, daysInMonth, todayInfo]);

  // --- [신규 2] 고정비 · 변동비 · 비정기(큰돈) 3단 분리 및 올해 비정기 누적 ---
  const expenseStructure = useMemo(() => {
    const validExpenses = monthlyTxs.filter(
      (t) => t.type === '지출' && t.category !== '이체/카드대금'
    );
    const irregularList = validExpenses.filter((t) => Boolean(t.isSpecial));
    const fixedList = validExpenses.filter(
      (t) => !t.isSpecial && (Boolean(t.isFixed) || t.category === '주거/통신')
    );
    const variableList = validExpenses.filter(
      (t) => !t.isSpecial && !t.isFixed && t.category !== '주거/통신'
    );
    const fixedTotal = fixedList.reduce((a, b) => a + b.amount, 0);
    const variableTotal = variableList.reduce((a, b) => a + b.amount, 0);
    const irregularTotal = irregularList.reduce((a, b) => a + b.amount, 0);
    const fixedRatio =
      totalMonthIncome > 0 ? (fixedTotal / totalMonthIncome) * 100 : null;
    const netSurplus =
      totalMonthIncome - fixedTotal - variableTotal - irregularTotal;

    // 고정비 항목별 집계
    const fixedItems = fixedList.map((t) => ({
      id: t.id,
      name: t.memo || t.category,
      category: t.category,
      amount: t.amount,
      incomePct:
        totalMonthIncome > 0 ? (t.amount / totalMonthIncome) * 100 : null,
    }));

    return {
      fixedList,
      variableList,
      irregularList,
      fixedTotal,
      variableTotal,
      irregularTotal,
      fixedRatio,
      netSurplus,
      fixedItems,
    };
  }, [monthlyTxs, totalMonthIncome]);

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
      (t) =>
        t.date.startsWith(yearPrefix) &&
        t.type === '지출' &&
        t.category !== '이체/카드대금'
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
        t.paymentMethod === '현금·이체'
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
        ownerTotals[s.owner] += (s.shares || 0) * (s.currentPrice || 0);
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
  }, [totalRealEstate, totalStockEval, totalCash, accounts, realEstates, stocks]);

  // --- 고정비 템플릿 저장/삭제/이번 달 일괄등록 핸들러 ---
  const saveFixedExpense = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const item = {
      id: fixedModal.item?.id || Date.now(),
      name: String(form.get('name') || '').trim(),
      category: form.get('category') || '주거/통신',
      amount: Number(form.get('amount') || 0),
      day: Math.min(31, Math.max(1, Number(form.get('day') || 1))),
      owner: form.get('owner') || '공동',
      paymentMethod: form.get('paymentMethod') || '',
    };
    if (!item.name || item.amount <= 0) return;
    const updated = fixedModal.item
      ? fixedExpenses.map((f) => (f.id === item.id ? item : f))
      : [...fixedExpenses, item];
    setFixedExpenses(updated);
    syncToCloud({ fixedExpenses: updated });
    setFixedModal({ open: false, item: null });
  };

  const deleteFixedExpense = (id) => {
    const target = fixedExpenses.find((f) => f.id === id);
    if (!window.confirm(`[${target?.name || '고정비'}] 템플릿을 삭제하시겠습니까?`))
      return;
    const updated = fixedExpenses.filter((f) => f.id !== id);
    setFixedExpenses(updated);
    syncToCloud({ fixedExpenses: updated });
  };

  const handleApplyFixedExpensesToMonth = () => {
    if (fixedExpenses.length === 0) {
      setFixedModal({ open: true, item: null });
      return;
    }
    const existingKeys = new Set(
      transactions
        .filter((t) => t.date.startsWith(monthPrefix) && t.type === '지출')
        .map((t) => `${t.memo}|${t.amount}`)
    );
    const now = Date.now();
    const toAdd = [];
    fixedExpenses.forEach((fx, idx) => {
      const key = `${fx.name}|${fx.amount}`;
      if (existingKeys.has(key)) return;
      const safeDay = Math.min(fx.day || 1, daysInMonth);
      const dateStr = `${currentYear}-${String(currentMonth).padStart(
        2,
        '0'
      )}-${String(safeDay).padStart(2, '0')}`;
      toAdd.push({
        id: now + idx,
        date: dateStr,
        type: '지출',
        category: fx.category || '주거/통신',
        amount: fx.amount,
        owner: fx.owner || '공동',
        paymentMethod: fx.paymentMethod || '',
        memo: fx.name,
        note: '고정비 자동등록',
        isSpecial: false,
        isFixed: true,
      });
    });
    if (toAdd.length === 0) {
      alert(`${currentMonth}월 달력에 이미 모든 고정비가 등록되어 있습니다.`);
      return;
    }
    const updated = [...toAdd, ...transactions];
    setTransactions(updated);
    syncToCloud({ transactions: updated });
    alert(`${currentMonth}월 달력에 고정비 ${toAdd.length}건이 등록되었습니다.`);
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
      memo: '',
      note: '',
      isSpecial: false,
      isFixed: false,
    });
    setIsTxModalOpen(true);
  };

  const openEditTxModal = (tx) => {
    setEditingTx(tx);
    setSmsText('');
    setTxForm({
      ...tx,
      paymentMethod: tx.paymentMethod || '',
      isFixed: Boolean(tx.isFixed),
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
    let updated;
    if (editingTx) {
      updated = transactions.map((t) =>
        t.id === editingTx.id
          ? { ...txForm, id: editingTx.id, amount: rawNum }
          : t
      );
    } else {
      updated = [
        { ...txForm, id: Date.now(), amount: rawNum },
        ...transactions,
      ];
    }
    setTransactions(updated);
    syncToCloud({ transactions: updated });
    setIsTxModalOpen(false);
  };

  const handleDeleteTx = (id) => {
    const target = transactions.find((t) => t.id === id);
    const label = target ? `[${target.memo || target.category} - ${Number(target.amount).toLocaleString()}원]` : '이 내역';
    if (!window.confirm(`${label}을(를) 정말 삭제하시겠습니까?`)) return;
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    syncToCloud({ transactions: updated });
  };

  // --- 자산 항목 저장/삭제 핸들러 ---
  const saveAccount = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const item = {
      id: accountModal.item?.id || Date.now(),
      owner: form.get('owner'),
      bank: form.get('bank'),
      name: form.get('name'),
      balance: Number(form.get('balance')),
      rate: Number(form.get('rate') || 0),
    };
    const updated = accountModal.item
      ? accounts.map((a) => (a.id === item.id ? item : a))
      : [...accounts, item];
    setAccounts(updated);
    syncToCloud({ accounts: updated });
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
      amount: Number(form.get('amount')),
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
      amount: Number(form.get('amount')),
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
    const normName = normalizeStockName(nameStr);
    const nameChanged =
      stockModal.item &&
      normalizeStockName(stockModal.item.name) !== normName;
    const codeUnchangedFromOld =
      stockModal.item && inputCode === String(stockModal.item.code || '');

    const autoCode =
      KNOWN_STOCK_CODES[normName] ||
      (!nameChanged || !codeUnchangedFromOld ? inputCode : '') ||
      '-';

    const item = {
      id: stockModal.item?.id || Date.now(),
      owner: form.get('owner'),
      name: nameStr,
      code: autoCode,
      shares: Number(form.get('shares')),
      avgPrice: Number(form.get('avgPrice')),
      currentPrice: Number(form.get('currentPrice')),
    };
    const updated = stockModal.item
      ? stocks.map((s) => (s.id === item.id ? item : s))
      : [...stocks, item];
    setStocks(updated);
    syncToCloud({ stocks: updated });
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
  const parsedAddShares = Number(addShares || 0);
  const parsedAddPrice = Number(addPrice || 0);
  const newTotalShares = targetCalcStock
    ? targetCalcStock.shares + parsedAddShares
    : 0;
  const newAvgPrice =
    targetCalcStock && newTotalShares > 0
      ? Math.round(
          (targetCalcStock.shares * targetCalcStock.avgPrice +
            parsedAddShares * parsedAddPrice) /
            newTotalShares
        )
      : 0;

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
    syncToCloud({ stocks: updated });
    alert(
      `[${targetCalcStock.name}] 추가 매수(${parsedAddShares.toLocaleString()}주 · ${parsedAddPrice.toLocaleString()}원)가 포트폴리오에 반영되었습니다!\n• 변경 후 보유수량: ${newTotalShares.toLocaleString()}주\n• 변경 후 평단가: ${newAvgPrice.toLocaleString()}원`
    );
  };

  return (
    <div className="min-h-screen bg-[#F2F4F6] text-[#191F28] pb-28">
      {/* 1. 상단 공통 헤더 & 부부 명의 필터 (신형 미니멀 핀테크 스타일) */}
      <header className="bg-white/85 backdrop-blur-xl border-b border-slate-200/60 sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 pt-3.5 pb-3 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-2xl bg-[#191F28] text-white flex items-center justify-center font-black text-xs shadow-sm">
                <Home size={15} className="text-emerald-400" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-[15px] font-black text-[#191F28] tracking-tight leading-tight">
                  우리 집 가계부
                </h1>
                <span className="text-[10px] font-semibold text-slate-400 leading-tight">
                  부부 공동 자산 · 소비 관리
                </span>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('settings')}
              className="text-[11px] px-2.5 py-1 bg-[#F2F4F6] text-slate-600 font-bold rounded-full flex items-center gap-1.5 hover:bg-slate-200/70 transition"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {syncStatus}
            </button>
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
            {/* 🎯 이번 달 남은 예산 & 하루 권장 생활비 배너 */}
            <div className="bg-white rounded-3xl p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-2.5">
              <div className="flex justify-between items-baseline">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 block">
                    {currentMonth}월 쓴 돈 ({ownerFilter})
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-black text-slate-900 tracking-tight">
                      {dailyBudgetInfo.spent.toLocaleString()}원
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {dailyBudgetInfo.count}건
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                    dailyBudgetInfo.remain >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  예산의 {dailyBudgetInfo.usedPct}%
                </span>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    dailyBudgetInfo.remain >= 0
                      ? 'bg-emerald-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${dailyBudgetInfo.usedPct}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">
                  예산 {(monthlyBudget / 10000).toLocaleString()}만원 중{' '}
                  <b
                    className={
                      dailyBudgetInfo.remain >= 0
                        ? 'text-emerald-600'
                        : 'text-red-500'
                    }
                  >
                    {Math.abs(dailyBudgetInfo.remain).toLocaleString()}원{' '}
                    {dailyBudgetInfo.remain >= 0 ? '남았어요' : '초과했어요'}
                  </b>
                </span>
              </div>
              {!dailyBudgetInfo.isPastMonth && dailyBudgetInfo.remainDays > 0 && (
                <span className="text-[11px] font-semibold text-slate-400 -mt-1">
                  {dailyBudgetInfo.remain > 0
                    ? `남은 ${dailyBudgetInfo.remainDays}일, 하루 ${dailyBudgetInfo.dailyAllowance.toLocaleString()}원씩 쓰면 딱 맞아요`
                    : `남은 ${dailyBudgetInfo.remainDays}일 동안 지출을 줄여보세요`}
                </span>
              )}
            </div>

            {/* 🔍 스마트 내역 검색 & 원터치 필터 바 */}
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
                {(searchQuery || searchQuickTag) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchQuickTag('');
                    }}
                    className="absolute right-2.5 text-[11px] bg-slate-200/80 hover:bg-slate-300 text-slate-600 font-bold px-2 py-1 rounded-xl flex items-center gap-0.5 transition"
                  >
                    <X size={12} /> 초기화
                  </button>
                )}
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

            {/* 상단 타이틀 및 월 이동 바 */}
            <div className="bg-white rounded-3xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-3">
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 block">
                    이번 달 소비 흐름
                  </span>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-black text-slate-900">가계부 달력</h2>
                    <button
                      onClick={() => {
                        setCurrentYear(todayInfo.year);
                        setCurrentMonth(todayInfo.month);
                        setSelectedDate(todayInfo.dateStr);
                      }}
                      className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-bold hover:bg-slate-200 transition"
                    >
                      오늘로 이동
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
                    .filter((t) => t.type === '지출')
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

            {/* 달력 바로 아래 2x2 요약 카드 */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold block">
                  이번 달 수입
                </span>
                <span className="text-base font-black text-emerald-600">
                  +{totalMonthIncome.toLocaleString()}원
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold block">
                  이번 달 지출
                </span>
                <span className="text-base font-black text-red-500">
                  -{totalMonthExpense.toLocaleString()}원
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
                <span className="text-[11px] text-gray-400 font-bold block">
                  하루 평균 지출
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

            {/* 선택 날짜 상세 내역 */}
            <div className="bg-white rounded-3xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/80 flex flex-col gap-3">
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
                {monthlyTxs.filter((t) => t.date === selectedDate).length ===
                0 ? (
                  <div className="text-center py-7 text-xs text-slate-400 font-medium">
                    아직 기록된 소비 내역이 없어요 ☕
                  </div>
                ) : (
                  monthlyTxs
                    .filter((t) => t.date === selectedDate)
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
                                : 'text-red-500'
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
                  { id: 'fixed', label: '고정비·비정기' },
                  { id: 'tax', label: '연말정산·자산' },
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
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-[#191F28] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center">
                        <Sparkles size={13} />
                      </span>
                      AI 소비 심층 진단
                    </span>
                    <button
                      onClick={fetchAiReport}
                      disabled={isAiLoading}
                      className="px-3 py-1.5 bg-[#191F28] text-white hover:bg-slate-800 active:scale-[0.98] transition rounded-xl text-[11px] font-bold disabled:opacity-50"
                    >
                      {isAiLoading ? '분석 중...' : '실시간 AI 분석'}
                    </button>
                  </div>
                  {!getGeminiApiKey() && (
                    <div className="bg-amber-50/80 border border-amber-200/70 rounded-2xl p-3 flex justify-between items-center gap-2">
                      <span className="text-[11px] font-bold text-amber-900">
                        실시간 AI 분석을 쓰려면 Gemini API 키 연결이 필요해요.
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
                    <div className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-line bg-[#F8FAFC] p-4 rounded-2xl">
                      {aiReport}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed font-medium bg-[#F8FAFC] p-3.5 rounded-2xl">
                      현재 <b className="text-[#191F28]">{categoryBreakdown[0]?.cat || '식비'}</b> 비중이 전체 지출의{' '}
                      <b className="text-[#191F28]">{categoryBreakdown[0]?.pct || 0}%</b>로 가장 높습니다. 위 버튼을 누르면 실제 가계부 수치를 바탕으로 맞춤 진단을 생성합니다.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ==================== [서브탭 2] 고정비 · 비정기 ==================== */}
            {reportSubTab === 'fixed' && (
              <div className="flex flex-col gap-4">
                {/* 고정비 점검 & 매달 고정비 원클릭 등록 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-400 block">
                        {currentMonth}월 고정비 점검
                      </span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-xl font-black text-[#191F28]">
                          {expenseStructure.fixedTotal.toLocaleString()}원
                        </span>
                        <span className="text-xs font-extrabold text-emerald-600">
                          {expenseStructure.fixedRatio !== null
                            ? `수입의 ${expenseStructure.fixedRatio.toFixed(1)}%`
                            : '수입 미입력'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFixedModal({ open: true, item: null })}
                        className="text-[11px] bg-[#F2F4F6] hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-xl font-bold transition"
                      >
                        + 고정비 등록
                      </button>
                      {fixedExpenses.length > 0 && (
                        <button
                          type="button"
                          onClick={handleApplyFixedExpensesToMonth}
                          className="text-[11px] bg-[#191F28] hover:bg-slate-800 text-white px-2.5 py-1.5 rounded-xl font-bold transition"
                        >
                          {currentMonth}월 일괄반영
                        </button>
                      )}
                    </div>
                  </div>

                  {expenseStructure.fixedItems.length === 0 ? (
                    <div className="text-xs text-slate-400 font-medium bg-[#F8FAFC] rounded-2xl p-4 text-center">
                      이번 달 고정비 지출이 없습니다. 내역 입력 시 &apos;매달 나가는 고정비&apos;를 체크하거나 상단에서 고정비를 등록해 보세요.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {expenseStructure.fixedItems.map((fi) => (
                        <div
                          key={fi.id}
                          className="flex justify-between items-center text-xs px-3.5 py-2.5 bg-[#F8FAFC] rounded-2xl"
                        >
                          <span className="font-bold text-slate-800 truncate">
                            {fi.name}
                          </span>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-black text-[#191F28]">
                              {fi.amount.toLocaleString()}원
                            </span>
                            {fi.incomePct !== null && (
                              <span className="text-[10px] font-bold text-slate-400 w-14 text-right">
                                수입의 {fi.incomePct.toFixed(0)}%
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {fixedExpenses.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                      <span className="text-[11px] font-extrabold text-slate-400">
                        저장된 매월 고정비 템플릿 ({fixedExpenses.length}건 ·{' '}
                        {fixedExpenses
                          .reduce((a, b) => a + b.amount, 0)
                          .toLocaleString()}
                        원)
                      </span>
                      {fixedExpenses.map((fx) => (
                        <div
                          key={fx.id}
                          className="flex justify-between items-center text-xs px-3 py-2 bg-emerald-50/50 rounded-2xl"
                        >
                          <span className="font-bold text-slate-700">
                            매월 {fx.day}일 · {fx.name} ({fx.owner})
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-[#191F28]">
                              {fx.amount.toLocaleString()}원
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteFixedExpense(fx.id)}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 올해 비정기 지출 모아보기 */}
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

                {/* 금융자산(주식·ETF) 전월 대비 손익 카드 */}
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
                            (acc, s) =>
                              acc + (s.shares || 0) * (s.currentPrice || s.avgPrice || 0),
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
                        const prevPrice = getStockPrevPrice(st);
                        const hasPrev = typeof prevPrice === 'number' && prevPrice > 0;
                        const diff =
                          hasPrev && st.currentPrice
                            ? (st.currentPrice - prevPrice) * (st.shares || 0)
                            : null;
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
                              <span className="font-bold text-white block">{st.name}</span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {st.shares}주 {hasPrev ? `· 전월 ${prevPrice.toLocaleString()}원` : ''}
                              </span>
                            </div>
                            <div className="text-right">
                              {hasPrev && diff !== null ? (
                                <>
                                  <span
                                    className={`font-black text-xs block ${
                                      diff >= 0 ? 'text-emerald-400' : 'text-blue-400'
                                    }`}
                                  >
                                    {diff >= 0 ? '+' : ''}
                                    {(diff / 10000).toFixed(1)}만원 ({rate >= 0 ? '+' : ''}
                                    {rate.toFixed(1)}%)
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    현재 {st.currentPrice?.toLocaleString()}원
                                  </span>
                                </>
                              ) : (
                                <span className="text-[11px] text-slate-300 font-medium">
                                  현재 {st.currentPrice ? `${st.currentPrice.toLocaleString()}원` : '-'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 순자산 성장 흐름 곡선 차트 */}
                <div className="bg-white rounded-[26px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold text-slate-400 block">
                        순자산 성장 흐름
                      </span>
                      <span className="text-xl font-black text-[#191F28] tracking-tight">
                        {Math.round(netWorth / 10000).toLocaleString()}만원
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                        latestNetDiff >= 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      전월비 {latestNetDiff >= 0 ? '+' : '-'}
                      {Math.abs(latestNetDiff / 10000).toFixed(0)}만원
                    </span>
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
                        <div className="flex justify-between items-center text-xs px-1">
                          <span className="font-extrabold text-slate-500">
                            {curSel.label} 순자산
                          </span>
                          <span className="font-black text-[#191F28]">
                            {curSel.netWorth.toLocaleString()}원
                          </span>
                        </div>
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
                                    r={isSelected ? '5.5' : '3.5'}
                                    fill={isSelected ? '#191F28' : '#10b981'}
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
              <div className="text-[11px] text-slate-300 font-medium flex justify-between">
                <span>
                  {monthlySavingEst > 0
                    ? `${savingEstLabel} ${monthlySavingEst.toLocaleString()}원 유지 시`
                    : '수입 내역 등록 시 예상 도달 자동 계산'}
                </span>
                <span className="font-extrabold text-emerald-300">
                  {monthsToTarget === 0
                    ? '목표 달성 완료'
                    : monthsToTarget !== null
                    ? `예상 도달: 약 ${monthsToTarget}개월 후`
                    : '-'}
                </span>
              </div>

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
                  <div className="flex items-center gap-2">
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
                  const evalAmt = st.shares * st.currentPrice;
                  const costAmt = st.shares * st.avgPrice;
                  const profit = evalAmt - costAmt;
                  const rate = costAmt > 0 ? (profit / costAmt) * 100 : 0;
                  return (
                    <div
                      key={st.id}
                      className="p-3 bg-[#f8fbfa] rounded-xl border border-gray-100 flex justify-between items-center"
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-emerald-700">
                            {st.owner}
                          </span>
                          <span className="text-xs font-extrabold text-gray-900">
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
                          {st.avgPrice.toLocaleString()}원 · 현재가{' '}
                          <b className="text-gray-800">
                            {st.currentPrice.toLocaleString()}원
                          </b>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-xs font-black text-gray-900 block">
                            {evalAmt.toLocaleString()}원
                          </span>
                          <span
                            className={`text-[11px] font-extrabold ${
                              profit >= 0 ? 'text-red-500' : 'text-blue-500'
                            }`}
                          >
                            {profit >= 0 ? '+' : ''}
                            {profit.toLocaleString()}원 ({rate >= 0 ? '+' : ''}
                            {rate.toFixed(2)}%)
                          </span>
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
                <div className="mt-2 p-3.5 bg-slate-100 rounded-xl flex flex-col gap-2.5">
                  <span className="text-xs font-black text-emerald-700 flex items-center gap-1">
                    <Calculator size={14} /> 🧮 추가 매수 평단가 계산기
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <select
                      value={calcStockId}
                      onChange={(e) => setCalcStockId(e.target.value)}
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200"
                    >
                      {stocks.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={addShares}
                      onChange={(e) => setAddShares(e.target.value)}
                      placeholder="추가 수량"
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200"
                    />
                    <input
                      type="number"
                      value={addPrice}
                      onChange={(e) => setAddPrice(e.target.value)}
                      placeholder="매수 단가"
                      className="bg-white rounded-lg px-2 py-1.5 font-bold border border-gray-200"
                    />
                  </div>
                  {targetCalcStock && (
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-gray-700 font-medium flex justify-between items-center bg-white/80 px-3 py-2 rounded-lg">
                        <span>
                          기존 평단:{' '}
                          <b>{targetCalcStock.avgPrice.toLocaleString()}원</b> (
                          {targetCalcStock.shares}주)
                        </span>
                        <span className="text-emerald-700 font-black">
                          ➔ 예상 평단: {newAvgPrice.toLocaleString()}원 (총{' '}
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
                    setRoomCode(tempRoomCode);
                    alert(`공유 코드가 [${tempRoomCode}]로 변경되었습니다!`);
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
                    type="number"
                    value={targetAsset}
                    onChange={(e) => {
                      const v = Number(e.target.value);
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
                    type="number"
                    value={monthlyBudget}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMonthlyBudget(v);
                      syncToCloud({ monthlyBudget: v });
                    }}
                    className="border rounded-lg px-3 py-1.5 font-extrabold text-right w-44"
                  />
                </div>
              </div>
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

            {/* 설정 탭에서도 통장/대출/주식 한눈에 수정하기 */}
            <div className="bg-white rounded-[24px] p-5 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black text-[#191F28]">
                  등록된 통장·계좌 관리
                </span>
                <button
                  onClick={() => setAccountModal({ open: true, item: null })}
                  className="text-xs bg-[#191F28] text-white hover:bg-slate-800 transition px-3 py-1.5 rounded-xl font-bold"
                >
                  + 추가
                </button>
              </div>
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex justify-between items-center text-xs py-2.5 border-b border-slate-100 last:border-b-0"
                >
                  <span className="font-bold text-slate-800">
                    [{acc.owner}] {acc.bank} · {acc.name}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold text-[#191F28]">
                      {acc.balance.toLocaleString()}원
                    </span>
                    <button
                      onClick={() => setAccountModal({ open: true, item: acc })}
                      className="text-emerald-600 font-bold"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => deleteAccount(acc.id)}
                      className="text-rose-500 font-bold"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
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
              <label className="font-extrabold text-gray-700 block mb-1 text-xs">거래 유형</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { type: '지출', label: '지출', color: 'bg-red-500 text-white' },
                  { type: '수입', label: '수입', color: 'bg-emerald-600 text-white' },
                  { type: '이체/카드대금', label: '💳 카드대금', color: 'bg-indigo-600 text-white' },
                ].map((t) => (
                  <button
                    type="button"
                    key={t.type}
                    onClick={() => setTxForm({ ...txForm, type: t.type })}
                    className={`py-2 rounded-xl text-xs font-extrabold transition ${
                      txForm.type === t.type ? t.color : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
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

            {/* 결제수단 원터치 선택 (연말정산 카드 공제 자동 집계 연동) */}
            {txForm.type === '지출' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold text-slate-600">
                  결제수단 (선택)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {['남편 카드', '아내 카드', '체크카드', '현금·이체'].map((pm) => {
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
                {parsedBulkItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1.5 bg-[#f8fbfa] p-3 rounded-2xl border border-gray-100"
                  >
                    <div className="flex items-center justify-between gap-2">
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
                        type="number"
                        value={item.amount}
                        onChange={(e) => {
                          const next = [...parsedBulkItems];
                          next[idx] = {
                            ...next[idx],
                            amount: Number(e.target.value),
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
                ))}
                <button
                  type="button"
                  onClick={handleSaveBulkSmsItems}
                  className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold mt-1"
                >
                  가계부에 {parsedBulkItems.length}건 일괄 저장하기
                </button>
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
              type="number"
              defaultValue={accountModal.item?.balance || ''}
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
              type="number"
              defaultValue={loanModal.item?.amount || ''}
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
              type="number"
              defaultValue={reModal.item?.amount || ''}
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

      {/* 5) 주식/ETF 개별 수정/추가 모달 (종목코드 입력 지원) */}
      {stockModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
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
              placeholder="종목명 (예: 삼성전자, TIGER 미국S&P500)"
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
              placeholder="종목코드 6자리 (선택, 비워두면 이름으로 자동검색)"
              className="border rounded-xl px-3 py-2 font-bold"
            />
            <input
              name="shares"
              type="number"
              defaultValue={stockModal.item?.shares || ''}
              placeholder="보유 수량 (주)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="avgPrice"
              type="number"
              defaultValue={stockModal.item?.avgPrice || ''}
              placeholder="매수 평단가 (원)"
              className="border rounded-xl px-3 py-2 font-bold"
              required
            />
            <input
              name="currentPrice"
              type="number"
              defaultValue={stockModal.item?.currentPrice || ''}
              placeholder="현재가 (원, 저장 후 실시간 시세연동 가능)"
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
            {stocks.map((st) => (
              <div
                key={st.id}
                className="flex justify-between items-center gap-2"
              >
                <span className="font-bold text-gray-800">{st.name}</span>
                <input
                  type="number"
                  value={st.currentPrice}
                  onChange={(e) => {
                    const updated = stocks.map((s) =>
                      s.id === st.id
                        ? { ...s, currentPrice: Number(e.target.value) }
                        : s
                    );
                    setStocks(updated);
                    syncToCloud({ stocks: updated });
                  }}
                  className="border rounded-lg px-2.5 py-1.5 w-32 font-extrabold text-right"
                />
              </div>
            ))}
            <button
              onClick={() => setBulkPriceModal(false)}
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold mt-1"
            >
              완료
            </button>
          </div>
        </div>
      )}

      {/* 6) 매월 고정비 템플릿 등록 모달 */}
      {fixedModal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={saveFixedExpense}
            className="bg-white rounded-3xl p-5 w-full max-w-sm flex flex-col gap-3 shadow-xl text-xs"
          >
            <div className="flex justify-between items-center">
              <span className="font-black text-sm text-slate-900">
                매월 고정비 등록
              </span>
              <button
                type="button"
                onClick={() => setFixedModal({ open: false, item: null })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <input
              name="name"
              defaultValue={fixedModal.item?.name || ''}
              placeholder="항목명 (예: 월세, 관리비, 통신비, 보험료)"
              className="border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none focus:border-emerald-500"
              required
            />
            <input
              name="amount"
              type="number"
              defaultValue={fixedModal.item?.amount || ''}
              placeholder="매월 금액 (원)"
              className="border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none focus:border-emerald-500"
              required
            />
            <div className="grid grid-cols-2 gap-2">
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
              <input
                name="day"
                type="number"
                min="1"
                max="31"
                defaultValue={fixedModal.item?.day || 25}
                placeholder="매월 결제일 (1~31)"
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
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
                name="paymentMethod"
                defaultValue={fixedModal.item?.paymentMethod || ''}
                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-white"
              >
                <option value="">결제수단 미지정</option>
                <option value="남편 카드">남편 카드</option>
                <option value="아내 카드">아내 카드</option>
                <option value="체크카드">체크카드</option>
                <option value="현금·이체">현금·이체</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-slate-900 text-white hover:bg-slate-800 transition py-2.5 rounded-xl font-extrabold mt-1"
            >
              고정비 저장
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
