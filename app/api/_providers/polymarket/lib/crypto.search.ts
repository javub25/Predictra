import {
    findCryptoProbability,
    isPricePrediction,
    isSameCryptoPrediction,
    isTargetPriceOfMarket,
} from '@/features/Prediction/models/crypto/crypto.rules';
import type { CryptocurrencyModel, CryptoProbability, PriceForecastModel } from '@/features/Prediction/models/crypto/crypto.model';
import type { EventWithMarket } from '../polymarket.models';
import { PolymarketMarketRanking } from './market.ranking';

const CRYPTO_SEARCH = {
    priceWithDay: 'price',
    priceWithoutDay: 'price hit',
    spaceBetweenWords: ' ',
    cryptocurrencyNames: {
        bitcoin: 'Bitcoin',
        ethereum: 'Ethereum',
    } satisfies Record<CryptocurrencyModel, string>,
} as const;

export class PolymarketCryptoSearch
{
    private static readonly FIRST_MARKET_GOES_BEFORE = -1;
    private static readonly SECOND_MARKET_GOES_BEFORE = 1;

    private static getCryptoSearchText({ cryptocurrency, day, month, year }: PriceForecastModel): string
    {
        const cryptocurrencyName = CRYPTO_SEARCH.cryptocurrencyNames[cryptocurrency];
        const priceWords = day ? CRYPTO_SEARCH.priceWithDay : CRYPTO_SEARCH.priceWithoutDay;
        const allSearchWords = [cryptocurrencyName, priceWords, month, day, year];
        const mentionedSearchWords = allSearchWords.filter((searchWord) => searchWord !== undefined);
        const searchText = mentionedSearchWords.join(CRYPTO_SEARCH.spaceBetweenWords);

        return searchText;
    }

    public static findPriceForecastSearchText(question: string): string | undefined {
        const cryptoProbability = findCryptoProbability(question);

        return isPricePrediction(cryptoProbability) ? this.getCryptoSearchText(cryptoProbability) : undefined;
    }

    private static isMarketAboutPriceForecast(priceForecast: CryptoProbability, { event, market }: EventWithMarket): boolean {
        const marketForecast = findCryptoProbability(`${event.title} ${market.question}`);

        if(marketForecast === undefined)
            return false;

        return isSameCryptoPrediction(priceForecast, marketForecast);
    }

    private static removeMarketsFromOtherForecasts(priceForecast: CryptoProbability, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isMarketAboutPriceForecast(priceForecast, eventMarket));
    }

    private static compareTargetPriceFirst(priceForecast: PriceForecastModel, first: EventWithMarket, second: EventWithMarket): number {
        const isFirstTarget = isTargetPriceOfMarket(priceForecast, first.market.question);
        const isSecondTarget = isTargetPriceOfMarket(priceForecast, second.market.question);

        if (isFirstTarget !== isSecondTarget)
            return isFirstTarget ? this.FIRST_MARKET_GOES_BEFORE : this.SECOND_MARKET_GOES_BEFORE;

        return PolymarketMarketRanking.compareMostProbableFirst(first, second);
    }

    private static sortTargetPriceFirst(priceForecast: PriceForecastModel, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return [...eventMarkets].sort((first, second) => this.compareTargetPriceFirst(priceForecast, first, second));
    }

    public static selectPriceForecastMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] | undefined {
        const priceForecast = findCryptoProbability(question);

        if (!isPricePrediction(priceForecast))
            return undefined;

        const priceForecastMarkets = this.removeMarketsFromOtherForecasts(priceForecast, eventMarkets);

        return this.sortTargetPriceFirst(priceForecast, priceForecastMarkets);
    }
}
