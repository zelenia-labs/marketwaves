/**
 * Static universe helpers: exchange mapping, curated display names,
 * historical Top-100 veterans (1995-present), and FX pair configuration.
 */

export const FX_PAIRS = [
  'EURUSD=X',
  'GBPUSD=X',
  'JPYUSD=X',
  'HKDUSD=X',
  'TWDUSD=X',
  'KRWUSD=X',
  'CHFUSD=X',
  'CNYUSD=X',
  'INRUSD=X',
  'CADUSD=X',
  'AUDUSD=X',
  'SARUSD=X',
  'DKKUSD=X',
  'SEKUSD=X',
  'NOKUSD=X',
  'BRLUSD=X'
];

/** Historical Top-100 global veterans (1995-2025) ensuring continuity across decades. */
export const VETERAN_SYMBOLS = [
  { symbol: 'INTC', name: 'Intel', country: 'United States', sector: 'Electronic Technology' },
  { symbol: 'BABA', name: 'Alibaba', country: 'China', sector: 'Retail Trade' },
  { symbol: 'PFE', name: 'Pfizer', country: 'United States', sector: 'Health Technology' },
  { symbol: 'BA', name: 'Boeing', country: 'United States', sector: 'Electronic Technology' },
  { symbol: 'PYPL', name: 'PayPal', country: 'United States', sector: 'Commercial Services' },
  { symbol: 'NKE', name: 'Nike', country: 'United States', sector: 'Consumer Non-Durables' },
  { symbol: 'DIS', name: 'Disney', country: 'United States', sector: 'Consumer Services' },
  { symbol: 'T', name: 'AT&T', country: 'United States', sector: 'Communications' },
  { symbol: 'VZ', name: 'Verizon', country: 'United States', sector: 'Communications' },
  { symbol: 'CMCSA', name: 'Comcast', country: 'United States', sector: 'Consumer Services' },
  { symbol: 'C', name: 'Citigroup', country: 'United States', sector: 'Finance' },
  { symbol: 'WFC', name: 'Wells Fargo', country: 'United States', sector: 'Finance' },
  { symbol: 'AIG', name: 'AIG', country: 'United States', sector: 'Finance' },
  { symbol: 'MDT', name: 'Medtronic', country: 'Ireland', sector: 'Health Technology' },
  { symbol: 'SBUX', name: 'Starbucks', country: 'United States', sector: 'Consumer Services' },
  { symbol: 'UPS', name: 'UPS', country: 'United States', sector: 'Transportation' },
  { symbol: 'CVS', name: 'CVS Health', country: 'United States', sector: 'Retail Trade' },
  { symbol: 'MMM', name: '3M', country: 'United States', sector: 'Producer Manufacturing' },
  {
    symbol: 'BMY',
    name: 'Bristol Myers Squibb',
    country: 'United States',
    sector: 'Health Technology'
  },
  { symbol: 'AMGN', name: 'Amgen', country: 'United States', sector: 'Health Technology' },
  {
    symbol: 'GILD',
    name: 'Gilead Sciences',
    country: 'United States',
    sector: 'Health Technology'
  },
  { symbol: 'ADBE', name: 'Adobe', country: 'United States', sector: 'Technology Services' },
  { symbol: 'CRM', name: 'Salesforce', country: 'United States', sector: 'Technology Services' },
  { symbol: 'ACN', name: 'Accenture', country: 'Ireland', sector: 'Technology Services' },
  {
    symbol: 'TXN',
    name: 'Texas Instruments',
    country: 'United States',
    sector: 'Electronic Technology'
  },
  { symbol: 'QCOM', name: 'Qualcomm', country: 'United States', sector: 'Electronic Technology' },
  { symbol: 'HON', name: 'Honeywell', country: 'United States', sector: 'Producer Manufacturing' },
  { symbol: 'LOW', name: "Lowe's", country: 'United States', sector: 'Retail Trade' },
  { symbol: 'SPGI', name: 'S&P Global', country: 'United States', sector: 'Finance' },
  { symbol: 'ABT', name: 'Abbott', country: 'United States', sector: 'Health Technology' },
  { symbol: 'DHR', name: 'Danaher', country: 'United States', sector: 'Health Technology' },
  { symbol: 'TMO', name: 'Thermo Fisher', country: 'United States', sector: 'Health Technology' },
  { symbol: 'UNP', name: 'Union Pacific', country: 'United States', sector: 'Transportation' },
  { symbol: 'NOW', name: 'ServiceNow', country: 'United States', sector: 'Technology Services' },
  { symbol: 'INTU', name: 'Intuit', country: 'United States', sector: 'Technology Services' },
  { symbol: 'HPQ', name: 'HP', country: 'United States', sector: 'Electronic Technology' },
  { symbol: 'F', name: 'Ford', country: 'United States', sector: 'Consumer Durables' },
  { symbol: 'MET', name: 'MetLife', country: 'United States', sector: 'Finance' },
  { symbol: 'PRU', name: 'Prudential Financial', country: 'United States', sector: 'Finance' },
  { symbol: 'MO', name: 'Altria', country: 'United States', sector: 'Consumer Non-Durables' },
  { symbol: 'DD', name: 'DuPont', country: 'United States', sector: 'Process Industries' },
  { symbol: 'NVO', name: 'Novo Nordisk', country: 'Denmark', sector: 'Health Technology' },
  { symbol: 'BP', name: 'BP', country: 'United Kingdom', sector: 'Energy Minerals' },
  { symbol: 'VOD', name: 'Vodafone', country: 'United Kingdom', sector: 'Communications' },
  { symbol: 'GSK.L', name: 'GSK', country: 'United Kingdom', sector: 'Health Technology' },
  { symbol: 'BARC.L', name: 'Barclays', country: 'United Kingdom', sector: 'Finance' },
  { symbol: 'SAN.PA', name: 'Sanofi', country: 'France', sector: 'Health Technology' },
  { symbol: 'OR.PA', name: "L'Oréal", country: 'France', sector: 'Consumer Non-Durables' },
  { symbol: 'BNP.PA', name: 'BNP Paribas', country: 'France', sector: 'Finance' },
  { symbol: 'CS.PA', name: 'AXA', country: 'France', sector: 'Finance' },
  { symbol: 'INGA.AS', name: 'ING', country: 'Netherlands', sector: 'Finance' },
  { symbol: 'DBK.DE', name: 'Deutsche Bank', country: 'Germany', sector: 'Finance' },
  { symbol: 'BMW.DE', name: 'BMW', country: 'Germany', sector: 'Consumer Durables' },
  { symbol: 'MBG.DE', name: 'Mercedes-Benz', country: 'Germany', sector: 'Consumer Durables' },
  { symbol: 'NOK', name: 'Nokia', country: 'Finland', sector: 'Electronic Technology' },
  { symbol: 'ERIC', name: 'Ericsson', country: 'Sweden', sector: 'Electronic Technology' },
  { symbol: '0941.HK', name: 'China Mobile', country: 'China', sector: 'Communications' },
  { symbol: '3690.HK', name: 'Meituan', country: 'China', sector: 'Consumer Services' },
  { symbol: '9618.HK', name: 'JD.com', country: 'China', sector: 'Retail Trade' },
  { symbol: 'PDD', name: 'PDD Holdings', country: 'China', sector: 'Retail Trade' },
  { symbol: 'NTES', name: 'NetEase', country: 'China', sector: 'Technology Services' },
  { symbol: '0857.HK', name: 'PetroChina', country: 'China', sector: 'Energy Minerals' },
  { symbol: 'BUD', name: 'AB InBev', country: 'Belgium', sector: 'Consumer Non-Durables' },
  { symbol: 'RIO', name: 'Rio Tinto', country: 'United Kingdom', sector: 'Non-Energy Minerals' },
  { symbol: 'BHP', name: 'BHP', country: 'Australia', sector: 'Non-Energy Minerals' },
  { symbol: '9432.T', name: 'NTT', country: 'Japan', sector: 'Communications' },
  { symbol: '7267.T', name: 'Honda', country: 'Japan', sector: 'Consumer Durables' },
  { symbol: '8316.T', name: 'SMFG', country: 'Japan', sector: 'Finance' },
  { symbol: '6501.T', name: 'Hitachi', country: 'Japan', sector: 'Electronic Technology' },
  { symbol: 'VALE', name: 'Vale', country: 'Brazil', sector: 'Non-Energy Minerals' },
  { symbol: 'EQNR', name: 'Equinor', country: 'Norway', sector: 'Energy Minerals' },
  { symbol: 'TEF', name: 'Telefónica', country: 'Spain', sector: 'Communications' }
];

