/** 可拖拽分栏条：拖动调整左右两个区域的比例。 */

import { useCallback, useEffect, useRef, useState } from 'react';

export function Splitter({
  value,
  onChange,
  min = 0.3,
  max = 0.78,
  label = '调整分栏宽度',
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const parent = ref.current?.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = (clientX - rect.left) / rect.width;
      onChangeRef.current(Math.min(max, Math.max(min, ratio)));
    },
    [min, max],
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent) => {
      event.preventDefault();
      updateFromClientX(event.clientX);
    };
    const onUp = () => setDragging(false);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp, { once: true });
    document.body.classList.add('is-resizing');
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.body.classList.remove('is-resizing');
    };
  }, [dragging, updateFromClientX]);

  return (
    <div
      ref={ref}
      className={`splitter${dragging ? ' is-dragging' : ''}`}
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      title="拖动调整宽度（双击恢复默认）"
      onPointerDown={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDoubleClick={() => onChange(0.54)}
    >
      <span className="splitter__bar" />
    </div>
  );
}

export function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0.54;
  return Math.min(0.78, Math.max(0.3, value));
}
