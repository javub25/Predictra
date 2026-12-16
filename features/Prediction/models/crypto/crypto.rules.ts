import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type {
    BitcoinPriceModel,
    CryptocurrencyModel,
    CryptoMarketModel,
    CryptoProbability,
    EthereumPriceModel,
    ForecastDateModel,
    ForecastMonthModel,
    PriceForecastModel,
} from './crypto.model';

const CRYPTOCURRENCY_PATTERNS: Record<CryptocurrencyModel, RegExp> = {
    bitcoin: /\b(bitcoin(?! (?:cash|sv)\b)|btc)\b/,
    ethereum: /\b(ethereum(?! classic\b)|ether|eth(?! zurich\b))\b/,
};

const CRYPTOCURRENCY_SEARCH_NAMES: Record<CryptocurrencyModel, string> = {
    bitcoin: 'Bitcoin',
    ethereum: 'Ethereum',
};

const MONTH_PATTERNS: Record<ForecastMonthModel, string> = {
    January: 'january|jan|enero',
    February: 'february|feb|febrero',
    March: 'march|marzo',
    April: 'april|apr|abril',
    May: '(?<=\\b(?:in|on|by|before|until) )may|may(?= \\d)|mayo',
    June: 'june|jun|junio',
    July: 'july|jul|julio',
    August: 'august|aug|agosto',
    September: 'september|sept|sep|septiembre',
    October: 'october|oct|octubre',
    November: 'november|nov|noviembre',
    December: 'december|dec|diciembre',
};

const FORECAST_YEAR = /\b20\d{2}\b/;
const PRICE_UNITS: Record<string, number> = {
    k: 1_000,
    mil: 1_000,
    m: 1_000_000,
    million: 1_000_000,
    millon: 1_000_000,
    'millón': 1_000_000,
};
const PRICE_AMOUNT = /(\$)?\s?(\d+(?:[.,]\d+)*)\s?(million|millón|millon|mil|k|m)?(?![\p{L}\d])/giu;
const FULLY_WRITTEN_PRICE = /^(\d{1,3}([.,]\d{3})+|\d{5,})$/;
const THOUSANDS_SEPARATOR = /[.,](?=\d{3}(?!\d))/g;

const CRYPTO_TOPIC =
    /\b(crypto(?! com arena\b)|cryptos|cryptocurrency|cryptocurrencies|cripto|criptos|criptomonedas?|altcoins?|memecoins?|stablecoins?|bitcoin|btc|ethereum|ether|eth(?! zurich\b)|solana|xrp|dogecoin|cardano|litecoin|bnb)\b/;
const FORECAST =
    /\b(will|going to|next|predictions?|forecasts?|odds|chances?|probability|(by|before)\b.*\b20\d{2}|sera|habra|aprobara|proxim[oa]|prediccion(es)?|pronosticos?|probabilidad)\b/;
const PRICE_MOVEMENT =
    /\b(prices?|worth|hits?|reach|reaches|above|below|between|(over|under|less than|greater than) \d\w*|up or down|dips?|drops?|falls?|rises?|crash|surpass|exceed|cross|all time high|ath|precios?|llegara|alcanzara|superara|subira|bajara|caera|valdra)\b/;
const OTHER_MEASURE =
    /\b(dominance|market cap|market capitalization|capitalizacion|etfs?|inflows?|outflows?|hash ?rate|reserves?|reservas?|holdings?|treasury|microstrategy|gas|supply)\b/;

const isPriceForecastMarket = (normalizedTitle: string): boolean =>
    PRICE_MOVEMENT.test(normalizedTitle) && !OTHER_MEASURE.test(normalizedTitle);

const isAboutOnly = (cryptocurrency: CryptocurrencyModel, normalizedTitle: string): boolean =>
    Object.entries(CRYPTOCURRENCY_PATTERNS).every(([name, titlePattern]) =>
        titlePattern.test(normalizedTitle) === (name === cryptocurrency));

const findTargetPrice = (title: string): number | undefined => {
    for (const [, currency, amount, unit] of title.matchAll(PRICE_AMOUNT)) {
        if (currency || unit || FULLY_WRITTEN_PRICE.test(amount)) {
            const price = Number(amount.replace(THOUSANDS_SEPARATOR, '').replace(',', '.'));

            return Math.round(price * (unit ? PRICE_UNITS[unit.toLowerCase()] : 1));
        }
    }

    return undefined;
};

