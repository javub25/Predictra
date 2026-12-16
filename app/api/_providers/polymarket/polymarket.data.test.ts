import { describe, expect, it, vi } from 'vitest';
import { PolymarketData, type PolymarketEventSearcher } from './polymarket.data';
import { type PolymarketEventResponse } from './polymarket.models';
import {EVENT_PAGE_URL} from './polymarket.data';

const fakeEventSearchReturning = (events: PolymarketEventResponse[]): PolymarketEventSearcher => ({
    searchEvents: vi.fn<PolymarketEventSearcher['searchEvents']>().mockResolvedValue(events),
});

const getSourcesFromQuestion = (question: string, events: PolymarketEventResponse[]): Promise<string> => 
{
    const marketData = new PolymarketData(fakeEventSearchReturning(events));
    const sourcesFromQuestion = marketData.getSourcesForPrompt(question);
    return sourcesFromQuestion;
}

describe('Sports prediction markets', () => 
{
    const QUESTION = 'Who will win the Formula 1 Drivers Championship?';

    it('displays the winning probability as a percentage', async () => 
    {
        const DRIVERS = {
            FAVOURITE: { name: 'Driver A', price: '0.70', percent: '70%' },
            SECOND: { name: 'Driver B', price: '0.30' },
        };

        const driversChampionshipEvent: PolymarketEventResponse = 
        {
            title: 'Formula 1 Drivers Championship Winner',
            eventUrlMarket: 'formula-1-drivers-champion',
            markets: [{
                question: 'Formula 1 Drivers Champion',
                outcomes: [DRIVERS.FAVOURITE.name, DRIVERS.SECOND.name],
                outcomePrices: [DRIVERS.FAVOURITE.price, DRIVERS.SECOND.price],
            }],
        };

        await expect(getSourcesFromQuestion(QUESTION, [driversChampionshipEvent]))
            .resolves.toContain(`${DRIVERS.FAVOURITE.name}: ${DRIVERS.FAVOURITE.percent}`);
    });

    it('searches Polymarket by the competition in the question', async () => 
    {
        const COMPETITION_SEARCH_TEXT = 'F1 Drivers Champion';
        const eventSearcher = fakeEventSearchReturning([]);

        await new PolymarketData(eventSearcher).getSourcesForPrompt(QUESTION);

        expect(eventSearcher.searchEvents).toHaveBeenCalledWith(COMPETITION_SEARCH_TEXT);
    });

    it('lists the favourite driver first', async () => 
    {
        const OUTSIDER_QUESTION = 'Will Driver A be the F1 Drivers Champion?';
        const FAVOURITE_QUESTION = 'Will Driver B be the F1 Drivers Champion?';
        const FIRST_SOURCE = /^\[1\].*\nMarket: (.*)/;

        const driversEvent: PolymarketEventResponse = 
        {
            title: 'F1 Drivers Champion',
            eventUrlMarket: 'f1-drivers-champion',
            markets: [
                { question: OUTSIDER_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.10', '0.90'] },
                { question: FAVOURITE_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.60', '0.40'] },
            ],
        };

        const sources = await getSourcesFromQuestion(QUESTION, [driversEvent]);

        expect(sources.match(FIRST_SOURCE)?.[1]).toBe(FAVOURITE_QUESTION);
    });

    it('excludes wrong markets about another competition', async () => 
    {
        const CONSTRUCTORS_QUESTION = 'Will Ferrari be the F1 Constructors Champion?';
        const NO_OPEN_MARKET_TEXT = 'no open market for the Formula 1 Drivers Championship winner';

        const constructorsEvent: PolymarketEventResponse = 
        {
            title: 'F1 Constructors Champion',
            eventUrlMarket: 'f1-constructors-champion',
            markets: [{ question: CONSTRUCTORS_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.20', '0.80'] }],
        };

        await expect(getSourcesFromQuestion(QUESTION, [constructorsEvent])).resolves.toContain(NO_OPEN_MARKET_TEXT);
    });
});

describe('Politics prediction markets', () => {
    const GENERAL_ELECTION = {
        QUESTION: 'Who will win the next general election?',
        EVENT_URL_MARKET: 'next-general-election-winner',
    };

    const electionEvent: PolymarketEventResponse = {
        title: 'Next general election winner',
        eventUrlMarket: GENERAL_ELECTION.EVENT_URL_MARKET,
        markets: [{
            question: 'Which party wins the next general election?',
            outcomes: '["Party A","Party B"]',
            outcomePrices: '["0.62","0.38"]',
        }],
    };

    it('includes a link to the general election market on Polymarket', async () => {
        await expect(getSourcesFromQuestion(GENERAL_ELECTION.QUESTION, [electionEvent]))
            .resolves.toContain(`${EVENT_PAGE_URL}/${GENERAL_ELECTION.EVENT_URL_MARKET}`);
    });
});

describe('Crypto prediction markets', () => {
    const QUESTION = 'Will Bitcoin reach a new all-time high?';
    const NO_MARKETS_TEXT = 'No Polymarket markets';

    const bitcoinMarket = {
        question: QUESTION,
        outcomes: ['Yes', 'No'],
        outcomePrices: ['0.45', '0.55'],
    };

    const bitcoinEvent: PolymarketEventResponse = {
        title: 'Bitcoin all-time high',
        eventUrlMarket: 'bitcoin-all-time-high',
        markets: [bitcoinMarket],
    };

    it('excludes closed markets', async () => {
        const eventWithClosedMarket = { ...bitcoinEvent, markets: [{ ...bitcoinMarket, closed: true }] };

        await expect(getSourcesFromQuestion(QUESTION, [eventWithClosedMarket])).resolves.toContain(NO_MARKETS_TEXT);
    });
});
