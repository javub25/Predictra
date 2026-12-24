import type {
    MarketPrediction,
    OutcomeProbability,
    PolymarketEventResponse,
    PolymarketListField,
    PolymarketMarketResponse,
} from './polymarket.models';

export interface PolymarketApiMarket extends Omit<PolymarketMarketResponse, 'marketUrl'> {
    slug?: string;
}

export interface PolymarketApiEvent {
    id?: string;
    title: string;
    slug: string;
    closed?: boolean;
    endDate?: string;
    markets?: PolymarketApiMarket[];
    tags?: { slug: string }[];
}

export interface PolymarketApiSearchResult {
    events?: PolymarketApiEvent[];
}

export class PolymarketMapper {
    private static getMarketValuesAsArray(marketValues: PolymarketListField): string[] 
    {
        const isAlreadyAnArray = Array.isArray(marketValues);

        if (isAlreadyAnArray)
            return marketValues;

        const parsedMarketValues: string[] = JSON.parse(marketValues);

        return parsedMarketValues;
    }

    private static createOutcomeProbabilityList(market: PolymarketMarketResponse): OutcomeProbability[] {
        const outcomeNames = PolymarketMapper.getMarketValuesAsArray(market.outcomes);
        const outcomePrices = PolymarketMapper.getMarketValuesAsArray(market.outcomePrices);

        const createOutcomeProbability = (outcomeName: string, outcomePosition: number): OutcomeProbability => 
        {
            const probability = Number(outcomePrices[outcomePosition]);

            return { name: outcomeName, probability };
        };

        return outcomeNames.map((outcomeName, outcomePosition) => createOutcomeProbability(outcomeName, outcomePosition));
    }

    private static getFavouriteMarketOutcome(outcomes: OutcomeProbability[]): OutcomeProbability 
    {
        const getCandidateMoreProbable = (favourite: OutcomeProbability, candidate: OutcomeProbability): OutcomeProbability => 
        {
            const isCandidateMoreProbable = candidate.probability > favourite.probability;

            return isCandidateMoreProbable ? candidate : favourite;
        };

        return outcomes.reduce((favourite, candidate) => getCandidateMoreProbable(favourite, candidate));
    }

    public static createMarketResponse({ slug, ...marketFields }: PolymarketApiMarket): PolymarketMarketResponse 
    {
        return { ...marketFields, marketUrl: slug };
    }

    public static createEventResponse({ id, slug, closed, endDate, markets, title, tags }: PolymarketApiEvent): PolymarketEventResponse 
    {
        const marketResponses = markets?.map(PolymarketMapper.createMarketResponse);
        const tagUrl = tags?.map((tag) => tag.slug);

        return {
            id,
            title,
            eventUrlMarket: slug,
            closed,
            endDate,
            markets: marketResponses,
            tags: tagUrl,
        };
    }

    public static createMarketPrediction(market: PolymarketMarketResponse): MarketPrediction 
    {
        const outcomes = PolymarketMapper.createOutcomeProbabilityList(market);
        const favouriteOutcome = PolymarketMapper.getFavouriteMarketOutcome(outcomes);

        return {
            directAnswer: {
                outcome: favouriteOutcome.name,
                probability: favouriteOutcome.probability,
            },
            marketData: { outcomes },
        };
    }
}