// package: autotimetabler
// file: autotimetabler.proto

import * as jspb from 'google-protobuf';

export class TimetableConstraints extends jspb.Message {
  getStart(): number;
  setStart(value: number): void;

  getEnd(): number;
  setEnd(value: number): void;

  getDays(): string;
  setDays(value: string): void;

  getGap(): number;
  setGap(value: number): void;

  getMaxdays(): number;
  setMaxdays(value: number): void;

  clearPeriodinfoList(): void;
  getPeriodinfoList(): Array<TimetableConstraints.PeriodInfo>;
  setPeriodinfoList(value: Array<TimetableConstraints.PeriodInfo>): void;
  addPeriodinfo(
    value?: TimetableConstraints.PeriodInfo,
    index?: number,
  ): TimetableConstraints.PeriodInfo;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): TimetableConstraints.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: TimetableConstraints,
  ): TimetableConstraints.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: TimetableConstraints,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): TimetableConstraints;
  static deserializeBinaryFromReader(
    message: TimetableConstraints,
    reader: jspb.BinaryReader,
  ): TimetableConstraints;
}

export namespace TimetableConstraints {
  export type AsObject = {
    start: number;
    end: number;
    days: string;
    gap: number;
    maxdays: number;
    periodinfoList: Array<TimetableConstraints.PeriodInfo.AsObject>;
  };

  export class PeriodInfo extends jspb.Message {
    getPeriodsperclass(): number;
    setPeriodsperclass(value: number): void;

    clearPeriodtimesList(): void;
    getPeriodtimesList(): Array<number>;
    setPeriodtimesList(value: Array<number>): void;
    addPeriodtimes(value: number, index?: number): number;

    clearDurationsList(): void;
    getDurationsList(): Array<number>;
    setDurationsList(value: Array<number>): void;
    addDurations(value: number, index?: number): number;

    serializeBinary(): Uint8Array;
    toObject(includeInstance?: boolean): PeriodInfo.AsObject;
    static toObject(
      includeInstance: boolean,
      msg: PeriodInfo,
    ): PeriodInfo.AsObject;
    static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
    static extensionsBinary: {
      [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
    };
    static serializeBinaryToWriter(
      message: PeriodInfo,
      writer: jspb.BinaryWriter,
    ): void;
    static deserializeBinary(bytes: Uint8Array): PeriodInfo;
    static deserializeBinaryFromReader(
      message: PeriodInfo,
      reader: jspb.BinaryReader,
    ): PeriodInfo;
  }

  export namespace PeriodInfo {
    export type AsObject = {
      periodsperclass: number;
      periodtimesList: Array<number>;
      durationsList: Array<number>;
    };
  }
}

export class AutoTimetableResponse extends jspb.Message {
  clearTimesList(): void;
  getTimesList(): Array<number>;
  setTimesList(value: Array<number>): void;
  addTimes(value: number, index?: number): number;

  getOptimal(): boolean;
  setOptimal(value: boolean): void;

  clearAlternativesList(): void;
  getAlternativesList(): Array<TimetableSolution>;
  setAlternativesList(value: Array<TimetableSolution>): void;
  addAlternatives(value?: TimetableSolution, index?: number): TimetableSolution;

  clearViolationsList(): void;
  getViolationsList(): Array<PreferenceViolation>;
  setViolationsList(value: Array<PreferenceViolation>): void;
  addViolations(
    value?: PreferenceViolation,
    index?: number,
  ): PreferenceViolation;

  clearCostList(): void;
  getCostList(): Array<number>;
  setCostList(value: Array<number>): void;
  addCost(value: number, index?: number): number;

  getEngine(): string;
  setEngine(value: string): void;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): AutoTimetableResponse.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: AutoTimetableResponse,
  ): AutoTimetableResponse.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: AutoTimetableResponse,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): AutoTimetableResponse;
  static deserializeBinaryFromReader(
    message: AutoTimetableResponse,
    reader: jspb.BinaryReader,
  ): AutoTimetableResponse;
}

export namespace AutoTimetableResponse {
  export type AsObject = {
    timesList: Array<number>;
    optimal: boolean;
    alternativesList: Array<TimetableSolution.AsObject>;
    violationsList: Array<PreferenceViolation.AsObject>;
    costList: Array<number>;
    engine: string;
  };
}

export class PreferenceViolation extends jspb.Message {
  getCode(): string;
  setCode(value: string): void;

  getPriority(): number;
  setPriority(value: number): void;

  getCount(): number;
  setCount(value: number): void;

  getMessage(): string;
  setMessage(value: string): void;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): PreferenceViolation.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: PreferenceViolation,
  ): PreferenceViolation.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: PreferenceViolation,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): PreferenceViolation;
  static deserializeBinaryFromReader(
    message: PreferenceViolation,
    reader: jspb.BinaryReader,
  ): PreferenceViolation;
}

export namespace PreferenceViolation {
  export type AsObject = {
    code: string;
    priority: number;
    count: number;
    message: string;
  };
}

