const DIACRITICS = /[̀-ͯ]/g;
const NON_ALPHANUMERIC_CHARACTERS = /[^\p{L}\p{N}]+/gu;

export const normalizeText = (text: string): string =>
    text
        .normalize('NFD')
        .replace(DIACRITICS, '')
        .toLowerCase()
        .replace(NON_ALPHANUMERIC_CHARACTERS, ' ')
        .trim();
