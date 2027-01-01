import { describe, expect, it, vi } from 'vitest';
import { PolymarketData, type PolymarketEventSearcher } from './polymarket.data';
import { EVENT_PAGE_URL, type PolymarketEventResponse, type PolymarketMarketResponse } from './polymarket.models';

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

const createYesNoMarket = (question: string, yesProbability: number, candidateName?: string): PolymarketMarketResponse => ({
    question,
    groupItemTitle: candidateName,
    outcomes: ['Yes', 'No'],
    outcomePrices: [String(yesProbability), String(1 - yesProbability)],
});

const createEvent = (title: string, markets: PolymarketMarketResponse[]): PolymarketEventResponse => ({
    title,
    eventUrlMarket: 'test-event',
    markets,
});

const getSourcesFromSearch = async (question: string, eventSearcher: PolymarketEventSearcher): Promise<string> =>
{
    const { sources } = await new PolymarketData(eventSearcher).getPromptContext(question);

    return sources;
}

const getSourcesFromQuestion = (question: string, events: PolymarketEventResponse[]): Promise<string> =>
    getSourcesFromSearch(question, fakeEventSearchReturning(events));

const FIRST_SOURCE = /^\[1\].*\nMarket: (.*)/;

describe('Sports prediction markets', () => 
{
    const QUESTION = 'Who will win the Formula 1 Drivers Championship?';

    it('finds the markets of the F1 Driver Champion', async () =>
    {
        const COMPETITION_SEARCH_TEXT = 'F1 Drivers Champion';
        const DRIVER_QUESTION = 'Will Driver A be the F1 Drivers Champion?';
        const YesNoMarket = [createYesNoMarket(DRIVER_QUESTION, 0.40)];

        const driversEvent = createEvent('F1 Drivers Champion', YesNoMarket);
        const eventSearcher = fakeEventSearchReturningOnlyFor(COMPETITION_SEARCH_TEXT, [driversEvent]);

        await expect(getSourcesFromSearch(QUESTION, eventSearcher)).resolves.toContain(DRIVER_QUESTION);
    });

    it('lists the favourite driver first', async () => 
    {
        const OUTSIDER_QUESTION = 'Will Driver A be the F1 Drivers Champion?';
        const FAVOURITE_QUESTION = 'Will Driver B be the F1 Drivers Champion?';

        const driversEvent = createEvent('F1 Drivers Champion', [
            createYesNoMarket(OUTSIDER_QUESTION, 0.10),
            createYesNoMarket(FAVOURITE_QUESTION, 0.60),
        ]);

        const sources = await getSourcesFromQuestion(QUESTION, [driversEvent]);

        expect(sources.match(FIRST_SOURCE)?.[1]).toBe(FAVOURITE_QUESTION);
    });

    it('excludes wrong markets about another competition', async () => 
    {
        const CONSTRUCTORS_QUESTION = 'Will Ferrari be the F1 Constructors Champion?';
        const NO_OPEN_MARKET_TEXT = 'no open market for the Formula 1 Drivers Championship winner';

        const constructorsEvent = createEvent('F1 Constructors Champion', [createYesNoMarket(CONSTRUCTORS_QUESTION, 0.20)]);

        await expect(getSourcesFromQuestion(QUESTION, [constructorsEvent])).resolves.toContain(NO_OPEN_MARKET_TEXT);
    });
});

describe("Ballon d'Or prediction markets", () => 
{
    const MENS_QUESTION = "Will Player A win the Ballon d'Or?";
    const WOMENS_QUESTION = "Will Player B win the Women's Ballon d'Or?";

    const awardEvents = [
        createEvent("Ballon d'Or Winner", [createYesNoMarket(MENS_QUESTION, 0.40)]),
        createEvent("Women's Ballon d'Or Winner", [createYesNoMarket(WOMENS_QUESTION, 0.40)]),
    ];

    it("excludes the women's Ballon d'Or when the question does not mention it", async () => 
    {
        const sources = await getSourcesFromQuestion('¿Quién ganará el próximo Balón de Oro?', awardEvents);

        expect(sources).toContain(MENS_QUESTION);
        expect(sources).not.toContain(WOMENS_QUESTION);
    });

    it("excludes the men's Ballon D'Or when the question is about the women's award", async () => 
    {
        const sources = await getSourcesFromQuestion('¿Quién ganará el Balón de Oro femenino?', awardEvents);

        expect(sources).toContain(WOMENS_QUESTION);
        expect(sources).not.toContain(MENS_QUESTION);
    });
});

describe('top goalscorer player prediction markets', () =>
{
    const QUESTION = 'Será Vinicius el máximo goleador de la liga';

    it('finds the markets of the top goalscorer player', async () =>
    {
        const SEARCH_TEXT = 'La Liga top goalscorer';
        const PLAYER_QUESTION = 'Will Vinicius Junior be the La Liga top goalscorer?';

        const topScorerEvent = createEvent('La Liga Top Goalscorer', [createYesNoMarket(PLAYER_QUESTION, 0.30)]);
        const eventSearcher = fakeEventSearchReturningOnlyFor(SEARCH_TEXT, [topScorerEvent]);

        await expect(getSourcesFromSearch(QUESTION, eventSearcher)).resolves.toContain(PLAYER_QUESTION);
    });
});

