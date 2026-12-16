import { MessageCircleDashedIcon } from "lucide-react";

import { MessageAvatar } from "@/shared/components/molecules";

export const ChatbotAvatar = () => (
    <MessageAvatar className="size-8 self-start border bg-background text-foreground">
        <MessageCircleDashedIcon className="size-4" />
    </MessageAvatar>
);

export const ChatbotHeaderAvatar = () => (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
        <MessageCircleDashedIcon className="size-4.5" />
    </div>
);
