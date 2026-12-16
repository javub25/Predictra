import type {
  BasketballLeagueModel,
  FootballLeagueModel,
  FootballTournamentModel,
  FormulaOneChampionshipModel,
  MotoGPChampionshipModel,
  TennisTournamentModel,
} from './sports.competitions.model';

export type TournamentWinnerModel =
  | {
      type: 'tournament-winner';
      sport: 'football';
      tournament: FootballTournamentModel;
    }
  | {
      type: 'tournament-winner';
      sport: 'tennis';
      tournament: TennisTournamentModel;
    };

export type LeagueWinnerModel =
  | {
      type: 'league-winner';
      sport: 'football';
      competition: FootballLeagueModel;
    }
  | {
      type: 'league-winner';
      sport: 'basketball';
      competition: BasketballLeagueModel;
    }
  | {
      type: 'league-winner';
      sport: 'formula-1';
      competition: FormulaOneChampionshipModel;
    }
  | {
      type: 'league-winner';
      sport: 'motogp';
      competition: MotoGPChampionshipModel;
    };

export type SportsProbability =
  | LeagueWinnerModel
  | TournamentWinnerModel;
