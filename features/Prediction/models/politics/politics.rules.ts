import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type {
    ContestedOfficeModel,
    ElectionScopeModel,
    HeadOfGovernmentModel,
    LegislativeChamberModel,
    NominatingPartyModel,
    ParliamentaryElectionModel,
    PartyControlModel,
    PartyNomineeModel,
    PoliticalCountryModel,
    PoliticsProbability,
    PresidentialElectionModel,
} from './politics.model';

import { POLITICS_CONFIG } from './politics.constants';

import type {
    TitleMatchPattern,
    CountryElectionType,
    CountryRule,
} from './politics.types';

type PoliticsMarketMatcher = (title: string) => PoliticsProbability | undefined;
type Specification<Candidate> = (candidate: Candidate) => boolean;
type TitleSpecification = Specification<string>;

type CountryElectionScope = ElectionScopeModel & {
    country: PoliticalCountryModel;
};

type PredictionPair = {
    question: PoliticsProbability;
    market: PoliticsProbability;
};

export class PoliticsTitleParser {
    static findMatchingName<Name>(normalizedTitle: string, rules: TitleMatchPattern<Name>[]): Name | undefined {
        const matchingRule = rules.find(({ titlePattern }) => titlePattern.test(normalizedTitle));
        const matchingPoliticName = matchingRule?.name;

        return matchingPoliticName;
    }

    static findElectionYear(normalizedTitle: string): number | undefined {
        const yearMatch = normalizedTitle.match(POLITICS_CONFIG.patterns.electionYear);
        const electionYear = yearMatch ? Number(yearMatch[0]) : undefined;

        return electionYear;
    }

    static findElectionScope(normalizedTitle: string): ElectionScopeModel {

        const POLITICS_COUNTRIES_RULES = POLITICS_CONFIG.countries.rules

        const electionScope: ElectionScopeModel = {
            country: this.findMatchingName(normalizedTitle, POLITICS_COUNTRIES_RULES),
            year: this.findElectionYear(normalizedTitle),
        };

        return electionScope;
    }

    static isElectionWinnerMarket(normalizedTitle: string): boolean {
        const electionWinnerSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.electionWinner.test(title),
            (title) => !POLITICS_CONFIG.patterns.partialOrProceduralResult.test(title),
            (title) => !POLITICS_CONFIG.patterns.regionalResult.test(title),
        ];

        const isElectionWinner = electionWinnerSpecification.every((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return isElectionWinner;
    }
}


export class PoliticsMarketClassifier 
{
    private static findContestedOffice(normalizedTitle: string): ContestedOfficeModel | undefined {
        const contestedOffice = PoliticsTitleParser.findMatchingName(
            normalizedTitle,
            POLITICS_CONFIG.offices.contestedRulesByPriority,
        );

        return contestedOffice;
    }

    private static findNominatingParty(normalizedTitle: string): NominatingPartyModel | undefined {
        const nominatingParty = PoliticsTitleParser.findMatchingName(
            normalizedTitle,
            POLITICS_CONFIG.parties.nominatingRules,
        );

        return nominatingParty;
    }

    private static hasPoliticalReference(normalizedTitle: string, contestedOffice: ContestedOfficeModel | undefined): boolean {
        const politicalReferenceSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.partyName.test(title),
            () => contestedOffice !== undefined,
        ];

