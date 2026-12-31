import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authClient } from '@/app/api/auth/client';
import { AuthData } from '@/features/Auth/data/Auth.data';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';
import { createFormData } from '@/features/Auth/test/Auth.helpers';

const {
    NO_ERROR,
    USER_EMAIL,
    USER_NAME,
    USER_PASSWORD,
    SUCCESS_RESPONSE,
    UNAUTHORIZED_RESPONSE,
    NO_REASON_RESPONSE,
    CONNECTION_ERROR
} = AUTH_CONSTANTS;

vi.mock('@/app/api/auth/client', () => ({
    authClient: {
        signUp: { email: vi.fn() },
        signIn: { email: vi.fn() },
        signOut: vi.fn(),
    },
}));

let formData: FormData;

beforeEach(() => {
    vi.resetAllMocks();
    formData = createFormData();
});


describe('When the register succeeds', () =>
{
    beforeEach(() =>
    {
        vi.mocked(authClient.signUp.email).mockResolvedValue(SUCCESS_RESPONSE);
    });

    it('it should sign up with the form values', async () =>
    {
        await AuthData.register(formData);

        expect(authClient.signUp.email).toHaveBeenCalledWith({
            name: USER_NAME,
            email: USER_EMAIL,
            password: ` ${USER_PASSWORD} `,
        });
    });

    it('it should return no error', async () =>
    {
        const errorMessage = await AuthData.register(formData);

        expect(errorMessage).toBe(NO_ERROR);
    });
});

describe('When the server rejects the login', () =>
{
    beforeEach(() =>
    {
        vi.mocked(authClient.signIn.email).mockResolvedValue(UNAUTHORIZED_RESPONSE);
    });

    it('it should return the reason given by the server', async () =>
    {
        const errorMessage = await AuthData.login(formData);

        expect(errorMessage).toMatch(/invalid email or password/i);
    });
});

describe('When the server gives no reason', () =>
{
    beforeEach(() =>
    {
        vi.mocked(authClient.signIn.email).mockResolvedValue(NO_REASON_RESPONSE);
    });

    it('it should return a general message', async () =>
    {
        const errorMessage = await AuthData.login(formData);

        expect(errorMessage).toMatch(/something went wrong/i);
    });
});

describe('When there is no connection', () =>
{
    beforeEach(() =>
    {
        vi.mocked(authClient.signOut).mockRejectedValue(CONNECTION_ERROR);
    });

    it('it should ask to check the connection', async () =>
    {
        const errorMessage = await AuthData.logout();

        expect(errorMessage).toMatch(/check your connection/i);
    });
});