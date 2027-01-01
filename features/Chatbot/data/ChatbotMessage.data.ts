import type { TextUIPart, UIMessage } from 'ai';

type ChatbotMessageAlign = 'start' | 'end';
type ChatbotBubbleVariant = 'default' | 'ghost';

export class ChatbotMessageData
{
    constructor(
        private readonly message: UIMessage,
        readonly isPending: boolean,
    ) {}

    static getLastChatMessage(messages: UIMessage[]): UIMessage | undefined {
        return messages.at(-1);
    }

    private getParts(): UIMessage['parts'] {
        return this.message.parts;
    }

    get id(): string {
        return this.message.id;
    }

    get isUser(): boolean {
        return this.message.role === 'user';
    }

    get textParts(): TextUIPart[] {
        return this.getParts().filter((part): part is TextUIPart => part.type === 'text');
    }

    get hasText(): boolean {
        return this.textParts.some((part) => part.text.length > 0);
    }

    get isStreamingPlaceholder(): boolean {
        return !this.isUser && !this.hasText && this.isPending;
    }

    get isFinishedAnswer(): boolean
    {
        const isAnswer = !this.isUser;
        const hasText = this.hasText;
        const isNotPending = !this.isPending;
        const isFinished = hasText && isNotPending;
        
        return isAnswer && isFinished;
    }

    get metadata(): UIMessage['metadata'] {
        return this.message.metadata;
    }
}

export class ChatbotMessagePresentation
{
    constructor(
        private readonly message: ChatbotMessageData,
    ) {}

    get align(): ChatbotMessageAlign
    {
        let align: ChatbotMessageAlign = 'start';

        if(this.message.isUser)
        {
            align = 'end';
        }

        return align;
    }

    get bubbleVariant(): ChatbotBubbleVariant {
        return this.message.isUser ? 'default' : 'ghost';
    }

    get bubbleClassName(): string {
        return this.message.isUser ? 'max-w-[85%] sm:max-w-[75%]' : 'pt-1.5';
    }

    get bubbleContentClassName(): string
    {
        return this.message.isUser
            ? 'rounded-2xl rounded-br-md px-4 py-2.5 whitespace-pre-wrap shadow-xs'
            : 'text-[0.9375rem] leading-7 whitespace-pre-wrap text-foreground';
    }
}
