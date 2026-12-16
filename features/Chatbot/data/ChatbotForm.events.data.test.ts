import { describe, expect, it, vi } from 'vitest';
import type { KeyboardEvent, SubmitEvent } from 'react';
import type { ChatbotSession } from './ChatbotSession.data';
import { ChatFormEvents } from './ChatbotForm.events.data';
import { createMock } from '../test/Chatbot.helpers';

type KeyOptions = { key?: string; shiftKey?: boolean };

const createSessionMock = (canSend = true): ChatbotSession =>
    createMock<ChatbotSession>({
        canSend,
        sendMessage: vi.fn(),
    });

const createFormEvents = (canSend = true) => {
    const session = createSessionMock(canSend);
    const events = new ChatFormEvents(session, vi.fn());
    return { session, events };
};

const createSubmitEvent = (): SubmitEvent<HTMLFormElement> =>
    createMock<SubmitEvent<HTMLFormElement>>({ preventDefault: vi.fn() });

const createKeyDownEvent = ({ key = 'Enter', shiftKey = false }: KeyOptions = {}) => {
    const requestSubmit = vi.fn();
    const event = createMock<KeyboardEvent<HTMLTextAreaElement>>({
        key,
        shiftKey,
        nativeEvent: { isComposing: false },
        preventDefault: vi.fn(),
        currentTarget: { form: { requestSubmit } },
    });

    return { event, requestSubmit };
};

const pressKey = (canSend: boolean, options: KeyOptions) => {
    const { events } = createFormEvents(canSend);
    const { event, requestSubmit } = createKeyDownEvent(options);
    events.handleKeyDown(event);
    return requestSubmit;
};

describe('When Form is submitted', () => {
    it('it should send the message and clear the input', () => {
        const { session, events } = createFormEvents();
        const clearInput = vi.spyOn(events as unknown as { clearInput: () => void }, 'clearInput');

        events.handleSubmit(createSubmitEvent());

        expect(session.sendMessage).toHaveBeenCalled();
        expect(clearInput).toHaveBeenCalled();
    });
});

describe('When Shift key', () => {
    describe('If is pressed', () => {
        it('it should not submit form', () => {
            const requestSubmit = pressKey(true, { shiftKey: true });

            expect(requestSubmit).not.toHaveBeenCalled();
        });
    });

    describe('If is not pressed', () => {
        it('it should request form submission', () => {
            const requestSubmit = pressKey(true, { shiftKey: false });

            expect(requestSubmit).toHaveBeenCalled();
        });
    });
});

describe('When Form cannot send messages', () => {
    it('it should not request form submission', () => {
        const requestSubmit = pressKey(false, { key: 'Enter' });

        expect(requestSubmit).not.toHaveBeenCalled();
    });
});
