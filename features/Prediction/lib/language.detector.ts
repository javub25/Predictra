import { LanguageDetector } from '@prospectbase/lingua';

import {
    type ReplyLanguage,
    DEFAULT_REPLY_LANGUAGE,
    REPLY_LANGUAGES_BY_ISO_CODE,
    SUPPORTED_LANGUAGE_CODES,
    isSupportedLanguageCode,
} from '@/features/Prediction/data/languages.data';

const MINIMUM_CONFIDENCE_GAP_BETWEEN_TOP_LANGUAGES = 0.1;

type IBERIAN_LANGUAGES_TYPE =
{
    spanish:
    {
        code: string;
        onlyMarkers: RegExp
    },
    portuguese:
    {
        code: string;
        onlyMarkers: RegExp
    },
}

const IBERIAN_LANGUAGES: IBERIAN_LANGUAGES_TYPE = {
    spanish: {
        code: 'es',
        onlyMarkers: /(?<!\p{L})(?:el|los|las|del|al|quién|cuál)(?!\p{L})|[ñ¿¡]/giu,
    },
    portuguese: {
        code: 'pt',
        onlyMarkers: /(?<!\p{L})(?:os|do|da|dos|das|na|em|um|uma|quem|você|não)(?!\p{L})|[çãõ]/giu,
    },
} as const;

let sharedLanguageDetector: LanguageDetector | undefined;

function getLanguageDetector(): LanguageDetector {
    sharedLanguageDetector ??= new LanguageDetector(SUPPORTED_LANGUAGE_CODES, {
        minimumRelativeDistance: MINIMUM_CONFIDENCE_GAP_BETWEEN_TOP_LANGUAGES,
    });
    return sharedLanguageDetector;
}

class SpanishOrPortugueseDetector {
    static detectLanguage(question: string, linguaLanguageCode: string | null): string | null 
    {
        const isQuestionNotSpanishOrPortuguese = !this.isSpanishOrPortugueseDetected(question);

        if (isQuestionNotSpanishOrPortuguese)
            return linguaLanguageCode;

        const detectSpanishOrPortuguese = this.getLanguageWithMoreWords(question) ?? linguaLanguageCode;

        return detectSpanishOrPortuguese;
    }

    private static getIberianLanguages()
    {
        const { spanish, portuguese } = IBERIAN_LANGUAGES;

        return {
            spanish, 
            portuguese
        }
    }

    private static hasIberianLanguagesCode(question: string)
    {
        const { spanish, portuguese } = this.getIberianLanguages();
        const topLanguageCodes = this.getTopTwoLanguageCodes(question);
        const hasSpanishCode = topLanguageCodes.has(spanish.code);
        const hasPortugueseCode = topLanguageCodes.has(portuguese.code);

        return {
            hasSpanishCode,
            hasPortugueseCode
        }
    }

    
    private static isSpanishOrPortugueseDetected(question: string): boolean {

        const {hasSpanishCode, hasPortugueseCode} = this.hasIberianLanguagesCode(question);

        const spanishAndPortugueseDetected = hasSpanishCode && hasPortugueseCode;        
    
        return spanishAndPortugueseDetected;
    }

    private static getTopTwoLanguageCandidates(question: string)
    {
        const TOP_TWO_LANGUAGES = 2;
        const FIRST_LANGUAGE_INDEX = 0;

        const languageDetector = getLanguageDetector();
        const languageCandidates = languageDetector.confidenceValues(question);

        const topLanguageCandidates = languageCandidates.slice(
            FIRST_LANGUAGE_INDEX, TOP_TWO_LANGUAGES
        );

        return {topLanguageCandidates};
    }

    private static getTopLanguages(question: string)
    {
        const {topLanguageCandidates} = this.getTopTwoLanguageCandidates(question);
        const topLanguages = topLanguageCandidates.map(({ language }) => language);

        return {topLanguages}
    
    }

    private static getTopTwoLanguageCodes(question: string): Set<string> {
        const {topLanguages} = this.getTopLanguages(question);
        const topLanguageCodes = new Set<string>(topLanguages);

        return topLanguageCodes;
    }

    private static countWords(question: string, languageSpecificMarker: RegExp): number {
        const NO_WORDS = 0;

        const matchingWords = question.match(languageSpecificMarker);
        const wordCount = matchingWords?.length ?? NO_WORDS;

        return wordCount;
    }

    private static countSpanishAndPortugueseWords(question: string): { spanishWords: number; portugueseWords: number } {
        const { spanish, portuguese } = this.getIberianLanguages();
        const spanishWords = this.countWords(
            question, spanish.onlyMarkers
        );
        const portugueseWords = this.countWords(
            question, portuguese.onlyMarkers
        );

        return { spanishWords, portugueseWords };
    }

    private static canSpanishMoreWordsThanPortuguese(spanishWords: number, portugueseWords: number)
    {
        return spanishWords > portugueseWords;
    }

    private static getLanguageWithMoreWords(question: string): string | null {
        const { spanish, portuguese } = this.getIberianLanguages();
        const { spanishWords, portugueseWords } = this.countSpanishAndPortugueseWords(question);

        if (spanishWords === portugueseWords)
            return null;

        const spanishHasMoreWords = this.canSpanishMoreWordsThanPortuguese(spanishWords, portugueseWords);

        const languageWithMoreWords = spanishHasMoreWords ? 
            spanish.code : 
            portuguese.code;

        return languageWithMoreWords;
    }
}

export function getReplyLanguage(latestQuestion: string): ReplyLanguage 
{
    const { language: linguaLanguageCode } = getLanguageDetector().detect(latestQuestion);

    const detectedLanguageCode = SpanishOrPortugueseDetector.detectLanguage(latestQuestion, linguaLanguageCode);

    const isNotSupportedLanguageCode = !isSupportedLanguageCode(detectedLanguageCode);

    if (isNotSupportedLanguageCode) {
        return DEFAULT_REPLY_LANGUAGE;
    }
        
    return REPLY_LANGUAGES_BY_ISO_CODE[detectedLanguageCode];
}
