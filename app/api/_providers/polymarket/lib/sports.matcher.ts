import { matchLeagueWinnerMarket, matchTournamentWinnerMarket } from '@/features/Prediction/models/sports/sports.rules';
import {
    PROVIDER_NAME,
    POLYMARKET_COMPETITION_SEARCHES,
    type EventWithMarket,
    type PolymarketCompetitionName,
    type PolymarketCompetitionSearch,
} from '../polymarket.models';
import { PolymarketMarketRanking } from './market.ranking';

export class PolymarketSportsMatcher
{
    private static findLeagueName(question: string): PolymarketCompetitionName | undefined {
        return matchLeagueWinnerMarket(question)?.competition;
    }

    private static findTournamentName(question: string): PolymarketCompetitionName | undefined {
        return matchTournamentWinnerMarket(question)?.tournament;
    }

    private static findCompetitionName(question: string): PolymarketCompetitionName | undefined 
    { 
        return this.findLeagueName(question) ?? this.findTournamentName(question);
    }

    public static findCompetitionSearch(question: string): PolymarketCompetitionSearch | undefined {
        const competition = this.findCompetitionName(question);

        return competition && POLYMARKET_COMPETITION_SEARCHES[competition];
    }

    public static getNoMarketsMessage(question: string): string 
    {
        const competitionSearch = this.findCompetitionSearch(question);

        if(competitionSearch)
        {
            return `${PROVIDER_NAME} has no open market for the ${competitionSearch.title} winner right now.`;
        }
        return `No ${PROVIDER_NAME} markets were found for this question.`;
    }

    private static removeMarketsFromOtherCompetitions(competition: PolymarketCompetitionName, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter(({ market }) => this.findCompetitionName(market.question) === competition);
    }

    public static selectCompetitionMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] | undefined {
        const competition = this.findCompetitionName(question);

        if (!competition)
            return undefined;

        const competitionMarkets = this.removeMarketsFromOtherCompetitions(competition, eventMarkets);

        return PolymarketMarketRanking.sortNamedCompetitorFirst(question, competitionMarkets);
    }
}
