import {
    PolymarketMapper,
    type PolymarketApiEvent,
    type PolymarketApiMarket,
    type PolymarketApiSearchResult,
} from './polymarket.mapper';

import {
    PROVIDER_NAME,
    type MarketPrediction,
    type PolymarketEventResponse,
} from './polymarket.models';


const API_URL = 'https://gamma-api.polymarket.com';
const NOT_FOUND_STATUS = 404;
const ONLY_ACTIVE_EVENTS = 'events_status=active';

export class PolymarketHttp {
    constructor(
        private readonly sendRequest: typeof fetch = (requestUrl, requestOptions) => fetch(requestUrl, requestOptions),
    ) {}

    private async requestJson<ResponseBody>(path: string): Promise<ResponseBody> {
        const requestUrl = `${API_URL}${path}`;
        const response = await this.sendRequest(requestUrl).catch((networkFailure: unknown) => {
            throw new PolymarketConnectionError(requestUrl, networkFailure);
        });

        if (response.status === NOT_FOUND_STATUS)
            throw new PolymarketNotFoundError(requestUrl);

        if (!response.ok)
            throw new PolymarketResponseError(requestUrl, response.status);

        return response.json() as Promise<ResponseBody>;
    }

    public async getMarketByUrlIdentifier(marketUrlIdentifier: string): Promise<MarketPrediction> {
        const apiMarket = await this.requestJson<PolymarketApiMarket>(
            `/markets/slug/${encodeURIComponent(marketUrlIdentifier)}`,
        );

        return PolymarketMapper.createMarketPrediction(PolymarketMapper.createMarketResponse(apiMarket));
    }

    public async getEventById(eventId: string): Promise<PolymarketEventResponse> {
        const apiEvent = await this.requestJson<PolymarketApiEvent>(`/events/${encodeURIComponent(eventId)}`);

        return PolymarketMapper.createEventResponse(apiEvent);
    }

    public async findEventById(eventId: string): Promise<PolymarketEventResponse | null>
    {
        try
        {
            return await this.getEventById(eventId);
        }
        catch (error)
        {
            const isEventNotFound = error instanceof PolymarketNotFoundError;

            if (isEventNotFound)
                return null;

            throw error;
        }
    }

    private createSearchEventList(searchResult: PolymarketApiSearchResult): PolymarketEventResponse[] 
    {
        const apiEvents = searchResult.events ?? [];

        const mappedEvents: PolymarketEventResponse[] = apiEvents.map((event) => 
        {
            return PolymarketMapper.createEventResponse(event);
        });
        
        return mappedEvents;
    }

    public async searchEvents(question: string): Promise<PolymarketEventResponse[]> {

        const userQuestion = question;
        const encodedUserQuestion = encodeURIComponent(userQuestion);
        const searchEndpoint = `/public-search?q=${encodedUserQuestion}&${ONLY_ACTIVE_EVENTS}`;

        const searchResult = await this.requestJson<PolymarketApiSearchResult>(searchEndpoint);

        return this.createSearchEventList(searchResult);
    }
}

export class PolymarketConnectionError extends Error 
{
    constructor(requestUrl: string, reason: unknown) 
    {
        super(`Could not connect to ${PROVIDER_NAME} at ${requestUrl}`, { cause: reason });
        this.name = 'PolymarketConnectionError';
    }
}

export class PolymarketNotFoundError extends Error 
{
    public readonly status = 404;

    constructor(requestUrl: string) 
    {
        super(`${PROVIDER_NAME} could not find ${requestUrl}`);
        this.name = 'PolymarketNotFoundError';
    }
}

class PolymarketResponseError extends Error 
{
    constructor(requestUrl: string, public readonly status: number) 
    {
        super(`${PROVIDER_NAME} answered ${status} for ${requestUrl}`);
        this.name = 'PolymarketResponseError';
    }
}

