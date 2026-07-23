import * as grpc from '@grpc/grpc-js';

import {
  AutoTimetableResponse,
  PreferenceViolation,
  TimetableSolution,
} from '../proto/autotimetabler_pb';
import { AutoTimetablerClient } from '../proto/autotimetabler_grpc_pb';
import { getAuto } from './auto.service';
import { autoDTO } from './dto/auto.dto';

const request: autoDTO = {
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

describe('getAuto', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('serializes exact options and preference violations', async () => {
    const violation = new PreferenceViolation();
    violation.setCode('before_earliest_start');
    violation.setPriority(1);
    violation.setCount(1);
    violation.setMessage(
      '1 day containing a meeting before the preferred start time',
    );

    const solution = new TimetableSolution();
    solution.setTimesList([118]);
    solution.setOptimal(false);
    solution.setViolationsList([violation]);
    solution.setCostList([1]);
    solution.setOptionsList([0]);

    const rpcResponse = new AutoTimetableResponse();
    rpcResponse.setTimesList([118]);
    rpcResponse.setOptimal(false);
    rpcResponse.setAlternativesList([solution]);
    rpcResponse.setViolationsList([violation]);
    rpcResponse.setCostList([1]);
    rpcResponse.setEngine('clingo');

    const close = jest
      .spyOn(AutoTimetablerClient.prototype, 'close')
      .mockImplementation(() => undefined);
    jest
      .spyOn(AutoTimetablerClient.prototype, 'findBestTimetable')
      .mockImplementation((...args) => {
        const rpcRequest = args[0];
        const callback = args[
          args.length - 1
        ] as grpc.requestCallback<AutoTimetableResponse>;
        expect(rpcRequest.getPeriodinfoList()).toHaveLength(1);
        callback(null, rpcResponse);
        return {} as grpc.ClientUnaryCall;
      });

    const response = JSON.parse(await getAuto(request, 'localhost:50051')) as {
      engine: string;
      alternatives: {
        options: number[];
        violations: { code: string }[];
      }[];
    };

    expect(response.engine).toBe('clingo');
    expect(response.alternatives[0].options).toEqual([0]);
    expect(response.alternatives[0].violations[0].code).toBe(
      'before_earliest_start',
    );
    expect(close).toHaveBeenCalledTimes(1);
  });
});
