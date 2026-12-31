'use client';

import { useState } from 'react';

import type { AuthErrorMessage } from '@/features/Auth/models/Auth.model';

export function useAuthRequest()
{
    const [errorMessage, setErrorMessage] = useState<AuthErrorMessage>(null);
    const [isPending, setIsPending] = useState(false);

    const sendRequest = async (authRequest: Promise<AuthErrorMessage>): Promise<AuthErrorMessage> => {
        setErrorMessage(null);
        setIsPending(true);

        const requestError = await authRequest;

        setErrorMessage(requestError);
        setIsPending(false);

        return requestError;
    };

    return { 
        errorMessage, 
        isPending, 
        sendRequest 
    };
}
