import { describe, expect, it } from 'vitest';

import {
    PoliticsCompetitorDetector,
    PoliticsMarketClassifier,
    PoliticsPredictionComparator,
} from '@/features/Prediction/models/politics/politics.rules';


describe('Presidential elections', () => {
    const PRESIDENTIAL_QUESTIONS = [
        { question: 'Who will win the French presidential election?', country: 'france' },
        { question: 'Who will be the next president of Argentina?', country: 'argentina' },
        { question: '¿Quién ganará las elecciones en Estados Unidos?', country: 'united-states' },
    ];

    it.each(PRESIDENTIAL_QUESTIONS)('recognizes the country in "$question"', ({ question, country }) => {
        expect(PoliticsMarketClassifier.matchPresidentialElectionMarket(question)?.country).toBe(country);
    });
});

describe('Parliamentary elections', () => 
{
    const PARLIAMENTARY_QUESTIONS = [
        {
            question: 'Who will win the next UK general election?',
            country: 'united-kingdom',
        },
        {
            question: '¿Quién ganará las elecciones generales de España?',
            country: 'spain',
        },
    ];

    it.each(PARLIAMENTARY_QUESTIONS)('recognizes "$question"', ({question, country}) => 
    {
        const parliamentaryQuestions = PoliticsMarketClassifier.matchParliamentaryElectionMarket(question);
        const EXPECTED_PARLIAMENTARY_ELECTION_WITH_COUNTRY = {
            type: 'parliamentary-election',
            country,
        };

        expect(parliamentaryQuestions).toMatchObject(EXPECTED_PARLIAMENTARY_ELECTION_WITH_COUNTRY);
    });
});

describe('Elections by country', () => {
    const COUNTRY_QUESTIONS = [
        { question: '¿Quién ganará las elecciones en Mexico?', type: 'presidential-election', country: 'mexico' },
        { question: 'Who will be the presidential winner in Brazil?', type: 'presidential-election', country: 'brazil' },
        { question: 'Who will be the next candidate in US?', type: 'presidential-election', country: 'united-states' },
        { question: 'Who will be the next candidate in Italy?', type: 'head-of-government', country: 'italy' },
    ];

    it.each(COUNTRY_QUESTIONS)('recognizes the national election in "$question"', ({ question, type, country }) => {
        expect(PoliticsMarketClassifier.findPoliticsProbability(question)).toMatchObject({ type, country });
    });

    it('does not confuse a regional election with the national one', () => {
        const REGIONAL_QUESTION = '¿Quién ganará las elecciones regionales de Italia?';

        expect(PoliticsMarketClassifier.findPoliticsProbability(REGIONAL_QUESTION)).toBeUndefined();
    });
});

describe('Political parties and candidates', () => 
{
    it('recognizes the party choosing a nominee', () => {
        const NOMINEE_QUESTION = 'Will JD Vance be the Republican nominee?';
        const EXPECTED_PARTY = 'republican';

        const prediction = PoliticsMarketClassifier.matchPartyNomineeMarket(NOMINEE_QUESTION);
        const currentParty = prediction?.party;

        expect(currentParty).toBe(EXPECTED_PARTY);
    });

    it('recognizes the senate for a party', () => {
        const PARTY_CONTROL_QUESTION = 'Will the Democrats win the Senate?';
        const EXPECTED_CHAMBER = 'senate';

        const prediction = PoliticsMarketClassifier.matchPartyControlMarket(PARTY_CONTROL_QUESTION);
        const currentChamber = prediction?.chamber

        expect(currentChamber).toBe(EXPECTED_CHAMBER);
    });

    it('finds the candidate named in the question', () => {
        const QUESTION = 'Will Vance win the presidential election?';
        const CANDIDATE_MARKET_QUESTION = 'Will JD Vance win the US Presidential Election?';
        const EXPECTED_COMPETITOR_MATCH = true;

        const isCompetitorNamed = PoliticsCompetitorDetector.isCompetitorNamedInQuestion(
            QUESTION,
            CANDIDATE_MARKET_QUESTION
        );

        expect(isCompetitorNamed).toBe(EXPECTED_COMPETITOR_MATCH);
    });
});

describe('When checking if a market is about the same election the user asked about', () =>
{
    const USER_QUESTION = 'Who will win the French presidential election?';

    const COMPARED_MARKETS = [
        {
            reason: 'the same election',
            market: 'Will Candidate A win the French presidential election?',
            isSame: true,
        },
        {
            reason: 'another country',
            market: 'Will Candidate A win the Brazil presidential election?',
            isSame: false,
        },
        {
            reason: 'another type of election',
            market: 'Which party will win the French parliamentary election?',
            isSame: false,
        },
    ];

    it.each(COMPARED_MARKETS)('it should return $isSame for $reason', ({ market, isSame }) =>
    {
        const questionPrediction = PoliticsMarketClassifier.findPoliticsProbability(USER_QUESTION)!;
        const marketPrediction = PoliticsMarketClassifier.findPoliticsProbability(market)!;
        const isSamePrediction = PoliticsPredictionComparator.isSamePoliticsPrediction(questionPrediction, marketPrediction);

        expect(isSamePrediction).toBe(isSame);
    });
});
