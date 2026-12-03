/**
 * vector 动画支持矩阵（唯一状态来源）。
 *
 * - verified：已有独立测试或浏览器验收证据；
 * - pending：代码已实现，但没有独立验收证据，不能当成已验收；
 * - unsupported：明确拒绝或不属于本轮范围。
 *
 * 文档中的矩阵必须与此表同步；新增支持项时先在这里登记，再补验收。
 */

export type VectorSupportStatus = 'verified' | 'pending' | 'unimplemented' | 'unsupported';

export type VectorSupportCategory =
  | 'type'
  | 'construct'
  | 'assign'
  | 'reference'
  | 'function'
  | 'method'
  | 'algorithm'
  | 'twoD'
  | 'animation'
  | 'entry';

export interface VectorSupportItem {
  id: string;
  category: VectorSupportCategory;
  label: string;
  status: VectorSupportStatus;
  evidence: string;
}

export const VECTOR_SUPPORT_MATRIX: readonly VectorSupportItem[] = [
  { id: 'type-int', category: 'type', label: 'vector<int> 一维容器', status: 'verified', evidence: 'cpp-vector-subset / VFR 回归' },
  { id: 'type-2d', category: 'type', label: 'vector<vector<int>> 矩形二维容器', status: 'verified', evidence: 'V08 / VFR05' },
  { id: 'type-std', category: 'type', label: 'std::vector 与 using namespace std', status: 'verified', evidence: 'cpp-vector-subset std vector 测试' },
  { id: 'type-other', category: 'type', label: 'vector<bool>/long long/double/string 新路径', status: 'unsupported', evidence: '旧兼容路径或真实编译；不进入新运行时' },
  { id: 'construct-default', category: 'construct', label: 'vector<int> a;', status: 'verified', evidence: 'cpp-vector-subset' },
  { id: 'construct-count', category: 'construct', label: 'vector<int> a(n);', status: 'verified', evidence: 'cpp-vector-subset' },
  { id: 'construct-fill', category: 'construct', label: 'vector<int> a(n,value);', status: 'verified', evidence: 'V01 / V08' },
  { id: 'construct-brace', category: 'construct', label: 'vector<int> a{...}; 与 vector<int> a={...};', status: 'verified', evidence: 'V02 / V03' },
  { id: 'construct-assign-list', category: 'construct', label: '声明后 a={...};', status: 'verified', evidence: 'cpp-vector-subset assign init list' },
  { id: 'construct-2d-fill', category: 'construct', label: 'vector<vector<int>> dp(n, vector<int>(m,0));', status: 'verified', evidence: 'V08 / LCS / 背包' },
  { id: 'construct-2d-row', category: 'construct', label: 'vector<vector<int>> a(n, row); 完整行复制', status: 'verified', evidence: 'VFR05' },
  { id: 'construct-2d-brace', category: 'construct', label: '二维嵌套花括号初始化', status: 'unsupported', evidence: '明确拒绝' },
  { id: 'assign-copy', category: 'assign', label: '复制构造/整体赋值（值语义）', status: 'verified', evidence: 'V03 / 2d copy' },
  { id: 'assign-ref-param', category: 'assign', label: '引用参数 a=b / a={...} 保持对象身份', status: 'verified', evidence: 'VFR01，含二维和嵌套转发' },
  { id: 'assign-type-check', category: 'assign', label: '复制/赋值检查实际 vector 类型', status: 'verified', evidence: 'VFR03' },
  { id: 'ref-param', category: 'reference', label: 'vector<int>& 函数参数', status: 'verified', evidence: 'VFR01 / 函数测试' },
  { id: 'ref-const-param', category: 'reference', label: 'const vector<int>& 只读参数', status: 'verified', evidence: 'VFR02' },
  { id: 'ref-local', category: 'reference', label: '局部 vector<int>& / const& / 二维引用', status: 'verified', evidence: 'vector-ref-lifecycle 回归' },
  { id: 'ref-element', category: 'reference', label: '元素引用、front/back 可写引用', status: 'verified', evidence: 'vector-ref-lifecycle 回归' },
  { id: 'ref-invalidation', category: 'reference', label: 'push/pop/resize/clear/整体赋值使元素引用失效', status: 'verified', evidence: 'vector-ref-lifecycle 回归；保守失效' },
  { id: 'ref-invalidation-2d', category: 'reference', label: '二维元素引用使用同一失效合同', status: 'verified', evidence: 'B04 回归' },
  { id: 'ref-address', category: 'reference', label: '元素引用取地址指向原元素', status: 'verified', evidence: 'B03 回归；const 指针拒绝写入' },
  { id: 'ref-auto-const', category: 'reference', label: 'auto& 推导被绑定对象的 const', status: 'verified', evidence: 'B05 回归' },
  { id: 'ref-trace-invalid', category: 'reference', label: '轨迹显示失效引用但不触发用户读取', status: 'verified', evidence: 'B01 回归 + completed/回放' },
  { id: 'ref-pointer-invalidation', category: 'reference', label: '引用派生指针携带失效版本', status: 'verified', evidence: 'B06 回归；结构变化后解引用失效' },
  { id: 'ref-error-location', category: 'reference', label: '失效访问定位到使用行并附绑定位置', status: 'verified', evidence: 'B07 回归' },
  { id: 'ref-iterator', category: 'reference', label: '保存迭代器、引用失效与跨操作使用', status: 'unsupported', evidence: '后续批次' },
  { id: 'ref-const-write', category: 'reference', label: 'const 元素写入、push/sort 拒绝', status: 'verified', evidence: 'VFR02 / B 回归' },
  { id: 'func-value', category: 'function', label: 'vector 传值参数独立复制', status: 'verified', evidence: '函数测试 / VFR03' },
  { id: 'func-ref', category: 'function', label: 'vector 引用参数修改写回', status: 'verified', evidence: 'VFR01' },
  { id: 'func-forward', category: 'function', label: '引用转发与作用域退出', status: 'verified', evidence: 'B 回归' },
  { id: 'func-return', category: 'function', label: '返回 vector 得到独立副本', status: 'verified', evidence: '函数测试 / VFR03' },
  { id: 'func-return-lifetime', category: 'function', label: '返回 vector 值生命周期不悬空', status: 'verified', evidence: 'B 回归对象 id 检查' },
  { id: 'func-return-ref', category: 'function', label: '返回 vector/int 引用', status: 'unsupported', evidence: '解析阶段明确拒绝' },
  { id: 'func-overload', category: 'function', label: 'vector 重载解析', status: 'unsupported', evidence: '当前不实现重载语义' },
  { id: 'method-basic', category: 'method', label: 'size/empty/front/back', status: 'verified', evidence: 'cpp-vector-subset methods' },
  { id: 'method-front-back-ref', category: 'method', label: 'front()/back() 可写左值引用', status: 'verified', evidence: 'vector-ref-lifecycle 回归' },
  { id: 'method-mutate', category: 'method', label: 'push_back/pop_back/clear/resize', status: 'verified', evidence: 'V05 / methods' },
  { id: 'method-at', category: 'method', label: 'at(i) 一维读写与边界', status: 'verified', evidence: 'vector-c-batch 回归' },
  { id: 'method-capacity', category: 'method', label: 'capacity() 与容量增长模型', status: 'verified', evidence: 'vector-c-batch 回归' },
  { id: 'method-reserve', category: 'method', label: 'reserve(n) 容量增长与保守失效', status: 'verified', evidence: 'vector-c-batch 回归' },
  { id: 'method-insert-single', category: 'method', label: 'insert(pos,value) 单元素重载', status: 'verified', evidence: 'vector-c-batch 回归' },
  { id: 'method-erase-single', category: 'method', label: 'erase(pos) 单元素重载', status: 'verified', evidence: 'vector-c-batch 回归' },
  { id: 'method-unsupported', category: 'method', label: '其他未声明的方法/重载', status: 'unsupported', evidence: '明确诊断' },
  { id: 'method-insert-overload', category: 'method', label: 'insert 计数/区间/initializer_list 重载', status: 'unsupported', evidence: '明确拒绝' },
  { id: 'method-erase-range', category: 'method', label: 'erase(first,last) 区间重载', status: 'unsupported', evidence: '明确拒绝' },
  { id: 'method-sort', category: 'method', label: 'sort(begin,end) 与具名比较器', status: 'verified', evidence: 'V02 / sort cmp' },
  { id: 'method-greater', category: 'method', label: 'greater<int>() 与 lambda 比较器', status: 'unsupported', evidence: '明确拒绝' },
  { id: 'method-begin-end', category: 'method', label: 'begin/end 只服务 sort，const 传播只读', status: 'verified', evidence: 'VFR02' },
  { id: 'algorithm-count', category: 'algorithm', label: '计数排序 vector 写法', status: 'verified', evidence: 'cpp-vector-subset count sort' },
  { id: 'algorithm-transpose', category: 'algorithm', label: '矩阵转置 vector 写法', status: 'verified', evidence: 'cpp-vector-subset transpose' },
  { id: 'algorithm-lcs', category: 'algorithm', label: 'LCS 二维 vector 写法', status: 'verified', evidence: 'cpp-vector-subset LCS' },
  { id: 'algorithm-knapsack', category: 'algorithm', label: '0/1 背包二维 vector 写法', status: 'verified', evidence: 'cpp-vector-subset knapsack' },
  { id: 'algorithm-merge-helper', category: 'algorithm', label: '归并逆序对的辅助函数与 std::copy', status: 'unsupported', evidence: '需后续函数/拷贝能力' },
  { id: 'algorithm-teaching', category: 'algorithm', label: '重点算法教学分镜与讲义接入', status: 'verified', evidence: 'F：计数/逆序对/LCS/背包/转置' },
  { id: 'vector-teaching-e2e', category: 'algorithm', label: '五份教学样例的 vector 写法端到端验收', status: 'verified', evidence: 'F：五个 vector 变体 + e2e:variant 点击/刷新/后退/编辑器 + 引擎/g++ 对照' },
  { id: 'twoD-index', category: 'twoD', label: 'dp[i][j] 下标读写', status: 'verified', evidence: 'V08 / LCS / 背包' },
  { id: 'twoD-row-size', category: 'twoD', label: 'dp[i].size() 下标一次与边界', status: 'verified', evidence: 'VFR06' },
  { id: 'twoD-row-empty', category: 'twoD', label: 'dp[i].empty() 行空判断', status: 'verified', evidence: 'D1 回归' },
  { id: 'twoD-zero-shape', category: 'twoD', label: '零行/零列/空行 size/empty', status: 'verified', evidence: 'D1 回归' },
  { id: 'twoD-bounds', category: 'twoD', label: '行列越界检查', status: 'verified', evidence: 'D1 回归' },
  { id: 'twoD-index-side-effect', category: 'twoD', label: '二维下标副作用只发生一次', status: 'verified', evidence: 'D1 回归' },
  { id: 'twoD-dynamic-shape', category: 'twoD', label: '二维整体赋值后所有别名读取动态尺寸', status: 'verified', evidence: 'B02 回归' },
  { id: 'twoD-row-range', category: 'twoD', label: 'for (auto& row : dp) 行遍历', status: 'verified', evidence: 'D2 回归 + R01–R03' },
  { id: 'twoD-row-assign', category: 'twoD', label: 'dp[i] = row 行赋值保持行对象 id', status: 'verified', evidence: 'D3 回归' },
  { id: 'twoD-row-resize', category: 'twoD', label: '行 push/resize/clear 扩缩容', status: 'verified', evidence: 'D3 回归' },
  { id: 'twoD-outer-push', category: 'twoD', label: 'dp.push_back(row) 深复制追加', status: 'verified', evidence: 'D3 回归' },
  { id: 'twoD-outer-clear', category: 'twoD', label: 'dp.clear 结束行生命周期', status: 'verified', evidence: 'D3 回归' },
  { id: 'twoD-row-budget', category: 'twoD', label: '按各行真实元素数求和预算', status: 'verified', evidence: 'D3 行操作预算' },
  { id: 'twoD-ragged', category: 'twoD', label: '不规则行/动态 push_back 行', status: 'verified', evidence: 'D3 回归' },
  { id: 'anim-auto-panel', category: 'animation', label: '无 @panel 自动数组/矩阵面板', status: 'verified', evidence: '浏览器 1.1.2-vector-test' },
  { id: 'anim-replay', category: 'animation', label: '前进/后退/跳步回放', status: 'verified', evidence: '浏览器 V01 / V08' },
  { id: 'anim-trace-budget', category: 'animation', label: '16 MiB 录制预算与截断状态', status: 'verified', evidence: 'trace byte budget / VFR 回归' },
  { id: 'anim-panel-identity', category: 'animation', label: '同名变量面板稳定 bindingId', status: 'verified', evidence: 'E identity 回归' },
  { id: 'anim-diff', category: 'animation', label: '容器差分轨迹/随机跳步一致性', status: 'verified', evidence: 'E diff 回归；dirty/removed' },
  { id: 'anim-row-panel', category: 'animation', label: '不规则行矩阵面板真实长度', status: 'verified', evidence: '浏览器 E ragged + matrix caption' },
  { id: 'anim-performance', category: 'animation', label: '固定样例体积/首帧/跳步性能', status: 'verified', evidence: 'E performance 记录' },
  { id: 'entry-structured', category: 'entry', label: '结构化 vector/legacy/mixed 入口分类', status: 'verified', evidence: 'vector-entry 回归' },
  { id: 'entry-comments', category: 'entry', label: '注释、字符串、同名标识符不改路径', status: 'verified', evidence: 'vector-entry 回归' },
  { id: 'entry-participating', category: 'entry', label: '只分析参与执行的入口/#include 文件', status: 'verified', evidence: 'vector-entry 回归' },
  { id: 'entry-limitations', category: 'entry', label: '宏/条件编译/未解析 include 标记 limitations', status: 'verified', evidence: 'vector-entry 回归 + 能力提示 title' },
  { id: 'entry-mixed', category: 'entry', label: '新 vector 与旧 STL 混合明确拒绝/真实编译', status: 'verified', evidence: 'vector-entry 回归' },
  { id: 'entry-legacy', category: 'entry', label: 'vector<string>/priority_queue 旧兼容路径', status: 'verified', evidence: 'vector-entry + 全量旧测试' },
] as const;

export function vectorSupportCounts(): Record<VectorSupportStatus, number> {
  return VECTOR_SUPPORT_MATRIX.reduce(
    (counts, item) => {
      counts[item.status] += 1;
      return counts;
    },
    { verified: 0, pending: 0, unimplemented: 0, unsupported: 0 },
  );
}
