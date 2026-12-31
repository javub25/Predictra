import { authClient } from '@/app/api/auth/client';
import type { AuthErrorMessage } from '@/features/Auth/models/Auth.model';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';

type AuthResponse = { error: { message?: string } | null };

const { ERROR_MESSAGES } = AUTH_CONSTANTS;

export class AuthData
{
    private static getFormField(formData: FormData, fieldName: string): string
    {
        const formField = String(formData.get(fieldName) ?? '');
        return formField;
    }

    private static getFormFieldWithNoSpaces(formData: FormData, fieldName: string): string
    {
        return AuthData.getFormField(formData, fieldName).trim();
    }

    private static getCredentials(formData: FormData)
    {
        const credentials = {
            email: AuthData.getFormFieldWithNoSpaces(formData, 'email'),
            password: AuthData.getFormField(formData, 'password'),
        };

        return credentials;
    }

    private static getNewUser(formData: FormData)
    {
        const newUser = {
            name: AuthData.getFormFieldWithNoSpaces(formData, 'name'),
            ...AuthData.getCredentials(formData),
        };

        return newUser;
    }

    private static getErrorMessage({ error }: AuthResponse): AuthErrorMessage
    {
        const isNoError = !error;

        if (isNoError)
            return null;

        const errorMessage = error.message || ERROR_MESSAGES.unknown;

        return errorMessage;
    }

    private static async waitForErrorMessage(authRequest: Promise<AuthResponse>): Promise<AuthErrorMessage>
    {
        try
        {
            const authResponse = await authRequest;
            return AuthData.getErrorMessage(authResponse);
        }
        catch {
            return ERROR_MESSAGES.noConnection;
        }
    }

    public static register(formData: FormData): Promise<AuthErrorMessage>
    {
        const newUser = AuthData.getNewUser(formData);

        const signUpEmailNewUser = authClient.signUp.email(newUser);

        return AuthData.waitForErrorMessage(signUpEmailNewUser);
    }

    public static login(formData: FormData): Promise<AuthErrorMessage>
    {
        const credentials = AuthData.getCredentials(formData);

        const signInEmailCredentials = authClient.signIn.email(credentials);

        return AuthData.waitForErrorMessage(signInEmailCredentials);
    }

    public static logout(): Promise<AuthErrorMessage>
    {
        const signOut = authClient.signOut();

        return AuthData.waitForErrorMessage(signOut);
    }
}
