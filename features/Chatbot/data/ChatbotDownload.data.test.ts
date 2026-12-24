import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';
import { ChatbotMessageData } from './ChatbotMessage.data';
import { ChatbotDownloadData } from './ChatbotDownload.data';

describe('When an assistant answer contains a share market', () =>
{
    const SHARE_MARKET_ID = '1263375';

    const createDownloadData = (): ChatbotDownloadData => {
        const message = {
            id: '2',
            role: 'assistant',
            metadata: { shareMarketId: SHARE_MARKET_ID },
            parts: [{ type: 'text', text: 'Real Madrid 34%' }],
        } as UIMessage;

        return new ChatbotDownloadData(new ChatbotMessageData(message, false));
    };

    it('it should point to the share image route for that market', () =>
    {
        const shareImageUrl = createDownloadData().shareImageUrl;

        expect(shareImageUrl).toBe(`/api/image?market=${SHARE_MARKET_ID}`);
    });

    it('it should allow downloading the share card once the answer is finished', () =>
    {
        const canDownload = createDownloadData().canDownloadShareImage;

        expect(canDownload).toBe(true);
    });
});
