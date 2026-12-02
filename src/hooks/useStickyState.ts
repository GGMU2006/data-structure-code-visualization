import { useEffect, useRef, useState } from 'react';

export function readStickyValue<T>(key: string, initial: T, validate?: (value: unknown) => value is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return initial;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null) return initial;
    if (validate && !validate(parsed)) return initial;
    return parsed as T;
  } catch {
    return initial;
  }
}

/**
 * 把页面内的筛选/输入状态记在 localStorage，切换功能区后回来还在。
 * `validate` 用于运行时校验存储值；损坏/旧版本数据回退默认值。
 */
export function useStickyState<T>(
  key: string,
  initial: T,
  validate?: (value: unknown) => value is T,
): [T, (value: T | ((previous: T) => T)) => void] {
  const load = (target: string): T => readStickyValue(target, initial, validate);

  const [value, setValue] = useState<T>(() => load(key));
  const loadedKey = useRef(key);

  useEffect(() => {
    if (loadedKey.current !== key) {
      loadedKey.current = key;
      setValue(load(key));
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 隐私模式写入失败不影响页面
    }
  }, [key, value]);

  return [value, setValue];
}
