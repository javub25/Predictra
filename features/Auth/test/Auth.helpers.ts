import { fireEvent, screen, type ByRoleMatcher } from '@testing-library/react';
import { vi } from 'vitest';

import type { AuthFormRequest } from '@/features/Auth/models/Auth.model';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';

const { USER_EMAIL, USER_NAME, USER_PASSWORD } = AUTH_CONSTANTS;

export const getElementByRole = (role: ByRoleMatcher, name: RegExp): HTMLElement =>
    screen.getByRole(role, { name });

export const clickOnButton = (button: HTMLElement) =>
    fireEvent.click(button);

export const typeInto = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

export const fillCredentials = (): void => {
    typeInto(/email/i, USER_EMAIL);
    typeInto(/password/i, USER_PASSWORD);
};

export const createFormData = (): FormData => {
    const formData = new FormData();

    formData.set('name', ` ${USER_NAME} `);
    formData.set('email', ` ${USER_EMAIL} `);
    formData.set('password', ` ${USER_PASSWORD} `);

    return formData;
};

export const getSentForm = (authRequest: AuthFormRequest) => {
    const [formData] = vi.mocked(authRequest).mock.calls[0];
    return Object.fromEntries(formData);
};
