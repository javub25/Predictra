import { describe, expect, it } from 'vitest';
import { PoliticsMarketClassifier } from '@/features/Prediction/models/politics/politics.rules';
import { PolymarketPoliticsSearch } from './politics.search';

const getSearchText = (question: string): string =>
{
    const probability = PoliticsMarketClassifier.findPoliticsProbability(question)!;
    const politicsSearchText = PolymarketPoliticsSearch.getPoliticsSearchText(question, probability);

    return politicsSearchText;
};

describe('When the country of the election is known', () =>
{
    const COUNTRY_QUESTIONS = [
        { question: 'Who will win the French presidential election?', searchText: 'French presidential election' },
        { question: '¿Quién ganará las elecciones generales de España?', searchText: 'Spain election winner' },
        { question: 'Who will be the next prime minister of Italy?', searchText: 'Italy next prime minister' },
        { question: 'Who will win the US presidential election?', searchText: 'US presidential election' },
        { question: 'Who will win the UK general election?', searchText: 'UK election winner' },
        { question: 'Who will win the South Korean presidential election?', searchText: 'South Korea presidential election' },
    ];

    it.each(COUNTRY_QUESTIONS)('it should search "$searchText" for "$question"', ({ question, searchText }) =>
    {
        expect(getSearchText(question)).toBe(searchText);
    });
});

describe('When the search depends on the words of the question', () =>
{
    it('it should search by the question if the country is unknown', () =>
    {
        const UNKNOWN_COUNTRY = 'atlantis';
        const QUESTION = `Which party will win the ${UNKNOWN_COUNTRY} parliamentary election?`;

        expect(getSearchText(QUESTION)).toContain(UNKNOWN_COUNTRY);
    });

    it('it should keep only the keywords of a nominee question', () =>
    {
        const NOMINEE_QUESTION = 'Who will be the Republican nominee?';
        const EXPECTED_KEYWORDS = 'republican nominee';

        expect(getSearchText(NOMINEE_QUESTION)).toBe(EXPECTED_KEYWORDS);
    });
});
