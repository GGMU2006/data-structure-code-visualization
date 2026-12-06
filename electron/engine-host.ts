/**
 * 引擎宿主（Electron utilityProcess）。
 *
 * 负责在独立进程中执行用户代码 / 算法源码，返回可视化轨迹；
 * 与主进程通过 process.parentPort 通信，避免阻塞界面。
 */

import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { resolvePythonRuntime, runPython } from '../engine/pytracer/index';
import type { EngineRequest } from '../shared/engine';
import type { Trace } from '../shared/trace';

interface CancelMessage {
  type: 'cancel';
  reqId: string;
}

type Incoming = EngineRequest | CancelMessage;

interface ActiveCJob {
  reqId: string;
  worker: Worker;
}

const cancelled = new Set<string>();
const cancelledC = new Set<string>();
let activeC: ActiveCJob | null = null;
let pythonBusy = false;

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
    console.error(`[engine-host] cancel reqId=${message.reqId} active=${activeC?.reqId ?? 'none'}`);
    cancelled.add(message.reqId);
    if (activeC?.reqId === message.reqId) {
      cancelledC.add(message.reqId);
      const worker = activeC.worker;
      activeC = null;
      console.error(`[engine-host] terminate reqId=${message.reqId}`);
      void worker.terminate();
    }
    return;
  }
  void handle(message as EngineRequest);
});

function runCInWorker(request: EngineRequest): Promise<Trace> {
  return new Promise((resolve, reject) => {
    const workerFile = request.language === 'native' ? 'native-worker.cjs' : 'cinterp-worker.cjs';
    const worker = new Worker(path.join(__dirname, workerFile), { workerData: request });
    let settled = false;
    const finish = (error: Error | null, trace?: Trace): void => {
      if (settled) return;
      settled = true;
      if (activeC?.worker === worker) activeC = null;
      void worker.terminate();
      if (error) reject(error);
      else resolve(trace as Trace);
    };
    activeC = { reqId: request.reqId, worker };
    worker.once('message', (message: { type: 'result' | 'error'; trace?: Trace; message?: string }) => {
      if (message.type === 'result' && message.trace) finish(null, message.trace);
      else finish(new Error(message.message ?? '动画执行失败'));
    });
    worker.once('error', (error) => finish(error instanceof Error ? error : new Error(String(error))));
    worker.once('exit', (code) => {
      if (settled) return;
      console.error(`[engine-host] exit reqId=${request.reqId} code=${code} cancelled=${cancelledC.has(request.reqId)}`);
      if (cancelledC.delete(request.reqId)) finish(new Error('已取消执行'));
      else finish(new Error(`引擎进程异常退出（code=${code}）`));
    });
  });
}

async function handle(request: EngineRequest): Promise<void> {
  if (!request || typeof request.reqId !== 'string' || !Array.isArray(request.files) || request.files.length === 0) {
    if (request?.reqId) sendError(request.reqId, '非法的引擎请求');
    return;
  }
  if (request.language === 'python') {
    if (pythonBusy) {
      sendError(request.reqId, '引擎正忙，请稍后再试');
      return;
    }
    pythonBusy = true;
  } else if (activeC) {
    sendError(request.reqId, '引擎正忙，请稍后再试');
    return;
  }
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
    } else if (request.language === 'native') {
      trace = await runCInWorker(request);
    } else {
      trace = await runCInWorker(request);
    }
    if (cancelled.delete(request.reqId) || cancelledC.delete(request.reqId)) {
      sendError(request.reqId, '已取消执行');
      return;
    }
    send({ type: 'result', reqId: request.reqId, trace });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendError(request.reqId, message);
  } finally {
    if (request.language === 'python') pythonBusy = false;
  }
}

const runtime = pythonRuntimeInfo();
send({ type: 'ready', pythonReady: runtime.available });
