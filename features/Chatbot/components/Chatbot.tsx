"use client";

import { PlusIcon } from "lucide-react";

import { AuthMenuContainer } from "@/features/Auth";
import { useChatbot } from "@/features/Chatbot/components/useChatbot";
import { useInput } from "@/features/Chatbot/components/useInput";
import { ChatbotSession } from "@/features/Chatbot/data/ChatbotSession.data";
import { ChatFormEvents } from "@/features/Chatbot/data/ChatbotForm.events.data";
import { ChatbotHeaderAvatar } from "@/features/Chatbot/components/ChatbotAvatar";
import { ChatbotMessageProvider, ChatbotMessageScroller } from "@/features/Chatbot/components/ChatbotMessage";
import { ChatbotForm } from "@/features/Chatbot/components/ChatbotForm";
import { Button } from "@/shared/components/atoms";

export const Chatbot = () =>
{
    const useChat = useChatbot();
    const { value, setValue } = useInput();
    const session = new ChatbotSession(useChat, value);
    const formEvents = new ChatFormEvents(session, setValue);

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
                <ChatbotHeaderAvatar />
                <div className="min-w-0 leading-tight">
                    <h1 className="truncate text-sm font-semibold tracking-tight">Prediction assistant</h1>
                    <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <span
                            aria-hidden
                            className={`inline-block size-1.5 rounded-full transition-colors ${session.getErrorStatus()}`}
                        />
                        <span aria-live="polite">{session.statusLabel}</span>
                    </p>
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={session.reset}
                    disabled={!session.hasMessages}
                    className="rounded-full text-muted-foreground hover:text-foreground"
                >
                    <PlusIcon data-icon="inline-start" />
                    <span className="hidden sm:inline">New chat</span>
                    <span className="sr-only sm:hidden">New chat</span>
                </Button>
                <AuthMenuContainer />
            </div>
        </header>

        <ChatbotMessageProvider>
            <ChatbotMessageScroller useChat={useChat} />
        </ChatbotMessageProvider>

        <ChatbotForm value={value} setValue={setValue} events={formEvents} />
    </div>
  );
}
