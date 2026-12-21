import { PoliticsCompetitorDetector } from '@/features/Prediction/models/politics/politics.rules';
import { PolymarketMapper } from '../polymarket.mapper';
import type { EventWithMarket, PolymarketEventResponse } from '../polymarket.models';
import { PolymarketBallonDorMatcher } from './ballon-dor.matcher';
import { PolymarketCryptoMatcher } from './crypto.matcher';
import { PolymarketPlayerStatisticMatcher } from './player-statistic.matcher';
import { PolymarketPoliticsMatcher } from './politics.matcher';
import { PolymarketSportsMatcher } from './sports.matcher';

export type CompetitorNameMatcher = (marketQuestion: string) => boolean;

export class PolymarketMarketRanking
{
    private static readonly YES_OUTCOME_NAME = 'Yes';
    private static readonly SAME_MENTION_PRIORITY = 0;

    private static getYesProbability({ market }: EventWithMarket): number | undefined
    {
        const { marketData } = PolymarketMapper.createMarketPrediction(market);

        const yesOutcome = marketData.outcomes.find(({ name }) => name === this.YES_OUTCOME_NAME);

        return yesOutcome?.probability;
    }

    private static getDirectAnswerProbability({ market }: EventWithMarket): number
    {
        const { directAnswer } = PolymarketMapper.createMarketPrediction(market);

        return directAnswer.probability;
    }
    
    private static getWinningProbability(eventMarket: EventWithMarket): number
    {
        const yesProbability = this.getYesProbability(eventMarket);
        const directAnswerProbability = this.getDirectAnswerProbability(eventMarket);

        return yesProbability ?? directAnswerProbability;
    }

    public static compareMostProbableFirst(first: EventWithMarket, second: EventWithMarket): number 
    {
        const firstProbability = this.getWinningProbability(first);
        const secondProbability = this.getWinningProbability(second);
        const probabilityDifference = secondProbability - firstProbability;


        return probabilityDifference;
    }

    private static compareNamedCompetitorFirst(first: EventWithMarket, second: EventWithMarket, isCompetitorNamed: CompetitorNameMatcher): number {
        const isFirstCompetitorNamed = isCompetitorNamed(first.market.question);
        const isSecondCompetitorNamed = isCompetitorNamed(second.market.question);
        const mentionPriorityDifference = Number(isSecondCompetitorNamed) - Number(isFirstCompetitorNamed);

        if (mentionPriorityDifference !== this.SAME_MENTION_PRIORITY)
            return mentionPriorityDifference;

        return this.compareMostProbableFirst(first, second);
    }

    public static sortNamedCompetitorFirst(question: string, eventMarkets: EventWithMarket[], isCompetitorNamed: CompetitorNameMatcher = (marketQuestion) => PoliticsCompetitorDetector.isCompetitorNamedInQuestion(question, marketQuestion)): EventWithMarket[]
    {
        const eventList = [...eventMarkets];

        const marketsWithCompetitorFirst = eventList.sort((first, second) => this.compareNamedCompetitorFirst(first, second, isCompetitorNamed));

        return marketsWithCompetitorFirst;
    }
}

export class PolymarketMarketSelector
{
    private static readonly MAX_MARKETS_IN_PROMPT = 5;
    private static readonly NO_MARKETS_FOR_UNRECOGNIZED_QUESTION: EventWithMarket[] = [];

    public static chooseSearchText(question: string): string
    {
         const searchStrategies = [
            () => PolymarketPoliticsMatcher.findElectionSearchText(question),
            () => PolymarketCryptoMatcher.findPriceForecastSearchText(question),
            () => PolymarketPlayerStatisticMatcher.findStatisticSearchText(question),
            () => PolymarketSportsMatcher.findCompetitionSearch(question)?.searchText,
            () => PolymarketBallonDorMatcher.findAwardSearchText(question),
        ];

        const searchText = searchStrategies.reduce<string | undefined>((result, strategy) => result ?? strategy(), undefined);

        return searchText ?? question;
    }

    private static createEventWithMarkets(event: PolymarketEventResponse): EventWithMarket[]
    {
        const eventMarkets = event.markets ?? [];

        const eventWithMarkets = eventMarkets.map((market) => ({
            event,
            market,
        }));

        return eventWithMarkets;
    }

    private static isEventMarketAvailable({ event, market }: EventWithMarket): boolean
    {
        const isEventOpen = !event.closed;
        const isMarketOpen = !market.closed;
        const isMarketActive = market.active!== false;
        const isMarketAvailable = isEventOpen && isMarketOpen && isMarketActive;

        return isMarketAvailable;
    }

    private static listOpenMarkets(events: PolymarketEventResponse[]): EventWithMarket[]
    {
        const eventMarkets = events.flatMap((event) => this.createEventWithMarkets(event));

        const openMarkets = eventMarkets.filter((eventMarket) => this.isEventMarketAvailable(eventMarket));

        return openMarkets;
    }

    private static selectMarketsAboutQuestion(question: string, openMarkets: EventWithMarket[]): EventWithMarket[]
    {
        const marketSelections = [
            () => PolymarketPoliticsMatcher.selectElectionMarkets(question, openMarkets),
            () => PolymarketCryptoMatcher.selectPriceForecastMarkets(question, openMarkets),
            () => PolymarketPlayerStatisticMatcher.selectStatisticMarkets(question, openMarkets),
            () => PolymarketSportsMatcher.selectCompetitionMarkets(question, openMarkets),
            () => PolymarketBallonDorMatcher.selectBallonDorMarketsForQuestion(question, openMarkets),
        ];

        const selectedMarkets = marketSelections.reduce<EventWithMarket[] | undefined>((result, selectMarkets) => result ?? selectMarkets(), undefined);
        const marketsAboutQuestion = selectedMarkets ?? this.NO_MARKETS_FOR_UNRECOGNIZED_QUESTION;

        return marketsAboutQuestion;
    }

    public static getTopMarketsForQuestion(question: string, events: PolymarketEventResponse[]): EventWithMarket[] {
        const openMarkets = this.listOpenMarkets(events);
        const marketsAboutQuestion = this.selectMarketsAboutQuestion(question, openMarkets);
        const FIRST_MARKET_POSITION = 0;
        const topMarkets = marketsAboutQuestion.slice(FIRST_MARKET_POSITION, this.MAX_MARKETS_IN_PROMPT)

        return topMarkets;
    }

    public static hasMarkets(eventMarkets: EventWithMarket[]): boolean
    {
        const NO_MARKETS = 0;
        const hasMarkets = eventMarkets.length > NO_MARKETS;

        return hasMarkets;
    }
}
