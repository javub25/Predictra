import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import {
    POLYMARKET_COMPETITION_SEARCHES,
    type EventWithMarket,
    type PolymarketCompetitionSearch,
} from '../polymarket.models';
import { PolymarketMarketRanking, type CompetitorNameMatcher } from './market.ranking';

interface PlayerStatistic {
    searchTopic: string;
    questionPattern: RegExp;
    marketPattern: RegExp;
}

interface StatisticCompetition {
    title: string;
    normalizedTitle: string;
}

interface PlayerStatisticQuestion {
    statistic: PlayerStatistic;
    competition: StatisticCompetition;
}

export class PolymarketPlayerStatisticMatcher
{
    private static readonly WORD_SEPARATOR = ' ';
    private static readonly MINIMUM_PLAYER_NAME_WORD_LENGTH = 3;
    private static readonly PLAYER_NAME_POSITION = 1;
    private static readonly PLAYER_NAME_IN_MARKET_QUESTION = /^will (.+?) (?:\(|be |record )/i;
    private static readonly NATIONALITY_MARKET = /\bnationality\b/;

    private static readonly PLAYER_STATISTICS: PlayerStatistic[] = [
        {
            searchTopic: 'top goalscorer',
            questionPattern: /\b(top ?scorer|top goal ?scorer|goleador|pichichi|capocannoniere)\b/,
            marketPattern: /\btop (goal ?)?scorer\b/,
        },
        {
            searchTopic: 'most assists',
            questionPattern: /\b(assists?|asistencias|asistente)\b/,
            marketPattern: /\bmost assists\b/,
        },
    ];

    private static readonly COMPETITIONS: StatisticCompetition[] = PolymarketPlayerStatisticMatcher.createCompetitions();

    private static createCompetitions(): StatisticCompetition[]
    {
        const competitionValues = Object.values(POLYMARKET_COMPETITION_SEARCHES);

        const createCompetition = ({ title }: PolymarketCompetitionSearch): StatisticCompetition =>
        {   
            return { title, normalizedTitle: normalizeText(title)};
        };

        const competitionList = competitionValues.map(createCompetition);

        return competitionList;
    }

    private static containsPhrase(normalizedSentence: string, normalizedPhrase: string): boolean {
        const separator = this.WORD_SEPARATOR;
        const delimitedSentence = `${separator}${normalizedSentence}${separator}`;
        const delimitedPhrase = `${separator}${normalizedPhrase}${separator}`;
        const isPhraseContained = delimitedSentence.includes(delimitedPhrase);

        return isPhraseContained;
    }

    private static findPlayerStatisticQuestion(normalizedQuestion: string): PlayerStatisticQuestion | undefined {
        const statistic = this.PLAYER_STATISTICS.find(({ questionPattern }) => questionPattern.test(normalizedQuestion));

        if (!statistic)
            return undefined;

        const competition = this.COMPETITIONS.find(({ normalizedTitle }) => this.containsPhrase(normalizedQuestion, normalizedTitle));

        if (!competition)
            return undefined;

        const statisticQuestion: PlayerStatisticQuestion = { statistic, competition };

        return statisticQuestion;
    }

    public static findStatisticSearchText(question: string): string | undefined {
        const normalizedQuestion = normalizeText(question);
        const statisticQuestion = this.findPlayerStatisticQuestion(normalizedQuestion);

        if (!statisticQuestion)
            return undefined;

        const competitionTitle = statisticQuestion.competition.title;
        const statisticTopic = statisticQuestion.statistic.searchTopic;
        const searchText = `${competitionTitle} ${statisticTopic}`;

        return searchText;
    }

    private static isMarketAboutStatistic({ statistic, competition }: PlayerStatisticQuestion, { event, market }: EventWithMarket): boolean {
        const normalizedMarketDescription = normalizeText(`${event.title} ${market.question}`);

        const isAboutStatistic = statistic.marketPattern.test(normalizedMarketDescription);
        const isAboutCompetition = this.containsPhrase(normalizedMarketDescription, competition.normalizedTitle);
        const isNationalityMarket = this.NATIONALITY_MARKET.test(normalizedMarketDescription);
        const isMarketAboutStatistic = isAboutStatistic && isAboutCompetition && !isNationalityMarket;

        return isMarketAboutStatistic;
    }

    private static removeMarketsFromOtherStatistics(statisticQuestion: PlayerStatisticQuestion, eventMarkets: EventWithMarket[]): EventWithMarket[] {
        const statisticMarkets = eventMarkets.filter((eventMarket) => this.isMarketAboutStatistic(statisticQuestion, eventMarket));

        return statisticMarkets;
    }

    private static extractPlayerNameWords(marketQuestion: string): string[] {
        const playerNameMatch = marketQuestion.match(this.PLAYER_NAME_IN_MARKET_QUESTION);
        const playerName = playerNameMatch?.[this.PLAYER_NAME_POSITION];

        if (!playerName)
            return [];

        const playerNameWords = normalizeText(playerName).split(this.WORD_SEPARATOR);
        const significantPlayerNameWords = playerNameWords.filter(
            (playerNameWord) => playerNameWord.length >= this.MINIMUM_PLAYER_NAME_WORD_LENGTH,
        );

        return significantPlayerNameWords;
    }

    private static createPlayerNameMatcher(normalizedQuestion: string): CompetitorNameMatcher {
        const questionWords = new Set(normalizedQuestion.split(this.WORD_SEPARATOR));

        const isPlayerNamedInQuestion: CompetitorNameMatcher = (marketQuestion) => {
            const playerNameWords = this.extractPlayerNameWords(marketQuestion);
            const isAnyPlayerNameWordInQuestion = playerNameWords.some((playerNameWord) => questionWords.has(playerNameWord));

            return isAnyPlayerNameWordInQuestion;
        };

        return isPlayerNamedInQuestion;
    }

    public static selectStatisticMarkets(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] | undefined {
        const normalizedQuestion = normalizeText(question);
        const statisticQuestion = this.findPlayerStatisticQuestion(normalizedQuestion);

        if (!statisticQuestion)
            return undefined;

        const statisticMarkets = this.removeMarketsFromOtherStatistics(statisticQuestion, eventMarkets);
        const isPlayerNamedInQuestion = this.createPlayerNameMatcher(normalizedQuestion);
        const marketsWithPlayerFirst = PolymarketMarketRanking.sortNamedCompetitorFirst(question, statisticMarkets, isPlayerNamedInQuestion);

        return marketsWithPlayerFirst;
    }
}
