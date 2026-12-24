import { describe, expect, it } from 'vitest';
import { getReplyLanguage } from '@/features/Prediction/lib/language.detector';
import { REPLY_LANGUAGES_BY_ISO_CODE } from '@/features/Prediction/data/languages.data';

const { 
    es: SPANISH, pt: PORTUGUESE, it: ITALIAN, en: ENGLISH,
    de: GERMAN, fr: FRENCH, nl: DUTCH, pl: POLISH, tr: TURKISH,
    ja: JAPANESE, ko: KOREAN, zh: CHINESE, el: GREEK, hi: HINDI
} = REPLY_LANGUAGES_BY_ISO_CODE;

describe('Reply language detected by Lingua', () => 
{
    describe('Detects all supported languages', () => {
        const LANGUAGE_QUESTIONS = [
            { question: '¿Quién ganará el Balón de Oro?', expectedLanguage: SPANISH },
            { question: 'Quem vai ganhar a Bola de Ouro?', expectedLanguage: PORTUGUESE },
            { question: "Chi vincerà il Pallone d'Oro?", expectedLanguage: ITALIAN },
            { question: 'Who will win the Super Bowl?', expectedLanguage: ENGLISH },
            { question: '누가 골든 볼을 따낼 것인가?', expectedLanguage: KOREAN },
            { question: 'Wer wird den Goldenen Ball gewinnen?', expectedLanguage: GERMAN },
            { question: 'Comment gagnera la Balle d\'Or?', expectedLanguage: FRENCH },
            { question: 'Wie wint de Gouden Bal?', expectedLanguage: DUTCH },
            { question: 'Kto wygra Złotą Piłkę?', expectedLanguage: POLISH },
            { question: 'Altın Topu kim kazanacak?', expectedLanguage: TURKISH },
            { question: '誰がゴールデンボールを獲得するでしょうか？', expectedLanguage: JAPANESE },
            { question: '谁将赢得金球奖？', expectedLanguage: CHINESE },
            { question: 'Ποιος θα κερδίσει τη Χρυσή Μπάλα;', expectedLanguage: GREEK },
            { question: 'गोल्डन बॉल कौन जीतेगा?', expectedLanguage: HINDI },
        ];

        it.each(LANGUAGE_QUESTIONS)(
            'replies in $expectedLanguage.languageName to "$question"',
            ({ question, expectedLanguage }) => {
                expect(getReplyLanguage(question).sectionHeadings).toEqual(expectedLanguage.sectionHeadings);
            },
        );
    });

    describe('Tells Spanish from Portuguese when the question names a Brazilian player', () => {
        const QUESTIONS_WITH_PLAYER_NAMES = [
            { question: 'Raphinha será el máximo goleador de la liga esta temporada?', expectedLanguage: SPANISH },
            { question: 'Vinicius vai ser o artilheiro do campeonato?', expectedLanguage: PORTUGUESE },
        ];

        it.each(QUESTIONS_WITH_PLAYER_NAMES)(
            'replies in $expectedLanguage.languageName to "$question"',
            ({ question, expectedLanguage }) => {
                expect(getReplyLanguage(question).sectionHeadings).toEqual(expectedLanguage.sectionHeadings);
            },
        );
    });

    describe('Uses English for unsupported languages', () =>
    {
        const ArabicQuestion = 'من سيفوز بالكرة الذهبية؟';
        const RussianQuestion = 'Кто выиграет Золотой мяч?';

        const UNSUPPORTED_LANGUAGE_QUESTIONS = [
            RussianQuestion,
            ArabicQuestion,
        ];

        it.each(UNSUPPORTED_LANGUAGE_QUESTIONS)('it returns English answer for "%s"', (question) => 
        {
            const replyLanguageQuestion = getReplyLanguage(question).sectionHeadings;
            const expectedEnglishHeading = ENGLISH.sectionHeadings;

            expect(replyLanguageQuestion).toEqual(expectedEnglishHeading);
        });
    });
});
