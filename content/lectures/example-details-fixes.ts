import type { ExampleDetail } from './example-details';

/**
 * G 系列复审修复：覆盖此前有语义错误的例题片段。
 * 这些 key 会最后合并，优先于 prog/ds 的基础版本。
 */
export const REVIEW_FIX_EXAMPLE_DETAILS: Record<string, ExampleDetail> = {
  'prog-ch5-functions::阶乘递归': {
    language: 'cpp',
    code: String.raw`long long fact(int n) {
    if (n < 0) throw invalid_argument("n must be >= 0");
    if (n <= 1) return 1;
    return n * fact(n - 1);
}
// 调用链 fact(5) -> 5,4,3,2,1；不会再调用 fact(0)`,
    explanation:
      '基例是 n<=1，所以 fact(5) 的实际调用链是 5→4→3→2→1，共 5 层，到 fact(1) 直接返回 1，然后逐层乘回 120。n 为负数时递归不会自然终止，代码应在入口拒绝；若把基例写成 n==0，才会出现 0 那一层。',
  },
  'prog-ch9-inheritance::虚析构': {
    language: 'cpp',
    code: String.raw`class Base {
public:
    virtual ~Base() = default; // 多态基类应虚析构
};
class Derived : public Base {
    int* data = new int[10];
public:
    ~Derived() override { delete[] data; }
};
Base* p = new Derived();
delete p; // 先 ~Derived，再 ~Base`,
    explanation:
      '通过 Base* delete Derived 对象时，如果 Base 的析构不是 virtual，C++17 规定这是未定义行为（[expr.delete]/3），并不保证“只调用基类析构”。实际实现可能只调用 Base::~Base、可能调用 Derived::~Derived，也可能崩溃；因此不能运行一次 UB 后把某种表现当成标准答案。正确做法是把多态基类析构声明为 virtual。',
  },
  'prog-ch3-control-flow::二分查找的区间': {
    language: 'cpp',
    algorithms: ['search/binary-search'],
    code: String.raw`// 普通查找：命中任意一个相等元素即可
int binarySearch(const vector<int>& a, int target) {
    int low = 0, high = (int)a.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}

// 下界：第一个 >= target 的位置；不要求相等
int lowerBound(const vector<int>& a, int target) {
    int low = 0, high = (int)a.size();
    while (low < high) {
        int mid = low + (high - low) / 2;
        if (a[mid] < target) low = mid + 1;
        else high = mid;
    }
    return low;
}`,
    explanation:
      '普通 binarySearch 找到相等元素就返回，重复元素 [1,1,1] 查找 1 可能返回下标 1，这不是下界。lowerBound 用左闭右开区间 [0,n)，循环到 low==high，返回第一个大于等于 target 的位置；重复 [1,1,1] 查 1 应返回 0，查 2 返回 3。例题正文的“最多 3 次”对应原 6 元素，8 元素查 15 的真实闭区间轨迹是 mid=3、5、6、7 共 4 次。',
  },
  'prog-ch4-array-string::二分查找手算': {
    language: 'cpp',
    algorithms: ['search/binary-search'],
    code: String.raw`int low = 0, high = 7;   // 8 个元素 [1,3,5,7,9,11,13,15]
while (low <= high) {
    int mid = (low + high) / 2; // 3, 5, 6, 7
    if (a[mid] == 15) break;
    if (a[mid] < 15) low = mid + 1;
    else high = mid - 1;
}`,
    explanation:
      '闭区间 [0,7] 查 15：mid=3（7）、mid=5（11）、mid=6（13）、mid=7（15），共 4 次比较。不能只写注释不更新 low/high，否则就是死循环；本片段给出了完整更新。',
  },
  'ds-tree::Huffman 树的构造与编码': {
    language: 'cpp',
    algorithms: ['tree/huffman'],
    code: String.raw`struct Node {
    int w;
    char ch;
    Node* left = nullptr;
    Node* right = nullptr;
    Node(int w, char ch = '\0', Node* l = nullptr, Node* r = nullptr)
        : w(w), ch(ch), left(l), right(r) {}
};

auto cmp = [](const Node* a, const Node* b) { return a->w > b->w; };
priority_queue<Node*, vector<Node*>, decltype(cmp)> pq(cmp);
for (auto [ch, w] : freq) pq.push(new Node(w, ch));

while (pq.size() > 1) {
    Node* a = pq.top(); pq.pop();  // 最小
    Node* b = pq.top(); pq.pop();  // 次小
    pq.push(new Node(a->w + b->w, '\0', a, b));
}`,
    explanation:
      'Node* 的 greater<> 比较的是指针地址，不是结点权值；必须写显式比较器 a->w > b->w，priority_queue 才是小根堆。权值 20、5、10、10、18 的合并序列是 5+10=15、10+15=25、18+20=38、25+38=63；WPL=5×3+10×3+10×2+18×2+20×2=141，平均码长 141/63≈2.238，仅检查根权 63 不能证明编码正确。',
  },
  'ds-graph::Kruskal 与 Prim 的手工模拟': {
    language: 'cpp',
    algorithms: ['graph/kruskal', 'graph/prim'],
    code: String.raw`// Kruskal：边按权升序，并查集判环
// Prim：key[] 记录白点到树的最小边权，parent[] 记录选中边
for (int it = 0; it < n; ++it) {
    int u = -1;
    for (int v = 0; v < n; ++v)
        if (!used[v] && (u == -1 || key[v] < key[u])) u = v;
    if (u == -1) break;
    used[u] = true;
    for (auto [v, weight] : adj[u])
        if (!used[v] && weight < key[v]) { key[v] = weight; parent[v] = u; }
}`,
    explanation:
      'Kruskal 与 Prim 的选边次序不同，但都得到 5 条边、总权 15 的最小生成树。Prim 代码中 key 与 parent 必须初始化：key[root]=0，其余 INF；每轮取 key 最小的未访问点，第一轮根没有 parent，不计边输出。',
  },
  'ds-prim::重边只保留最小权': {
    language: 'cpp',
    code: String.raw`const int INF = 0x3f3f3f3f;
vector<vector<int>> adj(n, vector<int>(n, INF));
for (int i = 0; i < n; ++i) adj[i][i] = 0;

int u, v, weight;
cin >> u >> v >> weight;
adj[u][v] = min(adj[u][v], weight);
adj[v][u] = min(adj[v][u], weight); // 无向图两个方向都要更新`,
    explanation:
      '这里边权标量用 weight，邻接矩阵用 adj，两者不能同名；先全部初始化为 INF，读入时对无向图的两个方向取 min。无论先读小权再读大权，还是先读大权再读小权，最终都保留最小值；若只更新一个方向，反向边仍可能是 INF 或旧值。',
  },
  'ds-stack-queue::车厢重排': {
    language: 'text',
    code: String.raw`输入：5 8 1 7 4 2 9 6 3，3 条缓冲轨（容量 3）
5 -> T1[5]        8 -> T2[8]        1 -> 直接输出，next=2
7 -> T2[8,7]      4 -> T1[5,4]      2 -> 直接输出，next=3
9 -> T3[9]        6 -> 若放 T3 得 T3[9,6]（9>6）
3 -> 直接输出；随后 T1 顶 4、5 出，T3 顶 6 出，T2 顶 7、8 出，T3 顶 9 出
输出 1 2 3 4 5 6 7 8 9`,
    explanation:
      '缓冲轨是否可用，要看“轨顶 > 当前车厢”：若当前是 4，轨顶 5、7、9 都可以放；应选满足条件且轨顶最小的那条（best fit），没有空轨、也没有任何轨顶大于当前值时才会失败。若所有轨顶都小于当前值但仍有空轨，可以把当前车厢放到空轨，不能判失败。失败例：三条轨顶为 2、3、4 且全部已满，当前车厢 5 无法输出也无法放进任何轨。',
  },
  'algo-p1-2-merge-sort::练习：求逆序数': {
    language: 'cpp',
    code: String.raw`long long mergeCount(vector<int>& a, int l, int r) {
    if (l >= r) return 0;
    int m = (l + r) / 2;
    long long ans = mergeCount(a, l, m) + mergeCount(a, m + 1, r);
    vector<int> tmp;
    int i = l, j = m + 1;
    while (i <= m && j <= r) {
        if (a[i] <= a[j]) tmp.push_back(a[i++]);
        else { ans += m - i + 1; tmp.push_back(a[j++]); }
    }
    while (i <= m) tmp.push_back(a[i++]);
    while (j <= r) tmp.push_back(a[j++]);
    copy(tmp.begin(), tmp.end(), a.begin() + l);
    return ans;
}`,
    explanation:
      '逆序对必须在合并时计数：右段元素先出，说明它小于左段 i..m 的所有剩余元素，一次累加 m-i+1。排序动画只展示归并后的数组，不能给出逆序数；本题 [3,2,1] 应返回 3 个逆序对，而仅排序只会输出 1 2 3。',
  },
  'algo-p3-2-linear-sorting-order-statistics::对 4 1 3 4 3 做计数排序': {
    language: 'cpp',
    code: String.raw`vector<int> countSort(const vector<int>& a, int maxV) {
    vector<int> cnt(maxV + 1, 0), out(a.size());
    for (int x : a) ++cnt[x];
    for (int v = 1; v <= maxV; ++v) cnt[v] += cnt[v - 1];
    for (int i = (int)a.size() - 1; i >= 0; --i)
        out[--cnt[a[i]]] = a[i];
    return out;
}`,
    explanation:
      '计数排序的核心是频次数组、前缀和、从右往左稳定放置；它不是基数排序的逐位分桶。对 4 1 3 4 3，频次为 [1,0,2,2]（值 1..4），前缀和 [1,1,3,5]，从右往左放到 1 3 3 4 4。基数排序动画只能算“相关”，不能代替本题的计数过程。',
  },
  'algo-p9-2-all-pairs-shortest-paths::奶牛比赛：5 头牛、5 场比赛（4-3、4-2、3-2、1-2、2-5）': {
    language: 'cpp',
    code: String.raw`// win[i][j]：i 是否（经传递）能赢 j
for (int k = 1; k <= n; ++k)
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j)
            win[i][j] |= win[i][k] && win[k][j];

int answer = 0;
for (int i = 1; i <= n; ++i) {
    bool known = true;
    for (int j = 1; j <= n; ++j)
        if (i != j && !win[i][j] && !win[j][i]) known = false;
    if (known) ++answer;
}`,
    explanation:
      '奶牛排名不是只求最短路：要判断一头牛与其余 n-1 头牛的胜负关系是否都能经传递确定。先把直接胜负建成有向图，用 Floyd 求传递闭包；再逐头检查是否对每个对手都有 win[i][j] 或 win[j][i]，都确定才计入答案。例子中牛 2、牛 5 满足，答案 2。',
  },
  'summer-dp::恰好装满': {
    language: 'cpp',
    algorithms: ['dp/knapsack-01'],
    code: String.raw`const int NEG = -1000000000;
vector<int> dp(cap + 1, NEG);
dp[0] = 0;
for (auto [w, v] : items)
    for (int j = cap; j >= w; --j)
        if (dp[j - w] != NEG)
            dp[j] = max(dp[j], dp[j - w] + v);
if (dp[cap] == NEG) cout << "impossible";
else cout << dp[cap];`,
    explanation:
      '“恰好装满”必须区分不可达和 0 价值：除 dp[0]=0 外全部设 NEG，转移只从可达状态出发。普通 0/1 背包动画全 0 初始化，求的是“不超过容量”的最大价值；容量 9、只有重量 4 的物品时，普通背包输出 0，恰好装满应无解（impossible）。',
  },
};
