import { describe, expect, it } from 'vitest';

import {
    getPoliticsSearchText,
    isCompetitorNamedInQuestion,
    matchHeadOfGovernmentMarket,
    matchParliamentaryElectionMarket,
    matchPartyControlMarket,
    matchPartyNomineeMarket,
    matchPresidentialElectionMarket,
} from '@/features/Prediction/models/politics/politics.rules';


describe('Presidential elections', () => {
    const PRESIDENTIAL_QUESTIONS = [
        { question: 'Who will win the French presidential election?', country: 'france' },
        { question: 'Who will be the next president of Argentina?', country: 'argentina' },
        { question: 'Who will win the Brazil presidential election?', country: 'brazil' },
        { question: '¿Quién ganará las elecciones en Estados Unidos?', country: 'united-states' },
    ];

    it.each(PRESIDENTIAL_QUESTIONS)('recognizes the country in "$question"', ({ question, country }) => {
        expect(matchPresidentialElectionMarket(question)?.country).toBe(country);
    });
});

describe('Parliamentary elections', () => {
    const PARLIAMENTARY_QUESTIONS = [
        'Who will win the next UK general election?',
        'Will Finns Party win the most seats in the next Finnish parliamentary election?',
        'Which party will win the most seats in Sweden?',
        '¿Quién ganará las elecciones generales de España?',
    ];

    it.each(PARLIAMENTARY_QUESTIONS)('recognizes "%s"', (question) => {
        expect(matchParliamentaryElectionMarket(question)?.type).toBe('parliamentary-election');
    });

    it('searches by the question when the country is unknown', () => {
        const UNKNOWN_COUNTRY = 'atlantis';
        const QUESTION = `Which party will win the ${UNKNOWN_COUNTRY} parliamentary election?`;
        const prediction = matchParliamentaryElectionMarket(QUESTION)!;

        expect(getPoliticsSearchText(QUESTION, prediction)).toContain(UNKNOWN_COUNTRY);
    });
});

describe('Political parties and candidates', () => {
    it('recognizes the party choosing a nominee', () => {
        expect(matchPartyNomineeMarket('Will JD Vance be the Republican nominee?')?.party).toBe('republican');
    });

    it('recognizes the senate for a party', () => {
        expect(matchPartyControlMarket('Will the Democrats win the Senate?')?.chamber).toBe('senate');
    });

    it('recognizes the next prime minister of Italy in Spanish', () => {
        expect(matchHeadOfGovernmentMarket('¿Quién será el próximo primer ministro de Italia?')?.country).toBe('italy');
    });

    it('finds the candidate named in the question', () => {
        const QUESTION = 'Will Vance win the presidential election?';
        const VANCE_MARKET = 'Will JD Vance win the US Presidential Election?';

        expect(isCompetitorNamedInQuestion(QUESTION, VANCE_MARKET)).toBe(true);
    });
});