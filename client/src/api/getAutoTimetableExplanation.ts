import NetworkError from '../interfaces/NetworkError';
import { ChoiceExplanation, ExplainChoiceRequest } from '../interfaces/Periods';
import { API_URL } from './config';

const getAutoTimetableExplanation = async (data: ExplainChoiceRequest): Promise<ChoiceExplanation> => {
  try {
    const response = await fetch(`${API_URL.auto}/explain`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    if (response.status !== 201) {
      throw new NetworkError("Couldn't get explanation");
    }

    return (await response.json()) as ChoiceExplanation;
  } catch {
    throw new NetworkError("Couldn't get explanation");
  }
};

export default getAutoTimetableExplanation;
