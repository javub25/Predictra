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

type NamedPattern<Name> = {
    name: Name;
    titlePattern: RegExp;
};

type CountryRule = NamedPattern<PoliticalCountryModel> & {
    searchName: string;
};

const ELECTION_WINNER =
    /\b(win|wins|winner|elected|become|becomes|next|control|controls|most seats|nominee|nomination|gana|ganara|proxim[oa])\b/;
const PARTIAL_OR_PROCEDURAL_RESULT =
    /\b(first round|1st round|second round|2nd round|ballot|second most|third most|2nd place|3rd place|turnout|margin|popular vote|of vote|of the vote|annulled|endorse|endorsement|delegates|announces?|odds leader|held by|called by|out as|by elections?|how many|exactly|combo|sweep|balance of power|first pick|woman|age of|years old)\b/;
const REGIONAL_RESULT =
    /\b(most seats in (?!the\b)\w[\w ]*? in the \d{4}\b|wins? (?!the\b|most\b|\d)\w[\w ]*? in the \d{4}\b|(?!(?:us|the|\d{4})\b)\w+ senate (?:race|election))/;

const PRESIDENTIAL_ELECTION = /\b(presidential (election|race)|presidency|elecciones presidenciales)\b/;
const UNITED_STATES_ELECTION = /\b((us|u s|usa|united states|american) elections?|elecciones (en|de|de los) (estados unidos|eeuu|ee uu))\b/;
const OTHER_UNITED_STATES_ELECTION = /\b(midterms?|senate|(?<!white )house|congress|congressional|governor|gubernatorial|mayor|mayoral|senado|camara|congreso|gobernador|alcalde)\b/;
const NATIONAL_PRESIDENT = /\b(president of|president[ea] de|proxim[oa] president[ea]|next (\w+ )?president|elected president|become president)\b/;
const OTHER_PRESIDENT = /\b(vice president|senate|chamber|commission|council|bank|club|federation|senado|congreso|comision|consejo|banco|federacion)\b/;
const PARLIAMENTARY_ELECTION = /\b((parliamentary|general|legislative|federal|snap) elections?|elecciones (generales|parlamentarias|legislativas|federales)|most seats)\b/;
const HEAD_OF_GOVERNMENT = /\b(prime minister|primera? ministr[oa]|chancellor|president of spain|president[ea] de espana|president[ea] del gobierno)\b/;
const PARTY_NOMINEE = /\b(nominee|nomination|primary)\b/;
const PARTY_NAME = /\b(party|democrats?|democratic|republicans?|gop)\b/;
const ELECTION_YEAR = /\b20\d{2}\b/;
const COMPETITOR = /^will (?:the )?(.+?) (?:win|be|become|control)\b/;
const OPEN_QUESTION = /^(who|which|what|quien|que|cual)\b/;
const PARTY_SUFFIX = / party$/;
const WORDS_WITHOUT_SEARCH_VALUE =
    /\b(who|which|what|party|candidate|will|would|the|a|an|be|is|are|to|of|in|win|wins|winner|next|most likely)\b/g;

