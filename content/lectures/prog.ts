import type { Lecture } from './types';

/** 《程序设计》C/C++ 课程（第 1–10 章）知识图谱。 */
export const PROG_LECTURES: Lecture[] = [
  {
    id: 'prog-ch1-intro',
    course: 'prog',
    order: 1,
    title: '引论：程序、C/C++ 与问题求解',
    source: '2025_Chap1.pdf',
    summary:
      '从“程序设计是什么”讲到第一个 C++ 程序：程序由源文件、函数和语句组成，要经过编辑、预处理、编译、链接、运行；最后把问题求解落到算法与逐步细化。',
    points: [
      { title: '程序设计 = 数据结构 + 算法 + 语言', summary: '程序设计要把问题的数据表示与处理步骤说清楚，再用某种语言写成程序；语言只是表达工具，算法才是解决问题的核心。' },
      { title: 'C/C++ 的分工', summary: 'C 提供过程式、贴近硬件的语法；C++ 在其上增加类、模板、异常、STL 等抽象机制。课程既讲 C 的底层（指针、数组），也讲 C++ 的抽象（类、继承、模板）。' },
      { title: '一个 C++ 程序的结构', summary: '程序由若干源文件组成，每个源文件有预处理命令、全局变量和若干函数；main 是唯一入口，其他函数由 main 直接或间接调用，函数之间是并列的。' },
      { title: '开发步骤', summary: '编辑 .cpp → 预处理展开宏与头文件 → 编译生成目标文件 → 链接标准库与其它目标文件 → 运行调试；每一步错误类型不同，编译错误定位语法，链接错误定位缺失符号。' },
      { title: '问题求解与算法', summary: '先明确输入/输出和约束，再用自然语言或伪代码写步骤，最后翻译成程序并测试；算法要满足有限性、确定性、有输入/输出，不能只靠“跑一下看看”。' },
    ],
    examples: [
      { title: 'Hello, World 的五个阶段', description: '源文件 hello.cpp 经预处理得到展开后的翻译单元，编译成 hello.o，链接 C++ 运行库后得到 hello.exe；缺分号是编译错误，函数只声明未定义是链接错误。' },
      { title: '求 1+2+…+n 的两种描述', description: '循环写法逐个累加，公式写法 n(n+1)/2 一次算完；两者输入输出相同，但时间复杂度分别是 O(n) 与 O(1)，说明“算法”独立于语言。' },
    ],
  },
  {
    id: 'prog-ch2-types',
    course: 'prog',
    order: 2,
    title: '数据类型、运算符和表达式',
    source: '2025_Chap2.pdf',
    summary:
      '变量是命名的存储单元，类型决定表示范围、精度和可执行的操作；整数、字符、浮点、布尔各有取值范围与转换规则，运算符优先级和副作用决定表达式结果。',
    points: [
      { title: '变量与对象', summary: '变量有名字、类型、值和地址；定义分配存储，初始化给初值。局部变量未初始化时值不确定，全局变量默认零初始化。' },
      { title: '整数类型与溢出', summary: 'char/short/int/long long 的宽度实现相关，有符号整数溢出是未定义行为；unsigned 按模 2^n 回绕，混合运算会发生整型提升与有符号/无符号转换。' },
      { title: '字符与浮点', summary: 'char 存字符编码（ASCII），字符字面量用单引号；float/double 用 IEEE 754 近似表示，0.1 不能精确存储，浮点比较要用误差范围，金额不要直接用 double。' },
      { title: '运算符与表达式', summary: '算术、关系、逻辑、位、赋值、逗号、条件运算符有优先级与结合性；短路求值让 &&/|| 右侧可能不执行；自增自减有前置/后置差异和未定义顺序。' },
      { title: '类型转换与 I/O', summary: '隐式转换按“低精度→高精度”提升，显式转换用 static_cast；cin/cout 按类型读写，格式化输出用 iomanip；宏定义只做文本替换，容易踩括号与副作用的坑。' },
    ],
    examples: [
      { title: '3/2 与 3.0/2', description: '两个 int 相除结果截断为 1；写成 3.0/2 或 3/2.0 才得到 1.5。整数除法与浮点除法是初学者最高频的错误之一。' },
      { title: 'char 与整数互转', description: "char c='A'; int x=c; 得到 65；反向 static_cast<char>(66) 得到 'B'。字符本质是小整数，但输出时 cout 会按字符显示。" },
      { title: '浮点误差', description: '0.1+0.2==0.3 可能为 false；正确写法是 fabs(a-b)<1e-9。' },
    ],
  },
  {
    id: 'prog-ch3-control-flow',
    course: 'prog',
    order: 3,
    title: '语句与控制流',
    source: '2025_Chap3.pdf',
    summary:
      '程序默认顺序执行，控制流语句改变执行路径：if/else 做二选一，switch 做多分支，while/for/do-while 做循环，break/continue 控制循环出口，goto 慎用。',
    points: [
      { title: '语句与复合语句', summary: '表达式加分号是语句，花括号把多条语句组合成复合语句；if/while/for 的循环体若只有一条语句可省略花括号，但省略后插入变量定义容易出错。' },
      { title: 'if/else 与悬空 else', summary: 'else 与最近的未配对 if 结合；条件表达式要写清楚，避免 `if (a = b)` 把赋值当比较；浮点相等要带误差。' },
      { title: 'switch 与穿透', summary: 'switch 的表达式必须是整型/枚举，case 是常量标签；没有 break 会继续执行下一个 case（穿透），default 处理其余情况。' },
      { title: '循环与边界', summary: 'for 适合已知次数，while 适合条件驱动，do-while 至少执行一次；循环变量边界、自增位置、死循环是调试重点，break 跳出整层，continue 跳到下一次。' },
      { title: '迭代法与二分', summary: '牛顿迭代用切线逼近方程根，二分法每次把区间砍半；两者都靠循环把误差缩到阈值，是“控制流 + 数值方法”的典型结合。' },
    ],
    examples: [
      { title: '牛顿迭代求平方根', description: 'x_{n+1}=(x_n+a/x_n)/2，从 x0=1 开始，每轮误差迅速减小；停止条件是 |x_{n+1}-x_n|<eps。' },
      { title: '二分查找的区间', description: '在有序数组 [1,3,5,7,9,11] 中找 7：low=0, high=5, mid=2 得 5，low=3；mid=4 得 9，high=3；mid=3 得 7，命中。', algorithm: 'search/binary-search' },
      { title: 'switch 穿透', description: 'case 1 后不写 break，会继续执行 case 2；若确实要合并多个 case，应显式写注释说明是故意的。' },
    ],
  },
  {
    id: 'prog-ch4-array-string',
    course: 'prog',
    order: 4,
    title: '数组与字符串',
    source: '2025_Chap4.pdf',
    summary:
      '数组把同类型元素连续存放，下标从 0 开始，越界不会自动检查；字符数组以 \\0 结尾，C 字符串函数依赖这个约定；C++ 还提供 std::array/vector/string 等更安全的替代。',
    points: [
      { title: '一维数组与下标', summary: '定义 int a[10] 分配 10 个连续 int，合法下标 0..9；a[i] 本质是 *(a+i)，数组名在多数表达式里退化为首元素指针，但 sizeof(a) 仍是整个数组大小。' },
      { title: '数组初始化与越界', summary: '局部数组不初始化则值不确定，可用 {0} 全部清零；越界读写是未定义行为，可能改到其它变量或崩溃，编译器通常不报错。' },
      { title: '二分、冒泡、选择', summary: '有序数组可二分 O(log n)；冒泡相邻逆序交换、每趟确定一个极值；选择每趟选最小放到前面。三者都通过下标访问数组，是控制流与数组的组合。' },
      { title: '字符数组与字符串函数', summary: "char s[]=\"abc\" 含结尾 \\0，长度为 4；strlen 数到 \\0 为止，strcpy/strcat 不检查目标容量，strcmp 按字典序比较；这些函数容易缓冲区溢出。" },
      { title: '二维数组与 C++ 容器', summary: '二维数组按行优先连续存放，a[i][j] 的地址是基址+(i*列数+j)*元素大小；std::array 固定大小、std::vector 可增长、std::string 管理字符缓冲，比裸数组更安全。' },
    ],
    examples: [
      { title: '数组逆序', description: 'a[0..4]={1,2,3,4,5}，交换 a[0]↔a[4]、a[1]↔a[3]，得到 5,4,3,2,1；循环条件 i<n/2 即可。' },
      { title: 'strlen 与 sizeof', description: "char s[10]=\"abc\"; strlen(s)=3，sizeof(s)=10；前者数到 \\0，后者是整个数组字节数。" },
      { title: '二分查找手算', description: '在 8 个有序元素中查找，每次 mid=(low+high)/2，最多 3 次比较就能确定；区间为空说明不存在。' },
    ],
  },
  {
    id: 'prog-ch5-functions',
    course: 'prog',
    order: 5,
    title: '函数与抽象',
    source: '2025_chap5.pdf',
    summary:
      '函数是程序的基本单位，把一段可复用的逻辑封装成“名字 + 参数 + 返回”；声明告诉编译器怎么调用，定义给出实现，递归让函数调用自身，重载/默认参数/内联提供更灵活的接口。',
    points: [
      { title: '程序结构与函数', summary: '一个程序由多个源文件组成，每个源文件包含若干函数；main 是入口，所有函数并列，不能在一个函数内部定义另一个函数。' },
      { title: '声明、定义与调用', summary: '函数声明（原型）给出返回类型、名字和参数类型；定义包含函数体；调用时实参按值传给形参，返回值通过 return 带回，void 函数可不返回值。' },
      { title: '参数传递与作用域', summary: 'C/C++ 默认按值传递，形参是实参的副本；要修改实参需传指针或引用。局部变量在块内可见，全局变量和静态变量有更长生命期，名字查找遵循作用域规则。' },
      { title: '递归', summary: '递归函数必须有终止条件，并把问题规模缩小；每次调用在调用栈上压入一帧，递归太深会栈溢出。递归适合树、分治、回溯等自相似问题。' },
      { title: '重载、默认参数、内联、模板函数', summary: '同名函数可按参数列表重载；默认参数只能从右往左给；内联建议编译器展开以减少调用开销；函数模板用类型参数生成多个版本。' },
    ],
    examples: [
      { title: '阶乘递归', description: 'fact(n)=n*fact(n-1)，fact(0)=1；fact(5) 依次压栈 5→4→3→2→1→0，再逐层返回 120。' },
      { title: '值传递与引用传递', description: 'void f(int x){x=9;} 不改实参；void g(int& x){x=9;} 会改实参。想“带回结果”还可以返回结构体或传指针。' },
      { title: '函数重载', description: 'int max(int,int) 与 double max(double,double) 参数列表不同，编译器按实参类型选择；仅返回类型不同不能重载。' },
    ],
  },
  {
    id: 'prog-ch6-pointers',
    course: 'prog',
    order: 6,
    title: '指针、引用与动态内存',
    source: '2025_Chap6.pdf',
    summary:
      '指针保存地址，通过 * 间接访问目标；引用是变量的别名；指针与数组、字符串、函数、动态内存结合，是 C/C++ 最强大也最容易出错的机制。',
    points: [
      { title: '地址与指针', summary: '每个变量有地址，&a 取地址，int *p=&a 让 p 指向 a，*p 访问 a；指针有基类型，类型不匹配的赋值需要转换，未初始化指针是野指针。' },
      { title: '指针与函数参数', summary: '传指针让函数修改调用者的变量，如 swap(int*,int*)；指针参数也可能为空，使用前要判空；引用参数语法更简洁，且不能为空。' },
      { title: '指针与数组/字符串', summary: '数组名退化为首元素指针，p+i 指向第 i 个元素，*(p+i) 等价 p[i]；字符指针可遍历字符串，但字符串字面量只读，不能修改。' },
      { title: '函数指针与 sort', summary: '函数名可取地址，函数指针可像函数一样调用；std::sort 的比较函数常用函数指针/lambda 传入，实现自定义排序规则。' },
      { title: '动态内存', summary: 'new 分配堆内存，delete 释放；new[]/delete[] 必须配对，释放后指针悬空，重复释放是未定义行为；优先用 vector/string 管理资源，避免手写 new/delete。' },
    ],
    examples: [
      { title: 'swap 的指针版', description: 'void swap(int *a,int *b){int t=*a;*a=*b;*b=t;} 调用 swap(&x,&y) 才能改变 x、y；若写 swap(x,y) 只交换副本。' },
      { title: '数组名与指针', description: 'int a[5]; int *p=a; p+2 指向 a[2]，*(p+2)==a[2]；但 sizeof(a)=20，sizeof(p)=8（64 位），两者不同。' },
      { title: '动态数组', description: 'int *p=new int[n]; 使用 p[i]；结束时 delete[] p。忘记 delete 泄漏，delete 普通指针配 new[] 是未定义行为。' },
    ],
  },
  {
    id: 'prog-ch7-class-object',
    course: 'prog',
    order: 7,
    title: '类与对象：数据抽象',
    source: '2025_Chap7.pdf',
    summary:
      '类把数据和对数据的操作封装在一起，用 public/private 控制访问；构造函数初始化对象，析构函数释放资源，this 指向当前对象，拷贝构造/赋值决定对象复制的语义。',
    points: [
      { title: '从结构体到类', summary: 'struct 把相关数据组合成新类型；class 在此基础上加入成员函数和访问控制，默认 private；类是实现 ADT 的工具，用户只依赖接口，不依赖实现。' },
      { title: '成员函数与封装', summary: '成员函数可直接访问成员，const 成员函数承诺不修改对象；public 是接口，private 是内部表示；把数据设为 private、只暴露必要操作，才能保证不变量。' },
      { title: '构造与析构', summary: '构造函数与类同名、无返回类型，可重载/带默认参数，用初始化列表初始化成员；析构函数在对象销毁时释放资源；栈对象离开作用域自动析构，堆对象要 delete。' },
      { title: 'this 与拷贝控制', summary: 'this 是成员函数中指向当前对象的指针；默认拷贝构造逐成员复制，若成员含指针会浅拷贝，需要自定义深拷贝；赋值运算符要处理自赋值和释放旧资源。' },
      { title: '命名空间与异常', summary: 'namespace 避免名字冲突，std 是标准库命名空间；异常用 throw 抛出、try/catch 捕获，析构函数不应抛异常，资源管理优先用 RAII。' },
    ],
    examples: [
      { title: 'Complex 类', description: 'class Complex { double re, im; public: Complex(double r=0,double i=0):re(r),im(i){} double real() const {return re;} }; 对象 c(1,2) 的数据封装在 private 中，只能通过接口访问。' },
      { title: '构造/析构顺序', description: '局部对象按定义逆序析构；成员按声明顺序构造、逆序析构；new 的对象只有 delete 时才析构。' },
      { title: '浅拷贝问题', description: '类中若有 char *p = new char[n]，默认拷贝只复制指针，两个对象指向同一块内存，析构时会重复 delete；需要自定义拷贝构造深拷贝。' },
    ],
  },
  {
    id: 'prog-ch8-operator-overload',
    course: 'prog',
    order: 8,
    title: '运算符重载',
    source: '2025_Chap8.pdf',
    summary:
      '让自定义类型像内置类型一样使用 +、<<、[] 等运算符：运算符本质是函数，可写成成员或非成员；要遵守语义、返回类型和 const 规则，赋值/移动/下标/函数调用各有专门约定。',
    points: [
      { title: '运算符函数', summary: 'a+b 可解释为 a.operator+(b) 或 operator+(a,b)；重载不能改变优先级、结合性和操作数个数，不能发明新运算符，也不能重载内置类型之间的运算。' },
      { title: '成员 vs 友元', summary: '成员函数第一个操作数是 this，适合 +=、[]、()；对称的二元运算（+、==、<<）常写成非成员/友元，才能让左操作数也参与隐式转换。' },
      { title: '类型转换与赋值', summary: '转换构造函数/类型转换函数要避免二义性；赋值运算符要处理自赋值、释放旧资源、返回 *this；拷贝赋值与移动赋值语义不同。' },
      { title: 'Move 语义与特殊运算符', summary: '右值引用 && 让移动构造/移动赋值“偷走”资源而不是深拷贝；std::move 只是类型转换；[] 下标、() 调用、++/-- 前置后置各有签名约定。' },
      { title: '流运算符', summary: 'ostream& operator<<(ostream&, const T&) 返回流引用以支持链式输出；输入运算符要处理失败状态；友元可访问 private，但会削弱封装，应尽量用公有接口。' },
    ],
    examples: [
      { title: 'Complex 的 operator+', description: 'Complex operator+(const Complex& a,const Complex& b){return Complex(a.re+b.re,a.im+b.im);} 返回新对象，不修改操作数。' },
      { title: 'operator<< 链式输出', description: 'cout << a << b 要求 operator<< 返回 ostream&，否则第二个 << 没有左操作数。' },
      { title: '前置与后置 ++', description: '前置 ++a 返回引用，后置 a++ 返回旧值副本（多一个 int 形参作区分）；后置通常用前置实现。' },
    ],
  },
  {
    id: 'prog-ch9-inheritance',
    course: 'prog',
    order: 9,
    title: '类继承与多态',
    source: '2025_Chap9.pdf',
    summary:
      '继承表达 IS-A 关系，派生类复用并扩展基类；虚函数让基类指针/引用在运行时调用派生类版本，实现多态；析构函数要虚，避免通过基类指针删除派生对象时资源泄漏。',
    points: [
      { title: 'IS-A 与 HAS-A', summary: '继承表示“是一种”（Manager is an Employee），组合表示“有一个”（Person has a name）；不要为了复用代码滥用继承，优先组合。' },
      { title: '继承与访问控制', summary: 'public 继承保持基类 public/protected 成员可见性；派生类构造要先调用基类构造，析构逆序；基类 private 成员不可直接访问，只能通过 protected 或接口。' },
      { title: '虚函数与动态绑定', summary: '基类成员函数前加 virtual，通过基类指针/引用调用时按实际对象类型分派；非虚函数静态绑定；override 让编译器检查签名，final 禁止再覆盖。' },
      { title: '多态与对象切片', summary: '派生类对象赋给基类对象会发生切片，只保留基类部分；用指针/引用才能保留动态类型；虚析构保证 delete 基类指针时调用派生析构。' },
      { title: '抽象类与 I/O 流', summary: '含纯虚函数的类是抽象类，不能实例化，只能作为接口；istream/ostream 本身就是继承体系，cout/cerr 是 ostream 对象。' },
    ],
    examples: [
      { title: 'Employee/Manager', description: 'class Manager: public Employee { ... }; Manager* 可赋给 Employee*；若 print 是 virtual，通过 Employee* 调用会执行 Manager::print。' },
      { title: '虚析构', description: 'Base *p=new Derived; delete p; 若 ~Base 不是 virtual，只调用 ~Base，Derived 的资源泄漏；写成 virtual ~Base() 才正确。' },
      { title: '对象切片', description: 'Derived d; Base b=d; 只复制 Base 部分，d 的额外成员丢失；传参用 Base& 或 Base* 才不会切片。' },
    ],
  },
  {
    id: 'prog-ch10-templates',
    course: 'prog',
    order: 10,
    title: '模板：参数化类型',
    source: '自学内容--2025_Chap10.pdf',
    summary:
      '模板把类型作为参数，让同一份代码适配多种类型；函数模板由编译器按实参推导实例化，类模板要显式指定类型参数；模板定义通常放在头文件，代码组织与普通函数不同。',
    points: [
      { title: '模板的概念', summary: '模板是参数化的类型定义，把“类型”本身作为参数；Queue<int> 与 Queue<string> 共用一份逻辑，由编译器生成具体类，避免为每种类型复制代码。' },
      { title: '函数模板与推导', summary: 'template<typename T> T max(T a,T b) 调用 max(3,5) 推导 T=int；实参类型不一致时推导失败，可显式写 max<double>(3,5)。' },
      { title: '类模板与实例化', summary: 'template<class T> class Queue {...}; 使用时 Queue<int> q; 编译器用 T=int 实例化；成员函数定义也在模板中，未使用的成员可能不实例化。' },
      { title: '模板代码组织', summary: '模板定义要放在头文件（或用 .tpp 显式包含），因为编译器实例化时需要看到完整定义；分离编译容易导致链接错误。' },
      { title: '模板与泛型编程', summary: 'STL 容器/算法都是模板；模板可带非类型参数（如 array<T,N>）和默认参数；模板错误信息通常很长，先看第一个“无法推导/不匹配”。' },
    ],
    examples: [
      { title: 'Queue<int> 与 Queue<string>', description: '同一份 Queue 模板，T=int 时元素是 int，T=string 时元素是 string；成员函数 enqueue/dequeue 的参数与返回类型随 T 改变。' },
      { title: '函数模板 max', description: 'max(3,5) 推导 T=int；max(3.0,5) 推导冲突，需 max<double>(3.0,5) 或把 5 写成 5.0。' },
      { title: '模板链接错误', description: '只在 .cpp 定义模板、在另一个 .cpp 使用，编译器看不到定义就无法实例化，链接时报 undefined reference；把定义放头文件可解决。' },
    ],
  },
];
