import { describe, expect, it, vi } from 'vitest';
import { PolymarketHttp, PolymarketConnectionError} from './polymarket.http';

const HTTP_STATUS = {
    SUCCESS: 200,
    NOT_FOUND: 404,
};

const fakeFetchAnswering = (body: unknown, status: number) =>
    vi.fn<typeof fetch>().mockResolvedValue(
        Response.json(body, { status })
    );

describe('HTTP code status', () => 
{
    const NEXT_YEAR = new Date().getFullYear() + 1;
    const BALLON_DOR_MARKET = {
        URL_IDENTIFIER: `ballon-dor-${NEXT_YEAR}-winner`,
        QUESTION: `Ballon d'Or ${NEXT_YEAR} Winner`,
    };

    it('should throw a connection error when Network error', async () => 
    {
        const NETWORK_FAILURE_MESSAGE = 'fetch failed';

        const fakeFetchFailingWithNetworkError = vi.fn<typeof fetch>()
            .mockRejectedValue(new TypeError(NETWORK_FAILURE_MESSAGE));
        
        const polymarketHttp = new PolymarketHttp(fakeFetchFailingWithNetworkError);

        await expect(polymarketHttp.getMarketByUrlIdentifier(BALLON_DOR_MARKET.URL_IDENTIFIER))
            .rejects.toBeInstanceOf(PolymarketConnectionError);
    });

    it("shows 404 when Polymarket couldn't find the request", async () => {
        const polymarketHttp = new PolymarketHttp(fakeFetchAnswering({}, HTTP_STATUS.NOT_FOUND));

        await expect(polymarketHttp.getMarketByUrlIdentifier(BALLON_DOR_MARKET.URL_IDENTIFIER))
            .rejects.toMatchObject({ status: HTTP_STATUS.NOT_FOUND });
    });

    it('returns directAnswer and marketData when Polymarket requests succeed', async () =>
    {
        const PLAYERS = {
            FAVOURITE: { name: 'Player A', price: '0.70', probability: 0.70 },
            SECOND: { name: 'Player B', price: '0.54', probability: 0.54 },
            THIRD: { name: 'Player C', price: '0.10', probability: 0.10 },
        };

        const polymarketResponseMock = {
            question: BALLON_DOR_MARKET.QUESTION,
            outcomes: [PLAYERS.FAVOURITE.name, PLAYERS.SECOND.name, PLAYERS.THIRD.name],
            outcomePrices: [PLAYERS.FAVOURITE.price, PLAYERS.SECOND.price, PLAYERS.THIRD.price],
        };

        const expected = {
            directAnswer: {
                outcome: PLAYERS.FAVOURITE.name,
                probability: PLAYERS.FAVOURITE.probability,
            },
            marketData: {
                outcomes: [
                    { name: PLAYERS.FAVOURITE.name, probability: PLAYERS.FAVOURITE.probability },
                    { name: PLAYERS.SECOND.name, probability: PLAYERS.SECOND.probability },
                    { name: PLAYERS.THIRD.name, probability: PLAYERS.THIRD.probability },
                ],
            },
        };

        const polymarketHttp = new PolymarketHttp(fakeFetchAnswering(polymarketResponseMock, HTTP_STATUS.SUCCESS));

        await expect(polymarketHttp.getMarketByUrlIdentifier(BALLON_DOR_MARKET.URL_IDENTIFIER)).resolves.toEqual(expected);
    });
});