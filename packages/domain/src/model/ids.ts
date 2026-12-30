declare const brand: unique symbol;

/** A string that cannot be mixed up with another kind of string (an attempt id is not a candidate id). */
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type CandidateId = Brand<string, "CandidateId">;
export type AttemptId = Brand<string, "AttemptId">;
export type EvaluationId = Brand<string, "EvaluationId">;
export type PaymentId = Brand<string, "PaymentId">;
export type EntitlementId = Brand<string, "EntitlementId">;
export type OtpChallengeId = Brand<string, "OtpChallengeId">;
export type SessionId = Brand<string, "SessionId">;
