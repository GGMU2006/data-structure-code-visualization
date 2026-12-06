/**
 * 保存的结构绑定配置如何解析成当前步的 Binding。
 *
 * S2-01（S1 结案遗留 D.1）：配置里带 `variableBindingId` 时优先按身份解析；
 * 只有“身份本身失效”才允许降级为按变量名解析：
 * - 名字在当前轨迹唯一 → 回退成功，并在 UI 标注“按名称回退”；
 * - 同名歧义 → 明确报错并提示重新选择，不静默错绑；
 * - 对象不可读取/不是树指针等与身份无关的失败 → 原样报错，不降级。
 */

import { graphBindingFromTrace, treeBindingFromTrace, type BindingEntry, type StructureBinding } from '@shared/binding';
import type { Trace } from '@shared/trace';
import type { EditorBindingConfig } from './bindingConfig';

export const FALLBACK_NOTICE = '配置里的绑定身份已失效，本次按变量名唯一回退；建议重新保存结构配置。';
export const IDENTITY_LOST_SUFFIX = '配置里的绑定身份已失效，且同名变量无法唯一确定；请重新选择结构后保存配置。';

export interface EditorBindingResolution {
  binding: StructureBinding | null;
  error: string | null;
  /** true = 静态配置里的身份失效，这次结果是按变量名回退得到的 */
  fallback: boolean;
  /** 需要展示给用户的提示（回退或需重选） */
  notice?: string;
}

/** 只有身份解析失败才降级；"对象不可读取（bindingId=…）" 属于对象失效，不降级。 */
function identityLost(message: string): boolean {
  return /找不到 bindingId=|指定身份不存在|与请求的 .* 不一致/.test(message);
}

export function resolveEditorBinding(
  trace: Trace,
  index: number,
  config: EditorBindingConfig,
  options: { entry: BindingEntry; runId: string; n?: number },
): EditorBindingResolution {
  const call = (variableBindingId: string | undefined): StructureBinding => {
    if (config.kind === 'graph') {
      return graphBindingFromTrace(trace, index, {
        entry: options.entry,
        runId: options.runId,
        variable: config.variable,
        variableBindingId,
        // 输入归属：n 取“本次运行输入”，只有输入里没有数字时才退回保存值，
        // 避免保存过的旧 n 盖掉改输入后的新图规模。
        n: options.n ?? config.n,
        representation: config.representation ?? 'matrix',
        directed: config.directed ?? false,
        noEdge: config.noEdge ?? 0,
        zeroIsEdge: config.zeroIsEdge ?? false,
        selfLoops: config.selfLoops ?? false,
        uField: config.uField,
        vField: config.vField,
        wField: config.wField,
      });
    }
    return treeBindingFromTrace(trace, index, {
      entry: options.entry,
      runId: options.runId,
      variable: config.variable,
      variableBindingId,
      leftField: config.leftField,
      rightField: config.rightField,
    });
  };

  const identity = config.variableBindingId;
  try {
    return { binding: call(identity), error: null, fallback: false };
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : String(caught);
    if (!identity || !identityLost(message)) {
      return { binding: null, error: message, fallback: false };
    }
    try {
      return { binding: call(undefined), error: null, fallback: true, notice: FALLBACK_NOTICE };
    } catch (retry) {
      const retryMessage = retry instanceof Error ? retry.message : String(retry);
      return { binding: null, error: `${retryMessage}（${IDENTITY_LOST_SUFFIX}）`, fallback: false };
    }
  }
}
