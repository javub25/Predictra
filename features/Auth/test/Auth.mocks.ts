import { vi } from 'vitest';

import type { authClient } from '@/app/api/auth/client';
import type { AuthErrorMessage, AuthFormRequest } from '@/features/Auth/models/Auth.model';
import { AUTH_CONSTANTS } from '@/features/Auth/test/Auth.constants';

const { USER_NAME } = AUTH_CONSTANTS;

type UseSession = typeof authClient.useSession;
type SessionState = ReturnType<UseSession>;

const mockSession = (useSession: UseSession, session: { data: unknown; isPending: boolean }) =>
    vi.mocked(useSession).mockReturnValue(session as SessionState);

export const mockLoggedInUser = (useSession: UseSession) =>
    mockSession(useSession, { data: { user: { name: USER_NAME } }, isPending: false });

export const mockLoggedOutUser = (useSession: UseSession) =>
    mockSession(useSession, { data: null, isPending: false });

export const mockResponse = (authRequest: AuthFormRequest, errorMessage: AuthErrorMessage) =>
    vi.mocked(authRequest).mockResolvedValue(errorMessage);
