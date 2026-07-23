import { Body, HttpException, HttpStatus, Injectable } from '@nestjs/common';

import * as grpc from '@grpc/grpc-js';
import {
  ExplainChoiceRequest,
  PreferenceDelta,
  PreferenceViolation,
  TimetableConstraints,
  TimetableSolution,
} from '../proto/autotimetabler_pb';
import { AutoTimetablerClient } from '../proto/autotimetabler_grpc_pb';
import { autoDTO, ExplainChoiceDTO } from './dto/auto.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AutoService {
  constructor(private configService: ConfigService) {}
  async getAutoTimetable(@Body() autoService: autoDTO): Promise<string> {
    return await getAuto(autoService, this.getServerHost());
  }

  async explainChoice(@Body() request: ExplainChoiceDTO): Promise<string> {
    return await getAutoExplanation(request, this.getServerHost());
  }

  private getServerHost(): string {
    return `${this.configService.get<string>(
      'AUTO_SERVER_HOST_NAME',
    )}:${this.configService.get<string>('AUTO_SERVER_HOST_PORT')}`;
  }
}

const serializeViolation = (violation: PreferenceViolation) => ({
  code: violation.getCode(),
  priority: violation.getPriority(),
  count: violation.getCount(),
  message: violation.getMessage(),
});

const serializeSolution = (solution: TimetableSolution) => ({
  times: solution.getTimesList(),
  optimal: solution.getOptimal(),
  violations: solution.getViolationsList().map(serializeViolation),
  cost: solution.getCostList(),
  options: solution.getOptionsList(),
});

const serializeDelta = (delta: PreferenceDelta) => ({
  code: delta.getCode(),
  priority: delta.getPriority(),
  before: delta.getBefore(),
  after: delta.getAfter(),
  message: delta.getMessage(),
});

const buildConstraints = (data: autoDTO) => {
  const constraints = new TimetableConstraints();
  constraints.setStart(data.start);
  constraints.setEnd(data.end);
  constraints.setDays(data.days);
  constraints.setGap(data.gap);
  constraints.setMaxdays(data.maxdays);
  data.periodInfoList.forEach((thisPeriod) => {
    const thisPeriodInfo = new TimetableConstraints.PeriodInfo();
    thisPeriodInfo.setPeriodsperclass(thisPeriod.periodsPerClass);
    thisPeriodInfo.setPeriodtimesList(thisPeriod.periodTimes);
    thisPeriodInfo.setDurationsList(thisPeriod.durations);
    constraints.addPeriodinfo(thisPeriodInfo);
  });
  return constraints;
};

const upstreamFailure = (error: grpc.ServiceError) => {
  if (error.code === grpc.status.INVALID_ARGUMENT) {
    return new HttpException(error.details, HttpStatus.BAD_REQUEST);
  }
  return new HttpException(
    'An error occurred when handling the request.',
    HttpStatus.BAD_GATEWAY,
  );
};

const invalidUpstreamResponse = () =>
  new HttpException(
    'The autotimetabler returned an invalid response.',
    HttpStatus.BAD_GATEWAY,
  );

export const getAuto = async (
  data: autoDTO,
  grpc_client_conn: string,
): Promise<string> => {
  const client = new AutoTimetablerClient(
    grpc_client_conn,
    grpc.credentials.createInsecure(),
  );
  const constraints = buildConstraints(data);
  return new Promise<string>((resolve, reject) => {
    client.findBestTimetable(constraints, (err, response) => {
      client.close();
      if (err) {
        if (err.code !== grpc.status.INVALID_ARGUMENT) {
          console.error('error was found: ' + err);
        }
        reject(upstreamFailure(err));
      } else {
        const alternatives = response
          .getAlternativesList()
          .map(serializeSolution);
        resolve(
          JSON.stringify({
            given: response.getTimesList(),
            optimal: response.getOptimal(),
            alternatives,
            violations: response.getViolationsList().map(serializeViolation),
            cost: response.getCostList(),
            engine: response.getEngine(),
          }),
        );
      }
    });
  });
};

export const getAutoExplanation = async (
  data: ExplainChoiceDTO,
  grpc_client_conn: string,
): Promise<string> => {
  const client = new AutoTimetablerClient(
    grpc_client_conn,
    grpc.credentials.createInsecure(),
  );
  const request = new ExplainChoiceRequest();
  request.setConstraints(buildConstraints(data));
  request.setActivity(data.activity);
  request.setOption(data.option);

  return new Promise<string>((resolve, reject) => {
    client.explainChoice(request, (err, response) => {
      client.close();
      if (err) {
        if (err.code !== grpc.status.INVALID_ARGUMENT) {
          console.error('error was found: ' + err);
        }
        reject(upstreamFailure(err));
        return;
      }

      const reference = response.getReference();
      if (!reference) {
        reject(invalidUpstreamResponse());
        return;
      }
      const forced = response.getForced();
      resolve(
        JSON.stringify({
          status: response.getStatus(),
          reference: serializeSolution(reference),
          forced: forced ? serializeSolution(forced) : null,
          deltas: response.getDeltasList().map(serializeDelta),
          conflictingActivities: response.getConflictingactivitiesList(),
          summary: response.getSummary(),
        }),
      );
    });
  });
};