export class TimetableSolution extends jspb.Message {
  clearTimesList(): void;
  getTimesList(): Array<number>;
  setTimesList(value: Array<number>): void;
  addTimes(value: number, index?: number): number;

  getOptimal(): boolean;
  setOptimal(value: boolean): void;

  clearViolationsList(): void;
  getViolationsList(): Array<PreferenceViolation>;
  setViolationsList(value: Array<PreferenceViolation>): void;
  addViolations(
    value?: PreferenceViolation,
    index?: number,
  ): PreferenceViolation;

  clearCostList(): void;
  getCostList(): Array<number>;
  setCostList(value: Array<number>): void;
  addCost(value: number, index?: number): number;

  clearOptionsList(): void;
  getOptionsList(): Array<number>;
  setOptionsList(value: Array<number>): void;
  addOptions(value: number, index?: number): number;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): TimetableSolution.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: TimetableSolution,
  ): TimetableSolution.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: TimetableSolution,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): TimetableSolution;
  static deserializeBinaryFromReader(
    message: TimetableSolution,
    reader: jspb.BinaryReader,
  ): TimetableSolution;
}

export namespace TimetableSolution {
  export type AsObject = {
    timesList: Array<number>;
    optimal: boolean;
    violationsList: Array<PreferenceViolation.AsObject>;
    costList: Array<number>;
    optionsList: Array<number>;
  };
}

export class ExplainChoiceRequest extends jspb.Message {
  hasConstraints(): boolean;
  clearConstraints(): void;
  getConstraints(): TimetableConstraints | undefined;
  setConstraints(value?: TimetableConstraints): void;

  getActivity(): number;
  setActivity(value: number): void;

  getOption(): number;
  setOption(value: number): void;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): ExplainChoiceRequest.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: ExplainChoiceRequest,
  ): ExplainChoiceRequest.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: ExplainChoiceRequest,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): ExplainChoiceRequest;
  static deserializeBinaryFromReader(
    message: ExplainChoiceRequest,
    reader: jspb.BinaryReader,
  ): ExplainChoiceRequest;
}

export namespace ExplainChoiceRequest {
  export type AsObject = {
    constraints?: TimetableConstraints.AsObject;
    activity: number;
    option: number;
  };
}

export class PreferenceDelta extends jspb.Message {
  getCode(): string;
  setCode(value: string): void;

  getPriority(): number;
  setPriority(value: number): void;

  getBefore(): number;
  setBefore(value: number): void;

  getAfter(): number;
  setAfter(value: number): void;

  getMessage(): string;
  setMessage(value: string): void;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): PreferenceDelta.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: PreferenceDelta,
  ): PreferenceDelta.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: PreferenceDelta,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): PreferenceDelta;
  static deserializeBinaryFromReader(
    message: PreferenceDelta,
    reader: jspb.BinaryReader,
  ): PreferenceDelta;
}

export namespace PreferenceDelta {
  export type AsObject = {
    code: string;
    priority: number;
    before: number;
    after: number;
    message: string;
  };
}

export class ChoiceExplanation extends jspb.Message {
  getStatus(): string;
  setStatus(value: string): void;

  hasReference(): boolean;
  clearReference(): void;
  getReference(): TimetableSolution | undefined;
  setReference(value?: TimetableSolution): void;

  hasForced(): boolean;
  clearForced(): void;
  getForced(): TimetableSolution | undefined;
  setForced(value?: TimetableSolution): void;

  clearDeltasList(): void;
  getDeltasList(): Array<PreferenceDelta>;
  setDeltasList(value: Array<PreferenceDelta>): void;
  addDeltas(value?: PreferenceDelta, index?: number): PreferenceDelta;

  clearConflictingactivitiesList(): void;
  getConflictingactivitiesList(): Array<number>;
  setConflictingactivitiesList(value: Array<number>): void;
  addConflictingactivities(value: number, index?: number): number;

  getSummary(): string;
  setSummary(value: string): void;

  serializeBinary(): Uint8Array;
  toObject(includeInstance?: boolean): ChoiceExplanation.AsObject;
  static toObject(
    includeInstance: boolean,
    msg: ChoiceExplanation,
  ): ChoiceExplanation.AsObject;
  static extensions: { [key: number]: jspb.ExtensionFieldInfo<jspb.Message> };
  static extensionsBinary: {
    [key: number]: jspb.ExtensionFieldBinaryInfo<jspb.Message>;
  };
  static serializeBinaryToWriter(
    message: ChoiceExplanation,
    writer: jspb.BinaryWriter,
  ): void;
  static deserializeBinary(bytes: Uint8Array): ChoiceExplanation;
  static deserializeBinaryFromReader(
    message: ChoiceExplanation,
    reader: jspb.BinaryReader,
  ): ChoiceExplanation;
}

export namespace ChoiceExplanation {
  export type AsObject = {
    status: string;
    reference?: TimetableSolution.AsObject;
    forced?: TimetableSolution.AsObject;
    deltasList: Array<PreferenceDelta.AsObject>;
    conflictingactivitiesList: Array<number>;
    summary: string;
  };
}
