// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { authClient } from '@/app/api/auth/client';
import { AuthMenuContainer } from '@/features/Auth/components/AuthMenuContainer';
import { AuthData } from '@/features/Auth/data/Auth.data';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';
import { clickOnButton, getElementByRole } from '@/features/Auth/test/Auth.helpers';
import { mockLoggedInUser, mockLoggedOutUser, mockResponse } from '@/features/Auth/test/Auth.mocks';

const { LOGIN_BUTTON, NO_ERROR, LOGOUT_BUTTON, LOGOUT_ERROR } = AUTH_CONSTANTS;

vi.mock('@/app/api/auth/client', () => ({ authClient: { useSession: vi.fn() } }));
vi.mock('@/features/Auth/data/Auth.data', () => ({ AuthData: { logout: vi.fn() } }));

let logoutButton: HTMLElement;

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(cleanup);


describe('When nobody is logged in', () =>
{
    beforeEach(() =>
    {
        mockLoggedOutUser(authClient.useSession);
        render(<AuthMenuContainer />);
    });

    it('it should show the link to log in', () =>
    {
        const loginLink = getElementByRole('link', LOGIN_BUTTON);

        expect(loginLink).toHaveAttribute('href', '/login');
    });
});

describe('When a user clicks on logout', () =>
{
    beforeEach(() =>
    {
        mockLoggedInUser(authClient.useSession);
        mockResponse(AuthData.logout, NO_ERROR);
        render(<AuthMenuContainer />);
        logoutButton = getElementByRole('button', LOGOUT_BUTTON);
    });

    it('it should disable the button while logging out', () =>
    {
        clickOnButton(logoutButton);

        expect(logoutButton).toBeDisabled();
    });
});

describe('When the logout fails', () =>
{
    beforeEach(() =>
    {
        mockLoggedInUser(authClient.useSession);
        mockResponse(AuthData.logout, LOGOUT_ERROR);
        render(<AuthMenuContainer />);
        logoutButton = getElementByRole('button', LOGOUT_BUTTON);
    });

    it('it should show the error', async () =>
    {
        clickOnButton(logoutButton);

        const message = await screen.findByRole('alert');
        
        expect(message).toHaveTextContent(LOGOUT_ERROR);
    });
});
