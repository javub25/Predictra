import { PolymarketData } from '@/app/api/_providers/polymarket/polymarket.data';
import { PolymarketSourceFormatter } from '@/app/api/_providers/polymarket/lib/source.formatter';
import type { OutcomeProbability, PolymarketEventResponse } from '@/app/api/_providers/polymarket/polymarket.models';

export const RESOLUTION_DATE_TIME_ZONE = 'America/New_York';

export interface OutcomeWithPercentage {
    name: string;
    percentage: string;
}

export interface ShareCardContent {
    question: string;
    favourite: OutcomeWithPercentage;
    topOutcomes: OutcomeWithPercentage[];
    resolutionDate: string;
}

export class MarketNotShareableError extends Error
{
    constructor(marketId: string | undefined, missingInformation: string)
    {
        super(`Market ${marketId} cannot be shared: it has no ${missingInformation}`);
        this.name = 'MarketNotShareableError';
    }
}

export class ShareCardContentBuilder
{
    private static readonly TOP_OUTCOMES_COUNT = 3;
    private static readonly FIRST_OUTCOME_POSITION = 0;

    private static readonly RESOLUTION_DATE_LOCALE = 'en-US';
    private static readonly RESOLUTION_DATE_FORMAT: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: RESOLUTION_DATE_TIME_ZONE,
    };

    private static toOutcomeWithPercentage({ name, probability }: OutcomeProbability): OutcomeWithPercentage
    {
        const percentage = PolymarketSourceFormatter.formatAsPercentage(probability);
        const outcomeWithPercentage = { name, percentage };

        return outcomeWithPercentage;
    }

    private static selectTopOutcomes(event: PolymarketEventResponse): OutcomeWithPercentage[]
    {
        const rankedOutcomes = PolymarketData.listRankedEventOutcomes(event);
        const selectedOutcomes = rankedOutcomes.slice(this.FIRST_OUTCOME_POSITION, this.TOP_OUTCOMES_COUNT);
        const topOutcomes = selectedOutcomes.map((outcome) => this.toOutcomeWithPercentage(outcome));

        return topOutcomes;
    }

    private static formatResolutionDate(endDate: string): string
    {
        const resolutionDate = new Date(endDate);
        const dateFormatter = new Intl.DateTimeFormat(this.RESOLUTION_DATE_LOCALE, this.RESOLUTION_DATE_FORMAT);
        const formattedResolutionDate = dateFormatter.format(resolutionDate);

        return formattedResolutionDate;
    }

    public static buildShareCardContent(event: PolymarketEventResponse): ShareCardContent
    {
        const topOutcomes = this.selectTopOutcomes(event);
        const [favourite] = topOutcomes;

        if (!favourite)
            throw new MarketNotShareableError(event.id, 'open outcomes');

        if (!event.endDate)
            throw new MarketNotShareableError(event.id, 'resolution date');

        const shareCardContent: ShareCardContent = {
            question: event.title,
            favourite,
            topOutcomes,
            resolutionDate: this.formatResolutionDate(event.endDate),
        };

        return shareCardContent;
    }
}
