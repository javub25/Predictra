import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type { CountryElectionType, PoliticalCountryModel, PoliticsProbability } from '@/features/Prediction/models/politics/politics.model';

const POLITICS_SEARCH = {
    wordsWithoutSearchValue:
        /\b(who|which|what|party|candidate|will|would|the|a|an|be|is|are|to|of|in|win|wins|winner|next|most likely)\b/g,

    topics: {
        'presidential-election': 'presidential election',
        'parliamentary-election': 'election winner',
        'head-of-government': 'next prime minister',
    } satisfies Record<CountryElectionType, string>,

    countryNamesDifferentFromId: {
        'united-states': 'US',
        'united-kingdom': 'UK',
        france: 'French',
    } as Partial<Record<PoliticalCountryModel, string>>,
} as const;

type SearchTextContext = {
    question: string;
    politicsProbability: PoliticsProbability;
    countryName: string | undefined;
};

type SearchTextSpecification = (context: SearchTextContext) => boolean;

export class PolymarketPoliticsSearch
{
    private static replaceSearchValueBySingleSpace(question: string): string {
        return question.replace(POLITICS_SEARCH.wordsWithoutSearchValue, ' ');
    }

    private static separateKeywordsBySingleSpace(question: string): string {
        return question.replace(/ +/g, ' ');
    }

    private static removeSpacesAroundKeywords(question: string): string {
        return question.trim();
    }

    private static removeWordsWithoutSearchValue(question: string): string {
        const questionToKeywordsSteps: Array<(question: string) => string> = [
            normalizeText,
            this.replaceSearchValueBySingleSpace,
            this.separateKeywordsBySingleSpace,
            this.removeSpacesAroundKeywords,
        ];

        return questionToKeywordsSteps.reduce((searchKeywords, applyStep) => applyStep(searchKeywords), question);
    }

    private static capitalizeFirstLetter(word: string): string {
        return word.charAt(0).toUpperCase() + word.slice(1);
    }

    private static createNameFromCountryId(country: PoliticalCountryModel): string
    {
        const countryWords = country.split('-');
        const capitalizedWords = countryWords.map((word) => this.capitalizeFirstLetter(word));
        const countryName = capitalizedWords.join(' ');

        return countryName;
    }

    private static getCountryName(country: PoliticalCountryModel): string
    {
        const nameDifferentFromId = POLITICS_SEARCH.countryNamesDifferentFromId[country];
        const countryName = nameDifferentFromId ?? this.createNameFromCountryId(country);

        return countryName;
    }

    private static findCountryName({ country }: PoliticsProbability): string | undefined {
        const countryName = country && this.getCountryName(country);

        return countryName;
    }

    private static shouldUseQuestionBasedSearch(context: SearchTextContext): boolean
    {
        const questionBasedSearchSpecifications: SearchTextSpecification[] = [
            ({ politicsProbability }) => politicsProbability.type === 'party-nominee',
            ({ politicsProbability }) => politicsProbability.type === 'party-control',
            ({ countryName }) => countryName === undefined,
        ];

        const isQuestionUsedBasedSearch = questionBasedSearchSpecifications.some((isSatisfiedBy) => isSatisfiedBy(context));

        return isQuestionUsedBasedSearch;
    }

    private static createQuestionSearchText({ question }: SearchTextContext): string {
        return this.removeWordsWithoutSearchValue(question);
    }

    private static createCountrySearchText({ politicsProbability, countryName }: SearchTextContext): string {
        const searchTopic = POLITICS_SEARCH.topics[politicsProbability.type as CountryElectionType];

        return `${countryName} ${searchTopic}`;
    }

    private static createPoliticsSearchText(textContext: SearchTextContext): string
    {
        const createSearchText = this.shouldUseQuestionBasedSearch(textContext)
            ? this.createQuestionSearchText
            : this.createCountrySearchText;

        return createSearchText.call(this, textContext);
    }

    private static getPoliticsSearchTextContext(question: string, politicsProbability: PoliticsProbability): SearchTextContext
    {
        const textContext: SearchTextContext = {
            question,
            politicsProbability,
            countryName: this.findCountryName(politicsProbability),
        };

        return textContext;
    }

    public static getPoliticsSearchText(question: string, politicsProbability: PoliticsProbability): string
    {
        const textContext = this.getPoliticsSearchTextContext(question, politicsProbability);
        const politicsSearchText = this.createPoliticsSearchText(textContext);

        return politicsSearchText;
    }
}
