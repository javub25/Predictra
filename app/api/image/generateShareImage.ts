import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { ImageResponse } from 'next/og';
import { PolymarketHttp } from '@/app/api/_providers/polymarket/polymarket.http';
import { PolymarketMarketRanking, PolymarketMarketSelector } from '@/app/api/_providers/polymarket/lib/market.ranking';
import { PolymarketFormatOutcomes, PolymarketSourceFormatter } from '@/app/api/_providers/polymarket/lib/source.formatter';
import type {
    EventWithMarket,
    OutcomeProbability,
    PolymarketEventResponse,
} from '@/app/api/_providers/polymarket/polymarket.models';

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

interface StyledSection {
    styles: CSSProperties;
}

interface StyledTextSection extends StyledSection {
    content: string;
}

interface BrandSection extends StyledSection {
    logoDataUri: string;
    title: StyledTextSection;
}

interface ShareCardData {
    card: StyledSection;
    header: StyledSection;
    brand: BrandSection;
    question: StyledTextSection;
    outcomes: StyledSection;
    favourite: StyledTextSection;
    topOutcomes: StyledTextSection;
    resolutionDate: StyledTextSection;
}

export class MarketNotShareableError extends Error
{
    constructor(marketId: string | undefined, missingInformation: string)
    {
        super(`Market ${marketId} cannot be shared: it has no ${missingInformation}`);
        this.name = 'MarketNotShareableError';
    }
}

const SHARE_CARD_COLORS = {
    BACKGROUND: '#0b1020',
    TEXT: '#ffffff',
};

const SHARE_CARD_FONT_SIZES = {
    BRAND_TITLE: 36,
    QUESTION: 56,
    FAVOURITE: 48,
    TOP_OUTCOMES: 30,
    RESOLUTION_DATE: 28,
};

const SHARE_CARD_SPACING = {
    CARD_PADDING: 72,
    GAP_BETWEEN_OUTCOME_LINES: 20,
    GAP_BETWEEN_TITLE_AND_QUESTION: 24,
    GAP_BETWEEN_LOGO_AND_TITLE: 16,
};

const SHARE_CARD_LOGO = {
    FILE_PATH: join(process.cwd(), 'app/api/image/assets/predictra-logo.svg'),
    FILE_ENCODING: 'base64',
    DATA_URI_PREFIX: 'data:image/svg+xml;base64,',
    DISPLAY_SIZE: 44,
} as const;

const BOLD_FONT_WEIGHT = 700;
const QUESTION_LINE_HEIGHT = 1.2;
const SHARE_CARD_FONT_FAMILY = 'sans-serif';

const TEXT_LINE: CSSProperties = { display: 'flex' };

const SHARE_CARD_STYLES = {
    CARD: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: SHARE_CARD_SPACING.CARD_PADDING,
        backgroundColor: SHARE_CARD_COLORS.BACKGROUND,
        color: SHARE_CARD_COLORS.TEXT,
        fontFamily: SHARE_CARD_FONT_FAMILY,
    },
    BRAND: {
        display: 'flex',
        alignItems: 'center',
        gap: SHARE_CARD_SPACING.GAP_BETWEEN_LOGO_AND_TITLE,
    },
    HEADER: {
        display: 'flex',
        flexDirection: 'column',
        gap: SHARE_CARD_SPACING.GAP_BETWEEN_TITLE_AND_QUESTION,
    },
    BRAND_TITLE: {
        ...TEXT_LINE,
        fontSize: SHARE_CARD_FONT_SIZES.BRAND_TITLE,
        fontWeight: BOLD_FONT_WEIGHT,
    },
    QUESTION: {
        ...TEXT_LINE,
        fontSize: SHARE_CARD_FONT_SIZES.QUESTION,
        fontWeight: BOLD_FONT_WEIGHT,
        lineHeight: QUESTION_LINE_HEIGHT,
    },
    OUTCOMES: {
        display: 'flex',
        flexDirection: 'column',
        gap: SHARE_CARD_SPACING.GAP_BETWEEN_OUTCOME_LINES,
    },
    FAVOURITE: {
        ...TEXT_LINE,
        fontSize: SHARE_CARD_FONT_SIZES.FAVOURITE,
        fontWeight: BOLD_FONT_WEIGHT,
    },
    TOP_OUTCOMES: {
        ...TEXT_LINE,
        fontSize: SHARE_CARD_FONT_SIZES.TOP_OUTCOMES,
    },
    RESOLUTION_DATE: {
        ...TEXT_LINE,
        fontSize: SHARE_CARD_FONT_SIZES.RESOLUTION_DATE,
    },
} satisfies Record<string, CSSProperties>;

