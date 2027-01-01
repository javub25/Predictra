import { test, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { PolymarketEventResponse, PolymarketMarketResponse } from '@/app/api/_providers/polymarket/polymarket.models';
import { PolymarketHttp } from '@/app/api/_providers/polymarket/polymarket.http';
import { RESOLUTION_DATE_TIME_ZONE, ShareCardContentBuilder } from './shareCard.content';

const polymarketHttp = new PolymarketHttp();

const MARKET_BALLONDOR_ID = '1263375';

const EXPECTED_CONTENT_TYPE = 'image/png';
const EXPECTED_TOP_OUTCOMES_COUNT = 3;
const WINNING_OUTCOME_NAME = 'Yes';

const CALENDAR_DAY_FORMAT: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
const YEAR_MONTH_DAY_LOCALE = 'en-CA';
const UTC_TIME_ZONE = 'UTC';

const parseListField = (listField: PolymarketMarketResponse['outcomes']): string[] =>
{
    const isAlreadyParsed = Array.isArray(listField);

    return isAlreadyParsed ? listField : JSON.parse(listField);
};

const isActiveMarket = ({ active, closed }: PolymarketMarketResponse): boolean =>
{
    const isMarkedActive = Boolean(active);
    const isOpen = !closed;

    return isMarkedActive && isOpen;
};

const getWinningOutcomeIndex = (market: PolymarketMarketResponse): number =>
{
    const outcomeNames = parseListField(market.outcomes);

    return outcomeNames.indexOf(WINNING_OUTCOME_NAME);
};

const getWinningProbability = (market: PolymarketMarketResponse): number =>
{
    const outcomePrices = parseListField(market.outcomePrices);
    const winningOutcomeIndex = getWinningOutcomeIndex(market);
    const winningOutcomePrice = outcomePrices[winningOutcomeIndex];

    return Number(winningOutcomePrice);
};

const compareByHighestProbability = (first: PolymarketMarketResponse, second: PolymarketMarketResponse): number =>
{
    const firstProbability = getWinningProbability(first);
    const secondProbability = getWinningProbability(second);

    return secondProbability - firstProbability;
};

const getActiveMarkets = (event: PolymarketEventResponse): PolymarketMarketResponse[] =>
{
    const allMarkets = event.markets ?? [];

    return allMarkets.filter(isActiveMarket);
};

const getActiveMarketsByHighestProbability = (event: PolymarketEventResponse): PolymarketMarketResponse[] =>
{
    const activeMarkets = getActiveMarkets(event);

    return activeMarkets.sort(compareByHighestProbability);
};

const getOutcomeName = (market: PolymarketMarketResponse): string =>
{
    const outcomeName = market.groupItemTitle;
    const hasNoOutcomeName = !outcomeName;
    const messageNoOutcomeName = `Polymarket market "${market.question}" has no outcome name`

    if (hasNoOutcomeName)
        throw new Error(messageNoOutcomeName);

    return outcomeName;
};

const getMostLikelyOutcomeNames = (event: PolymarketEventResponse): string[] =>
{
    const activeMarketsByHighestProbability = getActiveMarketsByHighestProbability(event);
    const mostLikelyMarkets = activeMarketsByHighestProbability.slice(0, EXPECTED_TOP_OUTCOMES_COUNT);

    return mostLikelyMarkets.map(getOutcomeName);
};

const formatCalendarDay = (date: Date, timeZone: string): string =>
{
    const formatOptions: Intl.DateTimeFormatOptions = { ...CALENDAR_DAY_FORMAT, timeZone };
    const calendarDayFormatter = new Intl.DateTimeFormat(YEAR_MONTH_DAY_LOCALE, formatOptions);

    return calendarDayFormatter.format(date);
};

const parseDisplayedCalendarDay = (displayedDate: string): string =>
{
    const displayedDateInUtc = `${displayedDate} ${UTC_TIME_ZONE}`;
    const parsedDate = new Date(displayedDateInUtc);

    return formatCalendarDay(parsedDate, UTC_TIME_ZONE);
};

const getExpectedResolutionDay = (event: PolymarketEventResponse): string =>
{
    const eventEndDate = new Date(event.endDate ?? '');

    return formatCalendarDay(eventEndDate, RESOLUTION_DATE_TIME_ZONE);
};

const requestShareImage = (request: APIRequestContext): Promise<APIResponse> =>
{
    const shareImageUrl = `/api/image?market=${MARKET_BALLONDOR_ID}`;

    return request.get(shareImageUrl);
};

test.describe("Men's Ballon d'Or share image API", () =>
{
    test('should respond successfully for an existing market', async ({ request }) =>
    {
        const response = await requestShareImage(request);
        const isResponseOk = response.ok();

        expect(isResponseOk).toBeTruthy();
    });

    test('should return a PNG image for an existing market', async ({ request }) =>
    {
        const response = await requestShareImage(request);
        const headers = response.headers();
        const contentType = headers['content-type'];

        expect(contentType).toContain(EXPECTED_CONTENT_TYPE);
    });
});

test.describe("Men's Ballon d'Or share card content", () =>
{
    test('should identify the requested market', async () =>
    {
        const event = await polymarketHttp.getEventById(MARKET_BALLONDOR_ID);
        const eventId = event.id;

        expect(eventId).toBe(MARKET_BALLONDOR_ID);
    });

    test('should display the correct market question', async () =>
    {
        const event = await polymarketHttp.getEventById(MARKET_BALLONDOR_ID);
        const marketQuestion = event.title;
        const shareCardContent = ShareCardContentBuilder.buildShareCardContent(event);
        const cardQuestion = shareCardContent.question;

        expect(cardQuestion).toBe(marketQuestion);
    });

    test('should display the three most likely outcomes with their correct names', async () =>
    {
        const event = await polymarketHttp.getEventById(MARKET_BALLONDOR_ID);
        const shareCardContent = ShareCardContentBuilder.buildShareCardContent(event);

        const displayedOutcomeNames = shareCardContent.topOutcomes.map(({ name }) => name);
        const mostLikelyOutcomeNames = getMostLikelyOutcomeNames(event);

        expect(displayedOutcomeNames).toEqual(mostLikelyOutcomeNames);
    });

    test('should have an end date for the event', async () =>
    {
        const event = await polymarketHttp.getEventById(MARKET_BALLONDOR_ID);
        const endDate = event.endDate;

        expect(endDate).toEqual(expect.any(String));
    });

    test('should display the event end date as the resolution date', async () =>
    {
        const event = await polymarketHttp.getEventById(MARKET_BALLONDOR_ID);
        const shareCardContent = ShareCardContentBuilder.buildShareCardContent(event);

        const expectedResolutionDay = getExpectedResolutionDay(event);
        const displayedResolutionDay = parseDisplayedCalendarDay(shareCardContent.resolutionDate);

        expect(displayedResolutionDay).toBe(expectedResolutionDay);
    });
});