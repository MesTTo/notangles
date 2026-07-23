import { afterEach, describe, expect, it, vi } from 'vitest';

import getAutoTimetable from './getAutoTimetable';

const request = {
  start: 9,
  end: 17,
  days: '12345',
  gap: 0,
  maxdays: 5,
  periodInfoList: [
    {
      periodsPerClass: 1,
      periodTimes: [1, 9],
      durations: [1],
    },
  ],
};

const mockResponse = (body: object, status = 201) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      status,
      json: vi.fn().mockResolvedValue(body),
    }),
  );
};

describe('getAutoTimetable', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns Clingo alternatives and preference explanations', async () => {
    mockResponse({
      given: [118],
      optimal: false,
      alternatives: [
        {
          times: [118],
          optimal: false,
          violations: [
            {
              code: 'before_earliest_start',
              priority: 1,
              count: 1,
              message: '1 day containing a meeting before the preferred start time',
            },
          ],
          cost: [0, 0, 1],
          options: [0],
        },
      ],
      violations: [],
      cost: [0, 0, 1],
      engine: 'clingo',
    });

    const response = await getAutoTimetable(request);

    expect(response.engine).toBe('clingo');
    expect(response.alternatives).toHaveLength(1);
    expect(response.alternatives[0].violations[0].code).toBe('before_earliest_start');
    expect(response.alternatives[0].options).toEqual([0]);
  });

  it('adapts the legacy response during a rolling deployment', async () => {
    mockResponse({ given: [118], optimal: true });

    const response = await getAutoTimetable(request);

    expect(response.engine).toBe('unknown');
    expect(response.alternatives).toEqual([
      {
        times: [118],
        optimal: true,
        violations: [],
        cost: [],
        options: [],
      },
    ]);
  });

  it('rejects a non-success response', async () => {
    mockResponse({}, 502);

    await expect(getAutoTimetable(request)).rejects.toThrow("Couldn't get response");
  });
});
