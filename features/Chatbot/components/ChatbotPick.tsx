"use client";

import type { ReactNode } from "react";
import { CheckIcon, CircleAlertIcon, RotateCcwIcon, SaveIcon } from "lucide-react";
import { authClient } from "@/app/api/auth/client";
import { ChatbotMessageData } from "@/features/Chatbot/data/ChatbotMessage.data";
import { ChatbotPickData } from "@/features/Chatbot/data/ChatbotPick.data";
import { useSavePick } from "@/features/Chatbot/components/useSavePick";
import { useUserPick } from "@/features/Chatbot/components/useUserPick";
import { Button } from "@/shared/components/atoms";

type ChatbotPickProps = {
    chatMessage: ChatbotMessageData;
};

type ChatbotPickButtonsProps = {
    question: string;
    outcomes: string[];
    selectedIndex: number | null;
    isLocked: boolean;
    onSelect: (index: number) => void;
};

type ChatbotPickSaveProps = {
    isDisabled: boolean;
    isSaved: boolean;
    hasFailed: boolean;
    isRejected: boolean;
    onSave: () => void;
};

type ChatbotPickRejectedProps = Pick<ChatbotPickSaveProps, "isDisabled" | "onSave">;

type ChatbotPickQuestionProps = {
    question: string;
    children: ReactNode;
};

const PICK_REJECTED_LABEL = "Pick not saved. Ask for a new prediction";

const ChatbotPickButtons = ({ question, outcomes, selectedIndex, isLocked, onSelect }: ChatbotPickButtonsProps) => (
    <ul className="flex flex-wrap gap-2" aria-label={question}>
        {outcomes.map((outcome, index) => (
            <li key={`${outcome}-${index}`}>
                <Button
                    type="button"
                    variant={index === selectedIndex ? "default" : "outline"}
                    size="sm"
                    className="rounded-full"
                    aria-pressed={index === selectedIndex}
                    disabled={isLocked}
                    onClick={() => onSelect(index)}>
                    {outcome}
                </Button>
            </li>
        ))}
    </ul>
);

const ChatbotPickSaved = () => (
    <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className="rounded-full disabled:opacity-100"
        aria-label="Pick saved"
        disabled>
        <CheckIcon className="text-green-600" />
    </Button>
);

const ChatbotPickRejected = ({ isDisabled, onSave }: ChatbotPickRejectedProps) => (
    <Button
        type="button"
        variant="destructive"
        size="icon-sm"
        className="rounded-full"
        aria-label={PICK_REJECTED_LABEL}
        title={PICK_REJECTED_LABEL}
        disabled={isDisabled}
        onClick={onSave}>
        <CircleAlertIcon className="text-red-600" />
    </Button>
);

const ChatbotPickSave = ({ isDisabled, isSaved, hasFailed, isRejected, onSave }: ChatbotPickSaveProps) =>
{
    if (isSaved)
        return <ChatbotPickSaved />;

    if (isRejected)
        return <ChatbotPickRejected isDisabled={isDisabled} onSave={onSave} />;

    return (
        <Button 
            type="button" 
            size="icon-sm" 
            className="rounded-full" 
            aria-label={hasFailed ? "Try again" : "Save pick"} 
            disabled={isDisabled}
            onClick={onSave}>
            {hasFailed ? <RotateCcwIcon /> : <SaveIcon />}
        </Button>
    );
};

const ChatbotPickQuestion = ({ question, children }: ChatbotPickQuestionProps) => (
    <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{question}</p>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
);

export const ChatbotPick = ({ chatMessage }: ChatbotPickProps) =>
{
    const { data: session } = authClient.useSession();
    const { selectedIndex, onSelect, isSaveDisabled } = useUserPick();
    const pickData = new ChatbotPickData(chatMessage);
    const pickRequest = pickData.getPickRequest(selectedIndex);
    const { isLocked, isSaved, hasFailed, isRejected, onSave } = useSavePick(pickRequest);
    const { question, chatbotOutcomes, canUserPick } = pickData;

    const isNotAvailable = !session || !canUserPick;

    if (isNotAvailable)
        return null;

    return (
        <ChatbotPickQuestion question={question}>
            <ChatbotPickButtons
                question={question}
                outcomes={chatbotOutcomes}
                selectedIndex={selectedIndex}
                isLocked={isLocked}
                onSelect={onSelect}
            />
            <ChatbotPickSave 
                isDisabled={isSaveDisabled || isLocked} 
                isSaved={isSaved}
                hasFailed={hasFailed}
                isRejected={isRejected}
                onSave={onSave} 
            />
        </ChatbotPickQuestion>
    );
};