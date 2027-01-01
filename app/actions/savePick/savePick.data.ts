import 'server-only';

import { prisma } from '@/app/lib/prisma';
import type { Prisma } from '@/generated/prisma/client';

export type CreatePickStatus = 'saved' | 'alreadyPicked';

const getCreatePickStatus = (savedPicks: number): CreatePickStatus =>
{
    const isSaved = savedPicks === 1;

    return isSaved ? 'saved' : 'alreadyPicked';
};

export const createPick = async (pick: Prisma.PickCreateManyInput): Promise<CreatePickStatus> =>
{
    // ONE PICK PER USER AND EVENT
    const { count } = await prisma.pick.createMany({ data: [pick], skipDuplicates: true });
    const createPickStatus = getCreatePickStatus(count);

    return createPickStatus;
};
