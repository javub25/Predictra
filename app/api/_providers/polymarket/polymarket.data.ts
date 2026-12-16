import {
    findCryptoProbability,
    getCryptoSearchText,
    isPriceForecast,
    isSameCryptoPrediction,
    isTargetPriceOfMarket,
} from '@/features/Prediction/models/crypto/crypto.rules';
import {
    findPoliticsProbability,
    getPoliticsSearchText,
    isCompetitorNamedInQuestion,
    isSamePoliticsPrediction,
} from '@/features/Prediction/models/politics/politics.rules';
import type { CryptoProbability, PriceForecastModel } from '@/features/Prediction/models/crypto/crypto.model';
import type { PoliticsProbability } from '@/features/Prediction/models/politics/politics.model';
import { matchLeagueWinnerMarket, matchTournamentWinnerMarket } from '@/features/Prediction/models/sports/sports.rules';
import { PolymarketHttp } from './polymarket.http';
import { PolymarketMapper } from './polymarket.mapper';
import {
    PROVIDER_NAME,
    POLYMARKET_COMPETITION_SEARCHES,
    type PolymarketCompetitionName,
    type PolymarketCompetitionSearch,
    type OutcomeProbability,
    type PolymarketEventResponse,
    type PolymarketMarketResponse,
} from './polymarket.models';

export const EVENT_PAGE_URL = 'https://polymarket.com/event';

export type PolymarketEventSearcher = Pick<PolymarketHttp, 'searchEvents'>;

interface EventWithMarket {
    event: PolymarketEventResponse;
    market: PolymarketMarketResponse;
}

class PolymarketMarketRanking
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

    private static compareNamedCompetitorFirst(question: string, first: EventWithMarket, second: EventWithMarket): number {
        const isFirstCompetitorNamed = isCompetitorNamedInQuestion(question, first.market.question);
        const isSecondCompetitorNamed = isCompetitorNamedInQuestion(question, second.market.question);
        const mentionPriorityDifference = Number(isSecondCompetitorNamed) - Number(isFirstCompetitorNamed);

        if (mentionPriorityDifference !== this.SAME_MENTION_PRIORITY)
            return mentionPriorityDifference;

        return this.compareMostProbableFirst(first, second);
    }

    public static sortNamedCompetitorFirst(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] 
    {
        const eventList = [...eventMarkets];

        const marketsWithCompetitorFirst = eventList.sort((first, second) => this.compareNamedCompetitorFirst(question, first, second));

        return marketsWithCompetitorFirst;
    }
}

class PolymarketSportsSearch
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

    public static selectCompetitionMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        const competition = this.findCompetitionName(question);

        if (!competition)
            return eventMarkets;

        const competitionMarkets = this.removeMarketsFromOtherCompetitions(competition, eventMarkets);

        return PolymarketMarketRanking.sortNamedCompetitorFirst(question, competitionMarkets);
    }
}

class PolymarketPoliticsSearch
{
    public static findElectionSearchText(question: string): string | undefined {
        const politicsProbability = findPoliticsProbability(question);

        return politicsProbability && getPoliticsSearchText(question, politicsProbability);
    }

    private static isMarketAboutElection(election: PoliticsProbability, { event, market }: EventWithMarket): boolean {
        
        const marketElection = findPoliticsProbability(`${event.title} ${market.question}`);

        if(marketElection === undefined)
            return false;

        return isSamePoliticsPrediction(election, marketElection);
    }

    private static removeMarketsFromOtherElections(election: PoliticsProbability, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isMarketAboutElection(election, eventMarket));
    }

    public static selectElectionMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        const election = findPoliticsProbability(question);

        if (!election)
            return eventMarkets;

        const electionMarkets = this.removeMarketsFromOtherElections(election, eventMarkets);

        return PolymarketMarketRanking.sortNamedCompetitorFirst(question, electionMarkets);
    }
}

class PolymarketCryptoSearch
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

    public static selectPriceForecastMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        const priceForecast = findCryptoProbability(question);

        if (!isPriceForecast(priceForecast))
            return eventMarkets;

        const priceForecastMarkets = this.removeMarketsFromOtherForecasts(priceForecast, eventMarkets);

        return this.sortTargetPriceFirst(priceForecast, priceForecastMarkets);
    }
}

class PolymarketMarketSelector
{
    private static readonly MAX_MARKETS_IN_PROMPT = 5;

    private static pairEventWithItsMarkets(event: PolymarketEventResponse): EventWithMarket[] {
        const markets = event.markets ?? [];

        return markets.map((market) => ({ event, market }));
    }

