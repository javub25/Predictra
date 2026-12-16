// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useChat } from '@ai-sdk/react';

import { ChatbotForm } from '@/features/Chatbot/components/ChatbotForm';
import { useInput } from '@/features/Chatbot/components/useInput';
import { ChatbotSession } from '@/features/Chatbot/data/ChatbotSession.data';
import { ChatFormEvents } from '@/features/Chatbot/data/ChatbotForm.events.data';
import { USER_PROMPT } from '@/features/Chatbot/test/Chatbot.constants';

const ChatbotFormWithSession = () => {
    const chat = useChat();
    const { value, setValue } = useInput();

    const session = new ChatbotSession(chat, value);
    const events = new ChatFormEvents(session, setValue);

    return <ChatbotForm value={value} setValue={setValue} events={events} />;
};

const renderChatbotForm = () => 
    render(<ChatbotFormWithSession />);

const getSendButton = () => 
    screen.getByRole('button', { name: /send message/i });

const typeMessage = (text: string) =>
    fireEvent.change(screen.getByRole('textbox', { name: /^message$/i }), { target: { value: text } });


afterEach(cleanup);


describe('When Chatbot Form cannot be sent', () =>
{
    it('it should disabled Form Button', () =>
    {
        renderChatbotForm();

        expect(getSendButton()).toBeDisabled();
    });
});

describe('When Chatbot Form can be sent', () =>
{
    it('it should enabled Form Button', () =>
    {
        renderChatbotForm();

        typeMessage(USER_PROMPT);

        expect(getSendButton()).toBeEnabled();
    });
});
