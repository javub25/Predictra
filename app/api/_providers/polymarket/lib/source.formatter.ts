import { POLITICS_CONFIG } from '@/features/Prediction/models/politics/politics.constants';
import { findCryptoProbability, isPricePrediction } from '@/features/Prediction/models/crypto/crypto.rules';
import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import {
    EVENT_PAGE_URL,
    PROVIDER_NAME,
    type EventWithMarket,
    type OutcomeProbability,
    type PolymarketEventResponse,
    type PolymarketMarketResponse,
} from '../polymarket.models';
import { PolymarketMapper } from '../polymarket.mapper';

export class PolymarketFormatOutcomes
{
    private static readonly YES_OUTCOME_NAME = 'Yes';
    private static readonly NO_OUTCOME_NAME = 'No';
    private static readonly SEVERAL_YES_NO_MARKETS = 2;

    private static getMarketOutcomes({ market }: EventWithMarket): OutcomeProbability[]
    {
        const { marketData } = PolymarketMapper.createMarketPrediction(market);

        return marketData.outcomes;
    }

    private static hasOutcome(outcomes: OutcomeProbability[], outcomeName: string): boolean
    {
        const isOutcomeFound = outcomes.some(({ name }) => name === outcomeName);

        return isOutcomeFound;
    }

    private static isYesNoMarket(sourceMarket: EventWithMarket): boolean
    {
        const outcomes = this.getMarketOutcomes(sourceMarket);
        const hasYesOutcome = this.hasOutcome(outcomes, this.YES_OUTCOME_NAME);
        const hasNoOutcome = this.hasOutcome(outcomes, this.NO_OUTCOME_NAME);
        const isYesNo = hasYesOutcome && hasNoOutcome;

        return isYesNo;
    }

    private static areFromSameEvent(sourceMarket: EventWithMarket, otherMarket: EventWithMarket): boolean
    {
        const isSameEventUrl = sourceMarket.event.eventUrlMarket === otherMarket.event.eventUrlMarket;

        return isSameEventUrl;
    }

    private static hasYesNoMarketFromSameEvent(sourceMarket: EventWithMarket, otherMarket: EventWithMarket): boolean
    {
        const isFromSameEvent = this.areFromSameEvent(sourceMarket, otherMarket);
        const isYesNoMarketFromSameEvent = isFromSameEvent && this.isYesNoMarket(otherMarket);

        return isYesNoMarketFromSameEvent;
    }

    private static countYesNoMarketsFromSameEvent(sourceMarket: EventWithMarket, marketsInPrompt: EventWithMarket[]): number
    {
        const yesNoMarketsFromSameEvent = marketsInPrompt.filter((otherMarket) => this.hasYesNoMarketFromSameEvent(sourceMarket, otherMarket));
        return yesNoMarketsFromSameEvent.length;
    }

    private static competesWithOtherYesNoMarkets(sourceMarket: EventWithMarket, marketsInPrompt: EventWithMarket[]): boolean
    {
        const isYesNoMarket = this.isYesNoMarket(sourceMarket);
        const yesNoMarketsCount = this.countYesNoMarketsFromSameEvent(sourceMarket, marketsInPrompt);
        const competesWithOthers = isYesNoMarket && yesNoMarketsCount >= this.SEVERAL_YES_NO_MARKETS;

        return competesWithOthers;
    }

    private static getCandidateName({ market }: EventWithMarket): string
    {
        const candidateName = market.groupItemTitle?.trim();
        const yesOutcome = this.YES_OUTCOME_NAME;

        return candidateName || yesOutcome;
    }

    private static selectCandidateOutcome(sourceMarket: EventWithMarket): OutcomeProbability[]
    {
        const outcomes = this.getMarketOutcomes(sourceMarket);
        const yesOutcomes = outcomes.filter(({ name }) => name === this.YES_OUTCOME_NAME);
        const candidateName = this.getCandidateName(sourceMarket);
        const candidateOutcome = yesOutcomes.map(({ probability }) => ({ name: candidateName, probability }));
    
        return candidateOutcome;
    }

    public static selectOutcomesToShow(sourceMarket: EventWithMarket, marketsInPrompt: EventWithMarket[]): OutcomeProbability[]
    {
        const notShowOnlyYesOutcome = !this.competesWithOtherYesNoMarkets(sourceMarket, marketsInPrompt);
        const marketOutcomes = this.getMarketOutcomes(sourceMarket);
        const candidateOutcome = this.selectCandidateOutcome(sourceMarket);

        if (notShowOnlyYesOutcome)
            return marketOutcomes;

        return candidateOutcome;
    }

