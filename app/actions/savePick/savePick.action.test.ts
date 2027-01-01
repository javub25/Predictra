import { beforeEach, describe, expect, it, vi } from 'vitest';

import { auth } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';
import { savePick, type SavePickStatus } from '@/app/actions/savePick/savePick.action';
import { PolymarketConnectionError, PolymarketHttp} from '@/app/api/_providers/polymarket/polymarket.http';
import type { PolymarketEventResponse } from '@/app/api/_providers/polymarket/polymarket.models';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: vi.fn() }));
vi.mock('@/app/lib/auth', () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock('@/app/lib/prisma', () => ({ prisma: { pick: { createMany: vi.fn() } } }));

const USER_ID = 'user-1';

const ARSENAL = { name: 'Arsenal', yesProbability: '0.18', noProbability: '0.82' };
const REAL_MADRID = { name: 'Real Madrid', yesProbability: '0.12', noProbability: '0.88' };

const createMarket = (team: typeof ARSENAL) => ({
    question: `Will ${team.name} win?`,
    groupItemTitle: team.name,                      
    outcomes: ['Yes', 'No'],
    outcomePrices: [team.yesProbability, team.noProbability], 
});

const ARSENAL_MARKET = createMarket(ARSENAL);
const REAL_MADRID_MARKET = createMarket(REAL_MADRID);

const EVENT: PolymarketEventResponse = {
    id: '123',
    title: 'Champions League Winner',
    eventUrlMarket: 'champions-league-winner',
    markets: [ARSENAL_MARKET, REAL_MADRID_MARKET],
};

const mockEvent = (event: PolymarketEventResponse) =>
    vi.spyOn(PolymarketHttp.prototype, 'getEventById').mockResolvedValue(event);


const pickSavedWithArsenal = () => 
    savePick({ eventId: '0123', picked: 'Arsenal' });

async function expectPickStatus(status: SavePickStatus){
    const pickWithArsenal = pickSavedWithArsenal();

    await expect(pickWithArsenal).resolves.toBe(status);
}

const createManyPicksWithPrisma = prisma.pick.createMany;

const expectPicksNotHaveBeenSaved = () => {
    expect(createManyPicksWithPrisma).not.toHaveBeenCalled();
};

beforeEach(() =>
{
    vi.resetAllMocks();
    vi.mocked(auth.api.getSession).mockResolvedValue({ user: { id: USER_ID } } as never);
    vi.mocked(createManyPicksWithPrisma).mockResolvedValue({ count: 1 });
});

describe('When a logged in user saves a pick', () =>
{
    it('it should store the data from Polymarket, not the event id sent', async () =>
    {
        mockEvent(EVENT);

        await expectPickStatus('saved');

        const DATA_SAVED_IN_PRISMA = {
            data: [{ userId: USER_ID, eventId: '123', eventTitle: EVENT.title, picked: 'Arsenal', probability: 0.18 }],
            skipDuplicates: true,
        }

        expect(createManyPicksWithPrisma).toHaveBeenCalledWith(DATA_SAVED_IN_PRISMA);
    });

    it('it should save nothing when the event is closed', async () =>
    {
        mockEvent({ ...EVENT, closed: true });

        await expectPickStatus('rejected');
        
        expectPicksNotHaveBeenSaved();
    });

    it('it should fail when Polymarket is unavailable', async () =>
    {
        const errorMessage = new Error('Network is down');
        const eventId = '/events/123';

        const connectionError = new PolymarketConnectionError(eventId, errorMessage);

        vi.spyOn(PolymarketHttp.prototype, 'getEventById').mockRejectedValue(connectionError);

        await expect(pickSavedWithArsenal()).rejects.toBe(connectionError);
        
        expectPicksNotHaveBeenSaved();
    });
});
