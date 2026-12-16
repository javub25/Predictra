export type AnswerSectionHeadings = {
    directAnswer: string;
    marketData: string;
};

export type ReplyLanguage = {
    languageName: string;
    sectionHeadings: AnswerSectionHeadings;
};

export const REPLY_LANGUAGES_BY_ISO_CODE = {
    en: {
        languageName: 'English',
        sectionHeadings: { directAnswer: 'Direct Answer', marketData: 'Market Data' },
    },
    es: {
        languageName: 'Spanish',
        sectionHeadings: { directAnswer: 'Respuesta directa', marketData: 'Datos del mercado' },
    },
    it: {
        languageName: 'Italian',
        sectionHeadings: { directAnswer: 'Risposta diretta', marketData: 'Dati di mercato' },
    },
    el: {
        languageName: 'Greek',
        sectionHeadings: { directAnswer: 'Άμεση απάντηση', marketData: 'Δεδομένα αγοράς' },
    },
    de: {
        languageName: 'German',
        sectionHeadings: { directAnswer: 'Direkte Antwort', marketData: 'Marktdaten' },
    },
    fr: {
        languageName: 'French',
        sectionHeadings: { directAnswer: 'Réponse directe', marketData: 'Données du marché' },
    },
    pt: {
        languageName: 'Portuguese',
        sectionHeadings: { directAnswer: 'Resposta direta', marketData: 'Dados de mercado' },
    },
    nl: {
        languageName: 'Dutch',
        sectionHeadings: { directAnswer: 'Direct antwoord', marketData: 'Marktgegevens' },
    },
    pl: {
        languageName: 'Polish',
        sectionHeadings: { directAnswer: 'Bezpośrednia odpowiedź', marketData: 'Dane rynkowe' },
    },
    tr: {
        languageName: 'Turkish',
        sectionHeadings: { directAnswer: 'Doğrudan yanıt', marketData: 'Piyasa verileri' },
    },
    zh: {
        languageName: 'Chinese',
        sectionHeadings: { directAnswer: '直接回答', marketData: '市场数据' },
    },
    ja: {
        languageName: 'Japanese',
        sectionHeadings: { directAnswer: '直接的な回答', marketData: '市場データ' },
    },
    ko: {
        languageName: 'Korean',
        sectionHeadings: { directAnswer: '직접 답변', marketData: '시장 데이터' },
    },
    hi: {
        languageName: 'Hindi',
        sectionHeadings: { directAnswer: 'सीधा उत्तर', marketData: 'बाज़ार डेटा' },
    },
} satisfies Record<string, ReplyLanguage>;

export type SupportedLanguageCode = keyof typeof REPLY_LANGUAGES_BY_ISO_CODE;

export const DEFAULT_REPLY_LANGUAGE: ReplyLanguage = REPLY_LANGUAGES_BY_ISO_CODE.en;

export const SUPPORTED_LANGUAGE_CODES = Object.keys(REPLY_LANGUAGES_BY_ISO_CODE) as SupportedLanguageCode[];

export function isSupportedLanguageCode(languageCode: string | null): languageCode is SupportedLanguageCode {
    return languageCode !== null && languageCode in REPLY_LANGUAGES_BY_ISO_CODE;
}

export function getLanguageDirective({ languageName }: ReplyLanguage): string {
    return `Write the whole answer in ${languageName}, including the section headings exactly as given.`;
}
