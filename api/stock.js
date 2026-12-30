export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const KNOWN_KR_CODES = {
    '삼성전자': '005930',
    '삼전': '005930',
    '삼성전자우': '005935',
    'sk하이닉스': '000660',
    '하이닉스': '000660',
    '현대차': '005380',
    '현대자동차': '005380',
    '기아': '000270',
    '기아차': '000270',
    'naver': '035420',
    '네이버': '035420',
    '카카오': '035720',
    'lg에너지솔루션': '373220',
    '삼성바이오로직스': '207940',
    '셀트리온': '068270',
    '포스코홀딩스': '005490',
    'posco홀딩스': '005490',
    'kb금융': '105560',
    '신한지주': '055550',
    '하나금융지주': '086790',
    '메리츠금융지주': '138040',
    '한화에어로스페이스': '012450',
    '두산에너빌리티': '034020',
    'tiger미국s&p500': '360750',
    '타이거미국s&p500': '360750',
    'kodex미국s&p500': '379800',
    'kodex미국s&p500tr': '379800',
    '코덱스미국s&p500': '379800',
    'kodex미국나스닥100': '379810',
    'kodex미국나스닥100tr': '379810',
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

  // 미국 상장 대표 ETF 및 변경된 티커 별칭 (SPLG -> SPYM 등)
  const KNOWN_US_REUTERS = {
    'splg': { ticker: 'SPYM', reutersCode: 'SPYM.K' },
    'spym': { ticker: 'SPYM', reutersCode: 'SPYM.K' },
    'qqqm': { ticker: 'QQQM', reutersCode: 'QQQM.O' },
    'qqq': { ticker: 'QQQ', reutersCode: 'QQQ.O' },
    'voo': { ticker: 'VOO', reutersCode: 'VOO' },
    'spy': { ticker: 'SPY', reutersCode: 'SPY' },
    'ivv': { ticker: 'IVV', reutersCode: 'IVV' },
    'schd': { ticker: 'SCHD', reutersCode: 'SCHD.K' },
    'vti': { ticker: 'VTI', reutersCode: 'VTI' },
    'vt': { ticker: 'VT', reutersCode: 'VT' },
    'soxx': { ticker: 'SOXX', reutersCode: 'SOXX.O' },
    'soxl': { ticker: 'SOXL', reutersCode: 'SOXL.K' },
    'tqqq': { ticker: 'TQQQ', reutersCode: 'TQQQ.O' },
    'jepi': { ticker: 'JEPI', reutersCode: 'JEPI.K' },
    'jepq': { ticker: 'JEPQ', reutersCode: 'JEPQ.O' },
    'dia': { ticker: 'DIA', reutersCode: 'DIA' },
    'iwm': { ticker: 'IWM', reutersCode: 'IWM' },
    'schg': { ticker: 'SCHG', reutersCode: 'SCHG.K' },
    'sgov': { ticker: 'SGOV', reutersCode: 'SGOV.K' },
    'tlt': { ticker: 'TLT', reutersCode: 'TLT.O' },
  };

  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
  const normalize = (s) => String(s || '').toLowerCase().replace(/[\s_\-.,()]/g, '');
  const isKrSixCode = (s) => /^\d{6}$/.test(String(s || '').trim()) || /^[0-9][0-9A-Z]{5}$/i.test(String(s || '').trim());
  const isUsTickerLike = (s) => /^[A-Za-z]{1,5}(\.[A-Za-z])?$/.test(String(s || '').trim());

  // 실시간 원/달러 환율 조회
  async function fetchUsdKrwRate() {
    const endpoints = [
      'https://api.stock.naver.com/marketindex/exchange/FX_USDKRW',
      'https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW',
    ];
    for (const url of endpoints) {
      try {
        const r = await fetch(url, {
          headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' },
        });
        if (!r.ok) continue;
        const data = await r.json();
        const raw =
          data?.exchangeInfo?.calcPrice ||
          data?.exchangeInfo?.closePrice ||
          data?.result?.calcPrice ||
          data?.result?.closePrice;
        const val = Number(String(raw || '').replace(/,/g, ''));
        if (!isNaN(val) && val > 500 && val < 3000) {
          return Number(val.toFixed(2));
        }
      } catch (e) {}
    }
    return null;
  }

  // 네이버 자동완성으로 국내/해외 종목 통합 탐색
  async function searchNaverAutocomplete(query, preferUs = false) {
    if (!query) return null;
    try {
      const url = `https://ac.stock.naver.com/ac?q=${encodeURIComponent(query)}&target=stock,etf,index`;
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) return null;
      const data = await r.json();
      const items = (data?.items || []).filter((it) => it && it.category !== 'index');
      if (items.length === 0) return null;

      const normQ = normalize(query);
      const upperQ = String(query).trim().toUpperCase().replace(/\.[A-Z]$/, '');

      // 1) 미국 종목 티커 정확 일치 우선
      const exactUs = items.find(
        (it) =>
          it.nationCode === 'USA' &&
          (String(it.code || '').toUpperCase() === upperQ ||
            String(it.reutersCode || '').toUpperCase() === String(query).trim().toUpperCase())
      );
      if (exactUs) {
        return {
          market: 'US',
          code: String(exactUs.code || upperQ).toUpperCase(),
          reutersCode: exactUs.reutersCode || exactUs.code,
          name: exactUs.name || '',
        };
      }

      if (preferUs) {
        const firstUs = items.find((it) => it.nationCode === 'USA');
        if (firstUs) {
          return {
            market: 'US',
            code: String(firstUs.code || '').toUpperCase(),
            reutersCode: firstUs.reutersCode || firstUs.code,
            name: firstUs.name || '',
          };
        }
      }

      // 2) 국내 종목 이름 정확 일치 우선
      const exactKr = items.find(
        (it) => it.nationCode === 'KOR' && normalize(it.name) === normQ
      );
      if (exactKr?.code) {
        return { market: 'KR', code: exactKr.code, name: exactKr.name || '' };
      }

      // 3) 최상단 결과
      const first = items[0];
      if (first.nationCode === 'USA') {
        return {
          market: 'US',
          code: String(first.code || '').toUpperCase(),
          reutersCode: first.reutersCode || first.code,
          name: first.name || '',
        };
      }
      if (first.code && isKrSixCode(first.code)) {
        return { market: 'KR', code: first.code, name: first.name || '' };
      }
    } catch (e) {}
    return null;
  }

  async function resolveInstrument(st, etfList) {
    const rawName = String(st.name || '').trim();
    const rawCode = String(st.code || '').trim();
    const rawReuters = String(st.reutersCode || '').trim();
    const preferUs = String(st.currency || '').toUpperCase() === 'USD';
    const normName = normalize(rawName);
    const normCode = normalize(rawCode);

    // 0) 이미 유효한 미국 reutersCode가 있는 경우
    if (rawReuters && preferUs) {
      return {
        market: 'US',
        code: (rawCode && rawCode !== '-' ? rawCode : rawReuters.replace(/\.[A-Z]+$/i, '')).toUpperCase(),
        reutersCode: rawReuters,
      };
    }

    // 1) 국내 고정 매핑 / 국내 6자리 코드
    if (!preferUs && KNOWN_KR_CODES[normName]) {
      return { market: 'KR', code: KNOWN_KR_CODES[normName] };
    }
    if (!preferUs && isKrSixCode(rawCode)) {
      return { market: 'KR', code: rawCode.toUpperCase() };
    }

    // 2) 미국 대표 티커/별칭 매핑 (코드 또는 종목명)
    if (KNOWN_US_REUTERS[normCode]) {
      const m = KNOWN_US_REUTERS[normCode];
      return { market: 'US', code: m.ticker, reutersCode: m.reutersCode };
    }
    if (KNOWN_US_REUTERS[normName]) {
      const m = KNOWN_US_REUTERS[normName];
      return { market: 'US', code: m.ticker, reutersCode: m.reutersCode };
    }

    // 3) 국내 ETF 전체 리스트 매칭 (한글 포함이거나 KR 선호 시)
    if (!preferUs && Array.isArray(etfList) && etfList.length > 0 && normName) {
      const exactEtf = etfList.find((item) => normalize(item.itemname) === normName);
      if (exactEtf?.itemcode) return { market: 'KR', code: exactEtf.itemcode };

      if (/[가-힣]/.test(rawName)) {
        const normWithoutTr = normName.replace(/tr$/, '');
        const partialEtf = etfList.find((item) => {
          const inorm = normalize(item.itemname);
          return inorm === normWithoutTr || inorm.includes(normName) || normName.includes(inorm);
        });
        if (partialEtf?.itemcode) return { market: 'KR', code: partialEtf.itemcode };
      }
    }

    // 4) 영문 티커 형태이거나 USD 선호 시 자동완성으로 미국 종목 조회
    const queries = [];
    if (rawCode && rawCode !== '-') queries.push(rawCode.toUpperCase());
    if (rawName) {
      queries.push(isUsTickerLike(rawName) ? rawName.toUpperCase() : rawName);
      const noTr = rawName.replace(/TR$/i, '').trim();
      if (noTr && noTr !== rawName) queries.push(noTr);
      const spaced = rawName.replace(/([A-Za-z0-9&]+)/g, ' $1 ').replace(/\s+/g, ' ').trim();
      if (spaced && !queries.includes(spaced)) queries.push(spaced);
    }

    const treatAsUs = preferUs || isUsTickerLike(rawCode) || isUsTickerLike(rawName);
    for (const q of queries) {
      const found = await searchNaverAutocomplete(q, treatAsUs);
      if (found) return found;
    }

    // 5) 마지막 폴백: 영문 1~5자 티커면 직접 로이터코드 시도
    const tickerCandidate = isUsTickerLike(rawCode)
      ? rawCode.toUpperCase()
      : isUsTickerLike(rawName)
      ? rawName.toUpperCase()
      : '';
    if (tickerCandidate) {
      return { market: 'US', code: tickerCandidate.replace(/\.[A-Z]$/, ''), reutersCode: tickerCandidate };
    }

    return null;
  }

  // 국내 실시간 현재가 조회
  async function fetchKrBasicPrice(code) {
    if (!code) return null;
    try {
      const url = `https://m.stock.naver.com/api/stock/${encodeURIComponent(code)}/basic?_=${Date.now()}`;
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' },
      });
      if (!r.ok) return null;
      const data = await r.json();
      const rawPrice =
        data?.overMarketPriceInfo?.overMarketStatus === 'OPEN' && data?.overMarketPriceInfo?.overPrice
          ? data.overMarketPriceInfo.overPrice
          : data?.closePrice || data?.nowVal;
      const price = Number(String(rawPrice || '').replace(/,/g, ''));
      if (!isNaN(price) && price > 0) {
        return {
          code: data?.itemCode || code,
          name: data?.stockName || '',
          price,
          currency: 'KRW',
          market: 'KR',
        };
      }
    } catch (e) {}
    return null;
  }

  // 미국 주식·ETF 실시간 현재가 조회
  async function fetchUsBasicPrice(reutersCode, fallbackTicker) {
    if (!reutersCode) return null;
    const candidates = reutersCode.includes('.')
      ? [reutersCode]
      : [reutersCode, `${reutersCode}.O`, `${reutersCode}.K`, `${reutersCode}.N`];

    for (const rc of candidates) {
      for (const kind of ['stock', 'etf']) {
        try {
          const url = `https://api.stock.naver.com/${kind}/${encodeURIComponent(rc)}/basic?_=${Date.now()}`;
          const r = await fetch(url, {
            headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' },
          });
          if (!r.ok) continue;
          const data = await r.json();
          const rawPrice =
            data?.overMarketPriceInfo?.overMarketStatus === 'OPEN' && data?.overMarketPriceInfo?.overPrice
              ? data.overMarketPriceInfo.overPrice
              : data?.closePrice || data?.nowVal;
          const price = Number(String(rawPrice || '').replace(/,/g, ''));
          if (!isNaN(price) && price > 0) {
            return {
              code: String(data?.symbolCode || fallbackTicker || rc.replace(/\.[A-Z]+$/, '')).toUpperCase(),
              reutersCode: data?.reutersCode || rc,
              name: data?.stockName || data?.stockNameEng || '',
              price: Number(price.toFixed(2)),
              currency: data?.currencyType?.code || 'USD',
              market: 'US',
            };
          }
        } catch (e) {}
      }
    }
    return null;
  }

  // 직전 달(전월) 마지막 거래일 공식 종가 실시간 조회 (국내/미국 공통)
  async function fetchPrevMonthPrice(market, codeOrReuters) {
    if (!codeOrReuters) return null;
    try {
      const now = new Date();
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevYear = prevDate.getFullYear();
      const prevMonth = String(prevDate.getMonth() + 1).padStart(2, '0');
      const targetPrefix = `${prevYear}-${prevMonth}`;

      const urls =
        market === 'US'
          ? [
              `https://api.stock.naver.com/stock/${encodeURIComponent(codeOrReuters)}/price?page=1&pageSize=35&_=${Date.now()}`,
              `https://api.stock.naver.com/etf/${encodeURIComponent(codeOrReuters)}/price?page=1&pageSize=35&_=${Date.now()}`,
            ]
          : [
              `https://m.stock.naver.com/api/stock/${encodeURIComponent(codeOrReuters)}/price?page=1&pageSize=35&_=${Date.now()}`,
            ];

      for (const url of urls) {
        try {
          const r = await fetch(url, {
            headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' },
          });
          if (!r.ok) continue;
          const data = await r.json();
          const list = Array.isArray(data) ? data : data?.value || [];
          const match = list.find((it) => it?.localTradedAt && it.localTradedAt.startsWith(targetPrefix));
          if (match?.closePrice) {
            const p = Number(String(match.closePrice).replace(/,/g, ''));
            if (!isNaN(p) && p > 0) {
              return market === 'US' ? Number(p.toFixed(2)) : p;
            }
          }
        } catch (e) {}
      }
    } catch (e) {}
    return null;
  }

  try {
    const items =
      req.method === 'POST'
        ? req.body?.stocks || []
        : [{ id: 'q', name: req.query?.name || '', code: req.query?.code || '', currency: req.query?.currency || '' }];

    // ETF 리스트 & 실시간 원/달러 환율 병렬 로드
    const [etfList, usdKrw] = await Promise.all([
      (async () => {
        try {
          const etfRes = await fetch('https://finance.naver.com/api/sise/etfItemList.nhn?_=' + Date.now(), {
            headers: { 'User-Agent': UA },
          });
          if (etfRes.ok) {
            const buffer = await etfRes.arrayBuffer();
            const text = new TextDecoder('euc-kr').decode(buffer);
            const parsed = JSON.parse(text);
            return parsed?.result?.etfItemList || [];
          }
        } catch (e) {}
        return [];
      })(),
      fetchUsdKrwRate(),
    ]);

    const results = {};
    await Promise.all(
      items.map(async (st) => {
        const resolved = await resolveInstrument(st, etfList);
        if (!resolved) return;

        if (resolved.market === 'US') {
          const info = await fetchUsBasicPrice(resolved.reutersCode, resolved.code);
          if (info && info.price > 0) {
            const prevP = await fetchPrevMonthPrice('US', info.reutersCode || resolved.reutersCode);
            results[st.id] = {
              ...info,
              prevMonthPrice: prevP || null,
            };
          }
          return;
        }

        // KR 종목 조회
        const [info, prevP] = await Promise.all([
          fetchKrBasicPrice(resolved.code),
          fetchPrevMonthPrice('KR', resolved.code),
        ]);

        if (info && info.price > 0) {
          results[st.id] = {
            ...info,
            prevMonthPrice: prevP || null,
          };
          return;
        }

        // Fallback to etfList price
        const etfMatch = etfList.find((it) => it.itemcode === resolved.code);
        if (etfMatch?.nowVal) {
          results[st.id] = {
            code: resolved.code,
            name: etfMatch.itemname,
            price: Number(etfMatch.nowVal),
            prevMonthPrice: prevP || null,
            currency: 'KRW',
            market: 'KR',
          };
        }
      })
    );

    return res.status(200).json({ ok: true, usdKrw: usdKrw || null, results });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err?.message || err) });
  }
}
