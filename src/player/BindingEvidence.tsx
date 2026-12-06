import { useEffect, useMemo, useRef, useState } from 'react';
import { SceneSvg } from '@/viz/SceneSvg';
import { bindingScene, type StructureBinding } from '@shared/binding';

export interface BindingEvidenceProps {
  binding: StructureBinding | null;
  error?: string | null;
  /** 降级/回退提示：例如配置里的绑定身份失效后按变量名解析 */
  hint?: string | null;
  title?: string;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 2;

export function BindingEvidence({ binding, error, hint, title = '结构绑定证据' }: BindingEvidenceProps) {
  const scene = useMemo(() => (binding ? bindingScene(binding) : null), [binding]);
  const [zoom, setZoom] = useState(1);
  const boxRef = useRef<HTMLDivElement>(null);

  // 换对象/换规模时回到 1:1，避免上一张场景的缩放误用到新场景。
  useEffect(() => {
    setZoom(1);
  }, [scene?.width, scene?.height, binding?.kind, binding?.variable]);

  if (error) {
    return (
      <section className="binding-evidence binding-evidence--error">
        <header>{title}</header>
        <p>{error}</p>
      </section>
    );
  }
  if (!binding || !scene) return null;
  const meta = binding.source;
  const rootLabel =
    binding.kind === 'tree' && binding.snapshot.roots[0]
      ? binding.snapshot.nodes.find((node) => node.id === binding.snapshot.roots[0])?.label ?? binding.snapshot.roots[0]
      : '∅';
  const counts =
    binding.kind === 'graph'
      ? `${binding.snapshot.nodes.length} 点 · ${binding.snapshot.edges.length} 边 · ${binding.directed ? '有向' : '无向'}`
      : `${binding.snapshot.nodes.length} 节点 · 根 ${rootLabel}`;
  const fitAll = () => {
    const box = boxRef.current;
    if (!box) return;
    const availableWidth = box.clientWidth - 24;
    const availableHeight = box.clientHeight - 20;
    if (availableWidth <= 0 || availableHeight <= 0) return;
    const next = Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, Math.min(availableWidth / scene.width, availableHeight / scene.height)),
    );
    setZoom(Number(next.toFixed(2)));
  };
  return (
    <section className="binding-evidence">
      <header>
        <span>{title}</span>
        <code>{meta.entry}</code>
        <code>{meta.bindingId}</code>
        {binding.status !== 'current' && (
          <code className="binding-evidence__status">
            {binding.kind === 'tree' && binding.status === 'empty'
              ? '当前空'
              : `历史参考 · 请求步 ${binding.requestedStep}`}
          </code>
        )}
        <span className="binding-evidence__spacer" />
        <span className="binding-evidence__range mono" title="画布为完整内容尺寸；当前按缩放比例显示，超出部分可滚动查看">
          画布 {scene.width}×{scene.height} · 观察 {Math.round(zoom * 100)}%
        </span>
        <button type="button" className="mini-btn" onClick={() => setZoom((value) => Math.max(MIN_ZOOM, Number((value - 0.1).toFixed(2))))} title="缩小 10%">
          −
        </button>
        <button type="button" className="mini-btn" onClick={() => setZoom(1)} title="恢复 1:1">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className="mini-btn" onClick={() => setZoom((value) => Math.min(MAX_ZOOM, Number((value + 0.1).toFixed(2))))} title="放大 10%">
          +
        </button>
        <button type="button" className="mini-btn" onClick={fitAll} title="缩放到整幅画布全部可见（含高度）">
          全览
        </button>
      </header>
      <div className="binding-evidence__scene" ref={boxRef}>
        <SceneSvg scene={scene} scale={zoom} />
      </div>
      <footer>
        <span>{counts}</span>
        <span>
          run {meta.runId} · step {meta.stepId}
        </span>
        {binding.snapshot.diagnostics.length > 0 && (
          <span className="binding-evidence__warning">诊断：{binding.snapshot.diagnostics.join('；')}</span>
        )}
        {hint && <span className="binding-evidence__warning">{hint}</span>}
      </footer>
    </section>
  );
}
