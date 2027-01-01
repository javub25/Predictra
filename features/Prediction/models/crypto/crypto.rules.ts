import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import { CRYPTOCURRENCY_CONFIG } from './crypto.constants';
import type {
    CryptocurrencyModel,
    CryptoPricePrediction,
    CryptoProbability,
    ForecastDateModel,
    ForecastMonthModel,
    PriceForecastModel,
} from './crypto.model';

type PredictionStrategy = {
    matchesTitle: (normalizedTitle: string) => boolean;
    createPrediction: (title: string) => CryptoProbability;
};
type PredictionComparison = (question: CryptoProbability, market: CryptoProbability) => boolean;

const { predictionTypes, names, words, price, date } = CRYPTOCURRENCY_CONFIG;

const CRYPTOCURRENCIES = Object.keys(names.inTitle) as CryptocurrencyModel[];
const MONTHS = Object.keys(date.monthNamesInEnglishAndSpanish) as ForecastMonthModel[];

export const isPricePrediction = (prediction?: CryptoProbability): prediction is CryptoPricePrediction => {
    const isPricePrediction = prediction?.type === predictionTypes.price;

    return isPricePrediction;
};

class CryptoTitlePriceFinder {
    private static looksLikePrice([, dollarSign, amount, unit]: RegExpMatchArray): boolean {
        const hasDollarSignOrUnit = Boolean(dollarSign || unit);
        const isLargeEnoughToBePrice = price.largeEnoughToBePrice.test(amount);

        const isPrice = hasDollarSignOrUnit || isLargeEnoughToBePrice;

        return isPrice;
    }

    private static getPriceAmount(amount: string)
    {
        const amountWithoutSeparators = amount.replace(price.separatorsToRemove, '');
        const priceAmount = Number(amountWithoutSeparators.replace(price.decimalComma, price.decimalPoint));

        return priceAmount;
    }

    private static getUnitValue(unit: string)
    {
        const unitValue = unit ? price.unitMultipliers[unit.toLowerCase()] : price.valueWithoutUnit;
        return unitValue;
    }

    private static getFullPrice([, , amount, unit]: RegExpMatchArray): number 
    {
        const priceAmount = this.getPriceAmount(amount);
        const unitValue = this.getUnitValue(unit);
        const fullPrice = Math.round(priceAmount * unitValue);
       
        return fullPrice;
    }

    static findPriceInTitle(title: string): number | undefined {
        const numbersInTitle = [...title.matchAll(price.possibleTargetPrice)];
        const priceInTitle = numbersInTitle.find((numberInTitle) => this.looksLikePrice(numberInTitle));
        const fullPrice = priceInTitle && this.getFullPrice(priceInTitle);

        return fullPrice;
    }
}

class CryptoTitleDateFinder {
    private static getMonthNames(month: ForecastMonthModel): string 
    {
        const monthNames = `(?:${date.monthNamesInEnglishAndSpanish[month]})`;

        return monthNames;
    }

    private static isMonthInTitle(normalizedTitle: string, month: ForecastMonthModel): boolean
    {
        const monthNames = this.getMonthNames(month);
        const monthPattern = new RegExp(`${date.wordEdge}${monthNames}${date.wordEdge}`);
        const isMonthMentioned = monthPattern.test(normalizedTitle);

        return isMonthMentioned;
    }

    private static findMonthInTitle(normalizedTitle: string): ForecastMonthModel | undefined
    {
        const monthInTitle = MONTHS.find((month) => this.isMonthInTitle(normalizedTitle, month));

        return monthInTitle;
    }

    private static getDayNextToMonthPattern(month: ForecastMonthModel): RegExp
    {
        const { wordEdge, dayNumber, optionalSpanishDe } = date;
        const monthNames = this.getMonthNames(month);
        const dayAfterMonth = `${wordEdge}${monthNames} ${dayNumber}${wordEdge}`;
        const dayBeforeMonth = `${wordEdge}${dayNumber} ${optionalSpanishDe}${monthNames}${wordEdge}`;
        const dayNextToMonthPattern = new RegExp(`${dayAfterMonth}|${dayBeforeMonth}`);

        return dayNextToMonthPattern;
    }

    private static convertToNumber(numberInTitle?: string): number | undefined
    {
        const convertedNumber = numberInTitle ? Number(numberInTitle) : undefined;

        return convertedNumber;
    }

    private static findDayNextToMonth(normalizedTitle: string, month: ForecastMonthModel): number | undefined
    {
        const dayNextToMonthPattern = this.getDayNextToMonthPattern(month);
        const [, dayAfterMonth, dayBeforeMonth] = normalizedTitle.match(dayNextToMonthPattern) ?? [];
        const day = this.convertToNumber(dayAfterMonth ?? dayBeforeMonth);

        return day;
    }

    private static findYearInTitle(normalizedTitle: string): number | undefined
    {
        const [yearInTitle] = normalizedTitle.match(date.predictionYear) ?? [];
        const year = this.convertToNumber(yearInTitle);

        return year;
    }

    static findDateInTitle(normalizedTitle: string): ForecastDateModel
    {
        const month = this.findMonthInTitle(normalizedTitle);
        const day = month && this.findDayNextToMonth(normalizedTitle, month);
        const year = this.findYearInTitle(normalizedTitle);
        const dateInTitle = {
            day,
            month,
            year
        }

        return dateInTitle;
    }
}

class CryptoTitlePredictionFinder {
    private static readonly pricePredictionStrategies: PredictionStrategy[] = CRYPTOCURRENCIES.map((cryptocurrency) => ({
        matchesTitle: (normalizedTitle) => this.isPricePredictionOf(cryptocurrency, normalizedTitle),
        createPrediction: (title) => this.createPricePrediction(title, cryptocurrency),
    }));