    private static isOpenForTrading({ event, market }: EventWithMarket): boolean {
        return !event.closed && !market.closed && market.active !== false;
    }

    private static listOpenMarkets(events: PolymarketEventResponse[]): EventWithMarket[] {
        const eventMarkets = events.flatMap((event) => this.pairEventWithItsMarkets(event));

        return eventMarkets.filter((eventMarket) => this.isOpenForTrading(eventMarket));
    }

    private static selectMarketsAboutQuestion(question: string, openMarkets: EventWithMarket[]): EventWithMarket[] {
        const sportsMarkets = PolymarketSportsSearch.selectCompetitionMarkets(question, openMarkets);
        const politicsMarkets = PolymarketPoliticsSearch.selectElectionMarkets(question, sportsMarkets);

        return PolymarketCryptoSearch.selectPriceForecastMarkets(question, politicsMarkets);
    }

    public static pickTopMarketsForQuestion(question: string, events: PolymarketEventResponse[]): EventWithMarket[] {
        const openMarkets = this.listOpenMarkets(events);
        const marketsAboutQuestion = this.selectMarketsAboutQuestion(question, openMarkets);

        return marketsAboutQuestion.slice(0, this.MAX_MARKETS_IN_PROMPT);
    }
}

class PolymarketSourceFormatter
{
    private static readonly FIRST_SOURCE_NUMBER = 1;
    private static readonly OPEN_MARKET_STATUS = 'Status: open for trading';
    private static readonly OUTCOME_SEPARATOR = ', ';
    private static readonly LINE_BREAK = '\n';
    private static readonly BLANK_LINE_BETWEEN_SOURCES = '\n\n';

    private static formatAsPercentage(probability: number): string {
        const TENTHS_IN_ONE_HUNDRED_PERCENT = 1000;
        const TENTHS_IN_ONE_PERCENT = 10;
        const roundedTenths = Math.round(probability * TENTHS_IN_ONE_HUNDRED_PERCENT);

        return `${roundedTenths / TENTHS_IN_ONE_PERCENT}%`;
    }

    private static formatOutcomeWithPercentage({ name, probability }: OutcomeProbability): string {
        return `${name}: ${this.formatAsPercentage(probability)}`;
    }

    private static formatOutcomes(outcomes: OutcomeProbability[]): string {
        const formattedOutcomes = outcomes.map((outcome) => this.formatOutcomeWithPercentage(outcome));

        return formattedOutcomes.join(this.OUTCOME_SEPARATOR);
    }

    private static formatSource({ event, market }: EventWithMarket, sourceNumber: number): string {
        const { marketData } = PolymarketMapper.createMarketPrediction(market);

        const sourceLines = [
            `[${sourceNumber}] ${PROVIDER_NAME} — ${event.title}`,
            `Market: ${market.question}`,
            this.OPEN_MARKET_STATUS,
            `Outcomes: ${this.formatOutcomes(marketData.outcomes)}`,
            `Link: ${EVENT_PAGE_URL}/${event.eventUrlMarket}`,
        ];

        return sourceLines.join(this.LINE_BREAK);
    }

    public static formatSources(eventMarkets: EventWithMarket[]): string {
        const formattedSources = eventMarkets.map((eventMarket, index) => this.formatSource(eventMarket, index + this.FIRST_SOURCE_NUMBER));

        return formattedSources.join(this.BLANK_LINE_BETWEEN_SOURCES);
    }
}

export class PolymarketData {
    constructor(private readonly eventSearcher: PolymarketEventSearcher = new PolymarketHttp()) {}

    private chooseSearchText(question: string): string 
    {
         const searchStrategies = [
            () => PolymarketPoliticsSearch.findElectionSearchText(question),
            () => PolymarketCryptoSearch.findPriceForecastSearchText(question),
            () => PolymarketSportsSearch.findCompetitionSearch(question)?.searchText,
        ];

        const searchText = searchStrategies.reduce<string | undefined>((result, strategy) => result ?? strategy(), undefined);

        return searchText ?? question;
    }

    public async getSourcesForPrompt(question: string): Promise<string> {
        const searchText = this.chooseSearchText(question);
        const events = await this.eventSearcher.searchEvents(searchText);
        const eventMarkets = PolymarketMarketSelector.pickTopMarketsForQuestion(question, events);
        const hasNoMarkets = eventMarkets.length === 0;

        if (hasNoMarkets)
            return PolymarketSportsSearch.getNoMarketsMessage(question);

        return PolymarketSourceFormatter.formatSources(eventMarkets);
    }
}
