/**
 * 深链导入的“只消费一次”闸门。
 *
 * S2-01 必验项：从算法/题库跳进编辑器、深链导入，必须**只消费一次**。
 * 组件里用 ref 持有闸门：同一个 key（algo:variant 或 template）重复触发时返回 false，
 * 调用方直接 return，不会再次 loadProject、也不会覆盖 importBackup（“恢复导入前工程”的备份）。
 */

export interface ImportGate {
  /** true = 这次应当执行导入；false = 已经消费过，跳过 */
  consume(key: string): boolean;
  /** 已消费的 key（按顺序，重复 key 不会追加） */
  consumedKeys(): readonly string[];
}

export function createImportGate(): ImportGate {
  const consumed: string[] = [];
  return {
    consume(key: string): boolean {
      if (consumed.includes(key)) return false;
      consumed.push(key);
      return true;
    },
    consumedKeys(): readonly string[] {
      return [...consumed];
    },
  };
}
