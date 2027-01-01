import type { CryptocurrencyModel, CryptoProbability, ForecastMonthModel } from './crypto.model';

export const CRYPTOCURRENCY_CONFIG = {
    predictionTypes: {
        price: 'price-forecast',
        generalCrypto: 'crypto-market',
    } satisfies Record<string, CryptoProbability['type']>,

    names: {
        inTitle: {
            bitcoin: /\b(bitcoin(?! (?:cash|sv)\b)|btc)\b/,
            ethereum: /\b(ethereum(?! classic\b)|ether|eth(?! zurich\b))\b/,
        } satisfies Record<CryptocurrencyModel, RegExp>,
    },

    words: {
        crypto:
            /\b(crypto(?! com arena\b)|cryptos|cryptocurrency|cryptocurrencies|cripto|criptos|criptomonedas?|altcoins?|memecoins?|stablecoins?|bitcoin|btc|ethereum|ether|eth(?! zurich\b)|solana|xrp|dogecoin|cardano|litecoin|bnb)\b/,

        prediction:
            /\b(will|going to|next|predictions?|forecasts?|odds|chances?|probability|(by|before)\b.*\b20\d{2}|sera|habra|aprobara|proxim[oa]|prediccion(es)?|pronosticos?|probabilidad)\b/,

        price:
            /\b(prices?|worth|hits?|reach|reaches|above|below|between|(over|under|less than|greater than) \d\w*|up or down|dips?|drops?|falls?|rises?|crash|surpass|exceed|cross|all time high|ath|precios?|llegara|alcanzara|superara|subira|bajara|caera|valdra)\b/,

        topicsOtherThanPrice:
            /\b(dominance|market cap|market capitalization|capitalizacion|etfs?|inflows?|outflows?|hash ?rate|reserves?|reservas?|holdings?|treasury|microstrategy|gas|supply)\b/,
    },

    price: {
        possibleTargetPrice:
            /(\$)?\s?(\d+(?:[.,]\d+)*)\s?(million|millón|millon|mil|k|m)?(?![\p{L}\d])/giu,

        largeEnoughToBePrice: /^(\d{1,3}([.,]\d{3})+|\d{5,})$/,

        separatorsToRemove: /[.,](?=\d{3}(?!\d))/g,

        decimalComma: ',',

        decimalPoint: '.',

        valueWithoutUnit: 1,

        unitMultipliers: {
            k: 1_000,
            mil: 1_000,
            m: 1_000_000,
            million: 1_000_000,
            millon: 1_000_000,
            'millón': 1_000_000,
        } as Record<string, number>,
    },

    date: {
        predictionYear: /\b20\d{2}\b/,

        wordEdge: '\\b',

        dayNumber: '(\\d{1,2})',

        optionalSpanishDe: '(?:de )?',

        monthNamesInEnglishAndSpanish: {
            January: 'january|jan|enero',
            February: 'february|feb|febrero',
            March: 'march|marzo',
            April: 'april|apr|abril',
            May: '(?<=\\b(?:in|on|by|before|until) )may|may(?= \\d)|mayo',
            June: 'june|jun|junio',
            July: 'july|jul|julio',
            August: 'august|aug|agosto',
            September: 'september|sept|sep|septiembre',
            October: 'october|oct|octubre',
            November: 'november|nov|noviembre',
            December: 'december|dec|diciembre',
        } satisfies Record<ForecastMonthModel, string>,
    },
} as const;