const COUNTRY_RULES: CountryRule[] = [
    { name: 'united-states', searchName: 'US', titlePattern: /\b(us|u s|usa|united states|estados unidos|eeuu|ee uu|american|democrats|republicans|gop|(democratic|republican) (presidential|vice presidential|nominee|nomination))\b/ },
    { name: 'united-kingdom', searchName: 'UK', titlePattern: /\b(uk|u k|united kingdom|reino unido|britain|british)\b/ },
    { name: 'france', searchName: 'French', titlePattern: /\b(france|francia|french)\b/ },
    { name: 'germany', searchName: 'Germany', titlePattern: /\b(germany|alemania|german)\b/ },
    { name: 'spain', searchName: 'Spain', titlePattern: /\b(spain|espana|spanish)\b/ },
    { name: 'italy', searchName: 'Italy', titlePattern: /\b(italy|italia|italian)\b/ },
    { name: 'portugal', searchName: 'Portugal', titlePattern: /\b(portugal|portuguese)\b/ },
    { name: 'netherlands', searchName: 'Netherlands', titlePattern: /\b(netherlands|paises bajos|dutch)\b/ },
    { name: 'poland', searchName: 'Poland', titlePattern: /\b(poland|polonia|polish)\b/ },
    { name: 'hungary', searchName: 'Hungary', titlePattern: /\b(hungary|hungria|hungarian)\b/ },
    { name: 'greece', searchName: 'Greece', titlePattern: /\b(greece|grecia|greek)\b/ },
    { name: 'sweden', searchName: 'Sweden', titlePattern: /\b(sweden|suecia|swedish)\b/ },
    { name: 'finland', searchName: 'Finland', titlePattern: /\b(finland|finlandia|finnish)\b/ },
    { name: 'estonia', searchName: 'Estonia', titlePattern: /\b(estonia|estonian)\b/ },
    { name: 'serbia', searchName: 'Serbia', titlePattern: /\b(serbia|serbian)\b/ },
    { name: 'turkey', searchName: 'Turkey', titlePattern: /\b(turkey|turquia|turkiye|turkish)\b/ },
    { name: 'israel', searchName: 'Israel', titlePattern: /\b(israel|israeli)\b/ },
    { name: 'canada', searchName: 'Canada', titlePattern: /\b(canada|canadian)\b/ },
    { name: 'mexico', searchName: 'Mexico', titlePattern: /(?<!\bnew )\b(mexico|mexican)\b/ },
    { name: 'brazil', searchName: 'Brazil', titlePattern: /\b(brazil|brasil|brazilian)\b/ },
    { name: 'argentina', searchName: 'Argentina', titlePattern: /\b(argentina|argentine|argentinian)\b/ },
    { name: 'colombia', searchName: 'Colombia', titlePattern: /\b(colombia|colombian)\b/ },
    { name: 'chile', searchName: 'Chile', titlePattern: /\b(chile|chilean)\b/ },
    { name: 'peru', searchName: 'Peru', titlePattern: /\b(peru|peruvian)\b/ },
    { name: 'japan', searchName: 'Japan', titlePattern: /\b(japan|japon|japanese)\b/ },
    { name: 'south-korea', searchName: 'South Korea', titlePattern: /\b(south korean?|corea del sur)\b/ },
    { name: 'india', searchName: 'India', titlePattern: /\b(india|indian)\b/ },
    { name: 'australia', searchName: 'Australia', titlePattern: /\b(australia|australian)\b/ },
    { name: 'new-zealand', searchName: 'New Zealand', titlePattern: /\b(new zealand|nueva zelanda)\b/ },
    { name: 'nigeria', searchName: 'Nigeria', titlePattern: /\b(nigeria|nigerian)\b/ },
];

const CHAMBER_RULES: NamedPattern<LegislativeChamberModel>[] = [
    { name: 'house', titlePattern: /\b(?<!white )house\b/ },
    { name: 'senate', titlePattern: /\bsenate\b/ },
];

const NOMINATING_PARTY_RULES: NamedPattern<NominatingPartyModel>[] = [
    { name: 'democratic', titlePattern: /\b(democrats?|democratic)\b/ },
    { name: 'republican', titlePattern: /\b(republicans?|gop)\b/ },
];

const CONTESTED_OFFICE_RULES_BY_PRIORITY: NamedPattern<ContestedOfficeModel>[] = [
    { name: 'vice-president', titlePattern: /\b(vice president|vice presidential|vp)\b/ },
    { name: 'senator', titlePattern: /\b(senate|senator)\b/ },
    { name: 'governor', titlePattern: /\b(governor|gubernatorial)\b/ },
    { name: 'president', titlePattern: /\b(president|presidential|presidency)\b/ },
];

const SEARCH_TOPICS: Record<Exclude<PoliticsProbability['type'], 'party-nominee' | 'party-control'>, string> = {
    'presidential-election': 'presidential election',
    'parliamentary-election': 'election winner',
    'head-of-government': 'next prime minister',
};

const findMatchingName = <Name>(normalizedTitle: string, rules: NamedPattern<Name>[]): Name | undefined =>
    rules.find(({ titlePattern }) => titlePattern.test(normalizedTitle))?.name;

const findElectionYear = (normalizedTitle: string): number | undefined => {
    const yearMatch = normalizedTitle.match(ELECTION_YEAR);

    return yearMatch ? Number(yearMatch[0]) : undefined;
};

const findElectionScope = (normalizedTitle: string): ElectionScopeModel => ({
    country: findMatchingName(normalizedTitle, COUNTRY_RULES),
    year: findElectionYear(normalizedTitle),
});

const isElectionWinnerMarket = (normalizedTitle: string): boolean =>
    ELECTION_WINNER.test(normalizedTitle)
    && !PARTIAL_OR_PROCEDURAL_RESULT.test(normalizedTitle)
    && !REGIONAL_RESULT.test(normalizedTitle);

export const matchPartyNomineeMarket = (title: string): PartyNomineeModel | undefined => {
    const normalizedTitle = normalizeText(title);
    const office = findMatchingName(normalizedTitle, CONTESTED_OFFICE_RULES_BY_PRIORITY);
    const isPolitical = PARTY_NAME.test(normalizedTitle) || office !== undefined;

    if (!isPolitical || !PARTY_NOMINEE.test(normalizedTitle) || !isElectionWinnerMarket(normalizedTitle))
        return undefined;

    const party = findMatchingName(normalizedTitle, NOMINATING_PARTY_RULES);

    return { type: 'party-nominee', party, office, ...findElectionScope(normalizedTitle) };
};

