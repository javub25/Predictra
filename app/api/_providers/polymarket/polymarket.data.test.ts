import { describe, expect, it, vi } from 'vitest';
import { PolymarketData, type PolymarketEventSearcher } from './polymarket.data';
import { EVENT_PAGE_URL, type PolymarketEventResponse } from './polymarket.models';

const fakeEventSearchReturning = (events: PolymarketEventResponse[]): PolymarketEventSearcher => ({
    searchEvents: vi.fn<PolymarketEventSearcher['searchEvents']>().mockResolvedValue(events),
});

const fakeEventSearchReturningOnlyFor = (expectedSearchText: string, events: PolymarketEventResponse[]): PolymarketEventSearcher =>
{
    const NO_EVENTS: PolymarketEventResponse[] = [];

    const searchEvents = vi.fn<PolymarketEventSearcher['searchEvents']>(async (searchText) =>
    {
        const isExpectedSearch = searchText === expectedSearchText;
        const foundEvents = isExpectedSearch ? events : NO_EVENTS;

        return foundEvents;
    });

    return { searchEvents };
}

const getSourcesFromQuestion =(question: string, events: PolymarketEventResponse[]): Promise<string> => 
{
    const marketData = new PolymarketData(fakeEventSearchReturning(events));
    const sourcesFromQuestion = marketData.getSourcesForPrompt(question);
    return sourcesFromQuestion;
}

