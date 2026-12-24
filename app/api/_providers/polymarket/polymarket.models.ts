import type { LeagueWinnerModel, TournamentWinnerModel } from '@/features/Prediction/models/sports/sports.model';

export type PolymarketCompetitionName = LeagueWinnerModel['competition'] | TournamentWinnerModel['tournament'];

export interface PolymarketCompetitionSearch {
    title: string;
    searchText: string;
}

export type PolymarketListField = string[] | string;

export interface PolymarketMarketResponse {
    question: string;
    groupItemTitle?: string;
    outcomes: PolymarketListField;
    outcomePrices: PolymarketListField;
    marketUrl?: string;
    closed?: boolean;
    active?: boolean;
    endDate?: string;
}

export interface PolymarketEventResponse {
    id?: string;
    title: string;
    eventUrlMarket: string;
    closed?: boolean;
    endDate?: string;
    markets?: PolymarketMarketResponse[];
    tags?: string[];
}

export interface EventWithMarket {
    event: PolymarketEventResponse;
    market: PolymarketMarketResponse;
}

export interface OutcomeProbability {
    name: string;
    probability: number;
}

export interface MarketPrediction {
    directAnswer: {
        outcome: string;
        probability: number;
    };
    marketData: {
        outcomes: OutcomeProbability[];
    };
}

export const PROVIDER_NAME = 'Polymarket';

export const EVENT_PAGE_URL = 'https://polymarket.com/event';

export const POLYMARKET_COMPETITION_SEARCHES: Record<PolymarketCompetitionName, PolymarketCompetitionSearch> = {
    'premier-league': { title: 'Premier League', searchText: 'EPL champion' },
    'la-liga': { title: 'La Liga', searchText: 'LaLiga champion' },
    'bundesliga': { title: 'Bundesliga', searchText: 'Bundesliga champion' },
    'serie-a': { title: 'Serie A', searchText: 'Serie A champion' },
    'ligue-1': { title: 'Ligue 1', searchText: 'Ligue 1 champion' },
    'nba': { title: 'NBA', searchText: 'NBA champion' },
    'acb': { title: 'Liga ACB', searchText: 'Liga ACB champion' },
    'formula-1-drivers': { title: 'Formula 1 Drivers Championship', searchText: 'F1 Drivers Champion' },
    'formula-1-constructors': { title: 'Formula 1 Constructors Championship', searchText: 'F1 Constructors Champion' },
    'motogp-world-championship': { title: 'MotoGP World Championship', searchText: 'MotoGP World Champion' },
    'fifa-world-cup': { title: 'FIFA World Cup', searchText: 'FIFA World Cup winner' },
    'fifa-womens-world-cup': { title: "FIFA Women's World Cup", searchText: "FIFA Women's World Cup winner" },
    'uefa-champions-league': { title: 'UEFA Champions League', searchText: 'UEFA Champions League champion' },
    'uefa-europa-league': { title: 'UEFA Europa League', searchText: 'Europa League champion' },
    'copa-america': { title: 'Copa America', searchText: 'Copa America winner' },
    'australian-open': { title: 'Australian Open', searchText: 'Australian Open winner' },
    'roland-garros': { title: 'French Open', searchText: 'French Open winner' },
    'wimbledon': { title: 'Wimbledon', searchText: 'Wimbledon winner' },
    'us-open': { title: 'US Open', searchText: 'US Open winner tennis' },
};