export const CURATED_NAMES = {
  AAPL: 'Apple',
  NVDA: 'NVIDIA',
  MSFT: 'Microsoft',
  GOOGL: 'Alphabet',
  GOOG: 'Alphabet',
  AMZN: 'Amazon',
  META: 'Meta',
  TSLA: 'Tesla',
  AVGO: 'Broadcom',
  'BRK-A': 'Berkshire Hathaway',
  'BRK-B': 'Berkshire Hathaway',
  LLY: 'Eli Lilly',
  WMT: 'Walmart',
  JPM: 'JPMorgan Chase',
  V: 'Visa',
  MA: 'Mastercard',
  XOM: 'ExxonMobil',
  UNH: 'UnitedHealth',
  ORCL: 'Oracle',
  COST: 'Costco',
  PG: 'Procter & Gamble',
  JNJ: 'Johnson & Johnson',
  HD: 'Home Depot',
  NFLX: 'Netflix',
  ABBV: 'AbbVie',
  BAC: 'Bank of America',
  KO: 'Coca-Cola',
  PEP: 'PepsiCo',
  MRK: 'Merck',
  CVX: 'Chevron',
  AMD: 'AMD',
  CSCO: 'Cisco',
  PLTR: 'Palantir',
  MU: 'Micron',
  SPCX: 'SpaceX',
  ANT: 'Anthropic',
  GE: 'GE Aerospace',
  MS: 'Morgan Stanley',
  GS: 'Goldman Sachs',
  IBM: 'IBM',
  PM: 'Philip Morris',
  ADBE: 'Adobe',
  CRM: 'Salesforce',
  CAT: 'Caterpillar',
  AXP: 'American Express',
  BX: 'Blackstone',
  ISRG: 'Intuitive Surgical',
  BKNG: 'Booking Holdings',
  UBER: 'Uber',
  BLK: 'BlackRock',
  MCD: "McDonald's",
  '2330.TW': 'TSMC',
  TSM: 'TSMC',
  '2222.SR': 'Saudi Aramco',
  '005930.KS': 'Samsung Electronics',
  '000660.KS': 'SK hynix',
  '0700.HK': 'Tencent',
  '9988.HK': 'Alibaba',
  'ASML.AS': 'ASML',
  ASML: 'ASML',
  'MC.PA': 'LVMH',
  'RMS.PA': 'Hermès',
  'OR.PA': "L'Oréal",
  'TTE.PA': 'TotalEnergies',
  'AIR.PA': 'Airbus',
  'SAP.DE': 'SAP',
  'SIE.DE': 'Siemens',
  'ALV.DE': 'Allianz',
  'DTE.DE': 'Deutsche Telekom',
  'NOVO-B.CO': 'Novo Nordisk',
  'NESN.SW': 'Nestlé',
  'ROG.SW': 'Roche',
  'NOVN.SW': 'Novartis',
  'AZN.L': 'AstraZeneca',
  'SHEL.L': 'Shell',
  'HSBA.L': 'HSBC',
  'ULVR.L': 'Unilever',
  '7203.T': 'Toyota',
  '6758.T': 'Sony',
  '8306.T': 'Mitsubishi UFJ',
  '9984.T': 'SoftBank',
  '601398.SS': 'ICBC',
  '600519.SS': 'Kweichow Moutai',
  '601857.SS': 'PetroChina',
  '601288.SS': 'AgBank of China',
  '601939.SS': 'CCB',
  '601988.SS': 'Bank of China',
  '0857.HK': 'PetroChina',
  'RELIANCE.NS': 'Reliance Industries',
  'TCS.NS': 'Tata Consultancy',
  'HDFCBANK.NS': 'HDFC Bank',
  'CBA.AX': 'Commonwealth Bank',
  'RY.TO': 'Royal Bank of Canada',
  'TD.TO': 'TD Bank',
  'SHOP.TO': 'Shopify',
  'PETR4.SA': 'Petrobras',
  'ITX.MC': 'Inditex',
  'SAN.MC': 'Banco Santander'
};

