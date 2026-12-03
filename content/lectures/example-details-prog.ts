import type { ExampleDetail } from './example-details';

/** 程序设计 10 讲例题：代码 + 分步讲解。 */
export const PROG_EXAMPLE_DETAILS: Record<string, ExampleDetail> = {
  'prog-ch1-intro::Hello, World 的五个阶段': {
    language: 'text',
    code: String.raw`g++ -E hello.cpp -o hello.i      # 预处理：展开 #include/#define
g++ -S hello.i -o hello.s          # 编译：生成汇编
g++ -c hello.s -o hello.o          # 汇编：生成目标文件
g++ hello.o -o hello.exe           # 链接：接上运行库
./hello.exe`,
    explanation:
      '五个阶段不是五种语言，而是同一份源码逐步变成可执行文件的过程。缺少分号会在编译阶段报语法错误；函数只有声明、没有定义时，编译能通过，但链接阶段找不到符号。',
  },
  'prog-ch1-intro::求 1+2+…+n 的两种描述': {
    language: 'cpp',
    code: String.raw`long long sumLoop(int n) {
    long long s = 0;
    for (int i = 1; i <= n; ++i) s += i;
    return s;
}
long long sumFormula(long long n) {
    return n * (n + 1) / 2;
}`,
    explanation:
      '循环写法做 n 次加法，时间复杂度 O(n)；公式写法只做一次乘法、一次除法，是 O(1)。两种写法输入输出相同，说明算法描述可以与具体语言、循环形式分开；但公式要注意 n 很大时先转 long long，避免乘法溢出。',
  },
  'prog-ch2-types::3/2 与 3.0/2': {
    language: 'cpp',
    code: String.raw`int a = 3 / 2;             // 1，向零截断
double b = 3.0 / 2;         // 1.5
double c = 3 / 2.0;         // 1.5
double d = (double)3 / 2;   // 1.5，先转换再除`,
    explanation:
      '两个 int 相除执行整数除法，小数部分直接丢弃，不是四舍五入。只要有一个操作数是浮点类型，另一个会先做寻常算术转换，结果才是 1.5；写 (double)(3 / 2) 仍然是先算整数除法再转换，结果还是 1.0。',
  },
  'prog-ch2-types::char 与整数互转': {
    language: 'cpp',
    code: String.raw`char c = 'A';
int x = c;                    // 65
char d = static_cast<char>(66); // 'B'
cout << c << ' ' << x << ' ' << d;`,
    explanation:
      '字符字面量在 C++ 中类型是 char，参与算术时会提升为 int。输出 char 变量时按字符显示，输出 int 变量时按整数显示；因此同一个 65 用 char 和 int 打印会得到不同结果。',
  },
  'prog-ch2-types::浮点误差': {
    language: 'cpp',
    code: String.raw`double a = 0.1 + 0.2;
cout << (a == 0.3) << '\n';       // 通常为 0
cout << (fabs(a - 0.3) < 1e-9);   // 1，按误差比较`,
    explanation:
      '二进制浮点不能精确表示 0.1、0.2、0.3，直接 == 比较会把舍入误差当成不相等。比较两个浮点数应使用绝对误差或相对误差阈值；阈值大小要按题目精度选择。',
  },
  'prog-ch3-control-flow::牛顿迭代求平方根': {
    language: 'cpp',
    code: String.raw`double newtonSqrt(double a) {
    double x = 1.0;
    while (true) {
        double next = (x + a / x) / 2.0;
        if (fabs(next - x) < 1e-9) return next;
        x = next;
    }
}`,
    explanation:
      '牛顿法用切线逼近根：x_{n+1}=x_n - f(x_n)/f′(x_n)，对 f(x)=x²-a 化简就是 (x+a/x)/2。每轮误差近似平方级下降，但停止条件要比较前后两次的差，且 a 必须为正、初值不能为 0。',
  },
  'prog-ch3-control-flow::二分查找的区间': {
    language: 'cpp',
    algorithms: ['search/binary-search'],
    code: String.raw`int lowerBound(const vector<int>& a, int target) {
    int low = 0, high = (int)a.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
    explanation:
      '每轮把待查区间缩小一半，所以最多比较 ⌊log₂n⌋+1 次。mid 写成 low+(high-low)/2 可以避免 low+high 溢出；循环结束时 low 是第一个大于等于 target 的位置，这一性质可用于 lower_bound。',
  },
  'prog-ch3-control-flow::switch 穿透': {
    language: 'cpp',
    code: String.raw`switch (ch) {
    case 'A':
    case 'B': cout << "70-100"; break; // 故意合并
    case 'C': cout << "60-69";  break;
    default:  cout << "ERROR";  break;
}`,
    explanation:
      'switch 找到匹配的 case 后从那里开始一直往下执行，遇到 break 才跳出；没有 break 就发生穿透。故意合并多个 case 时要把空 case 连续排列并写注释，否则漏写 break 会把后面的分支也执行一遍。',
  },
  'prog-ch4-array-string::数组逆序': {
    language: 'cpp',
    code: String.raw`void reverseArray(int a[], int n) {
    for (int i = 0; i < n / 2; ++i) {
        int t = a[i];
        a[i] = a[n - 1 - i];
        a[n - 1 - i] = t;
    }
}`,
    explanation:
      '用两个对称位置交换，循环只走到 n/2，偶数长度刚好两两交换，奇数长度中间元素不用动。若循环写到 n 会把数组再逆序回去；交换时先用临时变量保存一侧，避免覆盖。',
  },
  'prog-ch4-array-string::strlen 与 sizeof': {
    language: 'cpp',
    code: String.raw`char s[10] = "abc";
cout << strlen(s) << '\n'; // 3
cout << sizeof(s) << '\n'; // 10
cout << sizeof(s[0]);      // 1`,
    explanation:
      'strlen 从首地址开始数到第一个 \\0，结果不含终止符；sizeof 在编译期求整个数组占用的字节数，包含未使用的空间和结尾的 \\0。数组作为函数参数会退化为指针，此时 sizeof 得到的是指针大小，不再是数组大小。',
  },
  'prog-ch4-array-string::二分查找手算': {
    language: 'cpp',
    algorithms: ['search/binary-search'],
    code: String.raw`int a[8] = {1, 3, 5, 7, 9, 11, 13, 15};
int low = 0, high = 7;
while (low <= high) {
    int mid = (low + high) / 2;
    // 比较 a[mid] 与目标，决定去哪一半
}`,
    explanation:
      '8 个元素每次取中点是 4、2、1 规模递减，最多 3 次比较就能确定目标是否存在。手算时把区间写成闭区间 [low, high]，每轮排除 mid 后更新 low=mid+1 或 high=mid-1，区间为空即失败。',
  },
  'prog-ch5-functions::阶乘递归': {
    language: 'cpp',
    code: String.raw`long long fact(int n) {
    if (n <= 1) return 1;      // 递归基
    return n * fact(n - 1);    // 递归步
}`,
    explanation:
      'fact(5) 会压入 5、4、3、2、1、0 六层调用，到达 fact(0) 后逐层返回并相乘，最终得到 120。递归必须有能到达的基例，且 n 不能为负；fact(20) 已超过 int 范围，应使用 long long 或取模。',
  },
  'prog-ch5-functions::值传递与引用传递': {
    language: 'cpp',
    code: String.raw`void byValue(int x) { x = 9; }
void byRef(int& x)   { x = 9; }
int a = 1;
byValue(a); // a 仍为 1
byRef(a);   // a 变为 9`,
    explanation:
      '值传递复制一份实参，函数内改的是副本；引用传递让形参成为实参的别名，修改会写回调用者。想带回多个结果可以返回结构体、传指针或引用；只读大对象时用 const T&，避免复制又不允许修改。',
  },
  'prog-ch5-functions::函数重载': {
    language: 'cpp',
    code: String.raw`int max(int a, int b) { return a > b ? a : b; }
double max(double a, double b) { return a > b ? a : b; }
// int max(int, int); 不能只改返回类型再重载`,
    explanation:
      '重载要求参数列表不同：参数个数、类型或顺序至少有一项不同；仅返回类型不同不构成重载。调用时编译器按实参类型做重载决议，若同时存在多个可行候选且没有更优者，就会产生二义性。',
  },
  'prog-ch6-pointers::swap 的指针版': {
    language: 'cpp',
    code: String.raw`void swap(int* a, int* b) {
    int t = *a;
    *a = *b;
    *b = t;
}
int x = 1, y = 2;
swap(&x, &y); // x=2, y=1`,
    explanation:
      '函数内交换的是 a、b 指向的值，所以要传地址；若写 swap(x,y) 会把 x、y 的值复制给形参，函数内交换副本，调用者不变。指针参数使用前要确认非空，解引用空指针是未定义行为。',
  },
  'prog-ch6-pointers::数组名与指针': {
    language: 'cpp',
    code: String.raw`int a[5] = {1, 2, 3, 4, 5};
int* p = a;          // 指向 a[0]
cout << *(p + 2);    // 3
cout << sizeof(a);   // 20（假设 int 为 4 字节）
cout << sizeof(p);   // 8（64 位指针）`,
    explanation:
      '数组名在大多数表达式里退化为指向首元素的指针，p+2 按元素类型移动 2 个 int，所以 *(p+2)==a[2]。但 sizeof 是少数不退化的场景：sizeof(a) 是整块数组，sizeof(p) 只是指针本身。',
  },
  'prog-ch6-pointers::动态数组': {
    language: 'cpp',
    code: String.raw`int n;
cin >> n;
int* p = new int[n]();     // 值初始化
for (int i = 0; i < n; ++i) p[i] = i;
delete[] p;                // 与 new[] 配对
p = nullptr;`,
    explanation:
      'new[] 分配连续 n 个 int，失败会抛 bad_alloc；delete[] 负责释放整块数组并调用元素的析构函数。new[] 必须配 delete[]，new 配 delete，混用是未定义行为；释放后把指针置空可减少重复释放的风险。',
  },
  'prog-ch7-class-object::Complex 类': {
    language: 'cpp',
    code: String.raw`class Complex {
    double re = 0, im = 0;
public:
    Complex(double r = 0, double i = 0) : re(r), im(i) {}
    double real() const { return re; }
    double imag() const { return im; }
};`,
    explanation:
      're、im 在 private 区，外部不能直接改写，只能通过构造函数和 const 成员函数访问，这就是封装。构造函数初始化列表按成员声明顺序执行，不是按列表书写顺序；const 成员函数承诺不修改对象状态。',
  },
  'prog-ch7-class-object::构造/析构顺序': {
    language: 'cpp',
    code: String.raw`struct A { A(){ cout << "A+"; } ~A(){ cout << "A-"; } };
struct B { A a; B(){ cout << "B+"; } ~B(){ cout << "B-"; } };
int main() {
    B b;  // A+ B+ B- A-
}`,
    explanation:
      '成员先于所在对象构造，析构顺序与构造相反：先构造 A，再构造 B；销毁时先执行 B 的析构体，再销毁成员 A。局部对象按定义逆序析构；new 出来的对象不会在作用域结束时析构，必须 delete。',
  },
  'prog-ch7-class-object::浅拷贝问题': {
    language: 'cpp',
    code: String.raw`class Buffer {
    char* p;
    int n;
public:
    Buffer(int n) : p(new char[n]), n(n) {}
    Buffer(const Buffer& other) : p(new char[other.n]), n(other.n) {
        memcpy(p, other.p, n);
    }
    ~Buffer() { delete[] p; }
};`,
    explanation:
      '默认拷贝构造只按成员复制指针，两个对象会指向同一块堆内存，析构时重复 delete。深拷贝要重新分配内存并复制内容；类管理资源时还应遵守三/五法则，同时考虑拷贝赋值和移动操作。',
  },
  'prog-ch8-operator-overload::Complex 的 operator+': {
    language: 'cpp',
    code: String.raw`Complex operator+(const Complex& a, const Complex& b) {
    return Complex(a.real() + b.real(),
                   a.imag() + b.imag());
}`,
    explanation:
      'operator+ 返回一个新对象，两个操作数保持只读；参数用 const 引用避免复制。若返回引用，不能返回局部对象；若修改左操作数，应实现 operator+= 而不是 operator+。',
  },
  'prog-ch8-operator-overload::operator<< 链式输出': {
    language: 'cpp',
    code: String.raw`ostream& operator<<(ostream& os, const Complex& c) {
    os << c.real() << '+' << c.imag() << 'i';
    return os;
}
cout << a << ' ' << b; // 返回 os 才能继续链式 <<`,
    explanation:
      'cout << a << b 的结合方式是 (cout << a) << b，所以 operator<< 必须返回 ostream&，否则第二个 << 没有左操作数。返回引用要返回传入的同一个流对象，不能按值返回 ostream。',
  },
  'prog-ch8-operator-overload::前置与后置 ++': {
    language: 'cpp',
    code: String.raw`Complex& operator++() { ++re; return *this; }          // 前置
Complex operator++(int) {                               // 后置
    Complex old = *this;
    ++(*this);
    return old;
}`,
    explanation:
      '前置 ++ 返回自增后的引用，后置 ++ 多一个 int 形参作区分并返回旧值副本。后置版本通常复用前置版本；返回引用可支持 (++a)++ 这类表达式，后置按值返回则不能。',
  },
  'prog-ch9-inheritance::Employee/Manager': {
    language: 'cpp',
    code: String.raw`class Employee {
public:
    virtual void print() const { cout << "Employee"; }
    virtual ~Employee() = default;
};
class Manager : public Employee {
public:
    void print() const override { cout << "Manager"; }
};
Employee* p = new Manager();
p->print(); // Manager`,
    explanation:
      'public 继承表达 is-a：Manager 对象可以被 Employee* 指向。只有 print 声明为 virtual，通过基类指针调用才会动态绑定到 Manager::print；override 让编译器检查签名是否真的覆盖。',
  },
  'prog-ch9-inheritance::虚析构': {
    language: 'cpp',
    code: String.raw`class Base {
public:
    virtual ~Base() = default;
};
class Derived : public Base {
    int* data = new int[10];
public:
    ~Derived() override { delete[] data; }
};
Base* p = new Derived();
delete p; // 先 ~Derived，再 ~Base`,
    explanation:
      '通过基类指针 delete 派生对象时，若基类析构不是 virtual，只调用基类析构，派生类资源泄漏。基类用于多态时析构函数应声明为 virtual；析构函数不要抛异常。',
  },
  'prog-ch9-inheritance::对象切片': {
    language: 'cpp',
    code: String.raw`Derived d;
Base b = d;        // 切片：只复制 Base 部分
void f(Base& x);   // 传引用，不切片
void g(Base* x);   // 传指针，不切片`,
    explanation:
      '按值把派生类对象赋给基类对象时，只保留基类子对象，派生类新增成员被切掉。需要多态时用 Base& 或 Base*；容器也不能直接存 Base 值来装派生对象，否则同样切片。',
  },
  'prog-ch10-templates::Queue<int> 与 Queue<string>': {
    language: 'cpp',
    code: String.raw`template <class T>
class Queue {
    vector<T> data;
public:
    void enqueue(const T& x) { data.push_back(x); }
    T dequeue() {
        T x = data.front();
        data.erase(data.begin());
        return x;
    }
};`,
    explanation:
      '模板用类型参数 T 生成一族类：Queue<int> 与 Queue<string> 是不同实例，成员函数参数和返回类型随 T 改变。模板定义通常放在头文件，编译器在实例化时必须看到完整定义。',
  },
  'prog-ch10-templates::函数模板 max': {
    language: 'cpp',
    code: String.raw`template <class T>
T myMax(T a, T b) { return a > b ? a : b; }

myMax(3, 5);              // T=int
myMax<double>(3.0, 5);    // 显式指定，5 转为 double`,
    explanation:
      '模板实参推导要求两个实参推出同一个 T；max(3.0,5) 一个 double 一个 int，推导冲突。可以显式写 max<double>，或把 5 写成 5.0；函数模板也可以重载，但不要依赖隐式转换解决二义性。',
  },
  'prog-ch10-templates::模板链接错误': {
    language: 'text',
    code: String.raw`// queue.h：声明 + 定义都放头文件
template <class T> class Queue { /* ... */ };

// a.cpp
#include "queue.h"
Queue<int> q;   // 编译器能看到定义，可实例化`,
    explanation:
      '模板不是普通函数，编译器在实例化点需要看到完整定义才能生成代码。只在 .cpp 里定义模板、另一个 .cpp 使用，链接器找不到对应实例，报 undefined reference；把定义放头文件，或显式实例化，可以解决。',
  },
};
