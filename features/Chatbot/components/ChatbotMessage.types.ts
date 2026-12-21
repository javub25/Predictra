import type { ReactNode } from "react";
import type { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";

import type {
    ChatbotMessageData,
    ChatbotMessagePresentation,
} from "@/features/Chatbot/data/ChatbotMessage.data";

export type ChatbotMessageProviderProps = {
    children: ReactNode;
};

export type ChatbotMessageProps = {
    message: UIMessage;
    isPending: boolean;
};

export type ChatbotMessagePartsProps = {
    chatMessage: ChatbotMessageData;
    presentation: ChatbotMessagePresentation;
};

export type ChatbotMessageErrorProps = {
    onRetry: () => void;
};

export type ChatbotMessageQuestionProps = {
    onSelectQuestion: (question: string) => void;
    disabled: boolean;
};

export type ChatbotMessageScrollerProps = {
    useChat: ReturnType<typeof useChat>;
};
