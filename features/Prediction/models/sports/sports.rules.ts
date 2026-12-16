import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type { LeagueWinnerModel, TournamentWinnerModel } from './sports.model';

type CompetitionRule<CompetitionWinner> = {
    titlePattern: RegExp;
    winner: CompetitionWinner;
};

const OVERALL_WINNER = /\b(win|wins|winner|champion|championship)\b/;
const PARTIAL_OR_INDIVIDUAL_PRIZE =
    /\b(vs|versus|match|game|race|grand prix|sprint|group|conference|division|mvp|scorer|boot|golf|nba cup|come from|player of|award)\b/;

const LEAGUE_WINNER_RULES: CompetitionRule<LeagueWinnerModel>[] = [
    {
        titlePattern: /(?<!\b(?:indian|russian|scottish|egyptian) )\bpremier league\b/,
        winner: { type: 'league-winner', sport: 'football', competition: 'premier-league' },
    },
    {
        titlePattern: /\b(la liga|laliga)\b(?! 2\b)/,
        winner: { type: 'league-winner', sport: 'football', competition: 'la-liga' },
    },
    {
        titlePattern: /(?<!\b(?:2|austrian) )\bbundesliga\b(?! 2\b)/,
        winner: { type: 'league-winner', sport: 'football', competition: 'bundesliga' },
    },
    {
        titlePattern: /(?<!\b(?:brazil|brazilian|brasileirao|ecuador) )\bserie a\b/,
        winner: { type: 'league-winner', sport: 'football', competition: 'serie-a' },
    },
    {
        titlePattern: /\bligue 1\b/,
        winner: { type: 'league-winner', sport: 'football', competition: 'ligue-1' },
    },
    {
        titlePattern: /\bnba\b/,
        winner: { type: 'league-winner', sport: 'basketball', competition: 'nba' },
    },
    {
        titlePattern: /\b(acb|liga endesa)\b/,
        winner: { type: 'league-winner', sport: 'basketball', competition: 'acb' },
    },
    {
        titlePattern: /\b(f1|formula 1|formula one)\b.*\bdrivers?\b/,
        winner: { type: 'league-winner', sport: 'formula-1', competition: 'formula-1-drivers' },
    },
    {
        titlePattern: /\b(f1|formula 1|formula one)\b.*\bconstructors?\b/,
        winner: { type: 'league-winner', sport: 'formula-1', competition: 'formula-1-constructors' },
    },
    {
        titlePattern: /\bmotogp\b/,
        winner: { type: 'league-winner', sport: 'motogp', competition: 'motogp-world-championship' },
    },
];

const TOURNAMENT_WINNER_RULES: CompetitionRule<TournamentWinnerModel>[] = [
    {
        titlePattern: /\b(women s|womens) world cup\b/,
        winner: { type: 'tournament-winner', sport: 'football', tournament: 'fifa-womens-world-cup' },
    },
    {
        titlePattern: /\bfifa world cup\b/,
        winner: { type: 'tournament-winner', sport: 'football', tournament: 'fifa-world-cup' },
    },
    {
        titlePattern: /(?<!\b(?:women s|womens|afc|caf|concacaf) )\bchampions league\b/,
        winner: { type: 'tournament-winner', sport: 'football', tournament: 'uefa-champions-league' },
    },
    {
        titlePattern: /\beuropa league\b/,
        winner: { type: 'tournament-winner', sport: 'football', tournament: 'uefa-europa-league' },
    },
    {
        titlePattern: /\bcopa america\b/,
        winner: { type: 'tournament-winner', sport: 'football', tournament: 'copa-america' },
    },
    {
        titlePattern: /\baustralian open\b/,
        winner: { type: 'tournament-winner', sport: 'tennis', tournament: 'australian-open' },
    },
    {
        titlePattern: /\b(roland garros|french open)\b/,
        winner: { type: 'tournament-winner', sport: 'tennis', tournament: 'roland-garros' },
    },
    {
        titlePattern: /(?<!\bafc )\bwimbledon\b/,
        winner: { type: 'tournament-winner', sport: 'tennis', tournament: 'wimbledon' },
    },
    {
        titlePattern: /\b(us|u s) open\b/,
        winner: { type: 'tournament-winner', sport: 'tennis', tournament: 'us-open' },
    },
];

const isCompetitionWinnerMarket = (normalizedTitle: string): boolean =>
    OVERALL_WINNER.test(normalizedTitle) && !PARTIAL_OR_INDIVIDUAL_PRIZE.test(normalizedTitle);

const findCompetitionWinner = <CompetitionWinner>(
    marketTitle: string,
    competitionRules: CompetitionRule<CompetitionWinner>[],
): CompetitionWinner | undefined => {
    const normalizedTitle = normalizeText(marketTitle);

    if (!isCompetitionWinnerMarket(normalizedTitle))
        return undefined;

    const matchingRule = competitionRules.find(({ titlePattern }) => titlePattern.test(normalizedTitle));

    return matchingRule?.winner;
};

export const matchLeagueWinnerMarket = (marketTitle: string): LeagueWinnerModel | undefined =>
    findCompetitionWinner(marketTitle, LEAGUE_WINNER_RULES);

export const matchTournamentWinnerMarket = (marketTitle: string): TournamentWinnerModel | undefined =>
    findCompetitionWinner(marketTitle, TOURNAMENT_WINNER_RULES);
