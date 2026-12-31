import { betterAuth } from 'better-auth';
import { prismaAdapter, type PrismaConfig } from '@better-auth/prisma-adapter';
import { prisma } from '@/app/lib/prisma';

type DBProvider = PrismaConfig['provider'];

const getDBProvider = (): DBProvider => 
{
    const dbProvider: DBProvider = 'postgresql';
    
    return dbProvider;
}

const getPrismaAdapter = (): ReturnType<typeof prismaAdapter> => 
{
    const dbProvider = getDBProvider();

    const databaseAdapter = prismaAdapter(prisma, { provider: dbProvider});

    return databaseAdapter;
}

export const auth = betterAuth({
    database: getPrismaAdapter(),
    emailAndPassword: {
        enabled: true,
    },
});
