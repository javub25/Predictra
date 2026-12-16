'use client';

import { useState } from 'react';

export function useInput() 
{
    const initialValue = '';

    const [value, setValue] = useState<string>(initialValue);

    return {
        value,
        setValue
    }
}