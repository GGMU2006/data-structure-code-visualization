/** 渲染进程与引擎宿主之间的请求/响应契约。 */

import type { Trace } from './trace';

export interface EngineFile {
  id: string;
  path: string;
  source: string;
}

export interface EngineLimits {
  maxTraceSteps?: number;
  maxTraceBytes?: number;
  maxExecSteps?: number;
  maxDepth?: number;
  timeMs?: number;
}

export interface EngineRequest {
  reqId: string;
  language: 'c' | 'cpp' | 'python' | 'native';
  files: EngineFile[];
  entry?: string;
  stdin?: string;
  limits?: EngineLimits;
}

export interface EngineReadyInfo {
  cinterp: boolean;
  pytracer: boolean;
}

export interface EngineHostMessage {
  type: 'ready' | 'result' | 'error' | 'log';
  reqId?: string;
  trace?: Trace;
  message?: string;
}
