import { createSafeActionClient } from "next-safe-action";
import { z } from "zod";

const DEFAULT_MESSAGE = "An error occurred. Please try again.";

export class ActionError extends Error {
  public originalError?: Error;
  public actionMessage: string;

  constructor(message: string, actionMessage: string, originalError?: Error) {
    super(message);
    this.name = "ActionError";
    this.actionMessage = actionMessage;
    this.originalError = originalError;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }

    if (originalError?.stack) {
      this.stack += `\nCaused by: ${originalError.stack}`;
    }
  }

  public toString(): string {
    return `${this.name}: ${this.message}\nAction message: ${this.actionMessage}\n${this.stack}`;
  }
}

export const action = createSafeActionClient({
  defineMetadataSchema() {
    return z.object({
      actionName: z.string(),
    });
  },
  handleServerError(e) {
    console.error(e);

    if (e instanceof ActionError) {
      return e.actionMessage ?? DEFAULT_MESSAGE;
    }

    return DEFAULT_MESSAGE;
  },
}).use(async ({ next, metadata }) => {
  const result = await next();

  if (result.validationErrors) {
    console.error(
      `[${metadata.actionName}] Validation errors:`,
      JSON.stringify(result.validationErrors, null, 2),
    );
  }

  return result;
});
