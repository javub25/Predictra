import { PolymarketData } from '@/app/api/_providers/polymarket/polymarket.data';
import type { OutcomeProbability, PolymarketEventResponse } from '@/app/api/_providers/polymarket/polymarket.models';

const findUniqueOutcome = (outcomes: OutcomeProbability[], picked: string) =>
{
    const matchingOutcomes = outcomes.filter(({ name }) => name === picked);
    const [outcome] = matchingOutcomes;
    const isUnique = matchingOutcomes.length === 1;

    return isUnique ? outcome : null;
};

export const buildMarketPick = (event: PolymarketEventResponse, picked: string) =>
{
    const { id: eventId, title: eventTitle } = event;
    const outcomes = PolymarketData.listEventOutcomes(event);
    const outcome = findUniqueOutcome(outcomes, picked);
    const isNotPickable = !eventId || !outcome;

    if (isNotPickable)
        return null;

    return { eventId, eventTitle, picked: outcome.name, probability: outcome.probability };
};