export class ShareImageGenerator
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

    private static readonly OUTCOME_SEPARATOR = ' · ';
    private static readonly RESOLUTION_DATE_LABEL = 'Resolves';
    private static readonly BRAND_TITLE = 'Predictra';

    private static readonly IMAGE_SIZE = { width: 1200, height: 630 };
    private static readonly IMAGE_CACHE_SECONDS = 300;

    private static rankOpenMarketsByProbability(event: PolymarketEventResponse): EventWithMarket[]
    {
        const openMarkets = PolymarketMarketSelector.listOpenMarkets([event]);

        return openMarkets.sort((first, second) => PolymarketMarketRanking.compareMostProbableFirst(first, second));
    }
    private static listRankedOutcomes(event: PolymarketEventResponse): OutcomeProbability[]
    {
        const rankedMarkets = this.rankOpenMarketsByProbability(event);

        return rankedMarkets.flatMap((market) => PolymarketFormatOutcomes.selectOutcomesToShow(market, rankedMarkets));
    }

    private static toOutcomeWithPercentage({ name, probability }: OutcomeProbability): OutcomeWithPercentage
    {
        const percentage = PolymarketSourceFormatter.formatAsPercentage(probability);
        const outcomeWithPercentage = { name, percentage };

        return outcomeWithPercentage;
    }

    private static selectTopOutcomes(event: PolymarketEventResponse): OutcomeWithPercentage[]
    {
        const rankedOutcomes = this.listRankedOutcomes(event);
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

    private static getFavouriteDescription({ name, percentage }: OutcomeWithPercentage): string
    {
        const nameOutcome = name;
        const percentageOutcome = percentage;
        const outcome = `${nameOutcome} ${percentageOutcome}`;

        return outcome;
    }

    private static logoDataUriPromise: Promise<string> | undefined;

    private static async readLogoAsDataUri(): Promise<string>
    {
        const logoFileInBase64 = await readFile(SHARE_CARD_LOGO.FILE_PATH, SHARE_CARD_LOGO.FILE_ENCODING);
        const logoDataUri = `${SHARE_CARD_LOGO.DATA_URI_PREFIX}${logoFileInBase64}`;

        return logoDataUri;
    }

    private static loadLogoDataUri(): Promise<string>
    {
        this.logoDataUriPromise ??= this.readLogoAsDataUri();

        return this.logoDataUriPromise;
    }

    private static createLogoElement(logoDataUri: string): ReactElement
    {
        const logoSize = SHARE_CARD_LOGO.DISPLAY_SIZE;
        const logoElement = createElement('img', { src: logoDataUri, width: logoSize, height: logoSize });

        return logoElement;
    }

    private static createElementWithStyles(style: CSSProperties, ...children: ReactNode[]): ReactElement
    {
        const elementWithStyles = createElement('div', { style }, ...children);

        return elementWithStyles;
    }

    private static createTextElement({ styles, content }: StyledTextSection): ReactElement
    {
        const textElement = this.createElementWithStyles(styles, content);

        return textElement;
    }

    private static createBrandElement(brand: BrandSection): ReactElement
    {
        const logoElement = this.createLogoElement(brand.logoDataUri);
        const brandTitleElement = this.createTextElement(brand.title);
        const brandElement = this.createElementWithStyles(brand.styles, logoElement, brandTitleElement);

        return brandElement;
    }

    private static createHeaderElement({ header, brand, question }: ShareCardData): ReactElement
    {
        const brandElement = this.createBrandElement(brand);
        const questionElement = this.createTextElement(question);
        const headerElement = this.createElementWithStyles(header.styles, brandElement, questionElement);

        return headerElement;
    }

    private static createOutcomesElement({ outcomes, favourite, topOutcomes }: ShareCardData): ReactElement
    {
        const favouriteElement = this.createTextElement(favourite);
        const topOutcomesElement = this.createTextElement(topOutcomes);
        const outcomesElement = this.createElementWithStyles(outcomes.styles, favouriteElement, topOutcomesElement);

        return outcomesElement;
    }

    private static getShareCardData(
        question: string,
        favouriteDescription: string,
        topOutcomesDescription: string,
        resolutionDateDescription: string,
        logoDataUri: string): ShareCardData
    {
        const shareCardData: ShareCardData = {
            card: { styles: SHARE_CARD_STYLES.CARD },
            header: { styles: SHARE_CARD_STYLES.HEADER },
            brand: {
                styles: SHARE_CARD_STYLES.BRAND,
                logoDataUri,
                title: { styles: SHARE_CARD_STYLES.BRAND_TITLE, content: this.BRAND_TITLE },
            },
            question: { styles: SHARE_CARD_STYLES.QUESTION, content: question },
            outcomes: { styles: SHARE_CARD_STYLES.OUTCOMES },
            favourite: { styles: SHARE_CARD_STYLES.FAVOURITE, content: favouriteDescription },
            topOutcomes: { styles: SHARE_CARD_STYLES.TOP_OUTCOMES, content: topOutcomesDescription },
            resolutionDate: { styles: SHARE_CARD_STYLES.RESOLUTION_DATE, content: resolutionDateDescription },
        };

        return shareCardData;
    }

    private static getShareCardElement(shareCardData: ShareCardData): ReactElement
    {
        const headerElement = this.createHeaderElement(shareCardData);
        const outcomesElement = this.createOutcomesElement(shareCardData);
        const resolutionDateElement = this.createTextElement(shareCardData.resolutionDate);

        const shareCardElement = this.createElementWithStyles(
            shareCardData.card.styles, headerElement, outcomesElement, resolutionDateElement);

        return shareCardElement;
    }

    private static getTopOutcomesDescription(topOutcomes: OutcomeWithPercentage[]) 
    {
        const topOutcomeList = topOutcomes.map((outcome) => this.getFavouriteDescription(outcome));
        const topOutcomeDescriptionWithSeparator = topOutcomeList.join(this.OUTCOME_SEPARATOR);

        return topOutcomeDescriptionWithSeparator;
    }


    private static getResolutionDate(resolutionDate: string) {

        return `${this.RESOLUTION_DATE_LABEL} ${resolutionDate}`;
    }

    private static createShareCardElement(
        { question, favourite, topOutcomes, resolutionDate }: ShareCardContent,
        logoDataUri: string): ReactElement
    {
        const favouriteDescription = this.getFavouriteDescription(favourite);
        const topOutcomesDescription = this.getTopOutcomesDescription(topOutcomes);
        const resolutionDateDescription = this.getResolutionDate(resolutionDate);

        const shareCardData = this.getShareCardData(question, favouriteDescription, topOutcomesDescription, resolutionDateDescription, logoDataUri);
        const shareCardElement = this.getShareCardElement(shareCardData);

        return shareCardElement;
    }

    public static getMarketEvent(marketId: string): Promise<PolymarketEventResponse>
    {
        const marketHttp = new PolymarketHttp();
        const marketEvent = marketHttp.getEventById(marketId);
       
        return marketEvent;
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

    private static getCacheHeader() 
    {
        const cacheSeconds = this.IMAGE_CACHE_SECONDS;
        const publicCacheDirective = `public`;
        const cacheHeader = `${publicCacheDirective}, max-age=${cacheSeconds}`;

        return cacheHeader;
    }

    private static async showShareImage(shareCardContent: ShareCardContent): Promise<ImageResponse>
    {
        const cacheHeader = this.getCacheHeader();
        const logoDataUri = await this.loadLogoDataUri();

        const shareCardElement = this.createShareCardElement(shareCardContent, logoDataUri);
        const shareImage = new ImageResponse(shareCardElement, {
            ...this.IMAGE_SIZE,
            headers: { 'Cache-Control': cacheHeader },
        });

        return shareImage;
    }

    public static async generateShareImage(marketId: string): Promise<ImageResponse>
    {
        const event = await this.getMarketEvent(marketId);
        const createImageContent = this.buildShareCardContent(event);
        const generateImage = this.showShareImage(createImageContent);

        return generateImage;
    }
}

export const getMarketEvent = (marketId: string): Promise<PolymarketEventResponse> =>
    ShareImageGenerator.getMarketEvent(marketId);

export const buildShareCardData = (event: PolymarketEventResponse): ShareCardContent =>
    ShareImageGenerator.buildShareCardContent(event);
