import {
    findCryptoProbability,
    getCryptoSearchText,
    isPriceForecast,
    isSameCryptoPrediction,
    isTargetPriceOfMarket,
} from '@/features/Prediction/models/crypto/crypto.rules';
import type { CryptoProbability, PriceForecastModel } from '@/features/Prediction/models/crypto/crypto.model';
import type { EventWithMarket } from '../polymarket.models';
import { PolymarketMarketRanking } from './market.ranking';

export class PolymarketCryptoMatcher
{
    private static readonly FIRST_MARKET_GOES_BEFORE = -1;
    private static readonly SECOND_MARKET_GOES_BEFORE = 1;

    public static findPriceForecastSearchText(question: string): string | undefined {
        const cryptoProbability = findCryptoProbability(question);

        return isPriceForecast(cryptoProbability) ? getCryptoSearchText(cryptoProbability) : undefined;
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

        if (!isPriceForecast(priceForecast))
            return undefined;

        const priceForecastMarkets = this.removeMarketsFromOtherForecasts(priceForecast, eventMarkets);

        return this.sortTargetPriceFirst(priceForecast, priceForecastMarkets);
    }
}
