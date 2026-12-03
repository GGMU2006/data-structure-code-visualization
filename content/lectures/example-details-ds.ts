import type { ExampleDetail } from './example-details';

/** 数据结构例题：代码 + 分步讲解 + 适合的动画入口。 */
export const DS_EXAMPLE_DETAILS: Record<string, ExampleDetail> = {
  'ds-linear::顺序表按位插入与删除': {
    language: 'cpp',
    algorithms: ['linear/sequence-insert', 'linear/sequence-delete'],
    code: String.raw`bool insertSeq(int a[], int& n, int i, int x) {
    if (n == MAX || i < 0 || i > n) return false;
    for (int j = n; j > i; --j) a[j] = a[j - 1];
    a[i] = x;
    ++n;
    return true;
}
bool eraseSeq(int a[], int& n, int i) {
    if (i < 0 || i >= n) return false;
    for (int j = i; j < n - 1; ++j) a[j] = a[j + 1];
    --n;
    return true;
}`,
    explanation:
      '插入要先把第 i 到 n-1 个元素整体后移一格，必须从后往前搬，否则前面的元素会覆盖后面还没搬走的值；删除则从 i+1 开始向前覆盖。插入位置允许等于 n（追加到表尾），删除位置必须小于 n；平均移动约 n/2 次，所以顺序表插入、删除是 O(n) 的。',
  },
  'ds-linear::一元多项式的顺序表表示与相加': {
    language: 'cpp',
    code: String.raw`struct Term { double coef; int exp; };
vector<Term> addPoly(const vector<Term>& A, const vector<Term>& B) {
    vector<Term> C;
    size_t i = 0, j = 0;
    while (i < A.size() && j < B.size()) {
        if (A[i].exp > B[j].exp) C.push_back(A[i++]);
        else if (A[i].exp < B[j].exp) C.push_back(B[j++]);
        else {
            double c = A[i].coef + B[j].coef;
            if (c != 0) C.push_back({c, A[i].exp});
            ++i; ++j;
        }
    }
    while (i < A.size()) C.push_back(A[i++]);
    while (j < B.size()) C.push_back(B[j++]);
    return C;
}`,
    explanation:
      '两个多项式都按指数降序存储，相加就是归并：指数大的先输出；指数相等时系数相加，和为 0 的项丢弃。每个非零项只被访问一次，所以时间 O(m+n)；若用普通数组按指数直接下标存，空间会随最大指数而不是非零项数增长。',
  },
  'ds-linear::三元组稀疏矩阵转置': {
    language: 'cpp',
    algorithms: ['array-string/sparse-triplet'],
    code: String.raw`// data[0] 存 rows, cols, terms；转置后行列为原列行
for (int k = 1; k <= t; ++k) {
    int row = data[k].col;
    int col = data[k].row;
    // 按原列号从小到大扫描，写入转置矩阵对应行
}`,
    explanation:
      '三元组只存非零元，转置时把每个元素的 row/col 对调。若直接逐项对调，结果不再按行有序；按原矩阵列号从小到大扫描，就能让转置矩阵按行递增写入，时间 O(cols×terms)。先统计每列非零元个数、求各行起始位置，再一趟落位，可降到 O(cols+terms)。',
  },
  'ds-stack-queue::三个元素的出栈序列': {
    language: 'cpp',
    code: String.raw`// 按 A、B、C 入栈，随时可出栈
// 合法序列共 Catalan(3)=5 种：
// ABC、ACB、BAC、BCA、CBA
// CAB 不合法：C 出栈时 B 还压在它下面`,
    explanation:
      '用栈的“后进先出”约束检查序列：按目标序列依次把输入压栈，栈顶等于当前需要输出的元素就弹出；若扫描完输入仍弹不出，说明序列非法。n 个元素的合法出栈序列数是第 n 个卡特兰数 C(2n,n)/(n+1)，n=3 时为 5。',
  },
  'ds-stack-queue::后缀表达式求值': {
    language: 'cpp',
    algorithms: ['stack-queue/postfix-eval'],
    code: String.raw`int evalPostfix(const vector<string>& tokens) {
    stack<int> st;
    for (const string& t : tokens) {
        if (isdigit(t[0])) st.push(stoi(t));
        else {
            int b = st.top(); st.pop();
            int a = st.top(); st.pop();
            if (t == "+") st.push(a + b);
            else if (t == "-") st.push(a - b);
            else if (t == "*") st.push(a * b);
            else st.push(a / b);
        }
    }
    return st.top();
}`,
    explanation:
      '后缀表达式不需要括号：操作数入栈，遇到运算符就弹出两个栈顶，先弹出的是右操作数，再弹出的是左操作数，计算后压回。5*(7-2*3)+8/2 的后缀是 5 7 2 3 * - * 8 2 / +，扫描完栈中只剩 9；减法、除法顺序写反会得到错误结果。',
  },
  'ds-stack-queue::车厢重排': {
    language: 'text',
    code: String.raw`输入序列 5 8 1 7 4 2 9 6 3，3 条缓冲轨
向往输出 1..9：
  5/8 暂存；1 直接出；7/4/2 暂存；
  3 暂存后先出 3？不，需按轨顶可出的最小号依次清空`,
    explanation:
      '重排问题用“缓冲轨的栈顶”模拟：若当前车厢编号正好是下一个要输出的编号，直接送出；否则放进一条栈顶比它大的缓冲轨，并保持每条轨从轨底到轨顶递减，方便小号先出。若所有轨顶都大于当前车厢且没有空轨，就说明当前缓冲策略失败，需要更多轨道或调整规则。',
  },
  'ds-string::模式串 ababc 的 next 数组': {
    language: 'cpp',
    algorithms: ['array-string/kmp'],
    code: String.raw`void buildNext(const string& p, vector<int>& nxt) {
    nxt.assign(p.size(), 0);
    nxt[0] = -1;
    int j = 0, k = -1;
    while (j + 1 < (int)p.size()) {
        if (k == -1 || p[j] == p[k]) nxt[++j] = ++k;
        else k = nxt[k];
    }
}`,
    explanation:
      'next[j] 表示 p[0..j-1] 的最长相等真前缀/真后缀长度（不同教材下标约定略有差异）。ababc 手工推得 -1、0、0、1、2：失配时模式串右移，主串指针不回退。构造 next 本身是 O(m)，匹配是 O(n+m)。',
  },
  'ds-string::在主串 ababcabcacbab 中找 abc': {
    language: 'cpp',
    algorithms: ['array-string/kmp'],
    code: String.raw`int kmp(const string& s, const string& p) {
    vector<int> nxt; buildNext(p, nxt);
    int i = 0, j = 0;
    while (i < (int)s.size() && j < (int)p.size()) {
        if (j == -1 || s[i] == p[j]) { ++i; ++j; }
        else j = nxt[j];
    }
    return j == (int)p.size() ? i - j : -1;
}`,
    explanation:
      '模式串 abc 的 next 为 -1、0、0；主串指针 i 一直向前，失配时只回退 j。主串 ababcabcacbab 中下标 2 与 5 各出现一次 abc，返回首个位移 2；朴素算法会在每个起点重新比较，最坏 O(nm)。',
  },
  'ds-string::前缀哈希与子串哈希': {
    language: 'cpp',
    code: String.raw`const long long B = 131, MOD = 1000000007;
vector<long long> h(n + 1), pw(n + 1);
pw[0] = 1;
for (int i = 0; i < n; ++i) {
    h[i + 1] = (h[i] * B + s[i]) % MOD;
    pw[i + 1] = pw[i] * B % MOD;
}
auto sub = [&](int l, int r) { // [l, r)
    long long x = (h[r] - h[l] * pw[r - l]) % MOD;
    return (x + MOD) % MOD;
};`,
    explanation:
      '前缀哈希把字符串看成 base 进制数：h[i+1]=h[i]*B+s[i]。子串 [l,r) 的哈希是 h[r]-h[l]*B^{r-l}，乘幂用来抵消高位。取模后减法可能为负，要加 MOD 再取模；base 与模数要选好，减少碰撞。',
  },
  'ds-tree::由括号表示读出一棵树': {
    language: 'cpp',
    code: String.raw`// A(B(D,E(H,I),F(J)),C(G(K,L)))
// 遇到字母建结点；'(' 进入孩子层；',' 继续兄弟；')' 回到父层
// 叶子：D、H、I、J、K、L；度：3；高：4`,
    explanation:
      '括号表示中，字母是结点，左括号表示开始读它的孩子，逗号分隔同一父结点的兄弟，右括号回退。用栈保存当前父结点，读到字母就挂到栈顶的孩子链表；统计孩子数得到度，递归深度得到树高。',
  },
  'ds-tree::由中序与后序还原二叉树': {
    language: 'cpp',
    algorithms: ['tree/inorder', 'tree/postorder'],
    code: String.raw`Node* build(vector<char>& in, int il, int ir,
                  vector<char>& post, int pl, int pr) {
    if (il > ir) return nullptr;
    char root = post[pr];
    int k = il;
    while (in[k] != root) ++k;
    int leftLen = k - il;
    Node* node = new Node(root);
    node->left = build(in, il, k - 1, post, pl, pl + leftLen - 1);
    node->right = build(in, k + 1, ir, post, pl + leftLen, pr - 1);
    return node;
}`,
    explanation:
      '后序最后一个结点是根；在中序中找到根，左边是左子树、右边是右子树，再按左子树长度切分后序。只有中序+后序（或中序+前序）能唯一还原；只给前序+后序时，若某结点只有一个孩子，无法判断它在左还是右。',
  },
  'ds-tree::Huffman 树的构造与编码': {
    language: 'cpp',
    algorithms: ['tree/huffman'],
    code: String.raw`priority_queue<Node*, vector<Node*>, greater<>> pq;
for (auto& item : freq) pq.push(new Node(item.second, item.first));
while (pq.size() > 1) {
    Node* a = pq.top(); pq.pop();
    Node* b = pq.top(); pq.pop();
    pq.push(new Node(a->w + b->w, '\0', a, b));
}
// 从根向左 0、向右 1 得到前缀编码`,
    explanation:
      '每次合并权值最小的两棵树，新根权值为两者之和；反复 n-1 次得到哈夫曼树。左 0 右 1 后，高频字符靠近根、码长短，且没有任何编码是另一个的前缀，所以译码无歧义。10、5、20、10、18 的合并顺序是 5+10=15、10+15=25、18+20=38、25+38=63。',
  },
  'ds-disset::森林上的查找与合并': {
    language: 'cpp',
    algorithms: ['graph/union-find'],
    code: String.raw`int find(int x) {
    if (parent[x] != x) parent[x] = find(parent[x]);
    return parent[x];
}
void unite(int a, int b) {
    a = find(a); b = find(b);
    if (a != b) parent[a] = b;
}`,
    explanation:
      '每个集合是一棵树，parent[x] 指向父结点；find 沿父指针找到根，路径压缩把沿途结点直接挂到根上。unite 只需把一棵树的根挂到另一棵的根下；判断两个元素同集合就是 find 结果相同。',
  },
  'ds-disset::退化链的形成': {
    language: 'cpp',
    code: String.raw`// 若每次都把新根挂到旧根下：
// unite(n, n-1): parent[n] = n-1
// unite(n-1, n-2): parent[n-1] = n-2
// ... 最终形成 1 -> 2 -> ... -> n 的长链
// find(n) 需要 n 步，n 次操作 O(n^2)`,
    explanation:
      '不做按秩合并时，合并方向可能让树不断变高，最坏退化成链。链上 find 的代价是深度，连续 n 次合并加查询累计 O(n²)。路径压缩能摊平链，按秩/按大小合并能控制高度，两者一起把摊还代价降到近似 O(α(n))。',
  },
  'ds-disset::8 个元素的合并过程': {
    language: 'cpp',
    code: String.raw`// 初始 rank[1..8]=0
// union(5,1): rank 相同，5 为根，rank[5]=1
// union(6,2): 6 为根，rank[6]=1
// union(6,5): rank 相同，6 为根，rank[6]=2
// 后续矮树挂到高树下，只有同秩才升秩
// 最终是两棵高度受控的树，而不是长链`,
    explanation:
      '按秩合并总是把秩小的根挂到秩大的根下；只有两棵秩相等时才让新根秩加一。这样树高最多 O(log n)，find 的最坏路径被控制住，再配合路径压缩可得到近似常数的摊还代价。',
  },
  'ds-graph::DFS 与 BFS 的访问序列': {
    language: 'cpp',
    algorithms: ['graph/dfs', 'graph/bfs'],
    code: String.raw`void dfs(int u) {
    vis[u] = true; cout << u << ' ';
    for (int v : adj[u]) if (!vis[v]) dfs(v);
}
void bfs(int s) {
    queue<int> q; q.push(s); vis[s] = true;
    while (!q.empty()) {
        int u = q.front(); q.pop(); cout << u << ' ';
        for (int v : adj[u]) if (!vis[v]) { vis[v] = true; q.push(v); }
    }
}`,
    explanation:
      'DFS 用递归/栈一路深入，走不通才回溯，得到深度优先生成树；BFS 用队列按层扩展，第一次发现顶点时的距离就是最短边数。两者都必须标记已访问，否则有环图会重复访问；邻接表顺序不同会导致具体访问序列不同，但遍历性质不变。',
  },
  'ds-graph::Kruskal 与 Prim 的手工模拟': {
    language: 'cpp',
    algorithms: ['graph/kruskal', 'graph/prim'],
    code: String.raw`// Kruskal：边按权排序，并查集判环
// 取 (1,3) (4,6) (2,5) (3,6)，跳过成环的 (1,4)，再取 (2,3)
// Prim：从 1 出发，每次选连接树内外的最小边
// 选 (1,3) (3,6) (6,4) (3,2) (2,5)，总权 15`,
    explanation:
      'Kruskal 按权从小到大扫描，用并查集判断一条边的两个端点是否已连通，不连通才加入；Prim 维护一棵不断扩张的树，每次取连接树内与树外的最小边。两种算法都得到 n-1 条边、总权相同的最小生成树，但选边顺序不同；稠密图常用 Prim，稀疏图常用 Kruskal。',
  },
  'ds-graph::关键路径的最早与最迟时间': {
    language: 'cpp',
    algorithms: ['graph/critical-path'],
    code: String.raw`// ve[v] = max(ve[u] + w(u,v))    按拓扑序
// vl[u] = min(vl[v] - w(u,v))    按逆拓扑序
// e(i) = ve[u], l(i) = vl[v] - w
// e(i) == l(i) 的活动在关键路径上`,
    explanation:
      '最早发生时间 ve 正向递推，取所有前驱完成时间的最大值；最迟发生时间 vl 逆向递推，取所有后继最迟开始减去边权的最小值。活动的最早开始 e 等于起点 ve，最迟开始 l 等于终点 vl 减持续时间；e=l 的活动不能拖延，组成关键路径，工程最短工期是汇点的 ve。',
  },
  'ds-prim::以指定起点输出生成树': {
    language: 'cpp',
    algorithms: ['graph/prim'],
    code: String.raw`for (int iter = 0; iter < n; ++iter) {
    int u = -1;
    for (int v = 1; v <= n; ++v)
        if (!used[v] && (u == -1 || dist[v] < dist[u])) u = v;
    if (u == -1 || dist[u] == INF) break;
    used[u] = true;
    if (parent[u]) cout << parent[u] << ' ' << u << ' ' << dist[u] << '\n';
    for (int v = 1; v <= n; ++v)
        if (!used[v] && w[u][v] < dist[v]) { dist[v] = w[u][v]; parent[v] = u; }
}`,
    explanation:
      '每轮从未访问顶点中选 dist 最小的一个加入树，再用它的边更新邻居的 dist 与 parent。输出 parent[u]、u、dist[u] 就是边加入生成树的顺序；第一轮根没有 parent，不计边，所以最终恰好输出 n-1 条边。',
  },
  'ds-prim::重边只保留最小权': {
    language: 'cpp',
    code: String.raw`cin >> u >> v >> w;
w[u][v] = min(w[u][v], w);
w[v][u] = min(w[v][u], w); // 无向图两个方向都更新`,
    explanation:
      '邻接矩阵初始化 INF，读入每条边时对两个方向取较小值，后到的较大重边被覆盖。这样后续选边只会看到最小权，不需要额外去重；若用邻接表，则应在建表后排序或扫描时取最小，否则重边会重复参与。',
  },
  'ds-prim::不连通图的判定': {
    language: 'cpp',
    code: String.raw`int chosen = 0;
for (int iter = 0; iter < n; ++iter) {
    int u = -1;
    for (int v = 1; v <= n; ++v)
        if (!used[v] && dist[v] < INF && (u == -1 || dist[v] < dist[u])) u = v;
    if (u == -1) break;
    used[u] = true; ++chosen;
    // 松弛
}
if (chosen < n) cout << "graph is disconnected\n";`,
    explanation:
      '若某一轮所有未访问顶点的 dist 仍为 INF，说明当前生成树无法再扩展到任何新顶点，图不连通。正常结束时 chosen 应等于 n 且输出 n-1 条边；否则只能得到最小生成森林，不能冒充最小生成树。',
  },
  'ds-dijkstra::输出源点到各点的距离': {
    language: 'cpp',
    algorithms: ['graph/dijkstra'],
    code: String.raw`dist[s] = 0;
pq.push({0, s});
while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (d != dist[u]) continue;
    for (auto [v, w] : adj[u])
        if (dist[u] + w < dist[v]) {
            dist[v] = dist[u] + w;
            pq.push({dist[v], v});
        }
}
// 不连通顶点仍为 INF，输出 INF`,
    explanation:
      'Dijkstra 每轮取出当前距离最小的未确定顶点，它的 dist 已经是最短路；再用它松弛出边。边权必须非负，否则已确定的最小距离可能被后来的负边推翻；不连通顶点的距离保持 INF，不能输出 0。',
  },
  'ds-dijkstra::沿前驱数组还原路径': {
    language: 'cpp',
    code: String.raw`vector<int> path;
for (int v = target; v != -1; v = pre[v]) path.push_back(v);
reverse(path.begin(), path.end());
// pre[source] = -1；若 target 不可达则 pre[target] = -1 且 path 只有 target`,
    explanation:
      'pre[v] 记录 v 是从哪个顶点松弛得到的；从目标反复取前驱直到源点，得到的是逆序路径，需要 reverse。若只输出距离，不需要保存完整路径；若图中有多条最短路，pre 只保留其中一条。',
  },
  'ds-dijkstra::同一顶点多次入堆': {
    language: 'cpp',
    code: String.raw`if (d != dist[u]) continue; // 过期记录直接跳过
// 同一顶点可能以较大距离先入堆，
// 之后被更短路径更新，再次入堆；
// 小距离记录先出堆并确定，
// 大距离记录出堆时因 d != dist[u] 被丢弃`,
    explanation:
      '堆里存的是“某次松弛时的距离”，不是顶点的唯一状态；一个顶点被改进多次就会有多个堆项。用 d != dist[u] 判断过期项，避免用旧距离重复松弛；这也是堆优化 Dijkstra 常见的写法。',
  },
  'ds-euler::6 个顶点 9 条边的样例': {
    language: 'cpp',
    algorithms: ['graph/euler-circuit'],
    code: String.raw`// 无向图 1-2、1-5、2-3、2-4、2-5、3-4、4-5、4-6、5-6
// 各顶点度：2 4 2 4 4 2，全偶 -> 存在欧拉回路
// Hierholzer：从 1 出发 DFS，回退时把边压栈，逆序即回路`,
    explanation:
      '无向图存在欧拉回路的充要条件是连通（忽略孤立点）且所有顶点度数为偶数。样例 6 个顶点 9 条边，度数 2、4、2、4、4、2 全为偶数，因此可以一笔画回到起点；Hierholzer 在回退时记录边，最后逆序得到覆盖每条边一次的回路。',
  },
  'ds-euler::奇度顶点时输出 NIL': {
    language: 'cpp',
    code: String.raw`for (int v = 1; v <= n; ++v)
    if (deg[v] % 2 == 1) {
        cout << "NIL\n";
        return 0;
    }`,
    explanation:
      '每经过一个顶点，进入和离开要各消耗一条边，所以除起点/终点外度数必须成对；欧拉回路要求起点=终点，于是所有顶点度数为偶数。发现奇度顶点就可以直接判定不存在，打印 NIL，不需要再搜索。',
  },
  'ds-euler::小回路插入当前回路': {
    language: 'text',
    code: String.raw`当前回路：2 -> 0 -> 4 -> 2
顶点 0 还有未走边，从 0 走出小回路：0 -> 1 -> 3 -> 0
把 0 后面的部分替换为小回路（去掉重复 0）：
2 -> 0 -> 1 -> 3 -> 0 -> 4 -> 2
再在 3 插入 3 -> 4 -> 5 -> 3，直到覆盖所有边`,
    explanation:
      'Hierholzer 的核心是“回路套回路”：当前回路没覆盖完所有边时，找一个在当前回路上且还有未走边的顶点，从它走出一个小回路，再把小回路插回原回路。重复直到所有边被消耗；因为每条边只走一次，复杂度 O(V+E)。',
  },
};
