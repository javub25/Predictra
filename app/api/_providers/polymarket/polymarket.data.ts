import { PolymarketHttp } from './polymarket.http';
import { PolymarketFormatOutcomes, PolymarketSourceFormatter } from './lib/source.formatter';
import { PolymarketMarketRanking, PolymarketMarketSelector } from './lib/market.ranking';
import { PolymarketSportsMatcher } from './lib/sports.matcher';
import type { EventWithMarket, OutcomeProbability, PolymarketEventResponse } from './polymarket.models';

export type PolymarketEventSearcher = Pick<PolymarketHttp, 'searchEvents'>;

export interface PolymarketPromptContext {
    sources: string;
    shareMarketId?: string;
    pickOutcomes?: string[];
}

export class PolymarketData {
    constructor(private readonly eventSearcher: PolymarketEventSearcher = new PolymarketHttp()) {}

    private async getSearchEvents(searchText: string)
    {
        const searchEvents = await this.eventSearcher.searchEvents(searchText);

        return searchEvents;
    }

    private getShareMarketId(eventMarkets: EventWithMarket[]): string | undefined
    {
        const [topEventMarket] = eventMarkets;
        const shareMarketId = topEventMarket?.event.id;

        return shareMarketId;
    }

    public static getOutcomesToShow(eventMarkets: EventWithMarket[]): OutcomeProbability[]
    {
        const outcomesToShow = eventMarkets.flatMap((eventMarket) => PolymarketFormatOutcomes.selectOutcomesToShow(eventMarket, eventMarkets));

        return outcomesToShow;
    }

    public static listEventOutcomes(event: PolymarketEventResponse): OutcomeProbability[]
    {
        const openMarkets = PolymarketMarketSelector.listOpenMarkets([event]);
        const eventOutcomes = PolymarketData.getOutcomesToShow(openMarkets);

        return eventOutcomes;
    }

    private static rankOpenMarketsByProbability(event: PolymarketEventResponse): EventWithMarket[]
    {
        const openMarkets = PolymarketMarketSelector.listOpenMarkets([event]);
        const rankedMarkets = openMarkets.sort((first, second) => PolymarketMarketRanking.compareMostProbableFirst(first, second));

        return rankedMarkets;
    }

    public static listRankedEventOutcomes(event: PolymarketEventResponse): OutcomeProbability[]
    {
        const rankedMarkets = PolymarketData.rankOpenMarketsByProbability(event);
        const rankedOutcomes = PolymarketData.getOutcomesToShow(rankedMarkets);

        return rankedOutcomes;
    }

    private getPickOutcomes(eventMarkets: EventWithMarket[]): string[]
    {
        const [topEventMarket] = eventMarkets;
        const marketsFromSameEvent = eventMarkets.filter(({ event }) => event === topEventMarket.event);
        const outcomesToShow = PolymarketData.getOutcomesToShow(marketsFromSameEvent);
        const outcomeNames = outcomesToShow.map(({ name }) => name);
        
        return outcomeNames;
    }

    public async getPromptContext(question: string): Promise<PolymarketPromptContext> {
        const searchText = PolymarketMarketSelector.chooseSearchText(question);
        const events = await this.getSearchEvents(searchText);
        const eventMarkets = PolymarketMarketSelector.getTopMarketsForQuestion(question, events);
        const hasNoMarkets = !PolymarketMarketSelector.hasMarkets(eventMarkets);

        if (hasNoMarkets)
        {
            const NO_MARKETS_WITH_MESSAGE = PolymarketSportsMatcher.getNoMarketsMessage(question);

            return { sources: NO_MARKETS_WITH_MESSAGE };
        }

        const sources = PolymarketSourceFormatter.formatSourcesForQuestion(question, eventMarkets);
        const shareMarketId = this.getShareMarketId(eventMarkets);
        const pickOutcomes = this.getPickOutcomes(eventMarkets);

        return { sources, shareMarketId, pickOutcomes };
    }
}