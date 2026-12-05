import { spawnSync } from 'node:child_process';

/** 只做可执行文件查找，不启动 gdb/g++；避免并发负载导致探测超时后被误跳过。 */
export function hasNativeTool(command: string): boolean {
  const finder = process.platform === 'win32' ? 'where.exe' : 'which';
  const result = spawnSync(finder, [command], { encoding: 'utf8', timeout: 15_000 });
  return result.status === 0;
}
