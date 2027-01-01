import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { PolymarketHttp } from '@/app/api/_providers/polymarket/polymarket.http';
import { ShareCardContentBuilder, type ShareCardContent } from './shareCard.content';
import { ShareCardElementBuilder } from './shareCard.element';

const SHARE_CARD_LOGO = {
    FILE_PATH: join(process.cwd(), 'app/api/image/assets/predictra-logo.svg'),
    FILE_ENCODING: 'base64',
    DATA_URI_PREFIX: 'data:image/svg+xml;base64,',
} as const;

export class ShareImageGenerator
{
    private static readonly IMAGE_SIZE = { width: 1200, height: 630 };
    private static readonly IMAGE_CACHE_SECONDS = 300;

    private static logoDataUriPromise: Promise<string> | undefined;

    private static async readLogoAsDataUri(): Promise<string>
    {
        const logoFileInBase64 = await readFile(SHARE_CARD_LOGO.FILE_PATH, SHARE_CARD_LOGO.FILE_ENCODING);
        const logoDataUri = `${SHARE_CARD_LOGO.DATA_URI_PREFIX}${logoFileInBase64}`;

        return logoDataUri;
    }

    private static loadLogoDataUri(): Promise<string>
    {
        this.logoDataUriPromise ??= this.readLogoAsDataUri();

        return this.logoDataUriPromise;
    }

    private static getCacheHeader() 
    {
        const cacheSeconds = this.IMAGE_CACHE_SECONDS;
        const publicCacheDirective = `public`;
        const cacheHeader = `${publicCacheDirective}, max-age=${cacheSeconds}`;

        return cacheHeader;
    }

    private static async createShareImage(shareCardContent: ShareCardContent): Promise<ImageResponse>
    {
        const cacheHeader = this.getCacheHeader();
        const logoDataUri = await this.loadLogoDataUri();

        const shareCardElement = ShareCardElementBuilder.createShareCardElement(shareCardContent, logoDataUri);
        const shareImage = new ImageResponse(shareCardElement, {
            ...this.IMAGE_SIZE,
            headers: { 'Cache-Control': cacheHeader },
        });

        return shareImage;
    }

    public static async generateShareImage(marketId: string): Promise<ImageResponse>
    {
        const polymarketHttp = new PolymarketHttp();
        const event = await polymarketHttp.getEventById(marketId);
        const shareCardContent = ShareCardContentBuilder.buildShareCardContent(event);
        const generateImage = this.createShareImage(shareCardContent);

        return generateImage;
    }
}
