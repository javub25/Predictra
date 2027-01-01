'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { auth } from '@/app/lib/auth';
import { PolymarketHttp } from '@/app/api/_providers/polymarket/polymarket.http';
import { createPick, type CreatePickStatus } from '@/app/actions/savePick/savePick.data';
import { buildMarketPick } from '@/app/actions/savePick/savePick.rules';

const pickRequestSchema = z.object({
    eventId: z.string().min(1),
    picked: z.string().min(1),
});

export type PickRequest = z.infer<typeof pickRequestSchema>;
export type SavePickStatus = CreatePickStatus | 'rejected';

const getLoggedInUserId = async () =>
{
    const session = await auth.api.getSession({ headers: await headers() });
    const loggedInUserId = session?.user.id;

    return loggedInUserId;
};

const parsePickRequest = (pickRequest: PickRequest) => pickRequestSchema.safeParse(pickRequest).data;

const getAllowedPick = async (pickRequest: PickRequest) =>
{
    const userId = await getLoggedInUserId();
    const request = parsePickRequest(pickRequest);
    const isNotAllowed = !userId || !request;

    if (isNotAllowed)
        return null;

    return { userId, request };
};

const getMarketPick = async ({ eventId, picked }: PickRequest) =>
{
    const polymarketHttp = new PolymarketHttp();
    const event = await polymarketHttp.findEventById(eventId);
    const hasNoEvent = !event;

    if (hasNoEvent)
        return null;

    return buildMarketPick(event, picked);
};

const getPickToSave = async (pickRequest: PickRequest) =>
{
    const allowedPick = await getAllowedPick(pickRequest);
    const isNotAllowedPick = !allowedPick;

    if (isNotAllowedPick)
        return null;

    const { userId, request } = allowedPick;
    const marketPick = await getMarketPick(request);
    const hasNoMarketPick = !marketPick;

    if (hasNoMarketPick)
        return null;

    return { ...marketPick, userId };
};

export const savePick = async (pickRequest: PickRequest): Promise<SavePickStatus> =>
{
    const pickToSave = await getPickToSave(pickRequest);
    const hasNoPickToSave = !pickToSave;

    if (hasNoPickToSave)
        return 'rejected';

    return createPick(pickToSave);
};
