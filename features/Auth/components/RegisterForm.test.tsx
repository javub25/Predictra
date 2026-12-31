// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

import { RegisterForm } from '@/features/Auth/components/RegisterForm';
import { AuthData } from '@/features/Auth/data/Auth.data';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';

import {
    clickOnButton,
    fillCredentials,
    getElementByRole,
    getSentForm,
    typeInto
} from '@/features/Auth/test/Auth.helpers';

import { mockResponse } from '@/features/Auth/test/Auth.mocks';

const {
    NO_ERROR,
    REGISTER_BUTTON,
    REGISTER_ERROR,
    USER_EMAIL,
    USER_NAME,
    USER_PASSWORD
} = AUTH_CONSTANTS;

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/features/Auth/data/Auth.data', () => ({ AuthData: { register: vi.fn() } }));

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(cleanup);


describe('When a user registers', () =>
{
    beforeEach(() =>
    {
        mockResponse(AuthData.register, NO_ERROR);
        render(<RegisterForm />);
        typeInto(/name/i, USER_NAME);
        fillCredentials();
        const registerButton = getElementByRole('button', REGISTER_BUTTON);
        clickOnButton(registerButton);
    });

    it('it should send the name, email and password', async () =>
    {
        await waitFor(() => expect(getSentForm(AuthData.register)).toEqual({
            name: USER_NAME,
            email: USER_EMAIL,
            password: USER_PASSWORD,
        }));
    });
});

describe('When the register fails', () =>
{
    beforeEach(() =>
    {
        mockResponse(AuthData.register, REGISTER_ERROR);
        render(<RegisterForm />);
        typeInto(/name/i, USER_NAME);
        fillCredentials();
        const registerButton = getElementByRole('button', REGISTER_BUTTON);
        clickOnButton(registerButton);
    });

    it('it should show the reason', async () =>
    {
        const message = await screen.findByRole('alert');

        expect(message).toHaveTextContent(REGISTER_ERROR);
    });
});