describe('Sports prediction markets', () => 
{
    const QUESTION = 'Who will win the Formula 1 Drivers Championship?';

    it('finds the markets of the F1 Driver Champion', async () =>
    {
        const COMPETITION_SEARCH_TEXT = 'F1 Drivers Champion';
        const DRIVER_QUESTION = 'Will Driver A be the F1 Drivers Champion?';

        const driversEvent: PolymarketEventResponse =
        {
            title: 'F1 Drivers Champion',
            eventUrlMarket: 'f1-drivers-champion',
            markets: [{ question: DRIVER_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.40', '0.60'] }],
        };

        const eventSearcher = fakeEventSearchReturningOnlyFor(COMPETITION_SEARCH_TEXT, [driversEvent]);
        const marketData = new PolymarketData(eventSearcher);

        await expect(marketData.getSourcesForPrompt(QUESTION)).resolves.toContain(DRIVER_QUESTION);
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

describe("Ballon d'Or prediction markets", () => 
{
    const MENS_AWARD = {
        TITLE: "Ballon d'Or Winner",
        PLAYER_QUESTION: "Will Player A win the Ballon d'Or?",
    };

    const WOMENS_AWARD = {
        TITLE: "Women's Ballon d'Or Winner",
        PLAYER_QUESTION: "Will Player B win the Women's Ballon d'Or?",
    };

    const createAwardEvent = ({ TITLE, PLAYER_QUESTION }: typeof MENS_AWARD): PolymarketEventResponse => ({
        title: TITLE,
        eventUrlMarket: 'ballon-dor-winner',
        markets: [{ question: PLAYER_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.40', '0.60'] }],
    });

    const awardEvents = [createAwardEvent(MENS_AWARD), createAwardEvent(WOMENS_AWARD)];

    it("excludes the women's Ballon d'Or when the question does not mention it", async () => 
    {
        const sources = await getSourcesFromQuestion('¿Quién ganará el próximo Balón de Oro?', awardEvents);

        expect(sources).toContain(MENS_AWARD.PLAYER_QUESTION);
        expect(sources).not.toContain(WOMENS_AWARD.PLAYER_QUESTION);
    });

    it("excludes the men's Ballon D'Or when the question is about the women's award", async () => 
    {
        const sources = await getSourcesFromQuestion('¿Quién ganará el Balón de Oro femenino?', awardEvents);

        expect(sources).toContain(WOMENS_AWARD.PLAYER_QUESTION);
        expect(sources).not.toContain(MENS_AWARD.PLAYER_QUESTION);
    });
});

describe('top goalscorer player prediction markets', () =>
{
    const QUESTION = 'Será Vinicius el máximo goleador de la liga';

    it('finds the markets of the top goalscorer player', async () =>
    {
        const SEARCH_TEXT = 'La Liga top goalscorer';
        const PLAYER_QUESTION = 'Will Vinicius Junior be the La Liga top goalscorer?';

        const topScorerEvent: PolymarketEventResponse =
        {
            title: 'La Liga Top Goalscorer',
            eventUrlMarket: 'la-liga-top-goalscorer',
            markets: [{ question: PLAYER_QUESTION, outcomes: ['Yes', 'No'], outcomePrices: ['0.30', '0.70'] }],
        };

        const eventSearcher = fakeEventSearchReturningOnlyFor(SEARCH_TEXT, [topScorerEvent]);
        const marketData = new PolymarketData(eventSearcher);

        await expect(marketData.getSourcesForPrompt(QUESTION)).resolves.toContain(PLAYER_QUESTION);
    });
});

describe('Politics prediction markets', () => {
    const electionEvent: PolymarketEventResponse = {
        title: 'Next general election winner',
        eventUrlMarket: 'next-general-election-winner',
        markets: [{
            question: 'Which party wins the next general election?',
            outcomes: '["Party A","Party B"]',
            outcomePrices: '["0.62","0.38"]',
        }],
    };

    it('includes a link to the general election market on Polymarket', async () => 
    {
        const ELECTION_QUESTION = 'Who will win the next general election?';

        await expect(getSourcesFromQuestion(ELECTION_QUESTION, [electionEvent]))
            .resolves.toContain(`${EVENT_PAGE_URL}/${electionEvent.eventUrlMarket}`);
    });

    it('it should list the candidate before the party', async () => {
        const USER_QUESTION = 'Who will win the elections in the US?';
        const EXPECTED_FIRST_MARKET = 'Will Candidate A win the US Presidential Election?';
        const FIRST_SOURCE = /^\[1\].*\nMarket: (.*)/;

        const presidentialEvent: PolymarketEventResponse = {
            title: 'US Presidential Election Winner',
            eventUrlMarket: 'us-presidential-election-winner',
            markets: [
                { question: 'Will the Democrats win the US Presidential Election?', outcomes: ['Yes', 'No'], outcomePrices: ['0.66', '0.34'] },
                { question: EXPECTED_FIRST_MARKET, outcomes: ['Yes', 'No'], outcomePrices: ['0.16', '0.84'] },
            ],
        };

        const sources = await getSourcesFromQuestion(USER_QUESTION, [presidentialEvent]);

        expect(sources.match(FIRST_SOURCE)?.[1]).toBe(EXPECTED_FIRST_MARKET);
    });

    it('shows only the winning probability when several candidates compete', async () => {
        const USER_QUESTION = 'Who will win the elections in the US?';
        const CANDIDATE_LOSING_PROBABILITY = 'No: 84%';

        const presidentialEvent: PolymarketEventResponse = {
            title: 'Presidential Election Winner 2028',
            eventUrlMarket: 'presidential-election-winner-2028',
            markets: [
                { question: 'Will Candidate A win the 2028 US Presidential Election?', outcomes: ['Yes', 'No'], outcomePrices: ['0.16', '0.84'] },
                { question: 'Will Candidate B win the 2028 US Presidential Election?', outcomes: ['Yes', 'No'], outcomePrices: ['0.07', '0.93'] },
            ],
        };

        const sources = await getSourcesFromQuestion(USER_QUESTION, [presidentialEvent]);
        const YES_PROBABILITY = 'Yes: 16%'

        expect(sources).toContain(YES_PROBABILITY);
        expect(sources).not.toContain(CANDIDATE_LOSING_PROBABILITY);
    });

    it('states the favourite candidate by name when several candidates compete', async () => {
        const presidentialEvent: PolymarketEventResponse = {
            title: 'Presidential Election Winner',
            eventUrlMarket: 'presidential-election-winner',
            markets: [
                { question: 'Will Jon Ossoff win the US Presidential Election?', groupItemTitle: 'Jon Ossoff', outcomes: ['Yes', 'No'], outcomePrices: ['0.162', '0.838'] },
                { question: 'Will Ron DeSantis win the US Presidential Election?', groupItemTitle: 'Ron DeSantis', outcomes: ['Yes', 'No'], outcomePrices: ['0.072', '0.928'] },
            ],
        };

        const sources = await getSourcesFromQuestion('Who will win the elections in the US?', [presidentialEvent]);
        const favouriteCandidateSentence = 'Most likely outcome: Jon Ossoff with 16.2% (source [1])';

        expect(sources).toContain(favouriteCandidateSentence);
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
