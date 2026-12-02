import type { ConceptScene } from './scene-types';

/** 程序设计课：语言机制图解（变量/指针、调用栈、类、继承、重载、模板）。 */
export const PROG_SCENES: Record<string, ConceptScene> = {
  'prog-memory': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '变量 = 名字 + 类型 + 一块内存',
        note: '定义 int a=42 时，编译器给 a 分配一块能放下 int 的内存，并把 42 写进去。变量名只是这块内存的别名，真正被读写的是地址里的内容。',
        nodes: [
          { id: 'name', x: 90, y: 120, label: 'a', sub: '变量名', kind: 'pill', tone: 'cyan' },
          { id: 'type', x: 90, y: 230, label: 'int', sub: '类型决定大小/操作', kind: 'pill', tone: 'amber' },
          { id: 'mem', x: 360, y: 150, label: '42', sub: '4 字节', w: 170, h: 58, tone: 'green' },
          { id: 'addr', x: 650, y: 150, label: '0x1000', sub: '内存地址', tone: 'violet' },
        ],
        edges: [
          { from: 'name', to: 'mem', label: '代表' },
          { from: 'type', to: 'mem', label: '解释' },
          { from: 'mem', to: 'addr', dashed: true, label: '位于' },
        ],
      },
      {
        title: '指针保存的是地址',
        note: 'int *p=&a 让 p 里存 a 的地址；*p 沿着地址找到 a，所以 *p 和 a 是同一块内存的两个名字。指针类型决定“按几个字节、怎么解释”。',
        nodes: [
          { id: 'a', x: 120, y: 150, label: 'a = 42', sub: 'int', tone: 'green' },
          { id: 'p', x: 120, y: 290, label: 'p = &a', sub: 'int*', tone: 'cyan' },
          { id: 'addr', x: 390, y: 290, label: '0x1000', sub: 'p 的值', w: 150, tone: 'violet' },
          { id: 'deref', x: 620, y: 150, label: '*p', sub: '解引用 → a', tone: 'amber' },
        ],
        edges: [
          { from: 'p', to: 'addr', label: '存' },
          { from: 'addr', to: 'a', dashed: true, label: '指向' },
          { from: 'p', to: 'deref', label: '*p' },
        ],
      },
      {
        title: '值传递 vs 引用/指针',
        note: '按值传参复制一份，改形参不影响实参；传指针/引用才能改原变量。引用是别名，语法像普通变量；指针可以为空，使用前要判空。',
        nodes: [
          { id: 'x', x: 100, y: 120, label: 'x = 5', tone: 'green' },
          { id: 'copy', x: 330, y: 120, label: 'x 的副本', sub: '值传递', tone: 'muted' },
          { id: 'ref', x: 560, y: 120, label: 'int& r = x', sub: '引用是别名', tone: 'cyan' },
          { id: 'ptr', x: 330, y: 290, label: 'int* p = &x', sub: '指针可判空', tone: 'violet' },
          { id: 'note', x: 580, y: 290, label: '改副本无效', sub: '改 *p / r 才改 x', kind: 'pill', tone: 'amber' },
        ],
        edges: [
          { from: 'x', to: 'copy', label: '复制' },
          { from: 'ref', to: 'x', label: '绑定' },
          { from: 'ptr', to: 'x', dashed: true, label: '指向' },
        ],
      },
    ],
  },
  'prog-control': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '顺序、分支、循环',
        note: '程序默认从上到下执行；if/else 根据条件选一条路，while/for 让一段代码重复执行。控制流图把“接下来执行哪一句”画清楚。',
        nodes: [
          { id: 'start', x: 100, y: 180, label: '开始', kind: 'pill', tone: 'cyan' },
          { id: 'cond', x: 280, y: 180, label: '条件?', kind: 'circle', tone: 'amber' },
          { id: 'yes', x: 480, y: 100, label: '分支 A', tone: 'green' },
          { id: 'no', x: 480, y: 270, label: '分支 B', tone: 'violet' },
          { id: 'end', x: 700, y: 180, label: '继续', kind: 'pill', tone: 'cyan' },
        ],
        edges: [
          { from: 'start', to: 'cond' },
          { from: 'cond', to: 'yes', label: 'true' },
          { from: 'cond', to: 'no', label: 'false' },
          { from: 'yes', to: 'end' },
          { from: 'no', to: 'end' },
        ],
      },
      {
        title: 'for 循环的三个部分',
        note: 'for (初始化; 条件; 更新) 先执行一次初始化，然后每轮检查条件、执行循环体、执行更新。边界写错就会少一次或多一次，是调试重点。',
        nodes: [
          { id: 'init', x: 100, y: 130, label: 'i = 0', sub: '初始化一次', tone: 'cyan' },
          { id: 'check', x: 310, y: 130, label: 'i < n ?', kind: 'circle', tone: 'amber' },
          { id: 'body', x: 520, y: 130, label: '循环体', tone: 'green' },
          { id: 'update', x: 520, y: 280, label: 'i++', sub: '更新', tone: 'violet' },
          { id: 'exit', x: 720, y: 280, label: '退出循环', kind: 'pill', tone: 'muted' },
        ],
        edges: [
          { from: 'init', to: 'check' },
          { from: 'check', to: 'body', label: 'true' },
          { from: 'body', to: 'update' },
          { from: 'update', to: 'check', dashed: true },
          { from: 'check', to: 'exit', label: 'false' },
        ],
      },
      {
        title: '二分：用循环把区间砍半',
        note: 'low/high 维护候选区间，mid 取中点；每次比较后丢掉一半，区间为空就说明不存在。循环不变式是“答案如果存在，一定在 [low, high] 里”。',
        nodes: [
          { id: 'low', x: 150, y: 200, label: 'low=0', tone: 'cyan' },
          { id: 'mid', x: 360, y: 200, label: 'mid', kind: 'circle', tone: 'amber' },
          { id: 'high', x: 600, y: 200, label: 'high=n-1', tone: 'violet' },
          { id: 'left', x: 260, y: 330, label: '目标更小 → high=mid-1', tone: 'green' },
          { id: 'right', x: 550, y: 330, label: '目标更大 → low=mid+1', tone: 'green' },
        ],
        edges: [
          { from: 'low', to: 'mid' },
          { from: 'mid', to: 'high' },
          { from: 'mid', to: 'left', dashed: true },
          { from: 'mid', to: 'right', dashed: true },
        ],
      },
    ],
  },
  'prog-array': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '数组是一排连续的格子',
        note: 'int a[5] 在内存里占 5 个连续 int，下标 0..4 直接映射到地址；a[i] 等价 *(a+i)，所以下标越界就是在访问数组之外的地址。',
        nodes: [
          { id: 'a0', x: 140, y: 160, label: 'a[0]', sub: '1000', tone: 'cyan' },
          { id: 'a1', x: 260, y: 160, label: 'a[1]', sub: '1004', tone: 'cyan' },
          { id: 'a2', x: 380, y: 160, label: 'a[2]', sub: '1008', tone: 'green' },
          { id: 'a3', x: 500, y: 160, label: 'a[3]', sub: '1012', tone: 'cyan' },
          { id: 'a4', x: 620, y: 160, label: 'a[4]', sub: '1016', tone: 'cyan' },
          { id: 'p', x: 380, y: 300, label: 'a 或 &a[0]', sub: '首元素地址', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'p', to: 'a2', label: 'a+2' }],
      },
      {
        title: '字符串多了结尾 \\0',
        note: '字符数组存字符串时，末尾必须有一个 \\0 表示结束；strlen 数到 \\0 为止，strcpy/strcat 依赖它，忘记分配 \\0 的位置就会越界。',
        nodes: [
          { id: 'c0', x: 160, y: 150, label: "'a'", tone: 'cyan' },
          { id: 'c1', x: 270, y: 150, label: "'b'", tone: 'cyan' },
          { id: 'c2', x: 380, y: 150, label: "'c'", tone: 'cyan' },
          { id: 'nul', x: 490, y: 150, label: '\\0', sub: '结束符', tone: 'amber' },
          { id: 'len', x: 680, y: 150, label: 'strlen = 3', sub: '不数 \\0', kind: 'pill', tone: 'green' },
        ],
      },
      {
        title: '二维数组仍是一维内存',
        note: 'a[i][j] 按行优先排成一条线：地址 = 基址 + (i*列数 + j)*元素大小。所谓“二维”只是我们按行列解释这块连续内存。',
        nodes: [
          { id: 'row0', x: 140, y: 100, label: '第 0 行', sub: 'a[0][0..2]', tone: 'cyan' },
          { id: 'row1', x: 140, y: 200, label: '第 1 行', sub: 'a[1][0..2]', tone: 'violet' },
          { id: 'flat', x: 450, y: 150, label: 'a00 a01 a02 a10 a11 a12', sub: '内存里连续排列', w: 300, tone: 'green' },
          { id: 'formula', x: 450, y: 300, label: 'base + (i*cols+j)*size', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'row0', to: 'flat' }, { from: 'row1', to: 'flat' }],
      },
    ],
  },
  'prog-call-stack': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '函数调用就是压一帧',
        note: '调用函数时，返回地址、参数、局部变量被压入调用栈；函数返回时这一帧弹出，控制回到调用点。栈是后进先出的，所以递归会一层层叠起来。',
        nodes: [
          { id: 'main', x: 300, y: 300, label: 'main()', sub: '局部变量', w: 220, tone: 'cyan' },
          { id: 'f', x: 300, y: 210, label: 'f(4)', sub: '参数/返回地址', w: 220, tone: 'amber' },
          { id: 'g', x: 300, y: 120, label: 'f(3)', sub: '栈顶', w: 220, tone: 'green' },
          { id: 'sp', x: 600, y: 120, label: '栈顶指针', kind: 'pill', tone: 'violet' },
        ],
        edges: [{ from: 'sp', to: 'g' }],
      },
      {
        title: '递归：先压到底，再逐层返回',
        note: 'fact(5) 会压入 fact(5)…fact(1) 五帧，到终止条件后开始返回；每层用自己的参数和局部变量，互不覆盖。递归太深会栈溢出。',
        nodes: [
          { id: 'f5', x: 130, y: 130, label: 'fact(5)', tone: 'cyan' },
          { id: 'f4', x: 270, y: 130, label: 'fact(4)', tone: 'cyan' },
          { id: 'f3', x: 410, y: 130, label: 'fact(3)', tone: 'amber' },
          { id: 'f2', x: 550, y: 130, label: 'fact(2)', tone: 'amber' },
          { id: 'f1', x: 690, y: 130, label: 'fact(1)', tone: 'green' },
          { id: 'ret', x: 400, y: 300, label: '返回 1 → 2 → 6 → 24 → 120', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'f5', to: 'f4' },
          { from: 'f4', to: 'f3' },
          { from: 'f3', to: 'f2' },
          { from: 'f2', to: 'f1' },
          { from: 'f1', to: 'ret', dashed: true },
        ],
      },
      {
        title: '值传递与引用传递',
        note: '值传递的形参是副本，函数改不到实参；引用/指针传递让函数直接操作原对象。想带回结果时，要么返回值，要么传引用/指针。',
        nodes: [
          { id: 'x', x: 120, y: 130, label: 'x=5', tone: 'green' },
          { id: 'copy', x: 360, y: 130, label: '形参副本', sub: '改它无效', tone: 'muted' },
          { id: 'ref', x: 600, y: 130, label: 'int& r', sub: '改 r 就是改 x', tone: 'cyan' },
          { id: 'ret', x: 360, y: 300, label: 'return value', sub: '返回新值', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'x', to: 'copy' }, { from: 'ref', to: 'x' }, { from: 'ret', to: 'x', dashed: true }],
      },
    ],
  },
  'prog-class': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '类 = 数据 + 操作 + 访问控制',
        note: '类把数据状态和操作包在一起；private 隐藏实现，public 暴露接口。使用者只依赖接口，不依赖内部布局。',
        nodes: [
          { id: 'cls', x: 300, y: 90, label: 'class Complex', sub: '设计图', w: 260, tone: 'cyan' },
          { id: 'data', x: 180, y: 230, label: 'private: re, im', sub: '数据', tone: 'violet' },
          { id: 'ops', x: 480, y: 230, label: 'public: add()/show()', sub: '接口', tone: 'green' },
          { id: 'obj', x: 700, y: 230, label: '对象 c(1,2)', sub: '按设计图创建', w: 160, tone: 'amber' },
        ],
        edges: [{ from: 'cls', to: 'data' }, { from: 'cls', to: 'ops' }, { from: 'cls', to: 'obj', dashed: true }],
      },
      {
        title: '构造与析构',
        note: '构造函数在对象创建时初始化成员，析构函数在对象销毁时释放资源；栈对象离开作用域自动析构，new 出来的对象必须 delete 才会析构。',
        nodes: [
          { id: 'new', x: 120, y: 130, label: '创建对象', kind: 'pill', tone: 'cyan' },
          { id: 'ctor', x: 320, y: 130, label: '构造函数', sub: '初始化', tone: 'green' },
          { id: 'use', x: 520, y: 130, label: '使用对象', tone: 'amber' },
          { id: 'dtor', x: 720, y: 130, label: '析构函数', sub: '释放', tone: 'violet' },
          { id: 'scope', x: 400, y: 300, label: '离开作用域 / delete', kind: 'pill', tone: 'muted' },
        ],
        edges: [{ from: 'new', to: 'ctor' }, { from: 'ctor', to: 'use' }, { from: 'use', to: 'dtor' }, { from: 'scope', to: 'dtor', dashed: true }],
      },
      {
        title: '拷贝：浅拷贝会共享指针',
        note: '默认拷贝构造逐成员复制；若成员是指针，两个对象会指向同一块堆内存，析构时重复释放。需要深拷贝，或禁用拷贝、用智能指针管理。',
        nodes: [
          { id: 'a', x: 160, y: 130, label: '对象 A', sub: 'char* p', tone: 'cyan' },
          { id: 'b', x: 400, y: 130, label: '对象 B（浅拷贝）', sub: 'p 指向同一块', tone: 'amber' },
          { id: 'heap', x: 650, y: 130, label: '堆内存', sub: '被两个对象共享', tone: 'violet' },
          { id: 'deep', x: 400, y: 300, label: '深拷贝：各自一块', kind: 'pill', tone: 'green' },
        ],
        edges: [{ from: 'a', to: 'heap' }, { from: 'b', to: 'heap', dashed: true }],
      },
    ],
  },
  'prog-operator': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '运算符就是函数',
        note: 'c1+c2 会被编译器翻译成 operator+(c1,c2) 或 c1.operator+(c2)。重载没有魔法，只是给函数起了个运算符名字。',
        nodes: [
          { id: 'expr', x: 120, y: 150, label: 'c1 + c2', w: 180, tone: 'cyan' },
          { id: 'fn', x: 390, y: 150, label: 'operator+(c1,c2)', w: 260, tone: 'amber' },
          { id: 'ret', x: 720, y: 150, label: '返回新对象', tone: 'green' },
        ],
        edges: [{ from: 'expr', to: 'fn', label: '翻译' }, { from: 'fn', to: 'ret', label: 'return' }],
      },
      {
        title: '成员还是非成员',
        note: '成员函数第一个操作数是 this，适合 +=、[]；对称的 +、==、<< 常写成非成员/友元，才能让左操作数也参与转换。',
        nodes: [
          { id: 'member', x: 180, y: 130, label: '成员：c1.operator+(c2)', tone: 'cyan' },
          { id: 'free', x: 520, y: 130, label: '非成员：operator+(c1,c2)', tone: 'green' },
          { id: 'rule', x: 350, y: 300, label: '不能改优先级/操作数个数', kind: 'pill', tone: 'amber' },
        ],
      },
      {
        title: '流运算符要返回流引用',
        note: 'cout << a << b 等价于 (cout<<a)<<b；operator<< 必须返回 ostream&，否则第二个 << 没有左操作数。',
        nodes: [
          { id: 'cout', x: 120, y: 150, label: 'cout', tone: 'cyan' },
          { id: 'a', x: 300, y: 150, label: '<< a', tone: 'amber' },
          { id: 'b', x: 480, y: 150, label: '<< b', tone: 'amber' },
          { id: 'ret', x: 680, y: 150, label: 'ostream&', tone: 'green' },
        ],
        edges: [{ from: 'cout', to: 'a' }, { from: 'a', to: 'b' }, { from: 'b', to: 'ret', dashed: true }],
      },
    ],
  },
  'prog-inheritance': {
    width: 900,
    height: 430,
    frames: [
      {
        title: 'IS-A：派生类是一种基类',
        note: 'Manager 是一种 Employee，所以 Manager 可以出现在需要 Employee 的地方。继承表达 IS-A；组合表达 HAS-A，别为了复用代码滥用继承。',
        nodes: [
          { id: 'base', x: 300, y: 90, label: 'Employee', sub: '基类', w: 200, tone: 'cyan' },
          { id: 'derived', x: 300, y: 220, label: 'Manager', sub: '派生类（是一种 Employee）', w: 260, tone: 'green' },
          { id: 'use', x: 650, y: 220, label: 'Employee* 可指向 Manager', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'derived', to: 'base', label: '继承' }, { from: 'use', to: 'derived', dashed: true }],
      },
      {
        title: '虚函数：运行时决定调用谁',
        note: '基类指针调用 virtual 函数时，按对象的实际类型分派；非虚函数按指针的静态类型分派。override 让编译器检查签名，避免“以为重写了”。',
        nodes: [
          { id: 'ptr', x: 120, y: 150, label: 'Employee* p', tone: 'cyan' },
          { id: 'obj', x: 350, y: 150, label: '实际对象 Manager', tone: 'green' },
          { id: 'virtual', x: 620, y: 100, label: 'virtual print()', sub: '调用 Manager::print', tone: 'violet' },
          { id: 'non', x: 620, y: 250, label: '非虚 print()', sub: '调用 Employee::print', tone: 'muted' },
        ],
        edges: [{ from: 'ptr', to: 'obj', label: '指向' }, { from: 'obj', to: 'virtual', label: '动态绑定' }, { from: 'obj', to: 'non', dashed: true }],
      },
      {
        title: '虚析构与对象切片',
        note: '通过基类指针 delete 派生对象时，基类析构必须是 virtual，否则派生部分不析构；把派生对象赋给基类对象会发生切片，只保留基类部分。',
        nodes: [
          { id: 'slice', x: 200, y: 130, label: 'Base b = derived', sub: '切片：丢派生成员', tone: 'amber' },
          { id: 'ref', x: 500, y: 130, label: 'Base& r = derived', sub: '保留动态类型', tone: 'green' },
          { id: 'dtor', x: 350, y: 300, label: 'virtual ~Base()', sub: 'delete 时正确析构', kind: 'pill', tone: 'violet' },
        ],
      },
    ],
  },
  'prog-template': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '模板 = 把类型当参数',
        note: 'Queue<int> 和 Queue<string> 共用同一份逻辑，编译器把 T 替换成具体类型，生成两个类。模板不是“一个能装所有类型的对象”，而是“生成类型的图纸”。',
        nodes: [
          { id: 'tpl', x: 300, y: 90, label: 'template<class T> Queue', sub: '图纸', w: 300, tone: 'cyan' },
          { id: 'intq', x: 180, y: 240, label: 'Queue<int>', sub: 'T=int', tone: 'green' },
          { id: 'strq', x: 460, y: 240, label: 'Queue<string>', sub: 'T=string', tone: 'violet' },
        ],
        edges: [{ from: 'tpl', to: 'intq', label: '实例化' }, { from: 'tpl', to: 'strq', label: '实例化' }],
      },
      {
        title: '函数模板：编译器推导 T',
        note: 'max(3,5) 由实参推导 T=int；max(3.0,5) 推导冲突，需要显式 max<double>。模板定义通常放头文件，因为实例化时编译器要看到完整定义。',
        nodes: [
          { id: 'call', x: 120, y: 150, label: 'max(3,5)', tone: 'cyan' },
          { id: 'infer', x: 350, y: 150, label: 'T = int', tone: 'amber' },
          { id: 'inst', x: 580, y: 150, label: 'int max(int,int)', tone: 'green' },
          { id: 'err', x: 350, y: 300, label: 'max(3,5.0) 推导冲突', sub: '显式 max<double>', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'call', to: 'infer' }, { from: 'infer', to: 'inst' }],
      },
      {
        title: '模板代码要放在头文件',
        note: '编译器在使用点需要看到模板定义才能生成代码；只把声明放头文件、定义放 .cpp，链接时会出现 undefined reference。',
        nodes: [
          { id: 'h', x: 180, y: 130, label: 'queue.h', sub: '模板完整定义', tone: 'green' },
          { id: 'cpp', x: 420, y: 130, label: 'main.cpp', sub: '#include "queue.h"', tone: 'cyan' },
          { id: 'obj', x: 650, y: 130, label: '实例化代码', tone: 'violet' },
          { id: 'bad', x: 400, y: 300, label: '定义放 .cpp → 链接错误', kind: 'pill', tone: 'amber' },
        ],
        edges: [{ from: 'h', to: 'cpp', label: '包含' }, { from: 'cpp', to: 'obj', label: '生成' }],
      },
    ],
  },
};