const EURONEXT_SUFFIX = {
  France: '.PA',
  Netherlands: '.AS',
  Belgium: '.BR',
  Ireland: '.IR',
  Portugal: '.LS',
  Italy: '.MI'
};

const EXCHANGE_SUFFIX = {
  TADAWUL: '.SR',
  TWSE: '.TW',
  XETR: '.DE',
  FWB: '.DE',
  LSE: '.L',
  SIX: '.SW',
  TSE: '.T',
  KRX: '.KS',
  KOSDAQ: '.KQ',
  SSE: '.SS',
  SZSE: '.SZ',
  OMXCOP: '.CO',
  OMXSTO: '.ST',
  OMXHEX: '.HE',
  OSL: '.OL',
  ASX: '.AX',
  NSE: '.NS',
  BSE: '.BO',
  BMFBOVESPA: '.SA',
  MIL: '.MI',
  BME: '.MC',
  TSX: '.TO',
  SGX: '.SI',
  IDX: '.JK'
};

const US_EXCHANGES = new Set(['NASDAQ', 'NYSE', 'AMEX', 'NYSEARCA', 'BATS']);

/**
 * Maps a TradingView exchange + ticker pair into a Yahoo Finance symbol.
 */
export function toYahooSymbol(exchange, ticker, country) {
  if (!exchange || !ticker) return null;
  if (US_EXCHANGES.has(exchange)) {
    return ticker.replace(/\./g, '-');
  }
  if (exchange === 'HKEX') {
    return `${ticker.padStart(4, '0')}.HK`;
  }
  if (exchange === 'EURONEXT') {
    const suffix = EURONEXT_SUFFIX[country] ?? '.PA';
    return `${ticker.replace(/\./g, '-')}${suffix}`;
  }
  const suffix = EXCHANGE_SUFFIX[exchange];
  if (!suffix) return null;
  return `${ticker.replace(/_/g, '-').replace(/\./g, '-')}${suffix}`;
}

/**
 * Produces a concise display name without corporate noise or trailing punctuation.
 */
export function normalizeDisplayName(yahooSymbol, rawDescription) {
  if (CURATED_NAMES[yahooSymbol]) return CURATED_NAMES[yahooSymbol];
  if (!rawDescription) return yahooSymbol;

  let clean = rawDescription
    .replace(/\b(Class\s+[A-Z]|Cl\s+[A-Z]|Series\s+[A-Z]|Common\s+Stock|Ordinary\s+Shares)\b/gi, '')
    .replace(
      /,?\s+\b(Inc\.?|Incorporated|Corporation|Corp\.?|Company|Co\.?|Limited|Ltd\.?|PLC|plc|N\.V\.?|S\.A\.?|S\.p\.A\.?|SE|AG|AB|ASA|NV|SA|Holdings?|Group|PBC)\b\.?/gi,
      ''
    )
    .replace(/[.,;:\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (clean.length > 26) {
    clean = clean
      .split(' ')
      .slice(0, 3)
      .join(' ')
      .replace(/[.,;:\s]+$/g, '');
  }
  return clean || yahooSymbol;
}
