import type { PickRequest } from '@/app/actions/savePick/savePick.action';
import { isPredictionMessageMetadata } from './ChatbotDownload.data';
import type { ChatbotMessageData } from './ChatbotMessage.data';

export const PICK_QUESTIONS: Record<string, string> = {
    English: "What's your prediction?",
    Spanish: '¿Cuál es tu pronóstico?',
    Italian: 'Qual è il tuo pronostico?',
    Greek: 'Ποια είναι η πρόβλεψή σου;',
    German: 'Was ist deine Prognose?',
    French: 'Quel est ton pronostic ?',
    Portuguese: 'Qual é a sua previsão?',
    Dutch: 'Wat is jouw voorspelling?',
    Polish: 'Jaka jest Twoja prognoza?',
    Turkish: 'Tahminin nedir?',
    Chinese: '你的预测是什么？',
    Japanese: 'あなたの予想は？',
    Korean: '당신의 예측은 무엇인가요?',
    Hindi: 'आपका अनुमान क्या है?',
};

export class ChatbotPickData
{
    constructor(
        private readonly message: ChatbotMessageData,
    ) {}

    get eventId(): string
    {
        const { metadata } = this.message;
        const eventId = isPredictionMessageMetadata(metadata) ? metadata.shareMarketId : undefined;

        return eventId ?? '';
    }

    get chatbotOutcomes(): string[]
    {
        const { metadata } = this.message;
        const isNoPrediction = !isPredictionMessageMetadata(metadata);

        if (isNoPrediction)
            return [];

        const { pickOutcomes = [] } = metadata;

        return pickOutcomes;
    }

    getPickRequest(selectedIndex: number | null): PickRequest
    {
        const picked = this.chatbotOutcomes.find((_, index) => index === selectedIndex) ?? '';

        return { eventId: this.eventId, picked };
    }

    get question(): string
    {
        const { metadata } = this.message;
        let question = PICK_QUESTIONS.English;
        const isPredictionMessage = isPredictionMessageMetadata(metadata);

        if (isPredictionMessage)
        {
            const { languageName = 'English' } = metadata;
            question = PICK_QUESTIONS[languageName] ?? question;
        }
        
        return question;
    }

    get canUserPick(): boolean
    {
        const { isFinishedAnswer } = this.message;
        const hasOutcomes = this.chatbotOutcomes.length > 0;
        const isAvailableToPick = isFinishedAnswer && hasOutcomes;

        return isAvailableToPick;
    }
}
