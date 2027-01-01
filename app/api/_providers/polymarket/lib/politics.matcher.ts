import {
    PoliticsMarketClassifier,
    PoliticsPredictionComparator,
} from '@/features/Prediction/models/politics/politics.rules';
import { POLITICS_CONFIG } from '@/features/Prediction/models/politics/politics.constants';
import type { PoliticsProbability } from '@/features/Prediction/models/politics/politics.model';
import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type { EventWithMarket } from '../polymarket.models';
import { PolymarketMarketRanking } from './market.ranking';
import { PolymarketPoliticsSearch } from './politics.search';

class PolymarketCandidateRanking
{
    private static readonly PARTY_MARKET_QUESTION = /^will (?:the )?(democrats?|republicans?|gop)\b/;

    private static isPartyMarket({ market }: EventWithMarket): boolean {
        const normalizedMarketQuestion = normalizeText(market.question);

        return this.PARTY_MARKET_QUESTION.test(normalizedMarketQuestion);
    }

    private static isCandidateMarket(eventMarket: EventWithMarket): boolean {
        return !this.isPartyMarket(eventMarket);
    }

    private static isQuestionAboutParty(question: string): boolean {
        const normalizedQuestion = normalizeText(question);

        return POLITICS_CONFIG.patterns.partyName.test(normalizedQuestion);
    }

    private static selectCandidateMarkets(eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isCandidateMarket(eventMarket));
    }

    private static selectPartyMarkets(eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isPartyMarket(eventMarket));
    }

    private static joinCandidatesBeforeParties(eventMarkets: EventWithMarket[]): EventWithMarket[] {
        const candidateMarkets = this.selectCandidateMarkets(eventMarkets);
        const partyMarkets = this.selectPartyMarkets(eventMarkets);

        return [...candidateMarkets, ...partyMarkets];
    }

    public static placeCandidatesBeforeParties(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        if (this.isQuestionAboutParty(question))
            return eventMarkets;

        return this.joinCandidatesBeforeParties(eventMarkets);
    }
}

export class PolymarketPoliticsMatcher
{
    public static findElectionSearchText(question: string): string | undefined {
        const election = PoliticsMarketClassifier.findPoliticsProbability(question);
        const isNotAboutElection = !election;

        if (isNotAboutElection)
            return undefined;

        const electionSearchText = PolymarketPoliticsSearch.getPoliticsSearchText(question, election);

        return electionSearchText;
    }

    private static isMarketAboutElection(election: PoliticsProbability, { event, market }: EventWithMarket): boolean {
        
        const marketElection = PoliticsMarketClassifier.findPoliticsProbability(`${event.title} ${market.question}`);

        if(marketElection === undefined)
            return false;

        return PoliticsPredictionComparator.isSamePoliticsPrediction(election, marketElection);
    }

    private static removeMarketsFromOtherElections(election: PoliticsProbability, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isMarketAboutElection(election, eventMarket));
    }

    public static selectElectionMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] | undefined {
        const election = PoliticsMarketClassifier.findPoliticsProbability(question);

        if (!election)
            return undefined;

        const electionMarkets = this.removeMarketsFromOtherElections(election, eventMarkets);
        const rankedMarkets = PolymarketMarketRanking.sortNamedCompetitorFirst(question, electionMarkets);

        return PolymarketCandidateRanking.placeCandidatesBeforeParties(question, rankedMarkets);
    }
}
