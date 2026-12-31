'use client';

import type { SubmitEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthRequest } from '@/features/Auth/components/useAuthRequest';
import type { AuthFormRequest } from '@/features/Auth/models/Auth.model';

const CHAT_PAGE = '/';

export function useAuthSubmit(submitForm: AuthFormRequest)
{
    const router = useRouter();
    const { errorMessage, isPending, sendRequest } = useAuthRequest();

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => 
    {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const formSubmitted = submitForm(formData);

        const isNotRequestError = !await sendRequest(formSubmitted);

        if (isNotRequestError)
            router.replace(CHAT_PAGE);
    };

    return { 
        errorMessage, 
        isSubmitting: isPending, 
        handleSubmit 
    };
}