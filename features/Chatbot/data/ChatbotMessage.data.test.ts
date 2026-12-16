import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';
import { ChatbotMessageData } from './ChatbotMessage.data';

type MessageParts = UIMessage['parts'];

const createMessageData = (parts: MessageParts): ChatbotMessageData => {
    const message = {
        id: '1',
        parts,
    } as UIMessage;

    return new ChatbotMessageData(message, false);
};

describe('When message has text', () => 
{
    const TEXT_PARTS: MessageParts = [
        { type: 'text', text: 'Hello' },
    ];

    it('it should get only text parts', () =>
    {
        const textParts = createMessageData(TEXT_PARTS).textParts;

        expect(textParts).toEqual([{ type: 'text', text: 'Hello' }]);
    });

    it('it should return true', () =>
    {
        const hasText = createMessageData(TEXT_PARTS).hasText;

        expect(hasText).toBe(true);
    });
});

describe('When message has no text', () => 
{
    it('it should return false', () =>
    {
        const hasText = createMessageData([]).hasText;

        expect(hasText).toBe(false);
    });
});
