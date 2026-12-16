import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { useChat } from '@ai-sdk/react';
import { ChatbotSession } from './ChatbotSession.data';
import { createMock } from '../test/Chatbot.helpers';

type ChatbotType = ReturnType<typeof useChat>;
type ChatbotStatus = ChatbotType['status'];
type StatusLabels = Record<ChatbotStatus, string>;
type ChatbotMessages = ChatbotType['messages'];

const ALL_STATUSES: ChatbotStatus[] = ['ready', 'submitted', 'streaming', 'error'];

const createChatMock = (status: ChatbotStatus, messages: ChatbotMessages = []): ChatbotType =>
    createMock<ChatbotType>({
        status,
        messages,
        stop: vi.fn(),
        setMessages: vi.fn(),
        clearError: vi.fn(),
        sendMessage: vi.fn(),
    });

const createSession = (status: ChatbotStatus, input = '') => {
    const chat = createChatMock(status);
    return { chat, session: new ChatbotSession(chat, input) };
};

const resetSession = (status: ChatbotStatus): ChatbotType => {
    const { chat, session } = createSession(status);
    session.reset();
    return chat;
};

const getStatusClasses = (status: ChatbotStatus): string[] =>
    createSession(status).session.getErrorStatus().split(' ');

const getStatusLabel = (status: ChatbotStatus): string =>
    createSession(status).session.statusLabel;

const hasMessages = (messages: ChatbotMessages): boolean =>
    new ChatbotSession(createChatMock('ready', messages), '').hasMessages;

const setStatusLabels =(labels: StatusLabels): void => {
    Object.defineProperty(ChatbotSession, 'STATUS_LABELS', {
        value: labels,
        configurable: true,
    });
};

describe('When Chatbot is busy', () => {
    it('it should stop chat session', () => {
        const chat = resetSession('streaming');

        expect(chat.stop).toHaveBeenCalledTimes(1);
    });

    it("Chatbot should has two states: 'submitted' or 'streaming'", () => 
    {
        const busyStates = ALL_STATUSES.filter(
            (status) => createSession(status).session.isChatBusy(),
        );

        expect(busyStates).toEqual(['submitted', 'streaming']);
    });

    it("it should appear two classes: 'animate-pulse' and 'bg-amber-500'", () => 
    {
        expect(getStatusClasses('submitted')).toEqual(['animate-pulse', 'bg-amber-500']);
    });
});

describe('When Chatbot is not busy', () => {
    it('it should clear session messages', () => {
        const chat = resetSession('ready');

        expect(chat.setMessages).toHaveBeenCalledWith([]);
    });

    it('it should clear error messages', () => {
        const chat = resetSession('ready');

        expect(chat.clearError).toHaveBeenCalledTimes(1);
    });
});

describe('When Chatbot errors', () => {
    it("it should appear a single class 'bg-destructive'", () => 
    {
        const errorStateClass = getStatusClasses('error');
        expect(errorStateClass).toEqual(['bg-destructive']);
    });

    it("it should appear a status label known as 'Something went wrong'", () => 
    {
        const errorStateLabel = getStatusLabel('error');

        expect(errorStateLabel).toBe('Something went wrong');
    });
});

describe('When Chatbot is submitted', () => {
    const MOCK_STATUS_LABELS: StatusLabels = {
        ready: 'Ready',
        submitted: 'Checking the forecast',
        streaming: 'Writing',
        error: 'Error',
    };

    let originalStatusLabels: StatusLabels;

    beforeEach(() => {
        originalStatusLabels = ChatbotSession['STATUS_LABELS'];
        setStatusLabels(MOCK_STATUS_LABELS);
    });

    afterEach(() => {
        setStatusLabels(originalStatusLabels);
    });

    it("it should appear a status label known as 'Checking the forecast'", () => 
    {
        const submittedStatusLabel = getStatusLabel('submitted');
        
        expect(submittedStatusLabel).toBe('Checking the forecast');
    });
});

describe('When Chatbot messages', () => {
    const MOCK_MESSAGE = {
        id: '1',
        role: 'user',
        parts: [{ type: 'text', text: 'My custom Chat message' }],
    } as ChatbotMessages[number];

    it('it should be true when the chat has messages', () =>
    {
        const chatHasMessages = hasMessages([MOCK_MESSAGE]);

        expect(chatHasMessages).toBe(true);
    });

    it('it should be false when the chat has no messages', () =>
    {
        const chatHasMessages = hasMessages([]);

        expect(chatHasMessages).toBe(false);
    });
});
