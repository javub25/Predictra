import { MessageCircleDashedIcon, RotateCwIcon } from "lucide-react";

import { Button, Marker, MarkerContent, MarkerIcon } from "@/shared/components/atoms";
import { SpeechBubble, SpeechBubbleContent, Message, MessageContent } from "@/shared/components/molecules";
import {
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    MessageScrollerViewport,
} from "@/shared/components/organisms";

import { ChatbotAvatar } from "@/features/Chatbot/components/ChatbotAvatar";
import { ChatbotExampleQuestions, EXAMPLE_QUESTIONS } from "@/features/Chatbot/components/ChatbotExampleQuestions";
import { ChatbotMessageData, ChatbotMessagePresentation } from "@/features/Chatbot/data/ChatbotMessage.data";
import { ChatbotDownload } from "@/features/Chatbot/components/ChatbotDownload";
import { ChatbotPick } from "@/features/Chatbot/components/ChatbotPick";
import { ChatbotSession } from "@/features/Chatbot/data/ChatbotSession.data";
import type {
    ChatbotMessageErrorProps,
    ChatbotMessagePartsProps,
    ChatbotMessageProps,
    ChatbotMessageQuestionProps,
    ChatbotMessageProviderProps,
    ChatbotMessageScrollerProps,
} from "@/features/Chatbot/components/ChatbotMessage.types";

export const ChatbotMessageProvider = ({ children }: ChatbotMessageProviderProps) => (
    <MessageScrollerProvider autoScroll>{children}</MessageScrollerProvider>
);

const ChatbotMessageThinking = () => (
    <Marker className="min-h-8">
        <MarkerContent className="shimmer">Generating response…</MarkerContent>
    </Marker>
);

const ChatbotMessageParts = ({ chatMessage, presentation }: ChatbotMessagePartsProps) =>
{
    return (
        <SpeechBubble
            variant={presentation.bubbleVariant}
            align={presentation.align}
            className={presentation.bubbleClassName}>
            <SpeechBubbleContent className={presentation.bubbleContentClassName}>
                {chatMessage.textParts.map((part, index) => (
                    <span key={index}>{part.text}</span>
                ))}
            </SpeechBubbleContent>
        </SpeechBubble>
    )
}

export const ChatbotMessage = ({ message, isPending }: ChatbotMessageProps) => {
    const chatMessage = new ChatbotMessageData(message, isPending);
    const presentation = new ChatbotMessagePresentation(chatMessage);

    return (
        <MessageScrollerItem
            messageId={chatMessage.id}
            scrollAnchor={chatMessage.isUser}
            className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">

            <Message align={presentation.align} className="gap-3">
                {!chatMessage.isUser && <ChatbotAvatar />}
                <MessageContent>
                    {chatMessage.isStreamingPlaceholder && <ChatbotMessageThinking />}

                    {chatMessage.hasText && (
                        <ChatbotMessageParts
                            chatMessage={chatMessage}
                            presentation={presentation}
                        />
                    )}

                    <ChatbotPick chatMessage={chatMessage} />
                    <ChatbotDownload chatMessage={chatMessage} />
                </MessageContent>
            </Message>
        </MessageScrollerItem>
    );
};

export const ChatbotPendingMessage = () => (
    <MessageScrollerItem messageId="pending-response" className="animate-in fade-in-0 duration-300">
        <Message className="gap-3">
            <ChatbotAvatar />
            <MessageContent>
                <ChatbotMessageThinking />
            </MessageContent>
        </Message>
    </MessageScrollerItem>
);

const ChatbotMessageQuestion = ({ onSelectQuestion, disabled }: ChatbotMessageQuestionProps) => (
    <div className="my-auto flex flex-col items-center gap-8 py-10 text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
        <div className="flex size-14 items-center justify-center rounded-2xl border bg-muted/50 text-foreground shadow-xs">
            <MessageCircleDashedIcon className="size-6" />
        </div>
        <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                Ask predictions about sports, politics and crypto.
            </h2>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground text-pretty">
                Pick an example question or write your own below.
            </p>
        </div>
        <ChatbotExampleQuestions
            {...EXAMPLE_QUESTIONS}
            disabled={disabled}
            onSelect={onSelectQuestion}
        />
    </div>
);

const ChatbotMessagesMarker = () => 
{
    return (
        <Marker variant="separator" className="text-xs">
            <MarkerContent>New conversation</MarkerContent>
        </Marker>
    )
}

const ChatbotMessageError = ({ onRetry }: ChatbotMessageErrorProps) => (
    <MessageScrollerItem messageId="chat-error" className="animate-in fade-in-0 duration-300">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3">
            <Marker className="w-auto flex-1 text-destructive">
                <MarkerIcon>
                    <MessageCircleDashedIcon />
                </MarkerIcon>
                <MarkerContent>I couldn&apos;t get a response. Please try again.</MarkerContent>
            </Marker>
            <Button variant="outline" size="sm" onClick={onRetry} className="rounded-full">
                <RotateCwIcon data-icon="inline-start" />
                Retry
            </Button>
        </div>
    </MessageScrollerItem>
);

export const ChatbotMessageScroller = ({ useChat }: ChatbotMessageScrollerProps) => {
    const session = new ChatbotSession(useChat, '');
    const lastMessage = ChatbotMessageData.getLastChatMessage(useChat.messages);

    return (
        <MessageScroller className="flex-1">
            <MessageScrollerViewport aria-label="Conversation">
                <MessageScrollerContent className="mx-auto w-full max-w-2xl px-4 pt-6 pb-10 sm:px-6">
                    {!session.hasMessages && (
                        <ChatbotMessageQuestion
                            onSelectQuestion={session.sendQuestion}
                            disabled={session.isChatBusy()}
                        />
                    )}

                    {session.hasMessages && <ChatbotMessagesMarker />}

                    {useChat.messages.map((message) => (
                        <ChatbotMessage
                            key={message.id}
                            message={message}
                            isPending={session.isChatBusy() &&message.id === lastMessage?.id}
                        />
                    ))}

                    {useChat.status === 'submitted' && lastMessage?.role === 'user' && (
                        <ChatbotPendingMessage />
                    )}

                    {useChat.error && 
                        <ChatbotMessageError onRetry={() => useChat.regenerate()} />
                    }
                </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton className="rounded-full shadow-md" />
        </MessageScroller>
    );
};
