// GENERATED CODE -- DO NOT EDIT!

// package: autotimetabler
// file: autotimetabler.proto

import * as autotimetabler_pb from './autotimetabler_pb';
import * as grpc from '@grpc/grpc-js';

interface IAutoTimetablerService
  extends grpc.ServiceDefinition<grpc.UntypedServiceImplementation> {
  findBestTimetable: grpc.MethodDefinition<
    autotimetabler_pb.TimetableConstraints,
    autotimetabler_pb.AutoTimetableResponse
  >;
  explainChoice: grpc.MethodDefinition<
    autotimetabler_pb.ExplainChoiceRequest,
    autotimetabler_pb.ChoiceExplanation
  >;
}

export const AutoTimetablerService: IAutoTimetablerService;

export interface IAutoTimetablerServer
  extends grpc.UntypedServiceImplementation {
  findBestTimetable: grpc.handleUnaryCall<
    autotimetabler_pb.TimetableConstraints,
    autotimetabler_pb.AutoTimetableResponse
  >;
  explainChoice: grpc.handleUnaryCall<
    autotimetabler_pb.ExplainChoiceRequest,
    autotimetabler_pb.ChoiceExplanation
  >;
}

export class AutoTimetablerClient extends grpc.Client {
  constructor(
    address: string,
    credentials: grpc.ChannelCredentials,
    options?: object,
  );
  findBestTimetable(
    argument: autotimetabler_pb.TimetableConstraints,
    callback: grpc.requestCallback<autotimetabler_pb.AutoTimetableResponse>,
  ): grpc.ClientUnaryCall;
  findBestTimetable(
    argument: autotimetabler_pb.TimetableConstraints,
    metadataOrOptions: grpc.Metadata | grpc.CallOptions | null,
    callback: grpc.requestCallback<autotimetabler_pb.AutoTimetableResponse>,
  ): grpc.ClientUnaryCall;
  findBestTimetable(
    argument: autotimetabler_pb.TimetableConstraints,
    metadata: grpc.Metadata | null,
    options: grpc.CallOptions | null,
    callback: grpc.requestCallback<autotimetabler_pb.AutoTimetableResponse>,
  ): grpc.ClientUnaryCall;
  explainChoice(
    argument: autotimetabler_pb.ExplainChoiceRequest,
    callback: grpc.requestCallback<autotimetabler_pb.ChoiceExplanation>,
  ): grpc.ClientUnaryCall;
  explainChoice(
    argument: autotimetabler_pb.ExplainChoiceRequest,
    metadataOrOptions: grpc.Metadata | grpc.CallOptions | null,
    callback: grpc.requestCallback<autotimetabler_pb.ChoiceExplanation>,
  ): grpc.ClientUnaryCall;
  explainChoice(
    argument: autotimetabler_pb.ExplainChoiceRequest,
    metadata: grpc.Metadata | null,
    options: grpc.CallOptions | null,
    callback: grpc.requestCallback<autotimetabler_pb.ChoiceExplanation>,
  ): grpc.ClientUnaryCall;
}
