import type { KeyboardEvent, SubmitEvent, SyntheticEvent } from 'react';
import type { ChatbotSession } from '@/features/Chatbot/data/ChatbotSession.data';

export class ChatFormEvents
{
    constructor(
        public readonly session: ChatbotSession,
        private readonly setValue: (value: string) => void,
    ) {}

    private clearInput(): void {
        this.setValue('');
    }

    private isSubmitKey(e: KeyboardEvent<HTMLTextAreaElement>): boolean 
    {
        const isEnterKey = e.key === 'Enter';
        const isNotShiftKeyPressed = !e.shiftKey;
        const isNotUserFinishedTextInput = !e.nativeEvent.isComposing;

        return isEnterKey && isNotShiftKeyPressed && isNotUserFinishedTextInput
    }

    private preventDefaultSubmit<T extends SyntheticEvent>(event: T): void {
        event.preventDefault();
    }

    handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
        this.preventDefaultSubmit(event)

        this.session.sendMessage();
        this.clearInput();
    };

    handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {

        const isNotSubmitKey = !this.isSubmitKey(event)
        const canSendMessage = this.session.canSend;
         
        if (isNotSubmitKey) 
            return;

        this.preventDefaultSubmit(event)

        
        if (canSendMessage) 
            event.currentTarget.form?.requestSubmit();
    };
}
