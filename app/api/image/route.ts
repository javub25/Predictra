import { PolymarketNotFoundError } from '@/app/api/_providers/polymarket/polymarket.http';
import { ShareImageGenerator } from '@/app/api/image/generateShareImage';
import { MarketNotShareableError } from '@/app/api/image/shareCard.content';

const MARKET_ID_QUERY_PARAMETER = 'market';
const POLYMARKET_EVENT_ID_FORMAT = /^\d+$/;

const HTTP_STATUS = {
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    BAD_GATEWAY: 502,
};

const ERROR_MESSAGES = {
    INVALID_MARKET_ID: 'The market query parameter must be a numeric Polymarket event id',
    MARKET_NOT_FOUND: 'Market not found or has nothing to share',
    MARKET_UNAVAILABLE: 'Could not create the share image for this market',
};

const createErrorResponse = (message: string, status: number): Response => {
    const errorResponse = Response.json({ error: message }, { status });
    return errorResponse;
}

const getMarketId = (request: Request): string | null => {
    const urlRequest = new URL(request.url);
    const marketId = urlRequest.searchParams.get(MARKET_ID_QUERY_PARAMETER);

    return marketId;
}

const isValidMarketId = (marketId: string | null): marketId is string =>
{
    const hasMarketId = marketId !== null;
    const matchesPolymarketEventIdFormat = POLYMARKET_EVENT_ID_FORMAT.test(marketId ?? '');

    return hasMarketId && matchesPolymarketEventIdFormat;
};

const isMarketNotFound = (error: unknown): boolean =>
{
    const isPolymarketEventNotFound = error instanceof PolymarketNotFoundError;
    const isMarketNotShareable = error instanceof MarketNotShareableError;

    return isPolymarketEventNotFound || isMarketNotShareable;
};

export async function GET(request: Request): Promise<Response>
{
    const marketId = getMarketId(request);
    const isNotValidMarketId = !isValidMarketId(marketId);
    
    if (isNotValidMarketId)
        return createErrorResponse(ERROR_MESSAGES.INVALID_MARKET_ID, HTTP_STATUS.BAD_REQUEST);

    try
    {
        return await ShareImageGenerator.generateShareImage(marketId);
    }
    catch (error)
    {
        if (isMarketNotFound(error))
            return createErrorResponse(ERROR_MESSAGES.MARKET_NOT_FOUND, HTTP_STATUS.NOT_FOUND);

        return createErrorResponse(ERROR_MESSAGES.MARKET_UNAVAILABLE, HTTP_STATUS.BAD_GATEWAY);
    }
}
