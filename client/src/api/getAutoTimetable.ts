import NetworkError from '../interfaces/NetworkError';
import { AutoTimetableRequest, AutoTimetableResponse } from '../interfaces/Periods';
import { API_URL } from './config';

type WireResponse = Pick<AutoTimetableResponse, 'given' | 'optimal'> &
  Partial<Omit<AutoTimetableResponse, 'given' | 'optimal' | 'alternatives'>> & {
    alternatives?: (Omit<AutoTimetableResponse['alternatives'][number], 'options'> & { options?: number[] })[];
  };

const getAutoTimetable = async (data: AutoTimetableRequest): Promise<AutoTimetableResponse> => {
  try {
    const res = await fetch(API_URL.auto, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    if (res.status !== 201) {
      throw new NetworkError("Couldn't get response");
    }

    const wireResponse = (await res.json()) as WireResponse;
    const content: AutoTimetableResponse = {
      ...wireResponse,
      alternatives: (wireResponse.alternatives ?? []).map((solution) => ({
        ...solution,
        options: solution.options ?? [],
      })),
      violations: wireResponse.violations ?? [],
      cost: wireResponse.cost ?? [],
      engine: wireResponse.engine ?? 'unknown',
    };
    if (!content.alternatives.length && content.given.length) {
      content.alternatives = [
        {
          times: content.given,
          optimal: content.optimal,
          violations: content.violations,
          cost: content.cost,
          options: [],
        },
      ];
    }
    return content;
  } catch {
    throw new NetworkError(`Couldn't get response`);
  }
};

export default getAutoTimetable;