        const hasReference = politicalReferenceSpecification.some((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return hasReference;
    }

    private static isValidPartyNomineeMarket(normalizedTitle: string, contestedOffice: ContestedOfficeModel | undefined): boolean {
        const partyNomineeSpecification: TitleSpecification[] = [
            (title) => this.hasPoliticalReference(title, contestedOffice),
            (title) => POLITICS_CONFIG.patterns.partyNominee.test(title),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
        ];

        const isValidPartyNominee = partyNomineeSpecification.every((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return isValidPartyNominee;
    }

    private static createPartyNomineeMarket(normalizedTitle: string, contestedOffice: ContestedOfficeModel | undefined): PartyNomineeModel {
        const partyNomineeMarket: PartyNomineeModel = {
            type: 'party-nominee',
            party: this.findNominatingParty(normalizedTitle),
            office: contestedOffice,
            ...PoliticsTitleParser.findElectionScope(normalizedTitle),
        };

        return partyNomineeMarket;
    }

    static matchPartyNomineeMarket(title: string): PartyNomineeModel | undefined {
        const normalizedTitle = normalizeText(title);
        const contestedOffice = this.findContestedOffice(normalizedTitle);
        const isNotValidPartyNominee = !this.isValidPartyNomineeMarket(normalizedTitle, contestedOffice);

        if (isNotValidPartyNominee)
            return undefined;

        const partyNomineeMarket = this.createPartyNomineeMarket(normalizedTitle, contestedOffice);

        return partyNomineeMarket;
    }

    private static isValidHeadOfGovernmentMarket(normalizedTitle: string): boolean {
        const headOfGovernmentSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.headOfGovernment.test(title),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
        ];

        const isValidHeadOfGovernment = headOfGovernmentSpecification.every((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return isValidHeadOfGovernment;
    }

    private static createHeadOfGovernmentMarket(normalizedTitle: string): HeadOfGovernmentModel {
        const headOfGovernmentMarket: HeadOfGovernmentModel = {
            type: 'head-of-government',
            ...PoliticsTitleParser.findElectionScope(normalizedTitle),
        };

        return headOfGovernmentMarket;
    }

    static matchHeadOfGovernmentMarket(title: string): HeadOfGovernmentModel | undefined {
        const normalizedTitle = normalizeText(title);
        const isNotValidHeadOfGovernment = !this.isValidHeadOfGovernmentMarket(normalizedTitle);

        if (isNotValidHeadOfGovernment)
            return undefined;

        const headOfGovernmentMarket = this.createHeadOfGovernmentMarket(normalizedTitle);

        return headOfGovernmentMarket;
    }

    private static isNationalPresidentialElection(title: string, country?: PoliticalCountryModel): boolean {
        const nationalPresidentialSpecification: TitleSpecification[] = [
            () => country !== undefined,
            (title) => POLITICS_CONFIG.patterns.nationalPresident.test(title),
            (title) => !POLITICS_CONFIG.patterns.otherPresident.test(title),
        ];

        const isNationalPresidential = nationalPresidentialSpecification.every((isSatisfiedBy) => isSatisfiedBy(title));

        return isNationalPresidential;
    }

    private static isUnitedStatesPresidentialElection(title: string): boolean {
        const unitedStatesPresidentialSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.unitedStatesElection.test(title),
            (title) => !POLITICS_CONFIG.patterns.otherUnitedStatesElection.test(title),
        ];

        const isUnitedStatesPresidential = unitedStatesPresidentialSpecification.every((isSatisfiedBy) => isSatisfiedBy(title));

        return isUnitedStatesPresidential;
    }

    private static isPresidentialElection(title: string, country?: PoliticalCountryModel): boolean {
        const presidentialElectionRules = [
            POLITICS_CONFIG.patterns.presidentialElection.test(title),
            this.isNationalPresidentialElection(title, country),
            this.isUnitedStatesPresidentialElection(title),
        ];

        const isPresidential = presidentialElectionRules.some(Boolean);

        return isPresidential;
    }

    private static isValidPresidentialElectionMarket(title: string, country?: PoliticalCountryModel): boolean {
        const presidentialMarketSpecification: TitleSpecification[] = [
            (title) => this.isPresidentialElection(title, country),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
        ];

        const isValidPresidentialMarket = presidentialMarketSpecification.every((isSatisfiedBy) => isSatisfiedBy(title));

        return isValidPresidentialMarket;
    }

    static matchPresidentialElectionMarket(title: string): PresidentialElectionModel | undefined {
        const normalizedTitle = normalizeText(title);
        const scope = PoliticsTitleParser.findElectionScope(normalizedTitle);

        const isNotValidPresidentialMarket = !this.isValidPresidentialElectionMarket(
            normalizedTitle,
            scope.country,
        );

        if (isNotValidPresidentialMarket)
            return undefined;

        const presidentialElectionMarket: PresidentialElectionModel = {
            type: 'presidential-election',
            ...scope,
        };

        return presidentialElectionMarket;
    }

    private static findLegislativeChamber(normalizedTitle: string): LegislativeChamberModel | undefined {
        const legislativeChamber = PoliticsTitleParser.findMatchingName(normalizedTitle, POLITICS_CONFIG.chambers.rules);

        return legislativeChamber;
    }

    private static isValidPartyControlMarket(normalizedTitle: string): boolean {
        const partyControlSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.partyName.test(title),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
        ];

        const isValidPartyControl = partyControlSpecification.every((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return isValidPartyControl;
    }

    private static createPartyControlMarket(normalizedTitle: string, legislativeChamber: LegislativeChamberModel): PartyControlModel {
        const partyControlMarket: PartyControlModel = {
            type: 'party-control',
            chamber: legislativeChamber,
            ...PoliticsTitleParser.findElectionScope(normalizedTitle),
        };

        return partyControlMarket;
    }

    static matchPartyControlMarket(title: string): PartyControlModel | undefined {
        const normalizedTitle = normalizeText(title);
        const legislativeChamber = this.findLegislativeChamber(normalizedTitle);

        if (legislativeChamber === undefined)
            return undefined;

        const isNotValidPartyControl = !this.isValidPartyControlMarket(normalizedTitle);

        if (isNotValidPartyControl)
            return undefined;

        const partyControlMarket = this.createPartyControlMarket(normalizedTitle, legislativeChamber);

        return partyControlMarket;
    }

    private static isValidParliamentaryElectionMarket(normalizedTitle: string): boolean {
        const parliamentaryElectionSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.parliamentaryElection.test(title),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
        ];

        const isValidParliamentaryElection = parliamentaryElectionSpecification.every((isSatisfiedBy) => isSatisfiedBy(normalizedTitle));

        return isValidParliamentaryElection;
    }

    private static createParliamentaryElectionMarket(normalizedTitle: string): ParliamentaryElectionModel 
    {
        const parliamentaryElectionMarket: ParliamentaryElectionModel = {
            type: 'parliamentary-election',
            ...PoliticsTitleParser.findElectionScope(normalizedTitle),
        };

        return parliamentaryElectionMarket;
    }

    static matchParliamentaryElectionMarket(title: string): ParliamentaryElectionModel | undefined {
        const normalizedTitle = normalizeText(title);
        const isNotValidParliamentaryElection = !this.isValidParliamentaryElectionMarket(normalizedTitle);

        if (isNotValidParliamentaryElection)
            return undefined;

        const parliamentaryElectionMarket = this.createParliamentaryElectionMarket(normalizedTitle);

        return parliamentaryElectionMarket;
    }

    private static getCountryElectionCriteria(title: string, country: PoliticalCountryModel) {
        const countryElectionCriteria = {
            presidential: POLITICS_CONFIG.countries.presidential.includes(country),
            headGovernment: POLITICS_CONFIG.patterns.headOfGovernmentCandidate.test(title),
        };

        return countryElectionCriteria;
    }

    private static findCountryElectionCategory(title: string, country: PoliticalCountryModel) {
        const criteria = PoliticsMarketClassifier.getCountryElectionCriteria(title, country);
        const categories = Object.keys(criteria) as (keyof typeof criteria)[];

        const matchingCategory = categories.find(category => criteria[category]);

        return matchingCategory;
    }

    private static getCountryElectionType(title: string, country: PoliticalCountryModel): CountryElectionType {
        const category = this.findCountryElectionCategory(title, country);

        const countryElectionType = POLITICS_CONFIG.countries.electionTypes[category ?? POLITICS_CONFIG.countries.defaultElectionCategory];

        return countryElectionType;
    }

    private static isValidCountryElection(title: string): boolean {
        const countryElectionSpecification: TitleSpecification[] = [
            (title) => POLITICS_CONFIG.patterns.genericElection.test(title),
            (title) => PoliticsTitleParser.isElectionWinnerMarket(title),
            (title) => !POLITICS_CONFIG.patterns.otherUnitedStatesElection.test(title),
        ];

        const isValidElection = countryElectionSpecification.every((isSatisfiedBy) => isSatisfiedBy(title));

        return isValidElection;
    }

    private static hasElectionCountry(electionScope: ElectionScopeModel): electionScope is CountryElectionScope {
        const hasCountry = electionScope.country !== undefined;

        return hasCountry;
    }

    private static createCountryElection(normalizedTitle: string, countryElectionScope: CountryElectionScope): PoliticsProbability {
        const countryElection: PoliticsProbability = {
            type: this.getCountryElectionType(normalizedTitle, countryElectionScope.country),
            ...countryElectionScope,
        };

        return countryElection;
    }

    static matchCountryElection(title: string): PoliticsProbability | undefined {
        const normalizedTitle = normalizeText(title);
        const electionScope = PoliticsTitleParser.findElectionScope(normalizedTitle);
        const isNotElectionCountry = !this.hasElectionCountry(electionScope);

        if (isNotElectionCountry)
            return undefined;

        const isNotValidCountryElection = !this.isValidCountryElection(normalizedTitle);

        if (isNotValidCountryElection)
            return undefined;

        const countryElection = this.createCountryElection(normalizedTitle, electionScope);

        return countryElection;
    }

    private static readonly MARKET_MATCHERS: readonly PoliticsMarketMatcher[] = [
        this.matchPartyNomineeMarket,
        this.matchHeadOfGovernmentMarket,
        this.matchPresidentialElectionMarket,
        this.matchPartyControlMarket,
        this.matchParliamentaryElectionMarket,
        this.matchCountryElection,
    ];

    static findPoliticsProbability(title: string): PoliticsProbability | undefined 
    {
        let politicsProbability: PoliticsProbability | undefined;
        const politicsMarketMatchers = this.MARKET_MATCHERS;

        for (const marketMatcher of politicsMarketMatchers) {
            politicsProbability = marketMatcher.call(this, title);

            if (politicsProbability !== undefined)
                break;
        }

        return politicsProbability;
    }
}

export class PoliticsPredictionComparator
{
    private static isUndefined<Value>(value: Value | undefined): boolean
    {
        const isUndefinedValue = value === undefined;

        return isUndefinedValue;
    }

    private static isEqual<Value>(expected: Value | undefined, actual: Value | undefined): boolean
    {
        const isEqualValue = expected === actual;

        return isEqualValue;
    }
    
    private static isOptionalMatch<Value>(expected: Value | undefined, actual: Value | undefined): boolean
    {
        const optionalMatchSpecification: Specification<Value | undefined>[] = [
            (expected) => this.isUndefined(expected),
            (expected) => this.isEqual(expected, actual),
        ];

        const isOptionalMatchValue = optionalMatchSpecification.some((isSatisfiedBy) => isSatisfiedBy(expected));

        return isOptionalMatchValue;
    }

    private static isSameYear(pair: PredictionPair): boolean
    {
        const sameYearSpecification: Specification<PredictionPair>[] = [
            ({ market }) => this.isUndefined(market.year),
            ({ question, market }) => this.isOptionalMatch(question.year, market.year),
        ];

        const isSameElectionYear = sameYearSpecification.some((isSatisfiedBy) => isSatisfiedBy(pair));

        return isSameElectionYear;
    }

    private static isSameChamber({ question, market }: PredictionPair): boolean
    {
        const isQuestionNotPartyControl = question.type!== 'party-control';
        const isMarketNotPartyControl = market.type !== 'party-control';

        if (isQuestionNotPartyControl || isMarketNotPartyControl)
            return true;

        const isSameChamberValue = this.isEqual(question.chamber, market.chamber);

        return isSameChamberValue;
    }

    private static isSameNomination({ question, market }: PredictionPair): boolean
    {
        const isQuestionNotPartyNominee = question.type !== 'party-nominee';
        const isMarketNotPartyNominee = market.type !== 'party-nominee'

        if (isQuestionNotPartyNominee || isMarketNotPartyNominee)
            return true;

        const sameNominationSpecification: Specification<PredictionPair>[] = [
            () => this.isOptionalMatch(question.party, market.party),
            () => this.isOptionalMatch(question.office, market.office),
        ];

        const isSameNominationValue = sameNominationSpecification.every((isSatisfiedBy) => isSatisfiedBy({ question, market }));

        return isSameNominationValue;
    }

    private static isSameContest(pair: PredictionPair): boolean
    {
        const sameContestSpecification: Specification<PredictionPair>[] = [
            ({ question, market }) => this.isEqual(question.type, market.type),
            (pair) => this.isSameChamber(pair),
            (pair) => this.isSameNomination(pair),
        ];

        const isSameContestType = sameContestSpecification.every((isSatisfiedBy) => isSatisfiedBy(pair));

        return isSameContestType;
    }

    static isSamePoliticsPrediction(question: PoliticsProbability, market: PoliticsProbability): boolean
    {
        const samePredictionSpecification: Specification<PredictionPair>[] = [
            (pair) => this.isSameContest(pair),
            ({ question, market }) => this.isOptionalMatch(question.country, market.country),
            (pair) => this.isSameYear(pair),
        ];

        const isSamePrediction = samePredictionSpecification.every((isSatisfiedBy) => isSatisfiedBy({ question, market }));

        return isSamePrediction;
    }
}


type SearchTextContext = {
    question: string;
    politicsProbability: PoliticsProbability;
    countryRule: CountryRule | undefined;
};

export class PoliticsSearchTextBuilder 
{
    private static replaceSearchValueBySingleSpace(question: string): string {
        return question.replace(POLITICS_CONFIG.patterns.wordsWithoutSearchValue, ' ');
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

    private static findCountryRule(politicsProbability: PoliticsProbability): CountryRule | undefined {
        const countryRule = POLITICS_CONFIG.countries.rules.find(
            ({ name }) => name === politicsProbability.country,
        );

        return countryRule;
    }

    private static shouldUseQuestionBasedSearch(context: SearchTextContext): boolean 
    {
        const questionBasedSearchSpecifications: Specification<SearchTextContext>[] = [
            ({ politicsProbability }) => politicsProbability.type === 'party-nominee',
            ({ politicsProbability }) => politicsProbability.type === 'party-control',
            ({ countryRule }) => countryRule === undefined,
        ];

        const isQuestionUsedBasedSearch = questionBasedSearchSpecifications.some((isSatisfiedBy) => isSatisfiedBy(context))

        return isQuestionUsedBasedSearch;
    }

    private static createQuestionSearchText({ question }: SearchTextContext): string {
        return PoliticsSearchTextBuilder.removeWordsWithoutSearchValue(question);
    }

    private static createCountrySearchText({ politicsProbability, countryRule }: SearchTextContext): string {
        const searchTopic = POLITICS_CONFIG.search.topics[
            politicsProbability.type as keyof typeof POLITICS_CONFIG.search.topics
        ];

        return `${countryRule?.searchName} ${searchTopic}`;
    }

    private static createPoliticsSearchText(textContext: SearchTextContext): string
    {
         const createSearchText = this.shouldUseQuestionBasedSearch(textContext)
            ? this.createQuestionSearchText
            : this.createCountrySearchText;

        return createSearchText.call(this, textContext);
    }

    private static getPoliticsSearchTextContext(question: string, politicsProbability: PoliticsProbability) 
    {
        const textContext: SearchTextContext = {
            question,
            politicsProbability,
            countryRule: this.findCountryRule(politicsProbability),
        };

        return textContext;
    }

    static getPoliticsSearchText(question: string, politicsProbability: PoliticsProbability): string 
    {
        const textContext = this.getPoliticsSearchTextContext(question, politicsProbability);
        
        const politicsSearchText = this.createPoliticsSearchText(textContext)

        return politicsSearchText;
    }
}

type CompetitorMention = {
    normalizedQuestion: string;
    questionWords: string[];
    competitorLastName: string | undefined;
};

export class PoliticsCompetitorDetector {
    private static readonly COMPETITOR_NAME_GROUP = 1;
    private static readonly LAST_NAME_POSITION = -1;
    private static readonly WORD_SEPARATOR = ' ';

    private static getCompetitorMatch(normalizedMarketQuestion: string): RegExpMatchArray | null
    {
        const competitorMatch = normalizedMarketQuestion.match(POLITICS_CONFIG.patterns.competitor);

        return competitorMatch;
    }

    private static getCompetitorName(normalizedMarketQuestion: string): string | undefined 
    {
        const competitorMatch = this.getCompetitorMatch(normalizedMarketQuestion);

        const competitorName = competitorMatch?.[this.COMPETITOR_NAME_GROUP];

        return competitorName;
    }

    private static removePartyInformation(competitorName: string): string {
        const competitorNameWithNoPartyInformation = competitorName.replace(
            POLITICS_CONFIG.patterns.partySuffix, '',
        );

        return competitorNameWithNoPartyInformation;
    }

    private static splitIntoWords(text: string): string[] {
        const words = text.split(this.WORD_SEPARATOR);

        return words;
    }

    private static extractLastName(fullName: string): string | undefined {
        const nameParts = this.splitIntoWords(fullName);

        const lastName = nameParts.at(this.LAST_NAME_POSITION);

        return lastName;
    }

    private static getCompetitorLastName(marketQuestion: string): string | undefined {
        const normalizedMarketQuestion = normalizeText(marketQuestion);

        const competitorName = this.getCompetitorName(normalizedMarketQuestion);

        if (!competitorName)
            return undefined;

        const competitorFullName = this.removePartyInformation(competitorName);

        const competitorLastName = this.extractLastName(competitorFullName);

        return competitorLastName;
    }

    private static createCompetitorMention(question: string, marketQuestion: string): CompetitorMention {
        const normalizedQuestion = normalizeText(question);

        const competitorMention: CompetitorMention = {
            normalizedQuestion,
            questionWords: this.splitIntoWords(normalizedQuestion),
            competitorLastName: this.getCompetitorLastName(marketQuestion),
        };

        return competitorMention;
    }

    private static isClosedQuestion({ normalizedQuestion }: CompetitorMention): boolean 
    {
        const openQuestion = POLITICS_CONFIG.patterns.openQuestion;
        const isNotOpenQuestion = !openQuestion.test(normalizedQuestion);

        return isNotOpenQuestion;
    }

    private static isCompetitorLastName(competitorLastName: string | undefined): competitorLastName is string
    {
        const hasCompetitorLastName = competitorLastName !== undefined;

        return hasCompetitorLastName;
    }

    private static isQuestionIncludesLastName(questionWords: string[], competitorLastName: string): boolean
    {
        const isLastNameIncluded = questionWords.includes(competitorLastName);

        return isLastNameIncluded;
    }

    private static isCompetitorLastNameInQuestion({ questionWords, competitorLastName }: CompetitorMention): boolean {
        const isLastNameInQuestion =
            this.isCompetitorLastName(competitorLastName) &&
            this.isQuestionIncludesLastName(questionWords, competitorLastName);

        return isLastNameInQuestion;
    }

    static isCompetitorNamedInQuestion(question: string, marketQuestion: string): boolean {
        const competitorMention = this.createCompetitorMention(question, marketQuestion);

        const competitorNamedSpecifications: Specification<CompetitorMention>[] = [
            (mention) => this.isClosedQuestion(mention),
            (mention) => this.isCompetitorLastNameInQuestion(mention),
        ];

        const isCompetitorNamed = competitorNamedSpecifications.every((isSatisfiedBy) => isSatisfiedBy(competitorMention));

        return isCompetitorNamed;
    }
}