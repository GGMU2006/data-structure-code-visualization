/**
 * 引擎宿主（Electron utilityProcess）。
 *
 * 负责在独立进程中执行用户代码 / 算法源码，返回可视化轨迹；
 * 与主进程通过 process.parentPort 通信，避免阻塞界面。
 */

import fs from 'node:fs';
import path from 'node:path';
import { runC } from '../engine/cinterp/index';
import { resolvePythonRuntime, runPython } from '../engine/pytracer/index';
import type { EngineRequest } from '../shared/engine';
import type { Trace } from '../shared/trace';

interface CancelMessage {
  type: 'cancel';
  reqId: string;
}

type Incoming = EngineRequest | CancelMessage;

const cancelled = new Set<string>();
let busy = false;

function pythonBaseDir(): string {
  const devBase = path.join(__dirname, '..', '..', 'vendor', 'python');
  const hasBundled =
    fs.existsSync(path.join(devBase, 'python.exe')) ||
    fs.existsSync(path.join(devBase, 'bin', 'python3')) ||
    fs.existsSync(path.join(devBase, 'python3'));
  if (hasBundled) return devBase;
  return path.join(process.resourcesPath ?? '', 'python');
}

export function pythonRuntimeInfo(): { available: boolean; python: string; tracer: string } {
  return resolvePythonRuntime(pythonBaseDir());
}

function send(message: unknown): void {
  process.parentPort.postMessage(message);
}

function sendError(reqId: string, message: string): void {
  send({ type: 'error', reqId, message });
}

function isCancel(message: Incoming): message is CancelMessage {
  return typeof message === 'object' && message !== null && (message as CancelMessage).type === 'cancel';
}

process.parentPort.on('message', (event: { data: unknown }) => {
  const message = event.data as Incoming;
  if (!message || typeof message !== 'object') return;
  if (isCancel(message)) {
    cancelled.add(message.reqId);
    return;
  }
  void handle(message as EngineRequest);
});

async function handle(request: EngineRequest): Promise<void> {
  if (!request || typeof request.reqId !== 'string' || !Array.isArray(request.files) || request.files.length === 0) {
    if (request?.reqId) sendError(request.reqId, '非法的引擎请求');
    return;
  }
  if (busy) {
    sendError(request.reqId, '引擎正忙，请稍后再试');
    return;
  }
  busy = true;
  try {
    const entry = request.entry ?? request.files[0].id;
    let trace: Trace;
    if (request.language === 'python') {
      const runtime = pythonRuntimeInfo();
      if (!runtime.available) {
        sendError(request.reqId, 'Python 运行时未安装：请先运行 pnpm fetch:python');
        return;
      }
      trace = await runPython({
        files: request.files.map((file) => ({ id: file.id, path: file.path, source: file.source })),
        entry,
        stdin: request.stdin ?? '',
        limits: {
          maxTraceSteps: request.limits?.maxTraceSteps,
          maxExecSteps: request.limits?.maxExecSteps,
          maxDepth: request.limits?.maxDepth,
          timeMs: request.limits?.timeMs,
        },
        pythonPath: runtime.python,
      });
    } else {
      trace = runC({
        files: request.files,
        entry,
        language: request.language === 'cpp' ? 'cpp' : 'c',
        stdin: request.stdin ?? '',
        limits: {
          maxTraceSteps: request.limits?.maxTraceSteps,
          maxExecSteps: request.limits?.maxExecSteps,
          maxDepth: request.limits?.maxDepth,
          timeMs: request.limits?.timeMs,
        },
      });
    }
    if (cancelled.delete(request.reqId)) {
      sendError(request.reqId, '已取消执行');
      return;
    }
    send({ type: 'result', reqId: request.reqId, trace });
  } catch (error) {
    sendError(request.reqId, error instanceof Error ? error.message : String(error));
  } finally {
    busy = false;
  }
}

const runtime = pythonRuntimeInfo();
send({ type: 'ready', pythonReady: runtime.available });
