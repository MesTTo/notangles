// GENERATED CODE -- DO NOT EDIT!

'use strict';
var grpc = require('@grpc/grpc-js');
var autotimetabler_pb = require('./autotimetabler_pb.js');

function serialize_autotimetabler_AutoTimetableResponse(arg) {
  if (!(arg instanceof autotimetabler_pb.AutoTimetableResponse)) {
    throw new Error('Expected argument of type autotimetabler.AutoTimetableResponse');
  }
  return Buffer.from(arg.serializeBinary());
}

function deserialize_autotimetabler_AutoTimetableResponse(buffer_arg) {
  return autotimetabler_pb.AutoTimetableResponse.deserializeBinary(new Uint8Array(buffer_arg));
}

function serialize_autotimetabler_ChoiceExplanation(arg) {
  if (!(arg instanceof autotimetabler_pb.ChoiceExplanation)) {
    throw new Error('Expected argument of type autotimetabler.ChoiceExplanation');
  }
  return Buffer.from(arg.serializeBinary());
}

function deserialize_autotimetabler_ChoiceExplanation(buffer_arg) {
  return autotimetabler_pb.ChoiceExplanation.deserializeBinary(new Uint8Array(buffer_arg));
}

function serialize_autotimetabler_ExplainChoiceRequest(arg) {
  if (!(arg instanceof autotimetabler_pb.ExplainChoiceRequest)) {
    throw new Error('Expected argument of type autotimetabler.ExplainChoiceRequest');
  }
  return Buffer.from(arg.serializeBinary());
}

function deserialize_autotimetabler_ExplainChoiceRequest(buffer_arg) {
  return autotimetabler_pb.ExplainChoiceRequest.deserializeBinary(new Uint8Array(buffer_arg));
}

function serialize_autotimetabler_TimetableConstraints(arg) {
  if (!(arg instanceof autotimetabler_pb.TimetableConstraints)) {
    throw new Error('Expected argument of type autotimetabler.TimetableConstraints');
  }
  return Buffer.from(arg.serializeBinary());
}

function deserialize_autotimetabler_TimetableConstraints(buffer_arg) {
  return autotimetabler_pb.TimetableConstraints.deserializeBinary(new Uint8Array(buffer_arg));
}


var AutoTimetablerService = exports.AutoTimetablerService = {
  findBestTimetable: {
    path: '/autotimetabler.AutoTimetabler/FindBestTimetable',
    requestStream: false,
    responseStream: false,
    requestType: autotimetabler_pb.TimetableConstraints,
    responseType: autotimetabler_pb.AutoTimetableResponse,
    requestSerialize: serialize_autotimetabler_TimetableConstraints,
    requestDeserialize: deserialize_autotimetabler_TimetableConstraints,
    responseSerialize: serialize_autotimetabler_AutoTimetableResponse,
    responseDeserialize: deserialize_autotimetabler_AutoTimetableResponse,
  },
  explainChoice: {
    path: '/autotimetabler.AutoTimetabler/ExplainChoice',
    requestStream: false,
    responseStream: false,
    requestType: autotimetabler_pb.ExplainChoiceRequest,
    responseType: autotimetabler_pb.ChoiceExplanation,
    requestSerialize: serialize_autotimetabler_ExplainChoiceRequest,
    requestDeserialize: deserialize_autotimetabler_ExplainChoiceRequest,
    responseSerialize: serialize_autotimetabler_ChoiceExplanation,
    responseDeserialize: deserialize_autotimetabler_ChoiceExplanation,
  },
};

exports.AutoTimetablerClient = grpc.makeGenericClientConstructor(AutoTimetablerService, 'AutoTimetabler');
