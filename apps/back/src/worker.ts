import {
  handleStartupError,
  registerProcessErrorHandlers,
} from './common/errors/process-error-handlers.js';
import { bootstrapWorker } from './worker-bootstrap.js';

// The entry point of the worker process: `node --disable-proto=delete dist/worker.js`
// (openspec change 261217-1319, JW1, JW11).

// The errors outside a job (openspec change 261126-1156, EO1).
registerProcessErrorHandlers();
await bootstrapWorker().catch((error: unknown) => handleStartupError(error));
