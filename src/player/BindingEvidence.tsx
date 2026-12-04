import { useMemo } from 'react';
import { SceneSvg } from '@/viz/SceneSvg';
import { bindingScene, type StructureBinding } from '@shared/binding';

export interface BindingEvidenceProps {
  binding: StructureBinding | null;
  error?: string | null;
  title?: string;
}

export function BindingEvidence({ binding, error, title = '结构绑定证据' }: BindingEvidenceProps) {
  const scene = useMemo(() => (binding ? bindingScene(binding) : null), [binding]);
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
      </header>
      <div className="binding-evidence__scene">
        <SceneSvg scene={scene} />
      </div>
      <footer>
        <span>{counts}</span>
        <span>
          run {meta.runId} · step {meta.stepId}
        </span>
        {binding.snapshot.diagnostics.length > 0 && (
          <span className="binding-evidence__warning">诊断：{binding.snapshot.diagnostics.join('；')}</span>
        )}
      </footer>
    </section>
  );
}
