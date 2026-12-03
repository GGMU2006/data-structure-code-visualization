import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const electronBinary = require('electron');
const outDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
const smokeProfile = path.join(os.tmpdir(), `codeverse-smoke-${process.pid}`);
fs.mkdirSync(smokeProfile, { recursive: true });

/** 截图清单：query 通过 ?route=… 深链；wait 为渲染后的等待毫秒（引擎运行需要时间） */
const SHOTS = [
  { file: '00-home.png', query: '', wait: 1600 },
  { file: '01-catalog.png', query: 'route=catalog', wait: 1600 },
  { file: '02-editor.png', query: 'route=editor', wait: 1600 },
  { file: '03-problems.png', query: 'route=problems', wait: 1600 },
  { file: '04-handbook.png', query: 'route=handbook&slug=linear', wait: 1600 },
  { file: '05-settings.png', query: 'route=settings', wait: 1600 },
  { file: '06-about.png', query: 'route=about', wait: 1600 },
  { file: '07-playground.png', query: 'route=playground', wait: 1800 },
  { file: '08-algorithm.png', query: 'route=algorithm&id=sort/bubble', wait: 2600 },
  { file: '09-editor-run.png', query: 'route=editor&autorun=1', wait: 3200 },
  { file: '10-editor-python.png', query: 'route=editor&template=py-lcs&autorun=1', wait: 6500 },
  { file: '11-algo-quick.png', query: 'route=algorithm&id=sort/quick', wait: 4500 },
  { file: '12-algo-tree.png', query: 'route=algorithm&id=tree/bst-insert', wait: 4500 },
  { file: '13-algo-graph.png', query: 'route=algorithm&id=graph/dijkstra', wait: 4500 },
  { file: '14-algo-dp.png', query: 'route=algorithm&id=dp/lcs', wait: 5000 },
  { file: '15-algo-greedy.png', query: 'route=algorithm&id=greedy/activity-select', wait: 4500 },
  { file: '16-algo-backtracking.png', query: 'route=algorithm&id=backtracking/n-queens', wait: 5000 },
  { file: '17-editor-debug.png', query: 'route=editor&template=list&autorun=1&debug=1&bp=22', wait: 4200 },
  { file: '18-manual.png', query: 'route=manual', wait: 2000 },
  { file: '19-beginner.png', query: 'route=algorithm&id=dp/knapsack-01&section=beginner', wait: 5500 },
  { file: '20-problem.png', query: 'route=problems&focus=lc-70', wait: 2600 },
  { file: '21-beginner-greedy.png', query: 'route=algorithm&id=greedy/activity-select&section=beginner', wait: 5500 },
  { file: '22-about.png', query: 'route=about', wait: 1600 },
  { file: '23-editor-cpp.png', query: 'route=editor&template=cpp-sort&autorun=1', wait: 5200 },
  { file: '24-editor-cpp-lcs.png', query: 'route=editor&template=cpp-lcs&autorun=1', wait: 5600 },
  { file: '25-concepts.png', query: 'route=concepts', wait: 1800 },
  { file: '26-concept.png', query: 'route=concept&id=linked-list', wait: 4800 },
  { file: '27-knowledge.png', query: 'route=knowledge', wait: 1800 },
  { file: '28-editor-compile.png', query: 'route=editor&template=cpp-sort&autorun=1&compile=1', wait: 8500 },
  { file: '29-editor-huffman.png', query: 'route=editor&algo=tree/huffman&autorun=1', wait: 5200 },
  { file: '30-concept-stack.png', query: 'route=concept&id=stack', wait: 2600 },
  { file: '31-concept-dp.png', query: 'route=concept&id=dp', wait: 2600 },
  { file: '32-knowledge-theory.png', query: 'route=knowledge&lecture=algo-p13-linear-programming&theory=1', wait: 2200 },
  { file: '33-stairs.png', query: 'route=algorithm&id=dp/climb-stairs', wait: 4800 },
  { file: '34-houses.png', query: 'route=algorithm&id=dp/house-robber', wait: 4800, scroll: 0 },
  { file: '35-lecture-detail.png', query: 'route=knowledge&lecture=ds-linear&read=1', wait: 2600 },
  { file: '36-knapsack-full.png', query: 'route=algorithm&id=dp/knapsack-full', wait: 9000 },
  { file: '37-knapsack-01.png', query: 'route=algorithm&id=dp/knapsack-01', wait: 7000 },
  { file: '38-prog-graph.png', query: 'route=knowledge&lecture=prog-ch1-intro&read=1', wait: 2600 },
  { file: '39-prog-pointers.png', query: 'route=knowledge&lecture=prog-ch6-pointers&theory=1', wait: 2400 },
  { file: '40-graph-no-result.png', query: 'route=knowledge&q=zzzx-no-match', wait: 2200 },
  { file: '41-editor-import.png', query: 'route=editor&algo=dp/lcs', wait: 3500 },
  { file: '42-prim-theory.png', query: 'route=knowledge&lecture=ds-prim&theory=1', wait: 3800 },
  { file: '43-summer-graph.png', query: 'route=knowledge&lecture=summer-io&read=1', wait: 2800 },
  { file: '44-problems-ecnu.png', query: 'route=problems', wait: 2200 },
  { file: '45-summer-course.png', query: 'route=knowledge&lecture=summer-io', wait: 2400 },
  { file: '46-algo-count-sort.png', query: 'route=algorithm&id=sort/count', wait: 5200 },
  { file: '47-algo-inversion.png', query: 'route=algorithm&id=sort/inversion', wait: 5600 },
  { file: '48-algo-transpose.png', query: 'route=algorithm&id=array-string/matrix-transpose', wait: 5200 },
  { file: '49-algo-count-vector.png', query: 'route=algorithm&id=sort/count&variant=vector', wait: 5200 },
  { file: '50-algo-inversion-vector.png', query: 'route=algorithm&id=sort/inversion&variant=vector', wait: 5600 },
  { file: '51-algo-transpose-vector.png', query: 'route=algorithm&id=array-string/matrix-transpose&variant=vector', wait: 5200 },
  { file: '52-algo-lcs-vector.png', query: 'route=algorithm&id=dp/lcs&variant=vector', wait: 6200 },
  { file: '53-algo-knapsack-vector.png', query: 'route=algorithm&id=dp/knapsack-01&variant=vector', wait: 6200 },
];

let failed = 0;
const only = process.env.SMOKE_ONLY;
const shots = only ? SHOTS.filter((shot) => shot.file.includes(only)) : SHOTS;
for (const shot of shots) {
  const out = path.join(outDir, shot.file);
  fs.rmSync(out, { force: true });
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.ELECTRON_RUN_AS_NODE;
  const args = ['.', '--smoke', `--smoke-out=${out}`, `--smoke-wait=${shot.wait ?? 1600}`, `--user-data-dir=${smokeProfile}`];
  if (shot.scroll !== undefined) args.push(`--smoke-scroll=${shot.scroll}`);
  if (shot.query) args.push(`--smoke-query=${shot.query}`);
  console.log(`[smoke] ${shot.file}${shot.query ? ` (${shot.query})` : ''}`);
  const result = spawnSync(electronBinary, args, { cwd: root, stdio: 'inherit', env, timeout: 60000 });
  if (result.status !== 0 || !fs.existsSync(out)) {
    console.error(`[smoke] 失败: ${shot.file} (exit=${result.status})`);
    failed += 1;
  }
}

if (failed > 0) {
  console.error(`[smoke] ${failed} 张截图失败`);
  process.exit(1);
}
console.log(`[smoke] 全部 ${shots.length} 张截图完成 → docs/screenshots`);
