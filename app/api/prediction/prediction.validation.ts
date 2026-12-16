import {z} from "zod";

const SINGLE_WORD_CONTAINING_NUMBERS = /^[a-zA-Z]*\d[a-zA-Z0-9]*$/;

export const predictionPromptValidation = z.string()
    .trim()
    .min(5, 'At least 5 characters required')
    .refine(
        message => !SINGLE_WORD_CONTAINING_NUMBERS.test(message),
    );
