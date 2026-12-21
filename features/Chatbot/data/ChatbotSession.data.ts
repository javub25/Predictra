import { useChat } from '@ai-sdk/react';

type ChatbotType = ReturnType<typeof useChat>;
type ChatbotStatus = ChatbotType['status'];

export class ChatbotSession
{
    private static readonly STATUS_LABELS: Record<ChatbotStatus, string> = {
        ready: "Suitable feedback for any person",
        submitted: "Checking the response…",
        streaming: "Writing a reply…",
        error: "Something went wrong",
    };

    constructor(
        private readonly chat: ChatbotType,
        private readonly input: string,
    ) {}

    private getChatSession(): ChatbotType {
        return this.chat;
    }
    
    private getChatStatus(): ChatbotStatus {
        return this.getChatSession().status;
    }

    public isChatBusy(): boolean {
        return this.getChatStatus() === 'submitted' || this.getChatStatus() === 'streaming';
    }

    private isChatError(): boolean {
        const chatStatus = this.getChatStatus();
        return chatStatus === 'error';
    }

    public getErrorStatus(): string 
    {
        if (this.isChatError()) 
            return 'bg-destructive';

        if (this.isChatBusy()) 
            return 'animate-pulse bg-amber-500';
        
        return 'bg-emerald-500';
    }

    get hasMessages(): boolean {

        const chatSession = this.getChatSession();

        const hasMessageLength = chatSession.messages.length > 0;

        return hasMessageLength;
    }

    get canSend(): boolean {

        const hasFormInputWritten = this.input.trim().length > 0;

        const isChatAvailable = !this.isChatBusy();

        return isChatAvailable && hasFormInputWritten;
    }

    get statusLabel(): string {
        return ChatbotSession.STATUS_LABELS[this.getChatStatus()];
    }

    public sendMessage(): void {
        this.getChatSession().sendMessage({ text: this.input });
    }

    sendQuestion = (question: string): void => {
        if (this.isChatBusy())
            return;

        this.getChatSession().sendMessage({ text: question });
    };

    private stopChatSession(): void {
        this.getChatSession().stop();
    }

    private clearSessionMessages(): void {
        this.getChatSession().setMessages([]);
    }
    private clearSessionError(): void {
        this.getChatSession().clearError();
    }

    reset = (): void => {    
        if (this.isChatBusy()) {
            this.stopChatSession();
        }
        this.clearSessionMessages();
        this.clearSessionError();
    };
}
