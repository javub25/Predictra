import { normalizeText } from '@/features/Prediction/lib/prediction.utils';
import type { EventWithMarket } from '../polymarket.models';
import { PolymarketMarketRanking } from './market.ranking';

class PolymarketBallonDorWomen
{
    private static readonly WOMENS_AWARD_WORDS = [
        'women', 'female', 'femenin', 'mujeres', 'femminil', 'donne', 'féminin', 'femmes',
        'mulheres', 'frauen', 'vrouwen', 'kobiet', 'kadın', 'γυναικ', '女', '여자', '여성', 'महिला',
    ].map(normalizeText);

    public static isMentionedIn(text: string): boolean {
        const normalizedText = normalizeText(text);

        return this.WOMENS_AWARD_WORDS.some((womensWord) => normalizedText.includes(womensWord));
    }

    public static isAwardMarket({ event, market }: EventWithMarket): boolean 
    {
        const eventTitle = event.title;
        const marketQuestion = market.question;


        return this.isMentionedIn(`${eventTitle} ${marketQuestion}`);
    }
}

class PolymarketBallonDorMen
{
    public static isAwardMarket(eventMarket: EventWithMarket): boolean 
    {
        const isNotBallonDorWomen = !PolymarketBallonDorWomen.isAwardMarket(eventMarket);

        return isNotBallonDorWomen;
    }
}

type BallonDorAward = typeof PolymarketBallonDorWomen | typeof PolymarketBallonDorMen;

export class PolymarketBallonDorMatcher
{
    private static readonly SEARCH_TEXT = "Ballon d'Or winner";
    private static readonly NO_MATCHING_WORD_INDEX = -1;
    private static readonly MINIMUM_POSITION_FOR_PREVIOUS_NAME_CHECK = 2;

    private static readonly AWARD_NAMES = [
        "Ballon d'Or", 'Balón de Oro', "Pallone d'Oro", 'Χρυσή Μπάλα',
        'Goldener Ball', 'Goldenen Ball', 'Bola de Ouro', 'Gouden Bal',
        'Złota Piłka', 'Złotą Piłkę', 'Złotej Piłki', 'Altın Top',
        '金球奖', 'バロンドール', '발롱도르', "बैलन डी'ओर",
    ].map(normalizeText);

