import { useState } from 'react';
import { savePick, type PickRequest, type SavePickStatus } from '@/app/actions/savePick/savePick.action';

export const useSavePick = (pickRequest: PickRequest) =>
{
    const [isSaving, setIsSaving] = useState(false);
    const [status, setStatus] = useState<SavePickStatus | 'failed' | null>(null);
    const isSaved = status === 'saved';
    const hasFailed = status === 'failed';
    const isRejected = status === 'rejected';
    const isPickFinal = isSaved || status === 'alreadyPicked';
    const isLocked = isSaving || isPickFinal;

    const onSave = async () =>
    {
        setIsSaving(true);

        try
        {
            const saveStatus = await savePick(pickRequest);
            setStatus(saveStatus);
        }
        catch
        {
            setStatus('failed');
        }
        finally
        {
            setIsSaving(false);
        }
    };
    
    return { isLocked, isSaved, hasFailed, isRejected, onSave };
};
