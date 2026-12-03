import type { ExampleDetail } from './example-details';

/** 暑期编程实践例题：机考代码骨架 + 边界提醒。 */
export const SUMMER_EXAMPLE_DETAILS: Record<string, ExampleDetail> = {
  'summer-io::A+B 与多组输入': {
    language: 'cpp',
    code: String.raw`long long a, b;
while (cin >> a >> b) cout << a + b << '\n';
// 不要输出“请输入”提示`,
    explanation:
      '单组输入只读一次；多组输入用 while(cin>>a>>b) 读到 EOF，cin 失败时循环自然结束。机考输出必须只含题目要求的内容，提示语会被判错；最后一行是否换行按题面要求。',
  },
  'summer-io::整数除法与浮点除法': {
    language: 'cpp',
    code: String.raw`cout << 3 / 2 << '\n';       // 1
cout << 3.0 / 2 << '\n';     // 1.5
cout << fixed << setprecision(2) << 1.0 * 3 / 2;`,
    explanation:
      '两个整数相除会截断小数；要得到实数结果，至少一个操作数先转成浮点。金额/平均数题要先看题面要求保留几位，输出时用 fixed+setprecision，避免默认科学计数法或精度不足。',
  },
  'summer-io::机考策略': {
    language: 'text',
    code: String.raw`1. 先读全题，标记难度
2. 先拿稳基础分，保留可运行版本
3. 难题先写暴力/特判，再优化
4. 最后检查输入输出、边界、long long`,
    explanation:
      '机考先保证有分，再追求满分：先做有把握的题并保留可运行版本，避免在一题上耗到零提交。难题先写暴力或特判拿部分分，最后统一检查多组输入、边界和溢出。',
  },
  'summer-base::十进制 13 转二进制': {
    language: 'cpp',
    code: String.raw`int n = 13;
string s;
while (n) { s += char('0' + n % 2); n /= 2; }
reverse(s.begin(), s.end()); // 1101`,
    explanation:
      '不断除以 2，余数从低位到高位产生，最后逆序就是二进制。13÷2 余 1、6÷2 余 0、3÷2 余 1、1÷2 余 1，逆序 1101，验证 8+4+1=13；n=0 要单独输出 0。',
  },
  'summer-base::-13 的负二进制': {
    language: 'text',
    code: String.raw`n = -13
while (n) {
    r = n % 2; n /= 2;
    if (r < 0) { r += 2; n += 1; }
}
// 逆序余数得到 -13 的负二进制`,
    explanation:
      '负二进制基为 -2，除以 -2 时余数可能为负；要把余数调整为 0/1，并相应调整商。逐位除 -2 可得唯一表示；-13 = 1×(-2)^4 + 1×(-2)^3 + 0×(-2)^2 + 1×(-2)^1 + 1。',
  },
  'summer-base::平衡三进制表示 5': {
    language: 'text',
    code: String.raw`5 = 9 - 3 - 1
  = 1*3^2 + (-1)*3^1 + (-1)*3^0
数码写作 1,-1,-1（平衡三进制）`,
    explanation:
      '平衡三进制用 -1、0、1 三个数码，适合对称加减；5 表示为 1,-1,-1，验证 9-3-1=5。转换时可先按普通三进制展开，再把 2 调整为 -1 并向高位进一。',
  },
  'summer-sort::按总分降序、同分按学号升序': {
    language: 'cpp',
    code: String.raw`bool cmp(const Student& a, const Student& b) {
    if (a.score != b.score) return a.score > b.score;
    return a.id < b.id;
}
sort(v.begin(), v.end(), cmp);`,
    explanation:
      '多关键字排序要逐级比较：先比总分降序，总分相同再比学号升序。只写 return a.score>b.score 时，相等元素的次序不确定；比较器必须满足严格弱序，不能写 <=。',
  },
  'summer-sort::Maya 日期排序': {
    language: 'cpp',
    code: String.raw`struct Date { int y, m, d; };
bool cmp(const Date& a, const Date& b) {
    if (a.y != b.y) return a.y < b.y;
    if (a.m != b.m) return a.m < b.m;
    return a.d < b.d;
}`,
    explanation:
      '日期按年、月、日逐级比较，不能直接按字符串比较（位数/格式不同会错）。也可以编码成 y*10000+m*100+d 的整数再比较；注意各段范围，避免编码冲突。',
  },
  'summer-sort::整数拼接最大': {
    language: 'cpp',
    code: String.raw`sort(a.begin(), a.end(), [](const string& x, const string& y) {
    return x + y > y + x;
});`,
    explanation:
      '比较器判断 x 排在 y 前面是否更优：x+y > y+x 说明 x 应在前。不能按数值大小排序，例如 9 应排在 91 前，因为 991>919；比较器满足严格弱序，排序后依次拼接即最大。',
  },
  'summer-string::Balanced Brackets': {
    language: 'cpp',
    algorithms: ['stack-queue/bracket-match'],
    code: String.raw`bool balanced(const string& s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) return false;
            char t = st.top(); st.pop();
            if ((c == ')' && t != '(') ||
                (c == ']' && t != '[') ||
                (c == '}' && t != '{')) return false;
        }
    }
    return st.empty();
}`,
    explanation:
      '左括号入栈，右括号必须与栈顶同类型匹配；栈空时遇到右括号失败，扫描完栈非空也失败。空串视为平衡；该算法时间 O(n)，栈深最多为嵌套层数。',
  },
  'summer-string::统计字符串个数': {
    language: 'cpp',
    code: String.raw`int n; cin >> n;
set<string> seen;
for (int i = 0; i < n; ++i) {
    string s; cin >> s;
    seen.insert(s);
}
cout << seen.size() << '\n';`,
    explanation:
      '要去重统计不同字符串，可用 set<string> 或排序后相邻比较；set 插入 O(log n)，总 O(n log n)。注意大小写、空格和换行是否属于字符串内容，按题面决定是否用 getline。',
  },
  'summer-string::KMP 的 next 数组': {
    language: 'cpp',
    algorithms: ['array-string/kmp'],
    code: String.raw`vector<int> next(m, 0);
next[0] = -1;
int j = 0, k = -1;
while (j < m - 1) {
    if (k == -1 || p[j] == p[k]) next[++j] = ++k;
    else k = next[k];
}`,
    explanation:
      'next[j] 是 p[0..j-1] 的最长相等真前后缀长度；失配时模式串按 next 回退，主串不回退。构造过程本身用两个指针，时间 O(m)；不同教材 next[0] 记 -1 或 0，匹配代码要配套。',
  },
  'summer-bigint::2^10 的快速幂': {
    language: 'cpp',
    code: String.raw`long long power(long long a, int b, long long mod) {
    long long r = 1 % mod;
    while (b) {
        if (b & 1) r = r * a % mod;
        a = a * a % mod;
        b >>= 1;
    }
    return r;
}`,
    explanation:
      '快速幂把指数二进制拆分：b 的每一位对应 a^{2^i}，为 1 就乘入结果。每轮平方底数、右移指数，时间 O(log b)；乘法后取模防止溢出，模数为 1 时结果应为 0。',
  },
  'summer-bigint::两个大整数相加': {
    language: 'cpp',
    code: String.raw`string add(string a, string b) {
    reverse(a.begin(), a.end());
    reverse(b.begin(), b.end());
    string c;
    int carry = 0;
    for (int i = 0; i < (int)max(a.size(), b.size()) || carry; ++i) {
        int x = i < (int)a.size() ? a[i] - '0' : 0;
        int y = i < (int)b.size() ? b[i] - '0' : 0;
        int s = x + y + carry;
        c += char('0' + s % 10);
        carry = s / 10;
    }
    reverse(c.begin(), c.end());
    return c;
}`,
    explanation:
      '从最低位开始逐位相加，carry 保存进位；反转字符串便于对齐个位。循环条件要包含 carry，处理最高位进位；结果是字符串，避免 long long 溢出，前导零按题目要求处理。',
  },
  'summer-bigint::浮点数 1.25+2.5': {
    language: 'cpp',
    code: String.raw`double a = 1.25, b = 2.5;
cout << fixed << setprecision(2) << a + b; // 3.75
// 若要求精确小数，可转成整数分（×100）相加`,
    explanation:
      '二进制浮点能精确表示 1.25、2.5（都是 2 的负幂组合），但很多十进制小数不能；金额题可转成整数“分”避免误差。输出用 fixed+setprecision 控制位数，不要依赖默认格式。',
  },
  'summer-set::A∩B、A∪B、A-B': {
    language: 'cpp',
    code: String.raw`set<int> A, B;
set<int> inter, uni, diff;
set_intersection(A.begin(), A.end(), B.begin(), B.end(),
                 inserter(inter, inter.begin()));
set_union(A.begin(), A.end(), B.begin(), B.end(),
          inserter(uni, uni.begin()));
set_difference(A.begin(), A.end(), B.begin(), B.end(),
               inserter(diff, diff.begin()));`,
    explanation:
      'set 自动去重并有序，适合集合运算；标准库的 set_intersection/union/difference 要求两个区间有序。输出空集时按题目要求打印空行或 {}，不要多输出空格。',
  },
  'summer-set::排序去重': {
    language: 'cpp',
    code: String.raw`sort(a.begin(), a.end());
a.erase(unique(a.begin(), a.end()), a.end());
for (int x : a) cout << x << ' ';`,
    explanation:
      '先排序让相等元素相邻，再用 unique 把不重复元素移到前面并返回新结尾，最后 erase 删除尾部。总时间 O(n log n)；若要求保持首次出现顺序，应改用 set/哈希记录是否出现过。',
  },
  'summer-set::空集输出': {
    language: 'cpp',
    code: String.raw`if (s.empty()) {
    cout << "empty\n"; // 或按题面输出空行/{}
} else {
    for (int x : s) cout << x << ' ';
    cout << '\n';
}`,
    explanation:
      '集合运算结果可能为空，输出格式必须按题面：有的题要求空行，有的要求 {} 或 empty。不要因为空集就跳过整行输出；同时注意最后一个元素后是否允许空格。',
  },
  'summer-dp::3 件物品、容量 9': {
    language: 'cpp',
    algorithms: ['dp/knapsack-01'],
    code: String.raw`vector<int> dp(cap + 1, 0);
for (auto [w, v] : items)
    for (int j = cap; j >= w; --j)
        dp[j] = max(dp[j], dp[j - w] + v);
cout << dp[cap];`,
    explanation:
      'dp[j] 表示容量 j 能装的最大价值；每件物品只能选一次，所以内层 j 逆序，防止同一件被重复使用。3 件物品、容量 9 时逐件更新，最后 dp[9] 就是最优值；若要求恰好装满，初始化要改为 -INF 并单独设 dp[0]=0。',
  },
  'summer-dp::爬 6 阶': {
    language: 'cpp',
    algorithms: ['dp/climb-stairs'],
    code: String.raw`int dp[7] = {0};
dp[0] = 1;
for (int i = 1; i <= 6; ++i) {
    dp[i] = dp[i - 1];
    if (i >= 2) dp[i] += dp[i - 2];
}
cout << dp[6]; // 13`,
    explanation:
      '每次只能走 1 或 2 阶，走到第 i 阶的方案数等于从 i-1 走一步加上从 i-2 走两步的方案数。dp[0]=1 表示“原地不动”一种方案，dp[1]=1；爬 6 阶得到 13。',
  },
  'summer-dp::恰好装满': {
    language: 'cpp',
    algorithms: ['dp/knapsack-01'],
    code: String.raw`vector<int> dp(cap + 1, -INF);
dp[0] = 0;
for (auto [w, v] : items)
    for (int j = cap; j >= w; --j)
        if (dp[j - w] != -INF)
            dp[j] = max(dp[j], dp[j - w] + v);
if (dp[cap] < 0) cout << "impossible";`,
    explanation:
      '“恰好装满”要求容量 j 必须由某些物品正好拼出，所以除 dp[0] 外初始化为 -INF，表示不可达。转移时只从可达状态更新；最后 dp[cap] 仍为 -INF 就无解，不能像“不超过容量”那样把初值全设 0。',
  },
  'summer-project::机考五题策略': {
    language: 'text',
    code: String.raw`先读全题 -> 先易后难 -> 保留可运行版本
-> 暴力/特判拿部分分 -> 最后检查 IO/边界`,
    explanation:
      '五题机考的目标是总分最大化，不是按顺序做完：先扫题目标记难度，先拿稳基础分，难题先写暴力或特判。每题保留能跑的版本，避免改崩后零分；最后统一检查输入输出和溢出。',
  },
  'summer-project::闯关游戏拆解': {
    language: 'text',
    code: String.raw`需求 -> 模块（地图/角色/战斗/存档）
-> 接口与数据结构 -> 测试用例
-> 迭代实现，先跑通最小闭环`,
    explanation:
      '项目题先拆需求：地图、角色、战斗、存档各自需要哪些数据和接口；先实现最小可运行闭环，再补功能。拆解时要明确模块边界和输入输出，避免所有逻辑堆在 main 里。',
  },
  'summer-project::项目测试清单': {
    language: 'text',
    code: String.raw`- 空输入 / 最小规模
- 边界值 / 最大值
- 重复元素 / 特殊字符
- 多组数据 / EOF
- 输出格式（空格、换行、精度）`,
    explanation:
      '测试清单覆盖空输入、最小/最大规模、重复值、特殊字符、多组数据和输出格式。机考最常见扣分不是算法错，而是边界没处理、long long 溢出、最后一行多输出空格或换行。',
  },
};
