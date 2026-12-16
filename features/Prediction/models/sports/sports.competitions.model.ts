export type TennisTournamentModel =
  | 'australian-open'
  | 'roland-garros'
  | 'wimbledon'
  | 'us-open';

export type FootballTournamentModel =
  | 'fifa-world-cup'
  | 'uefa-champions-league'
  | 'uefa-europa-league'
  | 'fifa-womens-world-cup'
  | 'copa-america';

export type FootballLeagueModel =
  | 'premier-league'
  | 'la-liga'
  | 'bundesliga'
  | 'serie-a'
  | 'ligue-1';

export type BasketballLeagueModel =
  | 'nba'
  | 'acb';

export type FormulaOneChampionshipModel =
  | 'formula-1-drivers'
  | 'formula-1-constructors';

export type MotoGPChampionshipModel =
  | 'motogp-world-championship';

export type MotorsportModel = FormulaOneChampionshipModel | MotoGPChampionshipModel;

export type LeagueCompetitionModel =
  | FootballLeagueModel
  | BasketballLeagueModel
  | MotorsportModel;
