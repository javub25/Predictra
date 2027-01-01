import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';
import { ChatbotMessageData } from '@/features/Chatbot/data/ChatbotMessage.data';
import { ChatbotPickData, PICK_QUESTIONS } from '@/features/Chatbot/data/ChatbotPick.data';
import { REPLY_LANGUAGES_BY_ISO_CODE } from '@/features/Prediction/data/languages.data';

const SUPPORTED_LANGUAGES = Object.values(REPLY_LANGUAGES_BY_ISO_CODE);

const getAnswerMessage = (languageName?: string) => 
{
    const ARSENAL_TEXT_PROBABILITY = 'Arsenal 18%';

    const answer: UIMessage = 
    {
        id: 'answer',
        role: 'assistant',
        metadata: { languageName },
        parts: [{ type: 'text', text: ARSENAL_TEXT_PROBABILITY }],
    };

    return answer;
}

const getPickQuestion = (languageName?: string): string =>
{
    const answer = getAnswerMessage(languageName);
    const message = new ChatbotMessageData(answer, false);
    const pickQuestion = new ChatbotPickData(message).question;

    return pickQuestion;
}


describe('When the chatbot asks for a prediction', () =>
{
    it.each(SUPPORTED_LANGUAGES)('it should ask in $languageName when the answer is in $languageName', ({ languageName }) =>
    {
        const question = getPickQuestion(languageName);
        const expectedQuestion = PICK_QUESTIONS[languageName];

        expect(question).toBe(expectedQuestion);
    });

    it('it should ask in English when the answer has no language', () =>
    {
        const question = getPickQuestion();

        expect(question).toBe(PICK_QUESTIONS.English);
    });
});
