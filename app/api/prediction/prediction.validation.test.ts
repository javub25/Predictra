import { describe, expect, it } from 'vitest';
import { predictionPromptValidation } from '@/app/api/prediction/prediction.validation';

const SINGLE_WORD = 'Bitcoin';
const QUESTION_WITH_PRICE = 'Will Bitcoin hit 100k?';
const WORD_MIXED_WITH_NUMBERS = 'hellow12';
const ONLY_NUMBERS = '12345';
const TOO_SHORT_MESSAGE = 'Hi';

const isAccepted = (message: string): boolean =>
{
    return predictionPromptValidation.safeParse(message).success;
} 

describe('Prediction prompt validation', () => 
{
    it('it should accepts a single word', () => {
        expect(isAccepted(SINGLE_WORD)).toBe(true);
    });

    it('it should accepts a question with a price', () => {
        expect(isAccepted(QUESTION_WITH_PRICE)).toBe(true);
    });

    it('it should rejects a word mixed with numbers', () => {
        expect(isAccepted(WORD_MIXED_WITH_NUMBERS)).toBe(false);
    });

    it('it should rejects only numbers', () => {
        expect(isAccepted(ONLY_NUMBERS)).toBe(false);
    });

    it('it should rejects a short message', () => {
        expect(isAccepted(TOO_SHORT_MESSAGE)).toBe(false);
    });
});
