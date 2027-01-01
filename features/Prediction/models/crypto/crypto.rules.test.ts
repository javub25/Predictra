import { describe, expect, it } from 'vitest';

import { findCryptoProbability } from '@/features/Prediction/models/crypto/crypto.rules';

describe('Cryptocurrency predictions', () => {
    const CRYPTO_MARKET_QUESTION = 'Will the crypto market cap reach $5 trillion?';
    const BITCOIN_PRICE_QUESTION = 'Will Bitcoin reach $150,000?';
    const ETHEREUM_PRICE_QUESTION = 'What price will Ethereum hit in December?';

    it('should identify cryptocurrency market predictions', () => {
        expect(findCryptoProbability(CRYPTO_MARKET_QUESTION)).toEqual({ type: 'crypto-market' });
    });

    it('should identify Bitcoin price predictions', () => {
        expect(findCryptoProbability(BITCOIN_PRICE_QUESTION)).toMatchObject({ type: 'price-forecast', cryptocurrency: 'bitcoin' });
    });

    it('should identify Ethereum price predictions', () => {
        expect(findCryptoProbability(ETHEREUM_PRICE_QUESTION)).toMatchObject({ type: 'price-forecast', cryptocurrency: 'ethereum' });
    });
});

describe('Bitcoin target price', () => {
    const TARGET_PRICE = 150_000;
    const TARGET_PRICE_QUESTION = 'Will BTC reach 150k?';

    it("should recognize the target price in a question", () => {
        expect(findCryptoProbability(TARGET_PRICE_QUESTION)).toMatchObject({ cryptocurrency: 'bitcoin', targetPrice: TARGET_PRICE });
    })
});
