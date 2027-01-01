// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Chat, useChat } from '@ai-sdk/react';
import type { ChatTransport, UIMessage } from 'ai';

import {
    ChatbotMessage,
    ChatbotMessageProvider,
    ChatbotMessageScroller,
} from '@/features/Chatbot/components/ChatbotMessage';
import { EXAMPLE_QUESTIONS } from '@/features/Chatbot/components/ChatbotExampleQuestions';
import { USER_PROMPT } from '@/features/Chatbot/test/Chatbot.constants';

vi.mock('@/app/actions/savePick/savePick.action', () => ({ savePick: vi.fn() }));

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

const getExampleQuestionButton = (question: string) =>
    screen.getByRole('button', { name: question });

const clickExampleQuestion = (question: string) =>
    fireEvent.click(getExampleQuestionButton(question));

const getLastSentText = (sendMessages: ReturnType<typeof vi.fn<SendMessages>>) => {
    const [firstCallOptions] = sendMessages.mock.calls[0];
    const lastSentMessage = firstCallOptions.messages.at(-1);
    const [firstPart] = lastSentMessage?.parts ?? [];

    return firstPart?.type === 'text' ? firstPart.text : undefined;
};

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
    it('It should display every example question', () =>
    {
        const chat = createChat();
        const exampleQuestions = Object.values(EXAMPLE_QUESTIONS);

        renderChatbot(chat);

        exampleQuestions.forEach((question) => {
            expect(getExampleQuestionButton(question)).toBeInTheDocument();
        });
    });
});

describe('When the user clicks an example question', () =>
{
    it('It should send that question to the agent', async () =>
    {
        const sendMessages = vi.fn<SendMessages>(() => new Promise(() => {}));
        const chat = createChat(createTransport(sendMessages));
        const selectedQuestion = EXAMPLE_QUESTIONS.bitcoinQuestion;

        renderChatbot(chat);
        clickExampleQuestion(selectedQuestion);

        await waitFor(() => expect(sendMessages).toHaveBeenCalledOnce());
        expect(getLastSentText(sendMessages)).toBe(selectedQuestion);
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
