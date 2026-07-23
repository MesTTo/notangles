import * as grpc from '@grpc/grpc-js';

import { HttpStatus } from '@nestjs/common';

import {
  AutoTimetableResponse,
  ChoiceExplanation,
  PreferenceDelta,
  PreferenceViolation,
  TimetableSolution,
} from '../proto/autotimetabler_pb';
import { AutoTimetablerClient } from '../proto/autotimetabler_grpc_pb';
import { getAuto, getAutoExplanation } from './auto.service';
import { autoDTO, ExplainChoiceDTO } from './dto/auto.dto';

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

const explainRequest: ExplainChoiceDTO = {
  ...request,
  activity: 0,
  option: 1,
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

describe('getAutoExplanation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('serializes the explanation RPC response', async () => {
    const reference = new TimetableSolution();
    reference.setTimesList([118]);
    reference.setOptionsList([0]);
    reference.setOptimal(true);

    const forced = new TimetableSolution();
    forced.setTimesList([218]);
    forced.setOptionsList([1]);
    forced.setCostList([1]);

    const delta = new PreferenceDelta();
    delta.setCode('outside_selected_days');
    delta.setPriority(3);
    delta.setBefore(0);
    delta.setAfter(1);
    delta.setMessage('1 more meeting outside the selected weekdays');

    const rpcResponse = new ChoiceExplanation();
    rpcResponse.setStatus('worse');
    rpcResponse.setReference(reference);
    rpcResponse.setForced(forced);
    rpcResponse.setDeltasList([delta]);
    rpcResponse.setSummary(
      'This class is feasible, but it has a worse preference rank.',
    );

    const close = jest
      .spyOn(AutoTimetablerClient.prototype, 'close')
      .mockImplementation(() => undefined);
    jest
      .spyOn(AutoTimetablerClient.prototype, 'explainChoice')
      .mockImplementation((...args) => {
        const rpcRequest = args[0];
        const callback = args[
          args.length - 1
        ] as grpc.requestCallback<ChoiceExplanation>;
        expect(rpcRequest.getActivity()).toBe(0);
        expect(rpcRequest.getOption()).toBe(1);
        expect(rpcRequest.getConstraints()?.getPeriodinfoList()).toHaveLength(
          1,
        );
        callback(null, rpcResponse);
        return {} as grpc.ClientUnaryCall;
      });

    const response = JSON.parse(
      await getAutoExplanation(explainRequest, 'localhost:50051'),
    ) as {
      status: string;
      reference: { options: number[] };
      forced: { options: number[] };
      deltas: { code: string }[];
    };

    expect(response.status).toBe('worse');
    expect(response.reference.options).toEqual([0]);
    expect(response.forced.options).toEqual([1]);
    expect(response.deltas[0].code).toBe('outside_selected_days');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('preserves invalid argument errors as HTTP 400', async () => {
    const error = Object.assign(new Error('invalid option'), {
      code: grpc.status.INVALID_ARGUMENT,
      details: 'option must identify a class alternative for the activity',
      metadata: new grpc.Metadata(),
    });
    const close = jest
      .spyOn(AutoTimetablerClient.prototype, 'close')
      .mockImplementation(() => undefined);
    jest
      .spyOn(AutoTimetablerClient.prototype, 'explainChoice')
      .mockImplementation((...args) => {
        const callback = args[
          args.length - 1
        ] as grpc.requestCallback<ChoiceExplanation>;
        callback(error, null);
        return {} as grpc.ClientUnaryCall;
      });

    const response = getAutoExplanation(explainRequest, 'localhost:50051');

    await expect(response).rejects.toMatchObject({
      message: error.details,
      status: HttpStatus.BAD_REQUEST,
    });
    expect(close).toHaveBeenCalledTimes(1);
  });
});
