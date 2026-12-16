import {
    streamText,
    createGateway,
    type LanguageModel,
    convertToModelMessages,
    type UIMessage,
    toUIMessageStream,
    createUIMessageStreamResponse
} from 'ai';

import { createOllama } from 'ollama-ai-provider-v2';
import { LanguageDetector } from '@prospectbase/lingua';
import { predictionPromptValidation } from '@/app/api/prediction/prediction.validation';
import { PolymarketData } from '@/app/api/_providers/polymarket/polymarket.data';

import {
    type AnswerSectionHeadings,
    type ReplyLanguage,
    DEFAULT_REPLY_LANGUAGE,
    REPLY_LANGUAGES_BY_ISO_CODE,
    SUPPORTED_LANGUAGE_CODES,
    getLanguageDirective,
    isSupportedLanguageCode,
} from '@/features/Prediction/data/languages.data';

const MINIMUM_CONFIDENCE_GAP_BETWEEN_TOP_LANGUAGES = 0.1;

let sharedLanguageDetector: LanguageDetector | undefined;

function getLanguageDetector(): LanguageDetector {
    sharedLanguageDetector ??= new LanguageDetector(SUPPORTED_LANGUAGE_CODES, {
        minimumRelativeDistance: MINIMUM_CONFIDENCE_GAP_BETWEEN_TOP_LANGUAGES,
    });
    return sharedLanguageDetector;
}

export function getReplyLanguage(latestQuestion: string): ReplyLanguage {
    const { language: detectedLanguageCode } = getLanguageDetector().detect(latestQuestion);

    if (!isSupportedLanguageCode(detectedLanguageCode)) {
        return DEFAULT_REPLY_LANGUAGE;
    }

    return REPLY_LANGUAGES_BY_ISO_CODE[detectedLanguageCode];
}

const agentEnvironment = 
{
    apiKey: process.env.AI_GATEWAY_API_KEY,
    url: process.env.OLLAMA_BASE_URL,
    model: process.env.OLLAMA_MODEL ?? 'qwen3:1.7b'
}

function getLanguageModel(): LanguageModel {
    const { apiKey, url, model } = agentEnvironment;

    if (apiKey) {
        return createGateway({ apiKey })(model);
    }

    return createOllama({ baseURL: url })(model);
}

const MAX_ANSWER_TOKENS = 600;
const TEMPERATURE_KEEPING_ANSWERS_CLOSE_TO_SOURCES = 0.2;
const ANSWER_DIRECTLY_WITHOUT_THINKING_STEP = 'none';

export class PredictionAgent {

    private readonly model = getLanguageModel();

    private getScope(): string 
    {
        const scopeMessage = `SCOPE: you only cover three domains: sports, politics and cryptocurrency.
        If the question is about anything else, say that it is outside your scope.`;
        return scopeMessage;
    }

    private getRules(): string {
        const rules = `
         Use ONLY the numbered SOURCES below.
        - Every number, date or name you state must come from a source. 
        - Never calculate or invent a probability yourself. 
        - Only call something a confirmed result if a source says it has resolved. 
        If a source says trading ended and it awaits resolution, say the result is not confirmed yet.
        - ESSENTIAL: the SOURCES are in English, but every piece of data you take from them (market titles, outcome names, statuses, month names, labels) must be translated into the reply language given under LANGUAGE REPLY. 
        Only proper names (people, parties, teams) stay as they are.
        `
        return rules;
    }

    private getAnswerFormat(sectionHeadings: AnswerSectionHeadings): string {
        return `
        ## ${sectionHeadings.directAnswer}
        One or two sentences: the most likely outcome and its market-implied probability, with the source number.

        ## ${sectionHeadings.marketData}`
    }

    private getInstructions(sourcesForPrompt: string, replyLanguage: ReplyLanguage): string
    {
        const { sectionHeadings } = replyLanguage;
        const languageDirective = getLanguageDirective(replyLanguage);

        const instructions = `
            Today is ${new Date()}
            You are a prediction-market analyst. You explain how likely real-world outcomes are, based on live Polymarket prices.
            ${this.getScope()}
            ${this.getRules()}
            ${this.getAnswerFormat(sectionHeadings)}

            LANGUAGE REPLY:
            ${languageDirective}

            SOURCES:
            ${sourcesForPrompt}
        `
        return instructions;
    }

    private async getStreamingResponse(messages: UIMessage[], instructions: string) {
        return streamText({
            model: this.model,
            system: instructions,
            messages: await convertToModelMessages(messages),
            maxOutputTokens: MAX_ANSWER_TOKENS,
            temperature: TEMPERATURE_KEEPING_ANSWERS_CLOSE_TO_SOURCES,
            reasoning: ANSWER_DIRECTLY_WITHOUT_THINKING_STEP,
        });
    }

    private async getUserRequest(req: Request): Promise<UIMessage>
    {
        const { messages }: { messages: UIMessage[] } = await req.json();

        const lastUserMessage = messages.length - 1;

        const userRequest = messages[lastUserMessage];

        return userRequest;
    }

    private getPromptText(userRequest: UIMessage): string
    {
        const { parts } = userRequest;

        const textPart = parts.find((part) => part.type === 'text');

        return textPart?.text ?? '';
    }

    private getValidationStatus(promptText: string)
    {
        const validationStatus = predictionPromptValidation.safeParse(promptText);

        if(!validationStatus.success)
        {
             return Response.json({
                error: 'INVALID_PROMPT_MESSAGE',
            }, { status: 400 });
        }
    }

    public async streamMessageResponse(req: Request)
    {
        const userRequest = await this.getUserRequest(req);

        const promptText = this.getPromptText(userRequest);

        const validationResponse = this.getValidationStatus(promptText);

        if(validationResponse)
        {
            return validationResponse;
        }

        const sourcesForPrompt = await new PolymarketData().getSourcesForPrompt(promptText);

        const replyLanguage = getReplyLanguage(promptText);

        const instructions = this.getInstructions(sourcesForPrompt, replyLanguage);

        const result = await this.getStreamingResponse([userRequest], instructions);

        return createUIMessageStreamResponse({
            stream: toUIMessageStream({ stream: result.stream }),
        });
    }
}
