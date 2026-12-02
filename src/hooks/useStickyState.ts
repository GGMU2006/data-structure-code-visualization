import { useEffect, useState } from 'react';

/** 把页面内的筛选/输入状态记在 localStorage，切换功能区后回来还在。 */
export function useStickyState<T>(key: string, initial: T): [T, (value: T | ((previous: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 隐私模式写入失败不影响页面
    }
  }, [key, value]);

  return [value, setValue];
}
