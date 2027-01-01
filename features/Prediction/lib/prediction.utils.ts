const DIACRITICS = /[̀-ͯ]/g;
const NON_ALPHANUMERIC_CHARACTERS = /[^\p{L}\p{N}]+/gu;

const separateAccentsFromLetters = (text: string): string => text.normalize('NFD');

const removeTextAccents = (text: string): string => text.replace(DIACRITICS, '');

const convertToLowerCase = (text: string): string => text.toLowerCase();

const replaceSymbolsWithSpaces = (text: string): string => text.replace(NON_ALPHANUMERIC_CHARACTERS, ' ');

const removeSpacesAtBothEnds = (text: string): string => text.trim();

export const normalizeText = (text: string): string => 
{
    const textWithSeparatedAccents = separateAccentsFromLetters(text);
    const textWithoutAccents = removeTextAccents(textWithSeparatedAccents);
    const lowerCaseText = convertToLowerCase(textWithoutAccents);
    const textWithoutSymbols = replaceSymbolsWithSpaces(lowerCaseText);

    return removeSpacesAtBothEnds(textWithoutSymbols);
}
