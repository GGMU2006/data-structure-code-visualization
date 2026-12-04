import { useEffect, useState } from 'react';
import { routeKey, useRouter, routeTitle, type Route } from '@/app/router';
import { TitleBar } from '@/components/TitleBar';
import { NavRail } from '@/components/NavRail';
import { Starfield } from '@/components/Starfield';
import { CyberBackdrop } from '@/components/CyberBackdrop';
import { CommandPalette } from '@/components/CommandPalette';
import { PageErrorBoundary } from '@/components/PageErrorBoundary';
import { useSettings } from '@/state/settings';
import { ALGORITHMS } from '@content/catalog/registry';
import { PROBLEMS } from '@content/problems/index';
import type { AppInfo } from '@/types/global';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { AlgorithmPage } from '@/pages/AlgorithmPage';
import { G0LabPage } from '@/pages/G0LabPage';
import { EditorPage } from '@/pages/EditorPage';
import { ProblemsPage } from '@/pages/ProblemsPage';
import { ConceptsPage, ConceptPage } from '@/pages/ConceptsPage';
import { KnowledgeGraphPage } from '@/pages/KnowledgeGraphPage';
import { HandbookPage } from '@/pages/HandbookPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AboutPage } from '@/pages/AboutPage';
import { ManualPage } from '@/pages/ManualPage';
import { PlaygroundPage } from '@/pages/PlaygroundPage';

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <HomePage />;
    case 'catalog':
      return <CatalogPage category={route.category} />;
    case 'algorithm':
      return <AlgorithmPage id={route.id} variant={route.variant} sampleInput={route.sampleInput} sampleOutput={route.sampleOutput} sampleLabel={route.sampleLabel} />;
    case 'editor':
      return <EditorPage algo={route.algo} variant={route.variant} template={route.template} sampleInput={route.sampleInput} />;
    case 'problems':
      return <ProblemsPage focus={route.focus} tag={route.tag} />;
    case 'concepts':
      return <ConceptsPage />;
    case 'concept':
      return <ConceptPage id={route.id} />;
    case 'knowledge':
      return <KnowledgeGraphPage />;
    case 'handbook':
      return <HandbookPage slug={route.slug} />;
    case 'settings':
      return <SettingsPage />;
    case 'about':
      return <AboutPage />;
    case 'manual':
      return <ManualPage />;
    case 'playground':
      return <PlaygroundPage />;
    case 'g0lab':
      return <G0LabPage />;
    default:
      return <HomePage />;
  }
}

function StatusBar({ info }: { info: AppInfo | null }) {
  const { route } = useRouter();
  const [engine, setEngine] = useState<{ available: boolean; python: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    window.codeverse
      ?.engineInfo()
      .then((value) => {
        if (alive) setEngine(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const engineLabel = engine ? (engine.python ? 'C/C++ · Python 就绪' : 'C/C++ 就绪') : '引擎启动中';
  return (
    <footer className="statusbar">
      <span className="statusbar__item">
        <span className={`dot ${engine ? 'dot--ok' : 'dot--warn'}`} /> {engineLabel}
      </span>
      <span className="statusbar__item">算法 {ALGORITHMS.length} 条</span>
      <span className="statusbar__item">题库 {PROBLEMS.length} 题</span>
      <span className="statusbar__item statusbar__item--hide">本地运行 · 无联网</span>
      <span className="statusbar__spacer" />
      <span className="statusbar__item statusbar__item--hide">{routeTitle(route)}</span>
      <span className="statusbar__item">Ctrl K 命令面板</span>
      <span className="statusbar__item">v{info?.version ?? '0.1.0'} · MIT</span>
    </footer>
  );
}

export function AppShell() {
  const { route } = useRouter();
  const theme = useSettings((state) => state.theme);
  const reducedMotion = useSettings((state) => state.reducedMotion);
  const fontSize = useSettings((state) => state.fontSize);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [info, setInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ui-font-size', `${fontSize}px`);
  }, [fontSize]);

  useEffect(() => {
    let alive = true;
    window.codeverse?.appInfo().then((value) => {
      if (alive) setInfo(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      } else if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className={`shell${reducedMotion ? ' is-reduced' : ''}`}>
      <Starfield />
      <CyberBackdrop />
      <div className="grid-floor" aria-hidden />
      <TitleBar onOpenPalette={() => setPaletteOpen(true)} />
      <div className="shell__body">
        <NavRail />
        <main className="shell__main" key={routeKey(route)}>
          <PageErrorBoundary>
            <Page route={route} />
          </PageErrorBoundary>
        </main>
      </div>
      <StatusBar info={info} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
