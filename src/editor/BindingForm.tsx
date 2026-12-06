import { useEffect, useMemo, useRef, useState } from 'react';
import type { GraphRepresentation } from '@/editor/bindingConfig';
import type { EditorBindingConfig } from '@/editor/bindingConfig';
import { candidateKey, findCandidate, initialCandidateKey, type BindingCandidate } from '@/editor/bindingCandidates';
import { NeonButton } from '@/components/ui';

/**
 * 手动结构绑定表单（S2-03）：变量 / 类型 / 表示法 / 节点数 / 方向 / 字段名。
 * 只负责“编辑并产出配置”，解析与报错由 EditorPage 的 bindingResult 负责。
 */
export function BindingForm({
  candidates,
  saved,
  defaultN,
  onSave,
  onClear,
}: {
  candidates: BindingCandidate[];
  saved: EditorBindingConfig | null;
  defaultN?: number;
  onSave: (config: EditorBindingConfig) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const initial = useMemo(() => saved, [saved]);
  const [kind, setKind] = useState<'graph' | 'tree'>(initial?.kind ?? 'graph');


  const [variableKey, setVariableKey] = useState(
    initial ? `${initial.variable}#${initial.variableBindingId ?? ''}` : '',
  );
  const [representation, setRepresentation] = useState<GraphRepresentation>(initial?.representation ?? 'matrix');
  const [n, setN] = useState<string>(initial?.n !== undefined ? String(initial.n) : defaultN !== undefined ? String(defaultN) : '');
  const [directed, setDirected] = useState(initial?.directed ?? false);
  const [uField, setUField] = useState(initial?.uField ?? 'u');
  const [vField, setVField] = useState(initial?.vField ?? 'v');
  const [wField, setWField] = useState(initial?.wField ?? 'w');
  const [leftField, setLeftField] = useState(initial?.leftField ?? 'left');
  const [rightField, setRightField] = useState(initial?.rightField ?? 'right');

  // 用户手动选过变量后，后续候选变化不覆盖其选择；没选过则始终按“配置 + 候选”给出初始值。
  const touchedRef = useRef(false);

  // 保存/清除配置、换工程后：重置手选状态，并立刻按新配置重算变量选择。
  // 必须写在候选 effect 之前：否则 saved 变化时候选 effect 先跑（此时 touched 仍为 true），
  // 只要旧选择在新候选里仍有效就不会重算，随后 saved effect 只置 false，选择就停在上一个工程。
  useEffect(() => {
    touchedRef.current = false;
    setVariableKey(initialCandidateKey(candidates, saved));
    setKind(saved?.kind ?? 'graph');
    setRepresentation(saved?.representation ?? 'matrix');
    setN(saved?.n !== undefined ? String(saved.n) : defaultN !== undefined ? String(defaultN) : '');
    setDirected(saved?.directed ?? false);
    setUField(saved?.uField ?? 'u');
    setVField(saved?.vField ?? 'v');
    setWField(saved?.wField ?? 'w');
    setLeftField(saved?.leftField ?? 'left');
    setRightField(saved?.rightField ?? 'right');
    // 候选变化由下面的 effect 处理，这里只在配置对象变化时重置
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  useEffect(() => {
    if (candidates.length === 0) return;
    if (!touchedRef.current) {
      // 旧配置无身份 + 同名多候选时 initialCandidateKey 返回空串：保持“未选择”，不静默预选第一个。
      setVariableKey(initialCandidateKey(candidates, saved));
      return;
    }
    if (!candidates.some((item) => candidateKey(item) === variableKey)) setVariableKey('');
  }, [candidates, variableKey, saved]);

  const submit = () => {
    const candidate = findCandidate(candidates, variableKey);
    if (!candidate) return;
    const base: EditorBindingConfig = {
      kind,
      variable: candidate.name,
      variableBindingId: candidate.bindingId,
    };
    if (kind === 'graph') {
      onSave({
        ...base,
        representation,
        n: Number.isFinite(Number(n)) && n.trim() !== '' ? Number(n) : undefined,
        directed,
        uField: representation === 'edgeList' ? uField.trim() || 'u' : undefined,
        vField: representation === 'edgeList' ? vField.trim() || 'v' : undefined,
        wField: representation === 'edgeList' ? wField.trim() || undefined : undefined,
      });
    } else {
      onSave({ ...base, leftField: leftField.trim() || 'left', rightField: rightField.trim() || 'right' });
    }
  };

  return (
    <details className="binding-form" open={open} onToggle={(event) => setOpen((event.target as HTMLDetailsElement).open)}>
      <summary>
        手动结构绑定{saved ? ` · 已保存 ${saved.kind === 'graph' ? '图' : '树'}「${saved.variable}」` : '（未保存）'}
      </summary>
      <div className="binding-form__grid">
        <label>
          变量
          <select value={variableKey} onChange={(event) => { touchedRef.current = true; setVariableKey(event.target.value); }} aria-label="选择绑定变量">
            {(variableKey === '' || candidates.length === 0) && (
              <option value="">
                {candidates.length === 0 ? '当前步没有可绑定对象' : '请选择变量（同名候选按身份区分）'}
              </option>
            )}
            {candidates.map((item) => (
              <option key={candidateKey(item)} value={candidateKey(item)}>
                {item.name} · {item.objKind} · {item.bindingId ? `身份 ${item.bindingId}` : '无身份'}
              </option>
            ))}
          </select>
        </label>
        <label>
          类型
          <select value={kind} onChange={(event) => setKind(event.target.value as 'graph' | 'tree')} aria-label="绑定类型">
            <option value="graph">图</option>
            <option value="tree">树</option>
          </select>
        </label>

        {kind === 'graph' ? (
          <>
            <label>
              表示法
              <select
                value={representation}
                onChange={(event) => setRepresentation(event.target.value as GraphRepresentation)}
                aria-label="图表示法"
              >
                <option value="matrix">邻接矩阵</option>
                <option value="edgeList">边表</option>
                <option value="adjList">邻接表</option>
              </select>
            </label>
            <label>
              节点数 n
              <input value={n} onChange={(event) => setN(event.target.value)} inputMode="numeric" aria-label="节点数" placeholder="默认取输入首数" />
            </label>
            <label className="binding-form__check">
              <input type="checkbox" checked={directed} onChange={(event) => setDirected(event.target.checked)} />
              有向图
            </label>
            {representation === 'edgeList' && (
              <>
                <label>
                  u 字段
                  <input value={uField} onChange={(event) => setUField(event.target.value)} aria-label="u 字段" />
                </label>
                <label>
                  v 字段
                  <input value={vField} onChange={(event) => setVField(event.target.value)} aria-label="v 字段" />
                </label>
                <label>
                  权重字段
                  <input value={wField} onChange={(event) => setWField(event.target.value)} aria-label="权重字段" placeholder="留空=无权图" />
                </label>
              </>
            )}
          </>
        ) : (
          <>
            <label>
              左字段
              <input value={leftField} onChange={(event) => setLeftField(event.target.value)} aria-label="左字段" />
            </label>
            <label>
              右字段
              <input value={rightField} onChange={(event) => setRightField(event.target.value)} aria-label="右字段" />
            </label>
          </>
        )}
      </div>
      <div className="binding-form__actions">
        <NeonButton variant="quiet" onClick={submit} disabled={!variableKey}>
          应用并保存
        </NeonButton>
        <NeonButton variant="quiet" onClick={onClear} disabled={!saved}>
          清除配置
        </NeonButton>
      </div>
    </details>
  );
}
