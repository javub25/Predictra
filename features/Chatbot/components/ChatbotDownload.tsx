import { DownloadIcon } from "lucide-react";
import { buttonVariants } from "@/shared/components/atoms";
import { ChatbotDownloadData } from "@/features/Chatbot/data/ChatbotDownload.data";
import { ChatbotMessageData } from "@/features/Chatbot/data/ChatbotMessage.data";
type ChatbotMessageShareDownloadProps = {
    chatMessage: ChatbotMessageData;
};

const ChatbotDownloadLink = ({ download }: { download: ChatbotDownloadData }) =>
{
    const downloadLinkClasses = buttonVariants({ variant: "outline", size: "sm", className: "w-fit rounded-full" });
    const {shareImageUrl, shareImageFileName} = download;

    return (
     <a
        href={shareImageUrl}
        download={shareImageFileName}
        className={downloadLinkClasses}>

        <DownloadIcon data-icon="inline-start" />
            Download image
        </a>
    )
}

export const ChatbotDownload = ({ chatMessage }: ChatbotMessageShareDownloadProps) =>
{
    const download = new ChatbotDownloadData(chatMessage);

    const isNoDownloadImage = !download.canDownloadShareImage;

    if(isNoDownloadImage)
    {
        return null;
    }

    return <ChatbotDownloadLink download={download}/>
};