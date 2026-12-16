import {useChat} from "@ai-sdk/react";
import {DefaultChatTransport} from 'ai';

export function useChatbot() 
{
    const apiRouter = '/api/prediction';

    const chat = useChat({
        transport: new DefaultChatTransport({
            api: apiRouter,
        })
    });    
    return chat;
}  