    private static readonly generalCryptoStrategy: PredictionStrategy = {
        matchesTitle: (normalizedTitle) => this.isCryptoPrediction(normalizedTitle),
        createPrediction: () => ({ type: predictionTypes.generalCrypto }),
    };

    private static readonly strategiesFromMostSpecific = [...this.pricePredictionStrategies, this.generalCryptoStrategy];

    private static isOnlyCryptocurrencyMentioned(cryptocurrency: CryptocurrencyModel, normalizedTitle: string): boolean
    {
        const mentionedCryptocurrencies = CRYPTOCURRENCIES.filter((name) => names.inTitle[name].test(normalizedTitle));
        const [firstCryptocurrency, ...otherCryptocurrencies] = mentionedCryptocurrencies;
        const isOnlyOneMentioned = firstCryptocurrency === cryptocurrency && !otherCryptocurrencies.length;

        return isOnlyOneMentioned;
    }

    private static isOnlyAboutPrice(normalizedTitle: string): boolean
    {
        const mentionsPrice = words.price.test(normalizedTitle);
        const mentionsAnotherTopic = words.topicsOtherThanPrice.test(normalizedTitle);
        const isOnlyAboutPrice = mentionsPrice && !mentionsAnotherTopic;

        return isOnlyAboutPrice;
    }

    private static isPricePredictionOf(cryptocurrency: CryptocurrencyModel, normalizedTitle: string): boolean
    {
        const isOnlyCryptocurrency = this.isOnlyCryptocurrencyMentioned(cryptocurrency, normalizedTitle);
        const isPricePrediction = isOnlyCryptocurrency && this.isOnlyAboutPrice(normalizedTitle);

        return isPricePrediction;
    }

    private static isCryptoPrediction(normalizedTitle: string): boolean
    {
        const mentionsCrypto = words.crypto.test(normalizedTitle);
        const mentionsPrediction = words.prediction.test(normalizedTitle);
        const mentionsPrice = words.price.test(normalizedTitle);
        const isCryptoPrediction = mentionsCrypto && (mentionsPrediction || mentionsPrice);

        return isCryptoPrediction;
    }

    private static createPricePrediction(title: string, cryptocurrency: CryptocurrencyModel): CryptoPricePrediction
    {
        const targetPrice = CryptoTitlePriceFinder.findPriceInTitle(title);
        const dateInTitle = CryptoTitleDateFinder.findDateInTitle(normalizeText(title));
        const pricePrediction: CryptoPricePrediction = { type: predictionTypes.price, cryptocurrency, targetPrice, ...dateInTitle };

        return pricePrediction;
    }

    static findCryptoPrediction(title: string): CryptoProbability | undefined
    {
        const normalizedTitle = normalizeText(title);
        const matchingStrategy = this.strategiesFromMostSpecific.find((strategy) => strategy.matchesTitle(normalizedTitle));
        const cryptoPrediction = matchingStrategy?.createPrediction(title);

        return cryptoPrediction;
    }
}

class CryptoMarketMatchChecker {
    private static readonly comparisonByPredictionType: Record<CryptoProbability['type'], PredictionComparison> = {
        [predictionTypes.price]: (question, market) => this.isSamePricePrediction(question, market),
        [predictionTypes.generalCrypto]: (question, market) => question.type === market.type,
    };

    private static isSameOrNotMentioned<Value>(questionValue?: Value, marketValue?: Value): boolean {
        const isNotMentioned = questionValue === undefined || marketValue === undefined;
        const isSameOrNotMentioned = isNotMentioned || questionValue === marketValue;

        return isSameOrNotMentioned;
    }


    private static isSameDate(question: ForecastDateModel, market: ForecastDateModel): boolean {
        const isSameDay = this.isSameOrNotMentioned(question.day, market.day);
        const isSameMonth = this.isSameOrNotMentioned(question.month, market.month);
        const isSameYear = this.isSameOrNotMentioned(question.year, market.year);
        const isSameDate = isSameDay && isSameMonth && isSameYear;

        return isSameDate;
    }

    private static isSamePricePrediction(question: CryptoProbability, market: CryptoProbability): boolean
    {
        const areBothAboutPrice = isPricePrediction(question) && isPricePrediction(market);
        const isSameCryptocurrency = areBothAboutPrice && question.cryptocurrency === market.cryptocurrency;
        const isSamePricePrediction = isSameCryptocurrency && this.isSameDate(question, market);

        return isSamePricePrediction;
    }

    static isSamePrediction(question: CryptoProbability, market: CryptoProbability): boolean
    {
        const comparePredictions = this.comparisonByPredictionType[question.type];
        const isSamePrediction = comparePredictions(question, market);

        return isSamePrediction;
    }

    static isSamePrice({ targetPrice }: PriceForecastModel, marketQuestion: string): boolean {
        const marketPrice = CryptoTitlePriceFinder.findPriceInTitle(marketQuestion);
        const isSamePrice = targetPrice !== undefined && targetPrice === marketPrice;

        return isSamePrice;
    }
}

export const findCryptoProbability = CryptoTitlePredictionFinder.findCryptoPrediction.bind(CryptoTitlePredictionFinder);
export const isSameCryptoPrediction = CryptoMarketMatchChecker.isSamePrediction.bind(CryptoMarketMatchChecker);
export const isTargetPriceOfMarket = CryptoMarketMatchChecker.isSamePrice.bind(CryptoMarketMatchChecker);
