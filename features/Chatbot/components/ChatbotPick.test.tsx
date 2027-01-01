// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { UIMessage } from 'ai';

import { savePick, type SavePickStatus } from '@/app/actions/savePick/savePick.action';
import { authClient } from '@/app/api/auth/client';
import { mockLoggedInUser, mockLoggedOutUser } from '@/features/Auth/test/Auth.mocks';
import { ChatbotMessage, ChatbotMessageProvider } from '@/features/Chatbot/components/ChatbotMessage';

vi.mock('@/app/actions/savePick/savePick.action', () => ({ savePick: vi.fn() }));
vi.mock('@/app/api/auth/client', () => ({ authClient: { useSession: vi.fn() } }));

const EVENT_ID = '123';
const OUTCOMES = ['Arsenal', 'Real Madrid'];
const SAVE = 'Save pick';
const SAVED = 'Pick saved';
const TRY_AGAIN = 'Try again';
const REJECTED = 'Pick not saved. Ask for a new prediction';

const ANSWER: UIMessage = {
    id: 'answer',
    role: 'assistant',
    metadata: { shareMarketId: EVENT_ID, pickOutcomes: OUTCOMES },
    parts: [{ type: 'text', text: 'Arsenal 18%' }],
};

const renderAnswer = ({ isPending }: { isPending: boolean }) =>
    render(
        <ChatbotMessageProvider>
            <ChatbotMessage 
                message={ANSWER} 
                isPending={isPending} 
            />
        </ChatbotMessageProvider>
    );

const renderFinishedAnswer = () => renderAnswer({ isPending: false });
const renderPendingAnswer = () => renderAnswer({ isPending: true });

const mockSavePickStatus = (status: SavePickStatus) => vi.mocked(savePick).mockResolvedValue(status);

const BUTTONS = {
    getVisibleButtons()
    {
        return screen.queryAllByRole('button');
    },
    get NAMES()
    {
        const visibleButtons = this.getVisibleButtons();
        const buttonNames = visibleButtons.map((button) => button.getAttribute('aria-label') ?? button.textContent); 
        return buttonNames;
    },
    NONE: [],
    getByName(name: string)
    {
        return screen.getByRole('button', { name });
    },
};

const clickButton = async (name: string) =>
{
    const button = BUTTONS.getByName(name);

    await act(async () => fireEvent.click(button));
};

const saveOutcome = async (outcome: string) =>
{
    await clickButton(outcome);
    await clickButton(SAVE);
};

const expectNoPickButtons = () => expect(BUTTONS.NAMES).toEqual(BUTTONS.NONE);

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(cleanup);


describe('When a logged in user gets an answer', () =>
{
    beforeEach(() =>
    {
        mockLoggedInUser(authClient.useSession);
        mockSavePickStatus('saved');
    });

    it('it should keep save disabled until a pick is chosen', () =>
    {
        renderFinishedAnswer();

        const saveButton = BUTTONS.getByName(SAVE);

        expect(saveButton).toBeDisabled();
    });

    it('it should save the chosen outcome with its event id', async () =>
    {
        renderFinishedAnswer();

        const [, secondOutcome] = OUTCOMES;

        await saveOutcome(secondOutcome);

        expect(savePick).toHaveBeenCalledWith({ eventId: EVENT_ID, picked: secondOutcome });
    });

    it('it should disable save while saving and once the pick is final', async () =>
    {
        const { promise: pendingSave, resolve: finishSaving } = Promise.withResolvers<'saved'>();

        vi.mocked(savePick).mockReturnValue(pendingSave);
        renderFinishedAnswer();

        await saveOutcome('Arsenal');
        expect(BUTTONS.getByName(SAVE)).toBeDisabled();

        await act(async () => finishSaving('saved'));
        expect(BUTTONS.getByName(SAVED)).toBeDisabled();
    });

    it('it should tell the user when the pick is rejected', async () =>
    {
        mockSavePickStatus('rejected');
        renderFinishedAnswer();

        await saveOutcome('Arsenal');
        expect(BUTTONS.getByName(REJECTED)).toBeEnabled();

        mockSavePickStatus('saved');
        await clickButton(REJECTED);
        expect(BUTTONS.getByName(SAVED)).toBeInTheDocument();
    });

    it('it should let the user try again when saving fails', async () =>
    {
        vi.mocked(savePick).mockRejectedValueOnce(new Error('Database is down'));
        renderFinishedAnswer();

        await saveOutcome('Arsenal');
        await clickButton(TRY_AGAIN);

        expect(BUTTONS.getByName(SAVED)).toBeInTheDocument();
    });

    it('it should wait until the answer is finished', () =>
    {
        renderPendingAnswer();

        expectNoPickButtons();
    });
});

describe('When nobody is logged in', () =>
{
    it('it should hide the pick buttons', () =>
    {
        mockLoggedOutUser(authClient.useSession);

        renderFinishedAnswer();

        expectNoPickButtons();
    });
});
