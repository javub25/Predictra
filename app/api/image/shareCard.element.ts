import { createElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import type { OutcomeWithPercentage, ShareCardContent } from './shareCard.content';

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

const SHARE_CARD_LOGO_SIZE = 44;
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

export class ShareCardElementBuilder
{
    private static readonly OUTCOME_SEPARATOR = ' · ';
    private static readonly RESOLUTION_DATE_LABEL = 'Resolves';
    private static readonly BRAND_TITLE = 'Predictra';

    private static getOutcomeDescription({ name, percentage }: OutcomeWithPercentage): string
    {
        const nameOutcome = name;
        const percentageOutcome = percentage;
        const outcome = `${nameOutcome} ${percentageOutcome}`;

        return outcome;
    }

    private static createLogoElement(logoDataUri: string): ReactElement
    {
        const logoSize = SHARE_CARD_LOGO_SIZE;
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
        const topOutcomeList = topOutcomes.map((outcome) => this.getOutcomeDescription(outcome));
        const topOutcomeDescriptionWithSeparator = topOutcomeList.join(this.OUTCOME_SEPARATOR);

        return topOutcomeDescriptionWithSeparator;
    }


    private static getResolutionDate(resolutionDate: string) {

        return `${this.RESOLUTION_DATE_LABEL} ${resolutionDate}`;
    }

    public static createShareCardElement({ question, favourite, topOutcomes, resolutionDate }: ShareCardContent, logoDataUri: string): ReactElement
    {
        const favouriteDescription = this.getOutcomeDescription(favourite);
        const topOutcomesDescription = this.getTopOutcomesDescription(topOutcomes);
        const resolutionDateDescription = this.getResolutionDate(resolutionDate);

        const shareCardData = this.getShareCardData(question, favouriteDescription, topOutcomesDescription, resolutionDateDescription, logoDataUri);
        const shareCardElement = this.getShareCardElement(shareCardData);

        return shareCardElement;
    }
}