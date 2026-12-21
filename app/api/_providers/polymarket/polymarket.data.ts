import { PolymarketHttp } from './polymarket.http';
import { PolymarketSourceFormatter } from './lib/source.formatter';
import { PolymarketMarketSelector } from './lib/market.ranking';
import { PolymarketSportsMatcher } from './lib/sports.matcher';

export type PolymarketEventSearcher = Pick<PolymarketHttp, 'searchEvents'>;

export class PolymarketData {
    constructor(private readonly eventSearcher: PolymarketEventSearcher = new PolymarketHttp()) {}

    private async getSearchEvents(searchText: string)
    {
        const searchEvents = await this.eventSearcher.searchEvents(searchText);

        return searchEvents;
    }

    public async getSourcesForPrompt(question: string): Promise<string> {
        const searchText = PolymarketMarketSelector.chooseSearchText(question);
        const events = await this.getSearchEvents(searchText);
        const eventMarkets = PolymarketMarketSelector.getTopMarketsForQuestion(question, events);
        const hasNoMarkets = !PolymarketMarketSelector.hasMarkets(eventMarkets);

        if (hasNoMarkets)
        {
            const NO_MARKETS_WITH_MESSAGE = PolymarketSportsMatcher.getNoMarketsMessage(question);

            return NO_MARKETS_WITH_MESSAGE;
        }

        return PolymarketSourceFormatter.formatSourcesForQuestion(question, eventMarkets);
    }
}