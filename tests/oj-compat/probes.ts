import { ALGORITHMS } from '@content/catalog/registry';

/** G0 第一阶段探针：先用 60 个已发布课程程序建立执行基线，不代表 OJ 覆盖率。 */
export const COURSE_PROBES = ALGORITHMS.filter((meta) => meta.id !== 'linear/static-list')
  .slice(0, 60)
  .map((meta) => {
    const preset = meta.input?.presets[meta.input.defaultIndex ?? 0];
    return {
      id: meta.id,
      title: meta.title,
      category: meta.category,
      entry: meta.entry,
      files: meta.files,
      stdin: preset?.text ?? '',
      expectedOutput: meta.expectedOutput,
    };
  });