    private static findCompetingCandidates(marketsInPrompt: EventWithMarket[]): EventWithMarket[]
    {
        const [firstMarket] = marketsInPrompt;
        const isNotFirstMarket = !firstMarket;
        const isNotCompetesWithOtherMarkets = !this.competesWithOtherYesNoMarkets(firstMarket, marketsInPrompt);
        const noCandidates: EventWithMarket[] = [];
        const competingCandidates = marketsInPrompt.filter((otherMarket) => this.hasYesNoMarketFromSameEvent(firstMarket, otherMarket));

        if (isNotFirstMarket || isNotCompetesWithOtherMarkets)
            return noCandidates;

        return competingCandidates;
    }

    private static getCandidateProbability(sourceMarket: EventWithMarket): number
    {
        const [candidateOutcome] = this.selectCandidateOutcome(sourceMarket);
        const noCandidateProbability = 0;
        const candidateProbability = candidateOutcome?.probability

        return candidateProbability ?? noCandidateProbability;
    }

    private static findFavouriteMarket(markets: EventWithMarket[]): EventWithMarket | undefined
    {
        const competingCandidates = this.findCompetingCandidates(markets);

        return competingCandidates.reduce<EventWithMarket | undefined>(
            (favourite, candidate) =>
            {
                if (!favourite)
                    return candidate;

                const candidateProbability = this.getCandidateProbability(candidate);
                const favouriteProbability = this.getCandidateProbability(favourite);

                return candidateProbability > favouriteProbability
                    ? candidate
                    : favourite;
            },
            undefined
        );
    }

    private static getFavouriteCandidate(candidate: OutcomeProbability, favouriteMarket: EventWithMarket, marketsInPrompt: EventWithMarket[]) {

        const favouriteCandidate = {
            candidate,
            sourcePosition: marketsInPrompt.indexOf(favouriteMarket)
        }

        return {favouriteCandidate};
    }

    public static findFavouriteCandidate(marketsInPrompt: EventWithMarket[]): { candidate: OutcomeProbability; sourcePosition: number } | undefined
    {
        const favouriteMarket = this.findFavouriteMarket(marketsInPrompt);
        const isNotFavouriteMarket = !favouriteMarket;
        
        if (isNotFavouriteMarket)
            return undefined;

        const [candidate] = this.selectCandidateOutcome(favouriteMarket);
        const {favouriteCandidate} = this.getFavouriteCandidate(candidate, favouriteMarket, marketsInPrompt)

        return favouriteCandidate;
    }
}

export class PolymarketSourceFormatter
{
    private static readonly FIRST_SOURCE_NUMBER = 1;
    private static readonly OPEN_MARKET_STATUS = 'Status: open for trading';
    private static readonly OUTCOME_SEPARATOR = ', ';
    private static readonly LINE_BREAK = '\n';
    private static readonly BLANK_LINE_BETWEEN_SOURCES = '\n\n';

    private static getRoundedPercentage(probability: number, ONE_DECIMAL_MULTIPLIER: number)
    {
        const PERCENTAGE_MULTIPLIER = 100;

         const roundedPercentage = Math.round(
            probability * PERCENTAGE_MULTIPLIER * ONE_DECIMAL_MULTIPLIER,
        );

        return roundedPercentage;
    }

    private static getPercentageWithOneDecimal(roundedPercentage: number, ONE_DECIMAL_MULTIPLIER: number)
    {
        const percentageWithOneDecimal = roundedPercentage / ONE_DECIMAL_MULTIPLIER

        return `${percentageWithOneDecimal}%`;
    }

    public static formatAsPercentage(probability: number): string 
    {
        const ONE_DECIMAL_MULTIPLIER = 10;

        const roundedPercentage = this.getRoundedPercentage(probability, ONE_DECIMAL_MULTIPLIER);

        const percentageWithOneDecimal = this.getPercentageWithOneDecimal(roundedPercentage, ONE_DECIMAL_MULTIPLIER);

        return percentageWithOneDecimal;
    }

