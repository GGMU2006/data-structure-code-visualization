import type { LectureDetail } from './types';

/** 程序设计第 6–10 章精读。 */
export const PROG_DETAILS_B: Record<string, LectureDetail> = {
  'prog-ch6-pointers': {
    id: 'prog-ch6-pointers',
    intro:
      '指针这一讲把“变量的地址”变成能存能取的对象，再用它打通函数参数、数组、字符串、函数与堆内存五条线。先修第 4 章的数组和第 5 章的值传递；读完要能说清 *p++ 与 (*p)++ 的差别、引用为什么比指针安全，以及 new/delete 必须遵守的三条规则。',
    sections: [
      {
        title: '地址、指针与间接访问',
        key: true,
        paragraphs: [
          '内存按字节编址，每个字节有一个编号，变量的地址是它第一个字节的编号。讲义里 int a 从 0x01002000 起占四个字节，short b 落在 0x01002004，char c 落在 0x01002006；地址表示位置而不是值，&a 取出的就是这个位置编号。',
          '指针是值为内存地址的对象，定义写成基类型加星号加变量名，如 int *p。p=&a 让 p 指向 a，此后 *p 就是 a 本身，可读可写；& 与 * 互逆，*(&v) 就是 v，&(*p) 就是 p。可以把变量想成房间、指针想成写着门牌号的纸条，* 就是照门牌号进屋。',
          '三条约束要记牢：基类型与目标类型一致，float a; int *pi=&a 编译报错；赋值只允许来自 0、NULL、nullptr、同类型变量的地址或同类型指针；未初始化的指针是野指针，解引用空指针会立即运行错误。注意 char* p1, c 只让 p1 是指针，c 仍是 char。',
        ],
        example:
          '讲义程序 int a=9999, *p=&a; 先 a++ 再 *p=*p+100，输出 a 与 *p 都是 10100。内存上 a 在 0x0061FE1C 存 10100，p 在 0x0061FE10 存 0x0061FE1C，所以 &a 与 p 相等而 &p 与 p 不等。',
        tip:
          '为什么难：星号有两重身份，声明里表示这是指针，表达式里表示解引用。*p++ 等价 *(p++)，先取当前元素再把指针后移；(*p)++ 是把所指对象加一而指针不动。考试常让写 *p++、(*p)++、*++p、++*p 执行后 a[0] 与 p 的变化，画一张地址与值的对照表最稳。',
      },
      {
        title: '指针作函数参数与引用',
        paragraphs: [
          'C/C++ 默认按值传递，形参是实参的副本，函数里改形参不影响调用者。要让函数改实参，就把地址传进去，形参声明为指针，函数体通过 * 写回原变量。swap(int*,int*) 里 int t=*a; *a=*b; *b=t; 三步都在解引用，交换的是外面的两个 int。',
          '有两种写法看着像交换其实没用：void swap3(int* p1,int* p2){int* t;t=p1;p1=p2;p2=t;} 只交换两个指针副本，实参 a、b 纹丝不动；swap2 里 int* t 未初始化，*t 是往随机地址写，属于未定义行为。',
          '引用是变量的别名，定义时必须绑定且不能改绑：int i=1; int& r=i; 之后 &i 与 &r 相同，r=2 就是 i=2。引用参数即引用传递，函数内改形参就是改实参，语法比指针干净且不会为空；但 T& 要求实参类型完全一致且是左值，const T& 才接受常量与隐式转换产生的临时变量。',
        ],
        example:
          'm=2、n=7 时，swap1(m,n) 输出 m=2、n=7（只换了副本），swap2(&m,&n) 输出 m=7、n=2。若在 main 里写 if(a<b){p=p1;p1=p2;p2=p;}，只是让指针改指，a、b 的值不变；只有被调函数内部解引用才真正交换值。',
      },
      {
        title: '指针与一维数组、指针运算',
        paragraphs: [
          '数组名是地址常量，a 等价 &a[0]，所以 a[i]、*(a+i)、*(p+i)、p[i] 四种写法等价，&a[i] 等价 a+i。a++ 编译错误因为常量不能自增，p++ 合法。sizeof(a) 是整个数组的字节数，sizeof(p) 只是指针大小，这是两者最容易混的地方。',
          '指针加法按元素走：p+i 的地址等于 p 加上 i 乘 sizeof(元素类型)，不是加 i 个字节；两个同数组指针相减得到元素个数。只对同一数组的指针做加减比较。形参写成 int array[] 与 int* parray 等价，所以函数内 sizeof(array) 是指针大小而不是数组长度。',
        ],
      },
      {
        title: '字符串与指针',
        paragraphs: [
          '字符串有两种表示：字符数组 char s[]="I am happy" 的内容在栈上，可以修改；字符指针 const char* ps="I am happy" 只存首地址，字面量本身在静态区且只读，对 *ps 赋值是未定义行为。char s[11] 恰好放下 10 个字符加结尾的 \0，字符指针不复制任何字符。',
          '用指针处理字符串靠 \0 结束：strlen 一路数到 \0；copy_string 的三个版本从下标版、双指针版到 while(*to++=*from++)，最后一句把赋值与判零合成一个表达式，复制到 \0 时表达式为假，循环正好结束。to=from 只改指针不复制内容，两个指针指向同一块内存，原字符串一个字都没动。',
        ],
      },
      {
        title: '函数指针与 sort 的比较器',
        key: true,
        paragraphs: [
          '函数代码在代码区也有地址，函数名就是地址。函数指针定义成返回类型 (*fp)(参数表)，赋值 fp=Max 或 fp=&Max，调用 (*fp)(a,b) 与 fp(a,b) 等价。函数指针不能做 ++ 或加减运算，因为它不指向数组元素。',
          '函数指针的主要用途是把函数当参数传。sort(first,last,cmp) 对左闭右开区间 [first,last) 排序，cmp 返回 true 表示第一个参数应排在第二个前面，sort 不保证相等元素的原有顺序。迭代器像书签：begin 指首元素，end 指末尾之后，*it 取元素，++it 后移。',
          '比较器通常写成 bool cmp(const T&, const T&)，可以组合多个关键字：先按个位数字降序，个位相同再按数值升序；处理字符串时先按长度降序，长度相同再按字典序。比较器必须满足严格弱序，写成小于等于会让相等元素也返回 true，排序可能越界崩溃。',
        ],
        example:
          '输入 is am a this is example tree main，按长度降序、同长按字典序，输出 example、main、this、tree、am、is、is、a：example 长度 7 最长，main、this、tree 同长按字典序，am 与 is 同长，a 最短。',
        tip:
          '比较器返回 true 的含义是第一个参数应排在第二个前面，不是第一个比第二个小；写反了整个排序就反过来。成员函数作比较器要加 static，否则它需要 this 指针、类型对不上；现代写法直接用 lambda 或函数对象。',
      },
      {
        title: '指针数组、指针的指针与命令行参数',
        paragraphs: [
          'int* a[10] 是指针数组，10 个元素每个都是 int*；int (*a)[10] 是指向含 10 个 int 的数组的指针，两者只差一对括号，读法是先看括号再看结合方向。指针的指针 int** pp=&p 保存指针变量的地址，*pp 是 p，**pp 才是最终的变量。',
          'main 可以带 int argc、char* argv[]（等价 char** argv）。argc 是参数个数且包含命令本身，argv[0] 是程序名。命令行 echo hello, world 的 argc 为 3，因为逗号不是分隔符；参数本身含空格时要用引号括起来，否则会被拆成多个参数。',
        ],
      },
      {
        title: '动态内存：new 与 delete',
        key: true,
        paragraphs: [
          '程序内存分代码区、静态区、栈和堆。栈上对象随作用域自动构造析构；堆上空间由 new 申请、delete 释放，生命期完全由程序员控制。malloc/free 是 C 的接口，返回 void* 要转换且不调用构造析构；new/delete 是运算符，分配后构造、释放前析构。',
          'new int{5} 分配一个 int 并初始化为 5，new int[10] 分配数组，new int[n]{12,63,55} 给前三个初值、其余补零。释放必须配对：new 配 delete，new[] 配 delete[]；delete 后指针悬空应立即置 nullptr，重复 delete 或解引用已释放内存都是未定义行为。',
          '分配失败时 malloc 返回 NULL，new 抛 bad_alloc，new(nothrow) 返回 nullptr。三条黄金规则：所有 new 都要释放、只 delete 由 new 来的内存、同一块内存不要 delete 两次。现代 C++ 优先用 vector、string，让析构函数替你释放。',
        ],
        example:
          '读入 n 再读 n 个整数排序，n 无法预估时写 int *a=new int[n]; 排序后 delete[] a; a=nullptr;。若写成 delete a，分配形式与释放形式不匹配，是未定义行为，不是“只销毁一个元素、其余泄漏”这种可预测结果；用 vector<int> p(n) 则离开作用域自动释放。',
        tip:
          '三条规则每条对应一种崩溃：忘记 delete 是内存泄漏，delete 栈地址会崩，二次 delete 也会崩；new[] 配 delete、new 配 delete[] 都是未定义行为，new 出来的对象只有 delete 才析构，考试最爱在这里设陷阱。',
      },
    ],
  },
  'prog-ch7-class-object': {
    id: 'prog-ch7-class-object',
    intro:
      '类把数据和对数据的操作绑成一个类型，是 C++ 实现数据抽象的工具。这一讲从 struct 讲到构造函数、析构函数、this 指针、成员对象与拷贝控制，最后落到“对象什么时候构造、什么时候析构、默认拷贝为什么会出事”这三个必答题；先修第 6 章的引用与指针。',
    sections: [
      {
        title: '数据抽象：从概念到类',
        paragraphs: [
          '类型是对概念的具体表示，包含两部分：表示范围 Domain 和允许的操作 Operations。int 是数学整数的近似表示，域是某个范围内的整数，操作是加减乘除、取模与自增；Set<int> 是整数集合概念的表示，域是若干互不相同的整数，操作是交、并、差与判成员。',
          '抽象分两层：函数是控制抽象，调用者不必知道实现；类是数据抽象，使用者不必知道内部表示。ADT 只描述 Domain 和 Operations，不规定实现方式，C++ 用类来实现 ADT，理想目标是让自定义类型用起来和 int 一样自然，这也是第 8 章运算符重载的动机。',
          '简单的自定义类型用 struct 定义：struct Point { int x, y; }; 这里的 tagName 是类型名不是变量名，定义变量要另写 Point p1,p2。结构体大小 sizeof 至少是各成员之和，因为对齐可能插入空隙；成员访问用 . 或 ->，两种运算符都是左结合，screen.p1.x 等价 (screen.p1).x。',
        ],
      },
      {
        title: '成员函数与封装',
        paragraphs: [
          '只写 struct 加全局函数时，数据与操作的关系松散：void init_date(Date&,int,int,int) 要多传一个对象参数，谁都能改 d、m、y。把函数写进类型内部成为成员函数后，today.init_date(28,11,2024) 不再需要传 today，成员名直接可用。',
          '成员函数在类外定义时用作用域解析符：void Date::add_day(int n){...}，Date:: 说明 add_day 属于 Date。函数体里的成员名不需要写对象，编译器自动绑定到调用它的对象：today.init_date 里 d 就是 today.d，tomorrow 里就是 tomorrow.d。',
        ],
      },
      {
        title: '访问控制与 const 成员函数',
        key: true,
        paragraphs: [
          'class 把成员分成 public、private、protected 三类：public 是用户接口，private 是内部表示、只允许本类成员函数访问，protected 对派生类成员开放。class 默认 private，struct 默认 public，这是两者唯一的区别。',
          '把数据设为 private、只暴露必要操作，才能保证不变量：日期对象的月份永远在 1 到 12 之间，因为外部改不了 m，只能通过 setmonth 检查。讲义里 main 直接写 today.d 会编译报错 d is private，正是封装在起作用。',
          'const 成员函数承诺不修改对象，写法是把 const 加在参数表后面：int getday() const。const 是函数类型的一部分，声明和定义都必须写；const 对象只能调用 const 成员函数，const 成员函数也不能调用非 const 成员函数。',
        ],
        example:
          'void f(Date& d, const Date& cd){ int i=d.getday(); d.add_year(1); int j=cd.getday(); cd.add_year(1); } 最后一句编译错误，因为 cd 是 const 引用而 add_year 不是 const 成员函数。',
        tip:
          '为什么难：const 的位置决定它修饰谁，const int* p 是所指对象只读，int* const p 是指针本身只读，const 成员函数则是 this 指向的对象只读。考试常给 const 对象问哪些成员函数能调用，记住 const 成员函数里给数据成员赋值一定报错。',
      },
      {
        title: '构造函数与对象初始化',
        paragraphs: [
          '构造函数与类同名、没有返回类型，建立对象时自动调用，用来给数据成员初值。它可以重载，也可以带默认参数：Date(int dd=0,int mm=0,int yy=0) 一个函数就覆盖 0 到 3 个实参的写法；Date(const char*) 则提供从字符串构造的入口。',
          '初始化写法有 T o = T(args)、T o(args)、T o{args}、T o = arg（单参数）几种，效果都是构造。两个陷阱：只有三参数构造函数的类里写 Date temp; 是错的，因为凑不出 0 个实参；Date o(); 不是定义对象而是声明函数，要定义无参对象得写 Date o{} 或去掉括号。',
        ],
      },
      {
        title: '析构函数与对象生命期',
        key: true,
        paragraphs: [
          '析构函数名是 ~ 加类名，不写返回类型也不带参数，对象销毁时自动调用，用来释放构造函数申请的资源。含指针成员的类几乎一定要写析构函数：String 里 s=new char[len+1]，析构函数就必须 delete[] s，否则每建立一个对象就泄漏一块内存。',
          '对象分几类，生命期规则不同。局部对象在进入作用域时构造、离开时析构，析构顺序与构造顺序相反；new 出来的动态对象在 delete 时才析构；对象数组逐个元素构造、逆序析构，没有初始化表时要求类有默认构造函数。',
          '静态局部对象在第一次执行到定义语句时构造，程序结束时析构；全局对象和类的静态成员在 main 之前构造、main 之后析构，同一编译单元内按定义顺序，不同编译单元之间的顺序不确定，所以不要跨文件依赖构造顺序。',
        ],
        example:
          '讲义 Table 程序在 f(1) 中依次定义 a(10)、b(20)，if 块内 c(1000)，之后 d(30)，输出是 created 10、20、1000、deleted 1000、created 30、deleted 30、20、10：c 离开 if 块时先析构，其余按定义逆序。',
      },
      {
        title: 'this 指针与级联调用',
        paragraphs: [
          'this 是成员函数里指向当前对象的指针，类型是类名加星号再加 const，也就是这个指针本身不能改指。成员函数里写 d 等价于 this->d；显式写 this 常见于三处：区分同名参数、返回对象自身、在链表结点里表示“我自己”。',
          '返回 *this 就能级联调用：Date& add_year(int n){ y+=n; return *this; } 之后 d.add_year(1).add_month(1) 可以连着写，因为第一个调用返回的是 d 的引用而不是副本。运算符重载里的 +=、=、<< 都靠这个技巧支持链式写法。',
        ],
      },
      {
        title: '成员对象与初始化列表',
        paragraphs: [
          '类的数据成员可以是另一个类的对象，叫成员对象。构造顺序是：先基类，再成员对象（按在类中声明的顺序），最后执行自己的构造函数体；析构顺序完全相反。成员对象的构造参数写在初始化列表里，如 Club::Club(...):name(s),members(),officers(),founded(fd)。',
          '初始化列表的书写顺序不影响构造顺序，真正决定顺序的是成员在类中的声明顺序。若两个成员互相依赖，声明顺序写反就会用到还没构造的对象；成员对象若有默认构造函数，可以不出现在列表里，不必在列表里重复写一遍。',
          'const 成员和引用成员必须在初始化列表里初始化，不能在函数体里赋值：const int a; int& c; 只能写成 X::X(...):a{i1},c{i2}。因为 const 对象和引用一旦建立就不能再赋值，函数体里的等号已经不是初始化而是赋值。',
        ],
      },
      {
        title: '默认拷贝、深浅拷贝与拷贝控制',
        key: true,
        paragraphs: [
          '默认情况下对象可以拷贝：Date d{today} 是初始化，d2=d 是赋值。默认拷贝的语义是逐成员复制（位模式复制），对 int、double 这类成员完全正确；初始化调用拷贝构造函数 T(const T&)，赋值调用 T& operator=(const T&)。',
          '成员里含指针时逐成员复制就是浅拷贝：两个对象的指针指向同一块堆内存，析构时同一块内存被 delete 两次，程序崩溃；如果中途重新 new，旧内存又没人释放，造成泄漏。这时必须自定义拷贝构造与赋值运算符做深拷贝。',
          '深拷贝的要点：拷贝构造先按源对象大小 new 一块新内存再复制内容；赋值运算符先判自赋值 if(this!=&t)，再释放旧资源、重新分配、复制，最后 return *this 以支持连续赋值。两者都要处理源对象指针为空的情况。',
        ],
        example:
          '讲义 Table 有 string* p 与 int size。Table t1; Table t2{t1}; Table t3; t3=t1; 默认拷贝下三个对象的 p 指向同一块内存，程序结束时三次 delete[] 同一地址而崩溃；自定义后 t2、t3 各自 new 一块，原来的三块各自释放一次。',
        tip:
          '为什么难：拷贝构造与赋值长得像但调用时机不同，初始化一定调拷贝构造，赋值一定调 operator=；漏写任何一个都会退回浅拷贝。考试常问为什么析构时崩溃、为什么要判 this!=&t；记住三件事：深拷贝、自赋值保护、返回 *this。',
      },
      {
        title: '项目案例：一个可运行的小型银行账户类',
        key: true,
        paragraphs: [
          '类与对象这一讲没有对应 OJ，但可以用一个完整的小项目把“封装、构造、成员函数、const、拷贝控制”串起来。下面这个 BankAccount 只有余额、账号和交易次数三个数据成员，所有修改都必须经过 deposit/withdraw，外部不能直接改 balance；main 演示开户、存取款、查询和错误处理。',
          '项目代码故意保留了“余额不足”和“金额非法”两个分支：真实项目里错误处理比正常路径更重要。把代码复制到编辑器逐行运行，观察 balance 与 transactions 在每次调用后的变化，再尝试加一个 transfer 成员函数，体会“数据 + 操作 + 不变量”如何一起演化。',
        ],
        code: `#include <iostream>
#include <string>
#include <stdexcept>
using namespace std;

class BankAccount {
private:
    string owner;       // 户名：创建后不再改
    double balance;     // 余额：只能通过成员函数修改
    int transactions;   // 成功交易次数

public:
    BankAccount(string who, double initial)
        : owner(who), balance(initial), transactions(0) {
        if (initial < 0) throw invalid_argument("initial < 0");
    }

    void deposit(double amount) {
        if (amount <= 0) throw invalid_argument("deposit <= 0");
        balance += amount;
        ++transactions;
    }

    void withdraw(double amount) {
        if (amount <= 0) throw invalid_argument("withdraw <= 0");
        if (amount > balance) throw runtime_error("insufficient balance");
        balance -= amount;
        ++transactions;
    }

    double getBalance() const { return balance; }
    int getTransactions() const { return transactions; }

    void print() const {
        cout << owner << ": balance=" << balance
             << ", transactions=" << transactions << "\\n";
    }
};

int main() {
    BankAccount a("Alice", 100.0);
    a.deposit(50.0);
    a.withdraw(30.0);
    a.print();
    try {
        a.withdraw(1000.0);
    } catch (const exception& e) {
        cout << "error: " << e.what() << "\\n";
    }
    a.print();
    return 0;
}`,
        example: '输出：Alice: balance=120, transactions=2；随后 withdraw 抛出 insufficient balance，余额仍为 120，交易次数仍为 2——失败的操作用异常回滚，不破坏对象不变量。',
        tip:
          '把数据设为 private、只暴露成员函数，是为了让 balance 永远等于“所有成功存取款的结果”。如果允许外部直接 a.balance=0，任何函数都无法保证这个不变量；这就是封装在项目里的实际价值。',
      },
    ],
  },
  'prog-ch8-operator-overload': {
    id: 'prog-ch8-operator-overload',
    intro:
      '运算符重载让自定义类型像 int 一样写 +、<<、[]，本质是定义一批名字固定的函数。这一讲按讲义顺序过运算符函数、类型转换、友元、赋值与初始化、move 语义、下标与函数调用、自增自减；先修第 7 章的构造、析构与拷贝控制，读完要能判断一个运算符该写成成员还是非成员。',
    sections: [
      {
        title: '运算符重载的实质与限制',
        key: true,
        paragraphs: [
          '运算符重载的实质是定义运算符函数，函数名固定为 operator 加运算符符号，如 operator+、operator*。定义好之后 c1+c2 就是 c1.operator+(c2) 的缩写，两种写法完全等价；重载只对类类型有意义，不能改变内置类型上运算符的原有含义。',
          '限制有四条：不能发明新运算符；不能改变操作数个数、优先级和结合性；除 . 、.* 、:: 、?: 、sizeof、typeid 之外都能重载；=、[]、()、-> 必须定义成成员函数。&& 与 || 不建议重载，因为重载后两个操作数都会求值，短路性质消失。',
        ],
        tip:
          '为什么难：运算符函数也是普通函数，一样参与重载解析与二义性判断。考试常问“哪些运算符必须重载为成员”“能不能改变优先级”，以及为什么 2+a 用成员版本写不出来；记住“语法规则不变、只是换了个函数名”。',
      },
      {
        title: '成员形式与非成员形式',
        key: true,
        paragraphs: [
          '二元运算符写成成员函数时只带一个参数，它是右操作数，左操作数是 this：a+b 解析为 a.operator+(b)。写成非成员函数时带两个参数，左右操作数都在参数表里：a+b 解析为 operator+(a,b)。一元运算符同理：成员版不带参数，非成员版带一个参数。',
          '选择哪种形式看两点：若运算符会修改第一个操作数（+=、=、[]），写成成员；若希望两个操作数都能隐式转换（+、==、<<），写成非成员。2+a 写成成员就无解，因为 2 不是对象；写成非成员 operator+(Complex(2),a) 才能借助转换构造通过编译。',
        ],
        example:
          'Complex c1(1,-1), c2(1,2); c1+c2 走 operator+(c1,c2)，返回临时对象再赋给 c3；cout << c1+c2 要求 operator<< 返回 ostream&，否则第二个 << 找不到左操作数。若把 operator+ 只写成成员，2+c1 无法解析为 2.operator+(c1)。',
        tip:
          '查找运算符函数分四步：先找左操作数类中的成员，再找当前上下文，再找左操作数所在命名空间，最后找右操作数所在命名空间（ADL），合起来做重载解析；同一优先级出现两个以上候选就是二义性错误。',
      },
      {
        title: '类型转换、转换运算符与 explicit',
        paragraphs: [
          '单参数构造函数同时定义了一种用户定义的类型转换：Complex(double r=0,double i=0) 让 double 能隐式变成 Complex，转换过程产生临时对象。转换只能做一层，g("str") 想从 char* 到 X 再到 Z 是错的，必须写 g(Z(X("str"))) 或让 Z 直接接受字符串。',
          '反方向要用类型转换运算符：X::operator T() 把 X 转成 T，没有返回类型，转换中不要丢信息。转换构造函数与转换运算符同时存在容易二义：t+i 既可能走 int+int（t.operator int()），也可能走 operator+(Tiny,Tiny)（i 转 Tiny），编译器无法选择，所以两者只选一个。',
          'explicit 用来关掉隐式转换：explicit String(int n) 之后 String s1=某个字符 报错，必须写 String(10) 或 String s(10)；f(10) 这种传参也不再自动转换。标准库的 istream 用 operator bool() const 让 while(cin>>x) 能判断状态，又用 explicit 避免它被当成整数参与运算。',
        ],
      },
      {
        title: '友元：访问私有成员的另一条路',
        paragraphs: [
          '成员函数在类作用域内、能访问私有成员、必须通过对象调用；static 成员函数属于类、不需要对象；友元函数能访问类的所有成员，但它不是成员函数，也没有 this。用友元的唯一理由是效率：matrix 乘 vector 若只走公有接口 elem()，每次乘法要做几十次边界检查，直接访问私有数组则没有这些开销。',
          '友元声明可以放在 private 或 public 区，不影响语义；一个类的成员函数可以是另一个类的友元，也可以写 friend class 把整个类设为友元（慎用）。关键陷阱：类里的 friend 声明不算函数声明，若没有在类外提前声明，matrix (*p)(matrix)=invert 会找不到 invert；正确做法是在类定义之前先声明类和函数。',
        ],
      },
      {
        title: '赋值、初始化与 move 语义',
        key: true,
        paragraphs: [
          '初始化与赋值是两件事：定义时给值调拷贝构造 T(const T&)，已有对象被覆盖调赋值 T& operator=(const T&)。初始化发生在四个场景：定义对象、函数值参数传递、函数返回值、catch 捕获异常。赋值运算符要判自赋值、释放旧资源、返回 *this 才能连续赋值。',
          '临时对象带来的深拷贝很贵：a+b 产生临时矩阵，再复制给 c，复制完临时对象就销毁。移动构造 matrix(matrix&&) 直接接管指针并把源指针置空，移动赋值用 swap 交换资源；std::move 只是把左值转成右值引用，本身不搬任何东西，vector 扩容时靠它避免整块复制。',
        ],
        example:
          'MyString a; a=MyString("Hello") 走移动赋值并打印 Move Assignment；vector<MyString> vec; vec.push_back(MyString("World")) 走移动构造；MyString b=a 走拷贝构造，c=b 走拷贝赋值。移动之后源对象的 _data 必须置空，否则源对象析构时释放的正是新对象要用的那块内存。',
        tip:
          '若没写移动操作，临时对象仍能靠拷贝构造工作，只是慢；一旦写了移动构造，就要把源对象置为可析构状态（指针置空）。移动构造与移动赋值最好标 noexcept，否则 vector 扩容时不敢用移动，会退回拷贝。',
      },
      {
        title: '下标、函数调用与自增自减',
        paragraphs: [
          'operator[] 必须是成员函数，参数可以是任意类型而不只是 int，返回引用才能出现在赋值左边：Assoc::operator[](const string&) 返回 int&，所以 vec[buf]++ 能直接给计数加一；若返回 int，vec[buf]++ 是对纯右值做内建 ++，C++ 直接编译失败（lvalue required as increment operand），不会“只加副本”。',
          'operator() 也必须成员，它让对象像函数一样被调用：CompareCriteria 重载 operator() 后，sort(v.begin(),v.end(),CompareCriteria()) 就把这个对象当比较器。++ 与 -- 用参数区分前后缀：前置不带参数、返回引用；后置多一个 int 形参（无实际值）、返回旧值副本，通常用前置实现。',
        ],
        example:
          '统计单词出现次数：while(cin>>buf) vec[buf]++; 首次出现的单词由 operator[] 里 push_back 建立并返回 val 的引用，之后再自增；print_all 按插入顺序输出 name 与 val。若 operator[] 返回 int，vec[buf]++ 不能通过编译，而不是输出全 0。',
      },
    ],
  },
  'prog-ch9-inheritance': {
    id: 'prog-ch9-inheritance',
    intro:
      '继承表达“是一种”的关系，让派生类复用基类并扩展它；虚函数再把“调用哪个版本”从编译期推迟到运行期，这就是多态。这一讲沿着 Employee/Manager 的例子讲继承定义、构造析构顺序、切片、虚函数表、抽象类与 I/O 流；先修第 7 章的成员对象与拷贝控制。',
    sections: [
      {
        title: 'IS-A 与 HAS-A：为什么需要继承',
        paragraphs: [
          '类与类之间 C++ 直接支持两种关系：IS-A 用继承表示（a manager is an employee），HAS-A 用成员对象表示（a person has a name）。若 Manager 只是把 Employee 当成员放进去，编译器并不知道 manager 也是 employee，Manager* 不能当 Employee* 用，也没法把 Manager 放进 Employee 指针表里统一处理。',
          '继承的写法是 class Manager : public Employee { ... };，Employee 叫基类或父类，Manager 叫派生类或子类。派生类对象在内存里先放基类那部分，再放自己新增的成员，所以“派生类对象是一种基类对象”在布局上成立，这也是派生类指针能隐式转成基类指针的根本原因。',
        ],
      },
      {
        title: '继承下的构造、析构与成员访问',
        paragraphs: [
          '派生类构造时先调基类构造函数，基类构造所需参数写在派生类构造函数的初始化列表里：Manager(const string& s,const Date& d,short no,short l):Employee(s,d,no),level(l){}。基类构造函数不会被继承，派生类必须自己写构造函数把参数传上去；析构顺序与构造完全相反，先派生类、再成员对象、最后基类部分。',
          '派生类成员函数能访问基类的 public 成员，不能访问 private 成员；若派生类定义了同名函数 print，它会隐藏基类版本，要调用基类版本必须写 Employee::print()。拷贝构造函数和赋值运算符也不会被继承，含指针成员的派生类要自己定义复制语义。',
        ],
      },
      {
        title: '切片与基类指针、引用',
        key: true,
        paragraphs: [
          '把派生类对象赋给基类对象会发生切片：Employee e{m} 只复制基类那部分，Manager 的 group 和 level 被切掉，之后 e.print() 调的一定是 Employee 版本。函数按值接收基类对象同样会切片，所以需要多态的函数一律用基类指针或基类引用。',
          '派生类指针可以隐式转成基类指针（coercion），反过来不行：Employee* pe=&mm 合法，Manager* pm=&ee 编译错误。确实需要从基类指针取回派生类指针时用 static_cast<Manager*>(pe)，但前提是 pe 真的指向 Manager 对象，否则行为未定义。',
        ],
        tip:
          '切片最危险的地方是它不报错：函数参数写成 Employee（值），传进去的 Manager 静默丢掉三分之一数据，运行时只表现为“派生类字段没生效”。检查多态失效时，先看参数和返回值是不是被写成了基类值。',
      },
      {
        title: '虚函数与动态绑定',
        key: true,
        paragraphs: [
          '虚函数让基类声明接口、派生类给出实现：基类写 virtual void print() const;，派生类重新定义同名、同参数、同返回类型的函数即覆盖。通过基类指针或引用调用时，运行时按对象的实际类型选函数，这叫动态绑定；普通函数调用在编译期就定死了，叫静态绑定。',
          '覆盖的条件很严：参数类型必须相同，返回类型也必须相同，唯一例外是基类返回 Base* 或 Base&、派生类返回 Derived* 或 Derived&（协变）。参数不同就只是隐藏而不是覆盖：基类 virtual void g(double)、派生类 void g(int) 不会覆盖 g(double)，通过基类指针调用仍走基类版本。',
          '实现上，含虚函数的类有一张虚函数表，每个对象里有一个指向该表的指针 vptr；调用虚函数时先取 vptr 再查表，因此有间接开销，但换来了运行时分派。重载（同名不同参数）是静态绑定，覆盖（同名同签名）才是动态绑定，这是两个必须分开的概念。',
        ],
        example:
          'void f(const Manager& m, const Employee& ee){ Employee e{m}; e.print(); const Employee* pe=&m; pe->print(); pe=&ee; pe->print(); const Employee& re=m; re.print(); } 输出依次是 Employee、Manager、Employee、Manager：对象 e 被切片，指针与引用没有。',
        tip:
          '为什么难：判断调用哪个版本要同时看“函数是否 virtual”和“调用点是对象还是指针/引用”。考试常给 B0 里非虚的 f(int) 与虚的 g(double)，派生类写 f(int) const 与 g(int)，问哪几个是覆盖——答案是一个都没有，前者基类非虚、后者参数不同。',
      },
      {
        title: '多态、抽象类与虚析构',
        paragraphs: [
          '纯虚函数用 =0 声明，如 virtual void draw()=0;，含纯虚函数的类是抽象类，不能创建对象，只能作为基类。抽象类用来定义接口：Shape 无法给出 rotate、draw 的通用实现，就只规定签名；派生类必须实现全部纯虚函数才能实例化，否则它仍是抽象类，只能继续当接口。',
          '抽象类通常没有构造函数但有虚析构函数。虚析构不是可选项：Base* p=new Derived; delete p; 若 ~Base 不是 virtual，C++ 标准规定这是未定义行为，不能承诺“只调用 ~Base”这一固定结果；写成 virtual ~Base() 才会先调派生类析构再调基类析构。多态类只要可能被基类指针删除，析构就必须虚。',
        ],
        example:
          'Base* p=new Derived; delete p; 若 ~Base 非虚，标准层面是未定义行为，不能拿某次运行结果当正确答案；把基类析构写成 virtual ~Base()，delete p 先调 ~Derived 再调 ~Base，两块资源都正确释放。Shape 这类接口类正是靠这一条保证派生对象能安全销毁。',
      },
      {
        title: '输入输出流：继承体系的现成例子',
        paragraphs: [
          '输入输出流本身就是继承体系：cin 是 istream 对象，cout 是 ostream 对象，operator>> 与 operator<< 分别是它们的成员函数，所以 cin 能读、cout 能写。文件流在 fstream 里：ifstream 读文件、ofstream 写文件、fstream 读写，用法与 cin/cout 一致，打开失败要用 if(!fin) 检查。',
          '>> 会跳过空白符，想连空格一起读要用 get(c)；putback(c) 把字符放回缓冲区。按 eof 循环时要注意“读取失败后 eof 才置位”的顺序。stringstream 在内存里做同样的格式化：istringstream 按空白切词，ostringstream 用 str() 取拼好的结果。',
        ],
      },
    ],
  },
  'prog-ch10-templates': {
    id: 'prog-ch10-templates',
    intro:
      '模板把类型本身作为参数，让一份代码适配多种元素类型，是 STL 与泛型编程的地基。这一讲从 IntQueue/StringQueue 的重复代码出发，讲类模板定义、实例化时机、非类型参数、函数模板推导、重载与特化，最后落到“模板定义为什么必须放头文件”；先修第 7 章的类与第 8 章的运算符重载。',
    sections: [
      {
        title: '为什么需要模板：从两套队列到一套',
        paragraphs: [
          '若要一个整数队列和一个字符串队列，最直接的做法是写 IntQueue 与 StringQueue 两个类，成员函数几乎逐行相同，只是 int 换成 string。日后要加 double 队列、日期队列，就得继续复制，改一个 bug 要改十几处，这是典型的代码复制。',
          '模板把元素类型抽成参数：template<typename C> class Queue { C *p; ... void enqueue(const C&); C dequeue(); };。使用时写 Queue<int> 或 Queue<string>，编译器用具体类型替换 C 生成对应的类。队列的逻辑只写一遍，泛型程序设计就是用类型作参数来复用逻辑。',
        ],
      },
      {
        title: '类模板的定义与实例化',
        paragraphs: [
          '类模板的成员定义与普通类一样，只是成员函数和成员类（如嵌套的 bad_op）也自动成为模板。类模板不是类，Queue 本身不能定义对象，必须写 Queue<int> q; 给出类型实参才得到真正的类；Queue<int> 与 Queue<string> 是两个互不相关的类型，不能互相赋值。',
          '实例化是用模板定义和实际类型参数生成类定义的过程，生成的结果叫实例化版本。实例化的时机是第一次使用某个实例化版本的某个操作，并且只生成真正用到的成员：String<char> 只用了构造、析构和赋值，其他成员函数不会被生成，这是模板能控制代码膨胀的原因。',
        ],
        example:
          'String<char> cs; 与 String<unsigned char> us; 两个对象分别触发两个实例化版本；之后 cs = "xxxxxx" 又为 String<char> 生成赋值运算符。若某个成员函数从头到尾没被调用，它就不会出现在生成的目标代码里，写错了也可能编译不报错。',
      },
      {
        title: '类型参数与非类型参数',
        paragraphs: [
          '模板参数分两类：类型参数写在 typename 或 class 后面，代表一个类型；非类型参数（模板参数）代表一个常量，如 template<typename T,int i> class Buffer { T v[i]; ... };。使用时写 Buffer<char,127> 或 Buffer<Record,8>，i 的值直接决定数组长度。',
          '非类型参数必须是编译期常量：字面量、constexpr 常量、枚举值都行，函数参数不行，字符串常量也不能作模板参数。void f(int i){ Buffer<int,i> bx; } 是错的，因为 i 要到运行时才有值；要把长度变成运行时值，就得把长度做成构造函数参数，而不是模板参数。',
        ],
      },
      {
        title: '函数模板与类型推导',
        key: true,
        paragraphs: [
          '函数模板用实参推导类型参数：template<typename T> void Swap(T& x,T& y) 调用 Swap(a,b) 时由 a、b 的类型推出 T。推导只看函数参数，不看你想要什么返回值，所以 template<typename T> T* create(); 调用 create() 无法推导，必须写 create<int>()；能从参数推出的才允许省略。',
          '函数模板也可以有默认模板参数：template<typename T,typename Compare=std::less<T>> void Sort(vector<T>& v) 默认用小于比较，写 Sort(vi) 即可；想要降序就显式写 Sort<int,std::greater<int>>(vi)，想按自定义规则就传入自己的比较类型 No_case。默认参数让常用写法保持简短。',
        ],
        example:
          'vector<int> vi; vector<string> vs; Sort(vi) 推导 T=int、Compare=less<int>；Sort(vs) 推导 T=string；Sort<string,No_case>(vs) 显式换比较器。若写 Sort<int>(vs) 则类型对不上，编译报“无法将 vector<string> 绑定到 vector<int>&”。',
        tip:
          '为什么难：模板实参推导只看函数参数，返回值不参与推导；实参类型不一致（int 与 double）会推导失败，此时要么统一实参类型，要么显式写 Sort<double>(...)。默认模板参数写错位置也会报一长串“没有匹配的函数”。',
      },
      {
        title: '函数模板的重载与特化',
        paragraphs: [
          '函数模板可以和非模板函数、其他模板一起重载，编译器按“精确匹配优先、非模板优先、更特化优先”挑：sqrt(2) 选 sqrt<int>(int)，sqrt(2.0) 选普通 double sqrt(double)，sqrt(z)（z 是 complex<double>）选 complex 版本。写清楚实参类型，重载结果才可预期。',
          '当通用实现不适用时用特化：template<typename T> bool less(T a,T b){return a<b;} 对 const char* 比较的是指针地址而不是字典序，于是写 template<> bool less(const char* a,const char* b){return strcmp(a,b)<0;} 给出专用版本。特化必须以 template<> 开头，签名要和主模板一致。',
        ],
      },
      {
        title: '模板的代码组织与常见错误',
        key: true,
        paragraphs: [
          '普通函数可以“声明放头文件、定义放 cpp”，模板不行：编译器在实例化时必须看到完整定义，否则只能生成一个“调用外部符号”的指令，链接时找不到对应实现，报 undefined reference。所以模板的定义通常整个放在头文件里，或者放 .tpp 再由头文件 include。',
          '工程上也可以把模板实现放在 .cpp，但在头文件末尾显式 include 那个 .cpp，效果等于把定义暴露给使用者；真正分离编译需要显式实例化。模板报错信息通常很长，读法是先找第一行“无法推导模板参数”或“没有匹配的函数”，再往下看实例化栈，不要被后面的几十行吓住。',
        ],
        example:
          '把 template<typename T> T max(T,T) 的定义只放在 max.cpp、在 main.cpp 里调用 max(3,5)：编译 main.cpp 时看不到函数体，只能留下未定义符号，链接阶段报 undefined reference to int max<int>(int,int)。把定义移进头文件，或显式写 template int max<int>(int,int); 实例化，都能解决。',
        tip:
          '为什么难：模板的编译错误发生在实例化那一刻，位置常常指在标准库头文件里而不是你的代码行。定位方法是看错误链最上面第一条涉及你自己类型的消息；若报“无法推导”，检查实参类型是否一致、是否漏写显式模板实参。',
      },
    ],
  },
};
