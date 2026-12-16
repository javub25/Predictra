import { ArrowUpIcon } from "lucide-react";
import { Button } from "@/shared/components/atoms";
import type { ChatFormEvents } from "@/features/Chatbot/data/ChatbotForm.events.data";

type ChatbotFormProps = {
    value: string;
    setValue: (value: string) => void;
    events: ChatFormEvents;
};

export const ChatbotForm = ({ value, setValue, events }: ChatbotFormProps) => {
    return (
        <div className="px-3 pt-2 pb-3 sm:px-6 sm:pb-6">
            <form
                className="mx-auto w-full max-w-2xl"
                onSubmit={events.handleSubmit}>
                    
                <div className="flex items-center justify-between rounded-3xl border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-ring/70 focus-within:shadow-md focus-within:ring-3 focus-within:ring-ring/15">

                    <label htmlFor="chat-input" className="sr-only">Message</label>
                    <textarea
                        id="chat-input"
                        rows={1}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onKeyDown={events.handleKeyDown}
                        placeholder="Share your questions..."
                        className="block max-h-48 min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-base outline-none field-sizing-content placeholder:text-muted-foreground sm:text-sm"
                    />
                    <div className="px-4">
                        <Button
                            type="submit"
                            size="icon"
                            disabled={!events.session.canSend}
                            aria-label="Send message"
                            className="rounded-full transition-transform duration-150 hover:scale-105 active:scale-95"
                        >
                            <ArrowUpIcon />
                        </Button>
                    </div>
                </div>
                <p className="mt-2 hidden text-center text-xs text-muted-foreground sm:block">
                    Press Enter to send · Shift + Enter for a new line
                </p>
            </form>
        </div>
    );
};