    private static formatOutcomeWithPercentage({ name, probability }: OutcomeProbability): string {

        const outcomeWithPercentage = this.formatAsPercentage(probability);
        const outcomeName = name;

        return `${outcomeName}: ${outcomeWithPercentage}`;
    }

    private static formatOutcomes(outcomes: OutcomeProbability[]): string 
    {
        const formattedOutcomes = outcomes.map((outcome) => this.formatOutcomeWithPercentage(outcome));

        const formattedOutcomeWithSeparator = formattedOutcomes.join(this.OUTCOME_SEPARATOR)

        return formattedOutcomeWithSeparator;
    }

    private static getSourceLinesData(sourceNumber: number, market: PolymarketMarketResponse, event: PolymarketEventResponse, outcomesToShow: OutcomeProbability[]) 
    {
         const sourceLinesData = [
            `[${sourceNumber}] ${PROVIDER_NAME} — ${event.title}`,
            `Market: ${market.question}`,
            this.OPEN_MARKET_STATUS,
            `Outcomes: ${this.formatOutcomes(outcomesToShow)}`,
            `Link: ${EVENT_PAGE_URL}/${event.eventUrlMarket}`,
        ];

        return sourceLinesData;
    } 

    private static getSourceLinesWithLineBreak(sourceLines: string[])
    {
        const sourceLinesWithLineBreak = sourceLines.join(this.LINE_BREAK)

        return sourceLinesWithLineBreak;
    }

    private static formatSource(sourceMarket: EventWithMarket, sourceNumber: number, marketsInPrompt: EventWithMarket[]): string {
        const { event, market } = sourceMarket;
        const outcomesToShow = PolymarketFormatOutcomes.selectOutcomesToShow(sourceMarket, marketsInPrompt);

        const sourceLinesData = this.getSourceLinesData(sourceNumber, market, event, outcomesToShow);

        const sourceLinesWithLineBreak = this.getSourceLinesWithLineBreak(sourceLinesData);

        return sourceLinesWithLineBreak;
        
    }

    private static formatFavouriteCandidate(marketsInPrompt: EventWithMarket[]): string | undefined
    {
        const favouriteCandidate = PolymarketFormatOutcomes.findFavouriteCandidate(marketsInPrompt);
        const isNotFavouriteCandidate = !favouriteCandidate;

        if (isNotFavouriteCandidate)
            return undefined;

        const { candidate, sourcePosition } = favouriteCandidate;
        const sourceNumber = sourcePosition + this.FIRST_SOURCE_NUMBER;
        const formatPercentage = this.formatAsPercentage(candidate.probability);
        const favouriteCandidateOutcome = `Most likely outcome: ${candidate.name} with ${formatPercentage} (source [${sourceNumber}])`

        return favouriteCandidateOutcome;
    }

    public static formatSourcesWithFavourite(marketsInPrompt: EventWithMarket[]): string
    {
        const formattedSources = this.formatSources(marketsInPrompt);
        const favouriteLine = this.formatFavouriteCandidate(marketsInPrompt);

        if (!favouriteLine)
            return formattedSources;

        return `${formattedSources}${this.BLANK_LINE_BETWEEN_SOURCES}${favouriteLine}`;
    }

    private static formatSourceWithBlankLine(formattedSources: string[])
    {
        return formattedSources.join(this.BLANK_LINE_BETWEEN_SOURCES)
    }

    public static formatSources(marketsInPrompt: EventWithMarket[]): string
    {
        const formatSourceAtPosition = (sourceMarket: EventWithMarket, position: number): string =>
        {
            const sourceNumber = position + this.FIRST_SOURCE_NUMBER;
            const formattedSource = this.formatSource(sourceMarket, sourceNumber, marketsInPrompt);

            return formattedSource;
        };

        const formattedSources = marketsInPrompt.map(formatSourceAtPosition);
        const formattedSourceWithBlankLine = this.formatSourceWithBlankLine(formattedSources);

        return formattedSourceWithBlankLine;
    }

    public static formatSourcesForQuestion(question: string, eventMarkets: EventWithMarket[]): string
    {
        const isNotOpenQuestion = !POLITICS_CONFIG.patterns.openQuestion.test(normalizeText(question));
        const isPriceForecastQuestion = isPricePrediction(findCryptoProbability(question));

        if (isNotOpenQuestion || isPriceForecastQuestion)
            return this.formatSources(eventMarkets);

        return this.formatSourcesWithFavourite(eventMarkets);
    }
}
