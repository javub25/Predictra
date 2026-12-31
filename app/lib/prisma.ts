import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const prismaDevelopmentReloadsStorage = globalThis as typeof globalThis & { prisma?: PrismaClient };

const getDatabaseUrl = (): string | undefined => 
{
    const databaseUrl = process.env.DATABASE_URL;
    return databaseUrl;
}

const createPrismaAdapter = (databaseUrl: string | undefined): PrismaPg => 
{
    const prismaAdapter = new PrismaPg({ connectionString: databaseUrl });
    return prismaAdapter;
}

const createPrismaClient = (adapter: PrismaPg): PrismaClient => 
{
    const prismaClient = new PrismaClient({ adapter });
    return prismaClient;
}

const savePrismaClient = (prismaClient: PrismaClient) =>
{
    prismaDevelopmentReloadsStorage.prisma = prismaClient;
}

const savePrismaClientForNextReload = (prismaClient: PrismaClient): void => 
{
    const isNotProduction = process.env.NODE_ENV !== 'production';

    if (isNotProduction)
        savePrismaClient(prismaClient);
}

const getExistingPrismaClient = () => 
{
    const existingPrismaClient = prismaDevelopmentReloadsStorage.prisma;

    return {existingPrismaClient};
}

const getPrismaClient = (): PrismaClient => 
{
    const {existingPrismaClient} = getExistingPrismaClient();

    if (existingPrismaClient)
        return existingPrismaClient;

    const databaseUrl = getDatabaseUrl();

    const prismaAdapter = createPrismaAdapter(databaseUrl);
    const prismaClient = createPrismaClient(prismaAdapter);
    savePrismaClientForNextReload(prismaClient);

    return prismaClient;
}

export const prisma = getPrismaClient();