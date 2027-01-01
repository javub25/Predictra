import type {
    CountryElectionType,
    PoliticalCountryModel, 
    LegislativeChamberModel, 
    NominatingPartyModel,
    ContestedOfficeModel
} from './politics.model';

export type TitleMatchPattern<Name> = {
    name: Name;
    titlePattern: RegExp;
};

type CountryElectionCategory =
    | 'presidential'
    | 'headGovernment'
    | 'parliamentary';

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
            { name: 'united-states', titlePattern: /\b(us|u s|usa|united states|estados unidos|eeuu|ee uu|american|democrats|republicans|gop|(democratic|republican) (presidential|vice presidential|nominee|nomination))\b/ },
            { name: 'united-kingdom', titlePattern: /\b(uk|u k|united kingdom|reino unido|britain|british)\b/ },
            { name: 'france', titlePattern: /\b(france|francia|french)\b/ },
            { name: 'germany', titlePattern: /\b(germany|alemania|german)\b/ },
            { name: 'spain', titlePattern: /\b(spain|espana|spanish)\b/ },
            { name: 'italy', titlePattern: /\b(italy|italia|italian)\b/ },
            { name: 'portugal', titlePattern: /\b(portugal|portuguese)\b/ },
            { name: 'netherlands', titlePattern: /\b(netherlands|paises bajos|dutch)\b/ },
            { name: 'poland', titlePattern: /\b(poland|polonia|polish)\b/ },
            { name: 'hungary', titlePattern: /\b(hungary|hungria|hungarian)\b/ },
            { name: 'greece', titlePattern: /\b(greece|grecia|greek)\b/ },
            { name: 'sweden', titlePattern: /\b(sweden|suecia|swedish)\b/ },
            { name: 'finland', titlePattern: /\b(finland|finlandia|finnish)\b/ },
            { name: 'estonia', titlePattern: /\b(estonia|estonian)\b/ },
            { name: 'serbia', titlePattern: /\b(serbia|serbian)\b/ },
            { name: 'turkey', titlePattern: /\b(turkey|turquia|turkiye|turkish)\b/ },
            { name: 'israel', titlePattern: /\b(israel|israeli)\b/ },
            { name: 'canada', titlePattern: /\b(canada|canadian)\b/ },
            { name: 'mexico', titlePattern: /(?<!\bnew )\b(mexico|mexican)\b/ },
            { name: 'brazil', titlePattern: /\b(brazil|brasil|brazilian)\b/ },
            { name: 'argentina', titlePattern: /\b(argentina|argentine|argentinian)\b/ },
            { name: 'colombia', titlePattern: /\b(colombia|colombian)\b/ },
            { name: 'chile', titlePattern: /\b(chile|chilean)\b/ },
            { name: 'peru', titlePattern: /\b(peru|peruvian)\b/ },
            { name: 'japan', titlePattern: /\b(japan|japon|japanese)\b/ },
            { name: 'south-korea', titlePattern: /\b(south korean?|corea del sur)\b/ },
            { name: 'india', titlePattern: /\b(india|indian)\b/ },
            { name: 'australia', titlePattern: /\b(australia|australian)\b/ },
            { name: 'new-zealand', titlePattern: /\b(new zealand|nueva zelanda)\b/ },
            { name: 'nigeria', titlePattern: /\b(nigeria|nigerian)\b/ },
        ] satisfies TitleMatchPattern<PoliticalCountryModel>[],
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
