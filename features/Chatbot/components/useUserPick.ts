import { useState } from 'react';

export const useUserPick = () =>
{
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const isSaveDisabled = selectedIndex === null;

    return { 
        selectedIndex, 
        onSelect: setSelectedIndex, 
        isSaveDisabled 
    };
};