describe('Politics prediction markets', () => {
    const USER_QUESTION = 'Who will win the elections in the US?';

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
        const EXPECTED_FIRST_MARKET = 'Will Candidate A win the US Presidential Election?';

        const presidentialEvent = createEvent('US Presidential Election Winner', [
            createYesNoMarket('Will the Democrats win the US Presidential Election?', 0.66),
            createYesNoMarket(EXPECTED_FIRST_MARKET, 0.16),
        ]);

        const sources = await getSourcesFromQuestion(USER_QUESTION, [presidentialEvent]);

        expect(sources.match(FIRST_SOURCE)?.[1]).toBe(EXPECTED_FIRST_MARKET);
    });

    it('shows only the winning probability when several candidates compete', async () => {
        const CANDIDATE_LOSING_PROBABILITY = 'No: 84%';
        const CANDIDATE_A_PROBABILITY_TO_WIN = 0.16;
        const CANDIDATE_B_PROBABILITY_TO_WIN = 0.07;

        const presidentialEvent = createEvent('Presidential Election Winner 2028', [
            createYesNoMarket('Will Candidate A win the 2028 US Presidential Election?', CANDIDATE_A_PROBABILITY_TO_WIN),
            createYesNoMarket('Will Candidate B win the 2028 US Presidential Election?', CANDIDATE_B_PROBABILITY_TO_WIN),
        ]);

        const sources = await getSourcesFromQuestion(USER_QUESTION, [presidentialEvent]);
        const YES_PROBABILITY = 'Yes: 16%'

        expect(sources).toContain(YES_PROBABILITY);
        expect(sources).not.toContain(CANDIDATE_LOSING_PROBABILITY);
    });

    it('states the favourite candidate by name when several candidates compete', async () => {
        const OSSOFF_PROBABILITY_TO_WIN = 0.162;
        const DESANTIS_PROBABILITY_TO_WIN = 0.072;
        
        const presidentialEvent = createEvent('Presidential Election Winner', [
            createYesNoMarket('Will Jon Ossoff win the US Presidential Election?', OSSOFF_PROBABILITY_TO_WIN, 'Jon Ossoff'),
            createYesNoMarket('Will Ron DeSantis win the US Presidential Election?', DESANTIS_PROBABILITY_TO_WIN, 'Ron DeSantis'),
        ]);

        const sources = await getSourcesFromQuestion(USER_QUESTION, [presidentialEvent]);
        const favouriteCandidateSentence = 'Most likely outcome: Jon Ossoff with 16.2% (source [1])';

        expect(sources).toContain(favouriteCandidateSentence);
    });
});

describe('Crypto prediction markets', () => {
    const QUESTION = 'Will Bitcoin reach a new all-time high?';
    const NO_MARKETS_TEXT = 'No Polymarket markets';

    it('excludes closed markets', async () => {
        const closedMarket = { ...createYesNoMarket(QUESTION, 0.45), closed: true };
        const eventWithClosedMarket = createEvent('Bitcoin all-time high', [closedMarket]);

        await expect(getSourcesFromQuestion(QUESTION, [eventWithClosedMarket])).resolves.toContain(NO_MARKETS_TEXT);
    });
});

describe('Outcomes the user can pick', () =>
{
    const EVENT_ID = '512345';
    const QUESTION = 'Who will win the Formula 1 Drivers Championship?';
    const DRIVER_A_PROBABILITY = 0.60;
    const DRIVER_B_PROBABILITY = 0.10;

    const FAVOURITE_MARKET = createYesNoMarket('Will Driver A be the F1 Drivers Champion?', DRIVER_A_PROBABILITY, 'Driver A');
    const OUTSIDER_MARKET = createYesNoMarket('Will Driver B be the F1 Drivers Champion?', DRIVER_B_PROBABILITY, 'Driver B');

    const getPicksFromMarkets = async (markets: PolymarketMarketResponse[]) =>
    {
        const driversEvent = { ...createEvent('F1 Drivers Champion', markets), id: EVENT_ID };
        const eventSearcher = fakeEventSearchReturning([driversEvent]);
        const polymarketData = new PolymarketData(eventSearcher);
        const { shareMarketId, pickOutcomes } = await polymarketData.getPromptContext(QUESTION);

        return { shareMarketId, pickOutcomes };
    };

    it('should the user pick a candidate by name when several compete', async () =>
    {
        const picks = await getPicksFromMarkets([FAVOURITE_MARKET, OUTSIDER_MARKET]);
        const expectedPicks = { shareMarketId: EVENT_ID, pickOutcomes: ['Driver A', 'Driver B'] };

        expect(picks).toEqual(expectedPicks);
    });

    it('sends Yes and No when the event has a single market', async () =>
    {
        const { pickOutcomes } = await getPicksFromMarkets([FAVOURITE_MARKET]);

        expect(pickOutcomes).toEqual(['Yes', 'No']);
    });

    it('offers every candidate of the event when another event fills the prompt', async () =>
    {
        const RIVAL_PROBABILITIES = [0.50, 0.40, 0.30, 0.20];
        const rivalMarkets = RIVAL_PROBABILITIES.map((probability, index) =>
            createYesNoMarket(`Will Rival ${index} be the F1 Drivers Champion?`, probability, `Rival ${index}`));

        const driversEvent = { ...createEvent('F1 Drivers Champion', [FAVOURITE_MARKET, OUTSIDER_MARKET]), id: EVENT_ID };
        const otherEvent = { ...createEvent('F1 Drivers Champion', rivalMarkets), id: '999', eventUrlMarket: 'other-event' };
        const polymarketData = new PolymarketData(fakeEventSearchReturning([driversEvent, otherEvent]));
        const { shareMarketId, pickOutcomes } = await polymarketData.getPromptContext(QUESTION);
        const expectedPicks = { shareMarketId: EVENT_ID, pickOutcomes: ['Driver A', 'Driver B'] };

        expect({ shareMarketId, pickOutcomes }).toEqual(expectedPicks);
    });
});
