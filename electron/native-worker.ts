import { parentPort, workerData } from 'node:worker_threads';
import { probeNative } from '../engine/native/gdb';
import { traceFromNativeSnapshots } from '../engine/native/trace';
import type { EngineRequest } from '../shared/engine';

const request = workerData as EngineRequest;

try {
  const file = request.entry ?? request.files[0].id;
  const source = request.files.find((item) => item.id === file)?.source ?? request.files[0].source;
  const result = probeNative(source, {
    stdin: request.stdin ?? '',
    maxSnapshots: request.limits?.maxTraceSteps ?? 6000,
    maxChildren: 64,
    maxDepth: 8,
    timeoutMs: request.limits?.timeMs ?? 30_000,
  });
  const trace = traceFromNativeSnapshots(result.snapshots, result.stdout, file, result.completed);
  parentPort?.postMessage({ type: 'result', trace });
} catch (error) {
  parentPort?.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
}
