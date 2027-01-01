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
    private static readonly MAX_MARKETS_TO_PICK = 5;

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

    private listEventMarketsWithPromptFirst(eventMarkets: EventWithMarket[]): EventWithMarket[]
    {
        const [{ event: topEvent }] = eventMarkets;
        const marketsInPrompt = eventMarkets.filter(({ event }) => event === topEvent);
        const isInPrompt = ({ market }: EventWithMarket) => marketsInPrompt.some((promptMarket) => promptMarket.market === market);
        const rankedMarkets = PolymarketData.rankOpenMarketsByProbability(topEvent);
        const marketsNotInPrompt = rankedMarkets.filter((eventMarket) => !isInPrompt(eventMarket));

        return [...marketsInPrompt, ...marketsNotInPrompt];
    }

    private getPickOutcomes(eventMarkets: EventWithMarket[]): string[]
    {
        const allEventMarkets = this.listEventMarketsWithPromptFirst(eventMarkets);
        const marketsToPick = allEventMarkets.slice(0, PolymarketData.MAX_MARKETS_TO_PICK);
        const outcomesToPick = marketsToPick.flatMap((eventMarket) => PolymarketFormatOutcomes.selectOutcomesToShow(eventMarket, allEventMarkets));
        const outcomeNames = outcomesToPick.map(({ name }) => name);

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