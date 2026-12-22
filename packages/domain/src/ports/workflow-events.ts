import type { AttemptId } from "../model/ids";

/** Events that start durable workflows (ADR-0009). New events come with the scenarios that need them. */
export type WorkflowEvent = {
  readonly name: "attempt/ended";
  readonly data: { readonly attemptId: AttemptId };
};

export interface WorkflowEvents {
  emit(event: WorkflowEvent): Promise<void>;
}
