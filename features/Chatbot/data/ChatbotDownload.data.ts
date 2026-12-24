import type { ChatbotMessageData } from './ChatbotMessage.data';

const SHARE_IMAGE_ROUTE = '/api/image';
const SHARE_IMAGE_MARKET_PARAMETER = 'market';
const SHARE_IMAGE_FILE_PREFIX = 'predictra-prediction';
const SHARE_IMAGE_FILE_EXTENSION = 'png';

export interface PredictionMessageMetadata {
    shareMarketId?: string;
}

const isPredictionMessageMetadata = (metadata: unknown): metadata is PredictionMessageMetadata =>
    typeof metadata === 'object' && metadata !== null;

export class ChatbotDownloadData
{
    constructor(
        private readonly message: ChatbotMessageData,
    ) {}

    private getMessageMarketId(): string | undefined
    {
        const { metadata } = this.message;
        const messageMarketId = isPredictionMessageMetadata(metadata) ? metadata.shareMarketId : undefined;

        return messageMarketId;
    }

    private getDownloadImageConditions()
    {
        const isMessageNotPending = !this.message.isPending;
        const isMessageHasText = this.message.hasText;
        const isMessageNotUser = !this.message.isUser

        const isFinishedAnswer = isMessageNotUser && isMessageHasText && isMessageNotPending;

        return {isFinishedAnswer};
    }

    private isMessageMarketAvailable(): boolean
    {
        const messageMarketId = this.getMessageMarketId();

        return Boolean(messageMarketId);
    }

    get canDownloadShareImage(): boolean
    {
        const hasShareMarket = this.isMessageMarketAvailable();
        const {isFinishedAnswer} = this.getDownloadImageConditions();

        const canDownloadImage = isFinishedAnswer && hasShareMarket;

        return canDownloadImage;
    }

    get shareImageUrl(): string
    {
        const messageMarketId = this.getMessageMarketId() ?? '';

        const searchParameters = new URLSearchParams({
            [SHARE_IMAGE_MARKET_PARAMETER]: messageMarketId
        });

        const shareImageUrl = `${SHARE_IMAGE_ROUTE}?${searchParameters}`;

        return shareImageUrl;
    }

    get shareImageFileName(): string
    {
        const messageMarketId = this.getMessageMarketId();

        const shareImageFileName = `${SHARE_IMAGE_FILE_PREFIX}-${messageMarketId}.${SHARE_IMAGE_FILE_EXTENSION}`;

        return shareImageFileName;
    }
}