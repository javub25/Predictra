import { describe, expect, it } from 'vitest';

import 
{
    matchLeagueWinnerMarket,
    matchTournamentWinnerMarket,
} from '@/features/Prediction/models/sports/sports.rules';
    

describe('Rejects markets when is not winning the competition', () => {
    const REAL_MADRID_IN_UNKNOWN_LEAGUE = 'Will Real Madrid win the Atlantis League?';

    it(REAL_MADRID_IN_UNKNOWN_LEAGUE, () => {
        expect(matchLeagueWinnerMarket(REAL_MADRID_IN_UNKNOWN_LEAGUE)).toBeUndefined();
    });

    const CHAMPION_HOME_COUNTRY = 'Will the 2027 UEFA Champions League winner come from Spain?';

    it(CHAMPION_HOME_COUNTRY, () => {
        expect(matchTournamentWinnerMarket(CHAMPION_HOME_COUNTRY)).toBeUndefined();
    });

    const PLAYER_AWARD = 'Will João Gomes win the English Premier League Player of the Season award?';

    it(PLAYER_AWARD, () => {
        expect(matchLeagueWinnerMarket(PLAYER_AWARD)).toBeUndefined();
    });
});

describe('Football Prediction', () => 
{
    describe("Tournament Winner", () => 
    {
        describe("Premier League Prediction", () => 
        {
            const ARSENAL_IN_PREMIER_LEAGUE = 'Will Arsenal win the Premier League?';

            it("it should identify the Premier League", () => {
                expect(matchLeagueWinnerMarket(ARSENAL_IN_PREMIER_LEAGUE)?.competition).toBe('premier-league');
            });
        })


        describe("FIFA World Cup Prediction", () => 
        {
            const SPAIN_IN_WORLD_CUP = 'Will Spain win the FIFA World Cup?';

            it("it should identify the FIFA World Cup", () => {
                expect(matchTournamentWinnerMarket(SPAIN_IN_WORLD_CUP)?.tournament).toBe('fifa-world-cup');
            });
        });
    });
});

describe('Tennis Prediction', () => 
{
    const ALCARAZ_IN_WIMBLEDON = 'Will Carlos Alcaraz win Wimbledon?';

    it('should identify Wimbledon', () => {
        expect(matchTournamentWinnerMarket(ALCARAZ_IN_WIMBLEDON)?.tournament).toBe('wimbledon');
    });
});

describe('NBA Prediction', () => 
{
    const LAKERS_IN_NBA = 'Will the Lakers win the NBA championship?';

    it('should identify the NBA', () => {
        expect(matchLeagueWinnerMarket(LAKERS_IN_NBA)?.competition).toBe('nba');
    });
});

describe('Motorsport Prediction', () => 
{
    const VERSTAPPEN_IN_FORMULA_ONE = 'Will Max Verstappen win the F1 Drivers Championship?';
    const MARQUEZ_IN_SPRINT = 'Will Marc Marquez win the MotoGP sprint race?';

    it('should identify the Formula 1 Drivers Championship', () => {
        expect(matchLeagueWinnerMarket(VERSTAPPEN_IN_FORMULA_ONE)?.competition).toBe('formula-1-drivers');
    });

    it('rejects a single race', () => {
        expect(matchLeagueWinnerMarket(MARQUEZ_IN_SPRINT)).toBeUndefined();
    });
});
