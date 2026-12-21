import type { 
    PoliticalCountryModel, 
    PoliticsProbability, 
    LegislativeChamberModel, 
    NominatingPartyModel,
    ContestedOfficeModel
} from './politics.model';
import type { CountryElectionCategory, CountryElectionType, TitleMatchPattern, CountryRule } from './politics.types';

export const POLITICS_CONFIG = {
    patterns: {
        electionWinner:
            /\b(win|wins|winner|elected|become|becomes|next|control|controls|most seats|nominee|nomination|gana|ganara|proxim[oa])\b/,

        partialOrProceduralResult:
            /\b(first round|1st round|second round|2nd round|ballot|second most|third most|2nd place|3rd place|turnout|margin|popular vote|of vote|of the vote|annulled|endorse|endorsement|delegates|announces?|odds leader|held by|called by|out as|by elections?|how many|exactly|combo|sweep|balance of power|first pick|woman|age of|years old)\b/,

        regionalResult:
            /\b((?:regional|provincial|municipal)(?:es)?\b|legislative assembly\b|more votes than\b|most seats in (?!the\b)\w[\w ]*? in the \d{4}\b|wins? (?!the\b|most\b|\d)\w[\w ]*? in the \d{4}\b|(?!(?:us|the|\d{4})\b)\w+ senate (?:race|election))/,

        presidentialElection:
            /\b(presidential (election|race|winner)|presidency|elecciones presidenciales)\b/,

        unitedStatesElection:
            /\b((us|u s|usa|united states|american) elections?|elecciones (en|de|de los) (estados unidos|eeuu|ee uu))\b/,

        otherUnitedStatesElection:
            /\b(midterms?|senate|(?<!white )house|congress|congressional|governor|gubernatorial|mayor|mayoral|senado|camara|congreso|gobernador|alcalde)\b/,

        nationalPresident:
            /\b(president of|president[ea] de|proxim[oa] president[ea]|next (\w+ )?president|elected president|become president)\b/,

        otherPresident:
            /\b(vice president|senate|chamber|commission|council|bank|club|federation|senado|congreso|comision|consejo|banco|federacion)\b/,

        parliamentaryElection:
            /\b((parliamentary|general|legislative|federal|snap) elections?|elecciones (generales|parlamentarias|legislativas|federales)|most seats)\b/,

        headOfGovernment:
            /\b(prime minister|primera? ministr[oa]|chancellor|president of spain|president[ea] de espana|president[ea] del gobierno)\b/,

        partyNominee: /\b(nominee|nomination|primary)\b/,

        partyName: /\b(party|democrats?|democratic|republicans?|gop)\b/,

        genericElection: /\b(elections?|elecciones|candidate|candidat[oa])\b/,

        headOfGovernmentCandidate: /\bcandidat/,

        electionYear: /\b20\d{2}\b/,

        competitor: /^will (?:the )?(.+?) (?:win|be|become|control)\b/,

        openQuestion: /^(who|which|what|quien|que|cual)\b/,

        partySuffix: / party$/,

        wordsWithoutSearchValue:
            /\b(who|which|what|party|candidate|will|would|the|a|an|be|is|are|to|of|in|win|wins|winner|next|most likely)\b/g,
    },

    search: {
        topics: {
            'presidential-election': 'presidential election',
            'parliamentary-election': 'election winner',
            'head-of-government': 'next prime minister',
        } satisfies Record<
            Exclude<PoliticsProbability['type'], 'party-nominee' | 'party-control'>,
            string
        >,
    },

    countries: {
        presidential: [
            'united-states',
            'france',
            'brazil',
            'argentina',
            'colombia',
            'chile',
            'peru',
            'mexico',
            'south-korea',
            'turkey',
            'nigeria',
        ] as PoliticalCountryModel[],

        electionTypes: {
            presidential: 'presidential-election',
            headGovernment: 'head-of-government',
            parliamentary: 'parliamentary-election',
        } satisfies Record<CountryElectionCategory, CountryElectionType>,

        defaultElectionCategory: 'parliamentary' satisfies CountryElectionCategory,

        rules: [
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
        ] satisfies CountryRule[],
    },

    chambers: {
        rules: [
            { name: 'house', titlePattern: /\b(?<!white )house\b/ },
            { name: 'senate', titlePattern: /\bsenate\b/ },
        ] satisfies TitleMatchPattern<LegislativeChamberModel>[],
    },

    parties: {
        nominatingRules: [
            { name: 'democratic', titlePattern: /\b(democrats?|democratic)\b/ },
            { name: 'republican', titlePattern: /\b(republicans?|gop)\b/ },
        ] satisfies TitleMatchPattern<NominatingPartyModel>[],
    },

    offices: {
        contestedRulesByPriority: [
            { name: 'vice-president', titlePattern: /\b(vice president|vice presidential|vp)\b/ },
            { name: 'senator', titlePattern: /\b(senate|senator)\b/ },
            { name: 'governor', titlePattern: /\b(governor|gubernatorial)\b/ },
            { name: 'president', titlePattern: /\b(president|presidential|presidency)\b/ },
        ] satisfies TitleMatchPattern<ContestedOfficeModel>[],
    },
} as const;