    private static readonly PLAYER_IN_MARKET = /^will (.+?) win\b/;
    private static readonly WORD_SEPARATOR = /[\s'’]+/;
    private static readonly STARTS_WITH_CAPITAL_LETTER = /^\p{Lu}/u;

    private static isAboutBallonDor(text: string): boolean {
        const normalizedText = normalizeText(text);

        return this.AWARD_NAMES.some((awardName) => normalizedText.includes(awardName));
    }

    public static findAwardSearchText(question: string): string | undefined {
        return this.isAboutBallonDor(question) ? this.SEARCH_TEXT : undefined;
    }

    private static isBallonDorMarket({ event, market }: EventWithMarket): boolean {
        return this.isAboutBallonDor(`${event.title} ${market.question}`);
    }

    private static isPlayerNamedInQuestion(question: string,{ market }: EventWithMarket): boolean {
        const playerName = this.extractPlayerName(market.question);

        if (!playerName)
            return false;

        const playerLastNamePosition = this.findPlayerLastNamePosition(
            question,
            playerName.playerLastName,
        );

        if (playerLastNamePosition === this.NO_MATCHING_WORD_INDEX)
            return false;

        return this.isPreviousWordPartOfPlayerName(
            question,
            playerLastNamePosition,
            playerName.playerNameWords,
        );
    }

    private static findPlayerLastNamePosition(question: string, playerLastName: string): number 
    {
        const playerLastNamePosition = question.split(this.WORD_SEPARATOR).findIndex(
            (word) => normalizeText(word) === playerLastName);

        return playerLastNamePosition;
    }

   private static isPreviousWordPartOfPlayerName(question: string, playerLastNamePosition: number, playerNameWords: string[]): boolean 
   {
        const PREVIOUS_WORD_POSITION = 1;

        const questionWords = question.split(this.WORD_SEPARATOR);
        const previousWord = questionWords[playerLastNamePosition - PREVIOUS_WORD_POSITION];

        const hasPreviousWord = playerLastNamePosition >= this.MINIMUM_POSITION_FOR_PREVIOUS_NAME_CHECK;

        if(!hasPreviousWord)
        {
            return true;
        }

        const previousWordStartsWithCapitalLetter = this.STARTS_WITH_CAPITAL_LETTER.test(previousWord);

        if (!previousWordStartsWithCapitalLetter) {
            return true;
        }

        return this.isWordInPlayerName(previousWord, playerNameWords);
    }

    private static isWordInPlayerName(word: string, playerNameWords: string[]): boolean {
        return playerNameWords.includes(normalizeText(word));
    }

    private static createPlayerName(playerName: string): { playerNameWords: string[]; playerLastName: string } 
    {
         const PLAYER_NAME_SEPARATOR = ' ';
        const LAST_NAME_INDEX = -1;

        const playerNameWords = playerName.split(PLAYER_NAME_SEPARATOR);

        return {
            playerNameWords,
            playerLastName: playerNameWords.at(LAST_NAME_INDEX)!,
        };
    }

    
    private static extractPlayerName(marketQuestion: string): {playerNameWords: string[]; playerLastName: string} | null 
    {
        const normalizedMarketQuestion = normalizeText(marketQuestion);

        const extractedPlayerName = normalizedMarketQuestion.match(this.PLAYER_IN_MARKET)?.[1];

        if (!extractedPlayerName) {
            return null;
        }

        return this.createPlayerName(extractedPlayerName);
    }

    private static isQuestionMentionsAnyPlayer(question: string, awardMarkets: EventWithMarket[]): boolean {
        return awardMarkets.some((awardMarket) => this.isPlayerNamedInQuestion(question, awardMarket));
    }

    private static filterMarketsByAward(award: BallonDorAward, ballonDorMarkets: EventWithMarket[]): EventWithMarket[] {
        return ballonDorMarkets.filter((ballonDorMarket) => award.isAwardMarket(ballonDorMarket));
    }


    private static getMarketsByGender(ballonDorMarkets: EventWithMarket[])
    {
        const marketsByGender = {
            women: this.filterMarketsByAward(PolymarketBallonDorWomen, ballonDorMarkets),
            men: this.filterMarketsByAward(PolymarketBallonDorMen, ballonDorMarkets),
        };

        return marketsByGender;
    }
    
    private static isQuestionAboutWomenBallonDor(question: string)
    {
        const isWomenMentioned = PolymarketBallonDorWomen.isMentionedIn(question);

        return isWomenMentioned;
    }

    
    private static selectBallonDorMarketsByGender(question: string, ballonDorMarkets: EventWithMarket[]): EventWithMarket[] 
    {
        const marketsByGender = this.getMarketsByGender(ballonDorMarkets);     
        const isWomenAwardMentioned = this.isQuestionAboutWomenBallonDor(question);
        const isQuestionNotMentionAnyMenPlayer = !this.isQuestionMentionsAnyPlayer(question, marketsByGender.men);
        const isQuestionMentionsAnyWomenPlayer = this.isQuestionMentionsAnyPlayer(question, marketsByGender.women);

        if (isWomenAwardMentioned)
            return marketsByGender.women;


        if(isQuestionMentionsAnyWomenPlayer && isQuestionNotMentionAnyMenPlayer)
        {
            return marketsByGender.women;
        }

        return marketsByGender.men;
    }

    private static filterBallonDorMarkets(eventMarkets: EventWithMarket[]): EventWithMarket[] {
        return eventMarkets.filter((eventMarket) => this.isBallonDorMarket(eventMarket));
    }

    public static selectBallonDorMarketsForQuestion(question: string, eventMarkets: EventWithMarket[]): EventWithMarket[] | undefined
    {
        const isNotQuestionAboutBallonDor = !this.isQuestionAboutBallonDor(question);

        if(isNotQuestionAboutBallonDor)
        {
            return undefined;
        }
        
        const ballonDorMarkets = this.filterBallonDorMarkets(eventMarkets);

        const marketsByGender = this.selectBallonDorMarketsByGender(question, ballonDorMarkets);

        const marketsRankedByCompetitor = PolymarketMarketRanking.sortNamedCompetitorFirst(question, marketsByGender);

        return marketsRankedByCompetitor;
    }

    private static isQuestionAboutBallonDor(question: string)
    {
        return this.isAboutBallonDor(question);
    }
}
