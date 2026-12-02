import { beforeEach, describe, expect, it, vi } from 'vitest';
import { courseOfLecture, readCourse, readSelected, rememberCourse } from '@/pages/KnowledgeGraphPage';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

describe('图谱课程/讲义记忆', () => {
  beforeEach(() => vi.stubGlobal('localStorage', new MemoryStorage()));

  it('按前缀识别课程', () => {
    expect(courseOfLecture('prog-ch1-intro')).toBe('prog');
    expect(courseOfLecture('algo-p1-sorting')).toBe('algo');
    expect(courseOfLecture('summer-io')).toBe('summer');
    expect(courseOfLecture('ds-stack-queue')).toBe('ds');
    expect(courseOfLecture(undefined)).toBe('ds');
  });

  it('选中课程与讲义后可恢复，未知值回退', () => {
    rememberCourse('ds', 'ds-stack-queue');
    expect(readCourse()).toBe('ds');
    expect(readSelected('ds')).toBe('ds-stack-queue');
    rememberCourse('summer', 'summer-base');
    expect(readSelected('summer')).toBe('summer-base');
    localStorage.setItem('codeverse:knowledge:course', 'unknown');
    expect(readCourse()).toBe('ds');
    localStorage.setItem('codeverse:knowledge:selected:ds', 'missing');
    expect(readSelected('ds')).toBeUndefined();
  });
});
