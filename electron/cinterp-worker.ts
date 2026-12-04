import { parentPort, workerData } from 'node:worker_threads';
import { runC } from '../engine/cinterp/index';
import type { EngineRequest } from '../shared/engine';

const request = workerData as EngineRequest;

try {
  const trace = runC({
    files: request.files,
    entry: request.entry ?? request.files[0].id,
    language: request.language === 'cpp' ? 'cpp' : 'c',
    stdin: request.stdin ?? '',
    limits: {
      maxTraceSteps: request.limits?.maxTraceSteps,
      maxTraceBytes: request.limits?.maxTraceBytes,
      maxExecSteps: request.limits?.maxExecSteps,
      maxDepth: request.limits?.maxDepth,
      timeMs: request.limits?.timeMs,
    },
  });
  parentPort?.postMessage({ type: 'result', trace });
} catch (error) {
  parentPort?.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
}