const findForecastDay = (normalizedTitle: string, monthPattern: string): number | undefined => {
    const dayMatch = normalizedTitle.match(new RegExp(`\\b(?:${monthPattern}) (\\d{1,2})\\b|\\b(\\d{1,2}) (?:de )?(?:${monthPattern})\\b`));
    const day = dayMatch?.[1] ?? dayMatch?.[2];

    return day ? Number(day) : undefined;
};

const findForecastDate = (normalizedTitle: string): ForecastDateModel => {
    const monthRules = Object.entries(MONTH_PATTERNS) as [ForecastMonthModel, string][];
    const monthRule = monthRules.find(([, monthPattern]) => new RegExp(`\\b(?:${monthPattern})\\b`).test(normalizedTitle));
    const yearMatch = normalizedTitle.match(FORECAST_YEAR);

    return {
        day: monthRule && findForecastDay(normalizedTitle, monthRule[1]),
        month: monthRule?.[0],
        year: yearMatch ? Number(yearMatch[0]) : undefined,
    };
};

const findPriceForecast = (title: string): Omit<PriceForecastModel, 'cryptocurrency'> => ({
    type: 'price-forecast',
    targetPrice: findTargetPrice(title),
    ...findForecastDate(normalizeText(title)),
});

export const matchBitcoinPriceMarket = (title: string): BitcoinPriceModel | undefined => {
    const normalizedTitle = normalizeText(title);

    if (!isAboutOnly('bitcoin', normalizedTitle) || !isPriceForecastMarket(normalizedTitle))
        return undefined;

    return { ...findPriceForecast(title), cryptocurrency: 'bitcoin' };
};

export const matchEthereumPriceMarket = (title: string): EthereumPriceModel | undefined => {
    const normalizedTitle = normalizeText(title);

    if (!isAboutOnly('ethereum', normalizedTitle) || !isPriceForecastMarket(normalizedTitle))
        return undefined;

    return { ...findPriceForecast(title), cryptocurrency: 'ethereum' };
};

export const matchCryptoMarket = (title: string): CryptoMarketModel | undefined => {
    const normalizedTitle = normalizeText(title);
    const isPrediction = FORECAST.test(normalizedTitle) || PRICE_MOVEMENT.test(normalizedTitle);

    if (!CRYPTO_TOPIC.test(normalizedTitle) || !isPrediction)
        return undefined;

    return { type: 'crypto-market' };
};

export const findCryptoProbability = (title: string): CryptoProbability | undefined =>
    matchBitcoinPriceMarket(title)
    ?? matchEthereumPriceMarket(title)
    ?? matchCryptoMarket(title);

const isUnspecifiedOrEqual = <Value>(expected: Value | undefined, actual: Value | undefined): boolean =>
    expected === undefined || actual === undefined || expected === actual;

const isSameForecastDate = (question: ForecastDateModel, market: ForecastDateModel): boolean =>
    isUnspecifiedOrEqual(question.day, market.day)
    && isUnspecifiedOrEqual(question.month, market.month)
    && isUnspecifiedOrEqual(question.year, market.year);

export const isPriceForecast = (probability?: CryptoProbability): probability is BitcoinPriceModel | EthereumPriceModel =>
    probability?.type === 'price-forecast';

export const isSameCryptoPrediction = (question: CryptoProbability, market: CryptoProbability): boolean => {
    if (isPriceForecast(question) && isPriceForecast(market))
        return question.cryptocurrency === market.cryptocurrency && isSameForecastDate(question, market);

    return question.type === market.type;
};

export const isTargetPriceOfMarket = (question: PriceForecastModel, marketQuestion: string): boolean =>
    question.targetPrice !== undefined && findTargetPrice(marketQuestion) === question.targetPrice;

export const getCryptoSearchText = ({ cryptocurrency, day, month, year }: PriceForecastModel): string => {
    const priceTopic = day ? 'price' : 'price hit';

    return [CRYPTOCURRENCY_SEARCH_NAMES[cryptocurrency], priceTopic, month, day, year]
        .filter((searchTerm) => searchTerm !== undefined)
        .join(' ');
};