export const matchHeadOfGovernmentMarket = (title: string): HeadOfGovernmentModel | undefined => {
    const normalizedTitle = normalizeText(title);

    if (!HEAD_OF_GOVERNMENT.test(normalizedTitle) || !isElectionWinnerMarket(normalizedTitle))
        return undefined;

    return { type: 'head-of-government', ...findElectionScope(normalizedTitle) };
};

export const matchPresidentialElectionMarket = (title: string): PresidentialElectionModel | undefined => {
    
    const normalizedTitle = normalizeText(title);
    const scope = findElectionScope(normalizedTitle);

    const isNationalPresident =
        scope.country !== undefined
        && NATIONAL_PRESIDENT.test(normalizedTitle)
        && !OTHER_PRESIDENT.test(normalizedTitle);

    const isUnitedStatesPresidential = UNITED_STATES_ELECTION.test(normalizedTitle)
        && !OTHER_UNITED_STATES_ELECTION.test(normalizedTitle);

    const isPresidentialElection =
        PRESIDENTIAL_ELECTION.test(normalizedTitle)
        || isNationalPresident
        || isUnitedStatesPresidential;

    if (!isPresidentialElection || !isElectionWinnerMarket(normalizedTitle)) {
        return undefined;
    }

    return {
        type: 'presidential-election',
        ...scope,
    };
};

export const matchPartyControlMarket = (title: string): PartyControlModel | undefined => {
    const normalizedTitle = normalizeText(title);
    const chamber = findMatchingName(normalizedTitle, CHAMBER_RULES);

    if (!chamber || !PARTY_NAME.test(normalizedTitle) || !isElectionWinnerMarket(normalizedTitle))
        return undefined;

    return { type: 'party-control', chamber, ...findElectionScope(normalizedTitle) };
};

export const matchParliamentaryElectionMarket = (title: string): ParliamentaryElectionModel | undefined => {
    const normalizedTitle = normalizeText(title);

    if (!PARLIAMENTARY_ELECTION.test(normalizedTitle) || !isElectionWinnerMarket(normalizedTitle))
        return undefined;

    return { type: 'parliamentary-election', ...findElectionScope(normalizedTitle) };
};

const POLITICS_MARKET_MATCHERS = [
    matchPartyNomineeMarket,
    matchHeadOfGovernmentMarket,
    matchPresidentialElectionMarket,
    matchPartyControlMarket,
    matchParliamentaryElectionMarket,
];

export const findPoliticsProbability = (title: string): PoliticsProbability | undefined => {
    for (const matcher of POLITICS_MARKET_MATCHERS) {
        const result = matcher(title);

        if (result !== undefined) {
            return result;
        }
    }

    return undefined;
};

const removeWordsWithoutSearchValue = (question: string): string =>
    normalizeText(question)
        .replace(WORDS_WITHOUT_SEARCH_VALUE, ' ')
        .replace(/ +/g, ' ')
        .trim();

const isUndefinedOrEqual = <Value>(expected: Value | undefined, actual: Value | undefined): boolean =>
    expected === undefined || expected === actual;

const isSameYear = (questionYear?: number, marketYear?: number): boolean =>
    marketYear === undefined || isUndefinedOrEqual(questionYear, marketYear);

const isSameContest = (question: PoliticsProbability, market: PoliticsProbability): boolean => {
    if (question.type === 'party-control' && market.type === 'party-control')
        return question.chamber === market.chamber;

    if (question.type === 'party-nominee' && market.type === 'party-nominee')
        return isUndefinedOrEqual(question.party, market.party) && isUndefinedOrEqual(question.office, market.office);

    return question.type === market.type;
};

export const isSamePoliticsPrediction = (question: PoliticsProbability, market: PoliticsProbability): boolean =>
    isSameContest(question, market)
    && isUndefinedOrEqual(question.country, market.country)
    && isSameYear(question.year, market.year);

export const getPoliticsSearchText = (question: string, politicsProbability: PoliticsProbability): string => {
    const countryRule = COUNTRY_RULES.find(({ name }) => name === politicsProbability.country);

    if (politicsProbability.type === 'party-nominee' || politicsProbability.type === 'party-control' || !countryRule)
        return removeWordsWithoutSearchValue(question);

    return `${countryRule.searchName} ${SEARCH_TOPICS[politicsProbability.type]}`;
};

const findCompetitorLastName = (marketQuestion: string): string | undefined => {
    const competitor = normalizeText(marketQuestion).match(COMPETITOR)?.[1];

    return competitor?.replace(PARTY_SUFFIX, '').split(' ').at(-1);
};

export const isCompetitorNamedInQuestion = (question: string, marketQuestion: string): boolean => {
    const normalizedQuestion = normalizeText(question);
    const competitorLastName = findCompetitorLastName(marketQuestion);

    if (OPEN_QUESTION.test(normalizedQuestion) || !competitorLastName)
        return false;

    return normalizedQuestion.split(' ').includes(competitorLastName);
};
