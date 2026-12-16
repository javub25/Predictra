import {PredictionAgent} from '@/app/api/prediction/prediction.agent';

const predictionAgent = new PredictionAgent();


export async function POST(req: Request)
{
    return predictionAgent.streamMessageResponse(req)
};
