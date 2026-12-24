import { PolymarketHttp } from './polymarket.http';
import { PolymarketSourceFormatter } from './lib/source.formatter';
import { PolymarketMarketSelector } from './lib/market.ranking';
import { PolymarketSportsMatcher } from './lib/sports.matcher';
import type { EventWithMarket } from './polymarket.models';

export type PolymarketEventSearcher = Pick<PolymarketHttp, 'searchEvents'>;

export interface PolymarketPromptContext {
    sources: string;
    shareMarketId?: string;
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

        return { sources, shareMarketId };
    }

    public async getSourcesForPrompt(question: string): Promise<string> {
        const { sources } = await this.getPromptContext(question);

        return sources;
    }
}