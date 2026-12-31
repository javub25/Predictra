// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

import { LoginForm } from '@/features/Auth/components/LoginForm';
import { AuthData } from '@/features/Auth/data/Auth.data';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';

import {
    clickOnButton,
    fillCredentials,
    getElementByRole,
    getSentForm
} from '@/features/Auth/test/Auth.helpers';

import { mockResponse } from '@/features/Auth/test/Auth.mocks';

const {
    LOGIN_BUTTON,
    LOGIN_ERROR,
    NO_ERROR,
    USER_EMAIL,
    USER_PASSWORD
} = AUTH_CONSTANTS;

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/features/Auth/data/Auth.data', () => ({ AuthData: { login: vi.fn() } }));

let loginButton: HTMLElement;

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(cleanup);


describe('When the login succeeds', () =>
{
    beforeEach(() =>
    {
        mockResponse(AuthData.login, NO_ERROR);
        render(<LoginForm />);
        fillCredentials();
        loginButton = getElementByRole('button', LOGIN_BUTTON);
        clickOnButton(loginButton);
    });

    it('it should go back to the chat', async () =>
    {
        await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    });

    it('it should send the email and password', () =>
    {
        expect(getSentForm(AuthData.login)).toEqual({
            email: USER_EMAIL,
            password: USER_PASSWORD,
        });
    });
});

describe('When the login fails', () =>
{
    beforeEach(() =>
    {
        mockResponse(AuthData.login, LOGIN_ERROR);
        render(<LoginForm />);
        fillCredentials();
        loginButton = getElementByRole('button', LOGIN_BUTTON);
    });

    it('it should show the message', async () =>
    {
        clickOnButton(loginButton);

        const message = await screen.findByRole('alert');
        expect(message).toHaveTextContent(LOGIN_ERROR);
    });

    it('it should stay on the login page', async () =>
    {
        clickOnButton(loginButton);

        await screen.findByRole('alert');

        expect(replace).not.toHaveBeenCalled();
    });

    it('it should allow a retry', async () =>
    {
        clickOnButton(loginButton);

        expect(loginButton).toBeDisabled();
        await waitFor(() => expect(loginButton).toBeEnabled());
    });
});
