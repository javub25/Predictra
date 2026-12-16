// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { Chat, useChat } from '@ai-sdk/react';
import type { ChatTransport, UIMessage } from 'ai';

import {
    ChatbotMessage,
    ChatbotMessageProvider,
    ChatbotMessageScroller,
} from '@/features/Chatbot/components/ChatbotMessage';
import { USER_PROMPT } from '@/features/Chatbot/test/Chatbot.constants';

type SendMessages = ChatTransport<UIMessage>['sendMessages'];

const createTransport = (sendMessages: SendMessages): ChatTransport<UIMessage> => ({
    sendMessages,
    reconnectToStream: async () => null,
});

const failingTransport = createTransport(async () => {
    throw new Error('Network failure');
});

const neverRespondingTransport = createTransport(() => 
    new Promise(() => {})
);

const createChat = (transport = failingTransport) => 
    new Chat<UIMessage>({ transport });

const ChatbotMessageScrollerWithChat = ({ chat }: { chat: Chat<UIMessage> }) => {
    const chatHelpers = useChat({ chat });
    return <ChatbotMessageScroller useChat={chatHelpers} />;
};

const renderWithProvider = (ui: ReactElement) =>
    render(<ChatbotMessageProvider>{ui}</ChatbotMessageProvider>);

const renderChatbot = (chat: Chat<UIMessage>) =>
    renderWithProvider(<ChatbotMessageScrollerWithChat chat={chat} />);

const createTextMessage = (text: string): UIMessage => ({
    id: 'text-message',
    role: 'user',
    parts: [{ type: 'text', text }],
});

const renderChatbotMessage = (message: UIMessage) =>
    renderWithProvider(<ChatbotMessage message={message} isPending={false} />);

afterEach(cleanup);


describe('When useChat shows a message error', () => 
{
    it("it should show 'I couldn't get a response'", async () => 
    {
        const chat = createChat(failingTransport);

        renderChatbot(chat);

        void chat.sendMessage({ text: USER_PROMPT });

        expect(await screen.findByText(/couldn't get a response/i)).toBeInTheDocument();
    });
});

describe('When useChat shows a submitted status', () => 
{
    it("it should show 'Generating response'", async () => 
    {
        const chat = createChat(neverRespondingTransport);
        
        renderChatbot(chat);

        void chat.sendMessage({ text: USER_PROMPT });

        expect(await screen.findByText(/Generating response/i)).toBeInTheDocument();
    });
});

describe('When session has no messages', () => 
{
    it('It should display Who will win the next Ballon', () =>
    {
        const chat = createChat();

        renderChatbot(chat);

        expect(screen.getByText(/Who will win the next Ballon/i)).toBeInTheDocument();
    });
});

describe('When Chatbot has text', () =>
{
    it('it should appear text parts within span', () =>
    {
        renderChatbotMessage(createTextMessage(USER_PROMPT));

        expect(screen.getByText(USER_PROMPT).tagName).toBe('SPAN');
    });
});
