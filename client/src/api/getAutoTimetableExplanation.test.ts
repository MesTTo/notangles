import { afterEach, describe, expect, it, vi } from 'vitest';

import getAutoTimetableExplanation from './getAutoTimetableExplanation';

const request = {
  start: 9,
  end: 17,
  days: '12345',
  gap: 0,
  maxdays: 5,
  periodInfoList: [
    {
      periodsPerClass: 1,
      periodTimes: [1, 9, 2, 9],
      durations: [1],
    },
  ],
  activity: 0,
  option: 1,
};

const stubResponse = (body: object, status = 201) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      status,
      json: vi.fn().mockResolvedValue(body),
    }),
  );
};

describe('getAutoTimetableExplanation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a contrastive explanation', async () => {
    stubResponse({
      status: 'worse',
      reference: { times: [118], optimal: true, violations: [], cost: [], options: [0] },
      forced: {
        times: [218],
        optimal: false,
        violations: [],
        cost: [1],
        options: [1],
      },
      deltas: [
        {
          code: 'outside_selected_days',
          priority: 3,
          before: 0,
          after: 1,
          message: '1 more meeting outside the selected weekdays',
        },
      ],
      conflictingActivities: [],
      summary: 'This class is feasible, but it has a worse preference rank.',
    });

    const response = await getAutoTimetableExplanation(request);

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/auto\/explain$/),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(response.status).toBe('worse');
    expect(response.forced?.options).toEqual([1]);
  });

  it('rejects a non-success response', async () => {
    stubResponse({}, 502);

    await expect(getAutoTimetableExplanation(request)).rejects.toThrow("Couldn't get explanation");
  });
});
