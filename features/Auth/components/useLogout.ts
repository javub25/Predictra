'use client';

import { useAuthRequest } from '@/features/Auth/components/useAuthRequest';
import { AuthData } from '@/features/Auth/data/Auth.data';

export function useLogout()
{
    const { errorMessage, isPending, sendRequest } = useAuthRequest();

    const handleLogout = async (): Promise<void> => 
    {
        const closeSession = AuthData.logout();
        await sendRequest(closeSession);
    };

    return { 
        errorMessage, 
        isLoggingOut: isPending, 
        handleLogout 
    };
}
