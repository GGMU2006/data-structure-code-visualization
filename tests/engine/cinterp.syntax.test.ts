import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

interface Case {
  name: string;
  source: string;
  expect: string;
  stdin?: string;
}

function run(source: string, stdin = '') {
  return runC({ files: [{ id: 'main.c', path: 'main.c', source }], stdin });
}

function output(source: string, stdin = ''): string {
  return run(source, stdin)
    .steps.map((step) => step.out ?? '')
    .join('');
}

const cases: Case[] = [
  {
    name: '算术优先级',
    source: 'int main() { printf("%d\\n", 2 + 3 * 4); return 0; }',
    expect: '14\n',
  },
  {
    name: '括号改变优先级',
    source: 'int main() { printf("%d\\n", (2 + 3) * 4); return 0; }',
    expect: '20\n',
  },
  {
    name: '一元负号与乘法',
    source: 'int main() { printf("%d\\n", -2 * 3 + 10); return 0; }',
    expect: '4\n',
  },
  {
    name: '整数除法向零截断',
    source: 'int main() { printf("%d %d\\n", 7 / 2, -7 / 2); return 0; }',
    expect: '3 -3\n',
  },
  {
    name: '取模符号',
    source: 'int main() { printf("%d %d\\n", 7 % 3, -7 % 3); return 0; }',
    expect: '1 -1\n',
  },
  {
    name: '位运算',
    source: 'int main() { printf("%d %d %d %d %d %d\\n", 5 & 3, 5 | 2, 5 ^ 1, ~0, 1 << 4, 32 >> 2); return 0; }',
    expect: '1 7 4 -1 16 8\n',
  },
  {
    name: '比较与逻辑运算',
    source: 'int main() { printf("%d %d %d %d\\n", 1 < 2, 3 == 3, 1 && 0, 0 || 1); return 0; }',
    expect: '1 1 0 1\n',
  },
  {
    name: '逻辑短路',
    source: 'int main() { int x = 0; int y = (0 && (x = 1)); printf("%d %d\\n", x, y); return 0; }',
    expect: '0 0\n',
  },
  {
    name: '三目运算符',
    source: 'int main() { int a = 3, b = 5; printf("%d\\n", a > b ? a : b); return 0; }',
    expect: '5\n',
  },
  {
    name: '逗号表达式',
    source: 'int main() { int x = (1, 2, 3); printf("%d\\n", x); return 0; }',
    expect: '3\n',
  },
  {
    name: '复合赋值',
    source: 'int main() { int x = 10; x += 5; x -= 3; x *= 2; x /= 4; x %= 4; printf("%d\\n", x); return 0; }',
    expect: '2\n',
  },
  {
    name: '前置与后置自增',
    source: 'int main() { int i = 1; printf("%d %d %d %d\\n", i++, i, ++i, i--); return 0; }',
    expect: '1 2 3 3\n',
  },
  {
    name: 'sizeof 基本类型',
    source: 'int main() { printf("%d %d %d %d %d\\n", (int)sizeof(char), (int)sizeof(int), (int)sizeof(long long), (int)sizeof(int *), (int)sizeof(int[3])); return 0; }',
    expect: '1 4 8 8 12\n',
  },
  {
    name: 'sizeof 数组变量',
    source: 'int main() { int a[5]; printf("%d\\n", (int)sizeof(a)); return 0; }',
    expect: '20\n',
  },
  {
    name: 'int 溢出回绕',
    source: 'int main() { int x = 2147483647; x = x + 1; printf("%d\\n", x); return 0; }',
    expect: '-2147483648\n',
  },
  {
    name: 'unsigned 回绕',
    source: 'int main() { unsigned int u = 4294967295u; u = u + 1; printf("%u\\n", u); return 0; }',
    expect: '0\n',
  },
  {
    name: 'char 有符号回绕',
    source: 'int main() { char c = 127; c = c + 1; printf("%d\\n", c); return 0; }',
    expect: '-128\n',
  },
  {
    name: 'long long 大数',
    source: 'int main() { long long x = 1; x = x << 40; printf("%lld\\n", x); return 0; }',
    expect: '1099511627776\n',
  },
  {
    name: '浮点运算与格式',
    source: 'int main() { double a = 3.75; printf("%.2f %f\\n", a, 1.5 + 2); return 0; }',
    expect: '3.75 3.500000\n',
  },
  {
    name: '整数与浮点转换',
    source: 'int main() { printf("%.2f %d\\n", (double)1 / 2, (int)3.9); return 0; }',
    expect: '0.50 3\n',
  },
  {
    name: '强制转换截断',
    source: 'int main() { printf("%d %d\\n", (int)257.9, (char)300); return 0; }',
    expect: '257 44\n',
  },
  {
    name: 'bool 类型',
    source: 'int main() { bool ok = 5 > 3; printf("%d %d\\n", (int)ok, (int)(bool)0); return 0; }',
    expect: '1 0\n',
  },
  {
    name: '字符字面量转义',
    source: "int main() { printf(\"%d %d %d\\n\", 'A', '\\n', '\\x42'); return 0; }",
    expect: '65 10 66\n',
  },
  {
    name: '字符变量与格式化',
    source: "int main() { char c = 'a'; printf(\"%c %d\\n\", c, c); return 0; }",
    expect: 'a 97\n',
  },
  {
    name: '字符串字面量与 strlen',
    source: 'int main() { printf("%s %d\\n", "hello", (int)strlen("hello")); return 0; }',
    expect: 'hello 5\n',
  },
  {
    name: '字符数组字符串初始化',
    source: 'int main() { char s[] = "abc"; printf("%s %d\\n", s, (int)sizeof(s)); return 0; }',
    expect: 'abc 4\n',
  },
  {
    name: '字符串比较与复制',
    source: 'int main() { char a[10]; char b[10]; strcpy(a, "abc"); strcpy(b, "abd"); printf("%d %d\\n", strcmp(a, b), strcmp(a, a)); return 0; }',
    expect: '-1 0\n',
  },
  {
    name: 'strncpy 与手动终止',
    source: 'int main() { char a[10]; strncpy(a, "abcdef", 3); a[3] = 0; printf("%s\\n", a); return 0; }',
    expect: 'abc\n',
  },
  {
    name: 'memset 字符数组',
    source: 'int main() { char a[6]; memset(a, 65, 5); a[5] = 0; printf("%s\\n", a); return 0; }',
    expect: 'AAAAA\n',
  },
  {
    name: '一维数组求和',
    source: 'int main() { int a[4] = {1, 2, 3, 4}; int s = 0; for (int i = 0; i < 4; i++) s += a[i]; printf("%d\\n", s); return 0; }',
    expect: '10\n',
  },
  {
    name: '二维数组访问',
    source: 'int main() { int a[2][3] = {{1,2,3},{4,5,6}}; printf("%d %d %d\\n", a[0][2], a[1][0], a[1][2]); return 0; }',
    expect: '3 4 6\n',
  },
  {
    name: '三维数组访问',
    source: 'int main() { int a[2][2][2] = {{{1,2},{3,4}},{{5,6},{7,8}}}; printf("%d %d %d\\n", a[0][1][0], a[1][0][1], a[1][1][1]); return 0; }',
    expect: '3 6 8\n',
  },
  {
    name: '数组部分初始化补零',
    source: 'int main() { int a[5] = {1, 2}; printf("%d %d %d\\n", a[0], a[2], a[4]); return 0; }',
    expect: '1 0 0\n',
  },
  {
    name: '数组参数求和',
    source: 'int sum(int a[], int n) { int s = 0; for (int i = 0; i < n; i++) s += a[i]; return s; } int main() { int a[5] = {1,2,3,4,5}; printf("%d\\n", sum(a, 5)); return 0; }',
    expect: '15\n',
  },
  {
    name: '二维数组参数',
    source: 'int get(int a[][3], int i, int j) { return a[i][j]; } int main() { int a[2][3] = {{1,2,3},{4,5,6}}; printf("%d\\n", get(a, 1, 2)); return 0; }',
    expect: '6\n',
  },
  {
    name: '指针数组',
    source: 'int main() { int x = 3, y = 7; int *p[2]; p[0] = &x; p[1] = &y; printf("%d %d\\n", *p[0], *p[1]); return 0; }',
    expect: '3 7\n',
  },
  {
    name: '结构体字段访问',
    source: 'struct Point { int x; int y; }; int main() { struct Point p; p.x = 3; p.y = 4; printf("%d %d\\n", p.x, p.y); return 0; }',
    expect: '3 4\n',
  },
  {
    name: 'typedef 结构体与按值传递',
    source: 'typedef struct Point { int x; int y; } Point; Point make(int x, int y) { Point p; p.x = x; p.y = y; return p; } int main() { Point a = make(1, 2); Point b = a; b.x = 9; printf("%d %d %d %d\\n", a.x, a.y, b.x, b.y); return 0; }',
    expect: '1 2 9 2\n',
  },
  {
    name: '嵌套结构体',
    source: 'struct Inner { int v; }; struct Outer { struct Inner in; int w; }; int main() { struct Outer o; o.in.v = 5; o.w = 6; printf("%d %d\\n", o.in.v, o.w); return 0; }',
    expect: '5 6\n',
  },
  {
    name: '结构体指针与箭头',
    source: 'struct Node { int val; struct Node *next; }; int main() { struct Node a; struct Node b; a.val = 1; b.val = 2; a.next = &b; b.next = 0; printf("%d %d\\n", a.next->val, a.next->next == 0); return 0; }',
    expect: '2 1\n',
  },
  {
    name: '结构体数组',
    source: 'struct P { int x; int y; }; int main() { struct P a[2] = {{1,2},{3,4}}; a[1].x = 9; printf("%d %d %d\\n", a[0].y, a[1].x, a[1].y); return 0; }',
    expect: '2 9 4\n',
  },
  {
    name: '枚举常量与变量',
    source: 'enum Color { RED, GREEN = 5, BLUE }; int main() { enum Color c = BLUE; printf("%d %d %d %d\\n", RED, GREEN, BLUE, (int)c); return 0; }',
    expect: '0 5 6 6\n',
  },
  {
    name: 'typedef 枚举',
    source: 'typedef enum { LOW = 1, HIGH = 10 } Level; int main() { Level l = HIGH; printf("%d\\n", (int)l); return 0; }',
    expect: '10\n',
  },
  {
    name: '取地址与解引用',
    source: 'int main() { int x = 42; int *p = &x; *p = 7; printf("%d %d\\n", x, *p); return 0; }',
    expect: '7 7\n',
  },
  {
    name: '指针算术与差值',
    source: 'int main() { int a[5] = {10,20,30,40,50}; int *p = a; int *q = a + 3; printf("%d %d %d\\n", *p, *q, (int)(q - p)); return 0; }',
    expect: '10 40 3\n',
  },
  {
    name: '指针交换变量',
    source: 'void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; } int main() { int x = 1, y = 2; swap(&x, &y); printf("%d %d\\n", x, y); return 0; }',
    expect: '2 1\n',
  },
  {
    name: '二级指针',
    source: 'int main() { int x = 5; int *p = &x; int **pp = &p; **pp = 8; printf("%d\\n", x); return 0; }',
    expect: '8\n',
  },
  {
    name: '指针与 null 比较',
    source: 'int main() { int *p = 0; int x = 1; int *q = &x; printf("%d %d %d\\n", p == 0, q != 0, p != q); return 0; }',
    expect: '1 1 1\n',
  },
  {
    name: '指向结构体字段的指针',
    source: 'struct P { int a; int b; }; int main() { struct P p; p.a = 1; p.b = 2; int *q = &p.b; *q = 7; printf("%d %d\\n", p.a, p.b); return 0; }',
    expect: '1 7\n',
  },
  {
    name: '递归阶乘',
    source: 'int fact(int n) { if (n <= 1) return 1; return n * fact(n - 1); } int main() { printf("%d\\n", fact(6)); return 0; }',
    expect: '720\n',
  },
  {
    name: '递归斐波那契',
    source: 'int fib(int n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); } int main() { printf("%d\\n", fib(10)); return 0; }',
    expect: '55\n',
  },
  {
    name: '函数原型后定义',
    source: 'int add(int a, int b); int main() { printf("%d\\n", add(2, 3)); return 0; } int add(int a, int b) { return a + b; }',
    expect: '5\n',
  },
  {
    name: '全局变量与函数',
    source: 'int counter = 0; void inc() { counter++; } int main() { inc(); inc(); printf("%d\\n", counter); return 0; }',
    expect: '2\n',
  },
  {
    name: 'static 局部变量计数',
    source: 'int next() { static int n = 0; n++; return n; } int main() { printf("%d %d %d\\n", next(), next(), next()); return 0; }',
    expect: '1 2 3\n',
  },
  {
    name: 'switch 贯穿',
    source: 'int main() { int x = 2, r = 0; switch (x) { case 1: r = 10; break; case 2: r = 20; case 3: r = r + 3; break; default: r = 99; } printf("%d\\n", r); return 0; }',
    expect: '23\n',
  },
  {
    name: 'switch default',
    source: 'int main() { int x = 7, r = 0; switch (x) { case 1: r = 1; break; default: r = 9; } printf("%d\\n", r); return 0; }',
    expect: '9\n',
  },
  {
    name: 'while 与 break',
    source: 'int main() { int i = 0; while (1) { if (i == 3) break; i++; } printf("%d\\n", i); return 0; }',
    expect: '3\n',
  },
  {
    name: 'do while',
    source: 'int main() { int i = 0, s = 0; do { s += i; i++; } while (i < 4); printf("%d\\n", s); return 0; }',
    expect: '6\n',
  },
  {
    name: 'for 中 continue',
    source: 'int main() { int s = 0; for (int i = 0; i < 10; i++) { if (i % 2 == 0) continue; s += i; } printf("%d\\n", s); return 0; }',
    expect: '25\n',
  },
  {
    name: '嵌套循环与 break',
    source: 'int main() { int c = 0; for (int i = 0; i < 3; i++) { for (int j = 0; j < 3; j++) { if (j == 2) break; c++; } } printf("%d\\n", c); return 0; }',
    expect: '6\n',
  },
  {
    name: '多个 return 分支',
    source: 'int sign(int x) { if (x > 0) return 1; if (x < 0) return -1; return 0; } int main() { printf("%d %d %d\\n", sign(5), sign(-5), sign(0)); return 0; }',
    expect: '1 -1 0\n',
  },
  {
    name: 'malloc 整型数组',
    source: 'int main() { int n = 4; int *a = (int *)malloc(n * sizeof(int)); for (int i = 0; i < n; i++) a[i] = i * i; printf("%d %d %d\\n", a[0], a[2], a[3]); free(a); return 0; }',
    expect: '0 4 9\n',
  },
  {
    name: 'calloc 清零',
    source: 'int main() { int *a = (int *)calloc(3, sizeof(int)); printf("%d %d %d\\n", a[0], a[1], a[2]); free(a); return 0; }',
    expect: '0 0 0\n',
  },
  {
    name: 'realloc 扩容',
    source: 'int main() { int *a = (int *)malloc(2 * sizeof(int)); a[0] = 1; a[1] = 2; a = (int *)realloc(a, 4 * sizeof(int)); a[2] = 3; a[3] = 4; printf("%d %d %d %d\\n", a[0], a[1], a[2], a[3]); free(a); return 0; }',
    expect: '1 2 3 4\n',
  },
  {
    name: 'malloc 结构体结点',
    source: 'struct Node { int val; struct Node *next; }; int main() { struct Node *p = (struct Node *)malloc(sizeof(struct Node)); p->val = 5; p->next = 0; printf("%d\\n", p->val); free(p); return 0; }',
    expect: '5\n',
  },
  {
    name: 'new/delete 标量',
    source: 'int main() { int *p = new int(3); *p = *p + 4; printf("%d\\n", *p); delete p; return 0; }',
    expect: '7\n',
  },
  {
    name: 'new/delete 结构体',
    source: 'struct Node { int val; Node *next; }; int main() { Node *p = new Node; p->val = 6; p->next = nullptr; printf("%d %d\\n", p->val, p->next == nullptr); delete p; return 0; }',
    expect: '6 1\n',
  },
  {
    name: 'printf 宽度与对齐',
    source: 'int main() { printf("[%5d][%-5d][%05d]\\n", 42, 42, 42); return 0; }',
    expect: '[   42][42   ][00042]\n',
  },
  {
    name: 'printf 进制格式',
    source: 'int main() { printf("%x %X %u %c\\n", 255, 255, 4294967295u, 65); return 0; }',
    expect: 'ff FF 4294967295 A\n',
  },
  {
    name: 'unsigned 右移为逻辑移位',
    source: 'int main() { unsigned int u = 0x80000000u; printf("%u %u\\n", u >> 1, u >> 31); return 0; }',
    expect: '1073741824 1\n',
  },
  {
    name: '二维字符数组用字符串初始化',
    source: 'int main() { char m[2][3] = {"ab", "cd"}; printf("%s %s\\n", m[0], m[1]); return 0; }',
    expect: 'ab cd\n',
  },
  {
    name: '指针数组保存字符串字面量',
    source: 'int main() { char *names[3] = {"a", "bb", "ccc"}; printf("%s%s%s\\n", names[0], names[1], names[2]); return 0; }',
    expect: 'abbccc\n',
  },
  {
    name: 'malloc 结构体数组',
    source: 'struct P { int x; int y; }; int main() { struct P *a = (struct P *)malloc(3 * sizeof(struct P)); for (int i = 0; i < 3; i++) { a[i].x = i; a[i].y = i * 2; } printf("%d %d %d\\n", a[1].x, a[2].y, a[0].x); free(a); return 0; }',
    expect: '1 4 0\n',
  },
  {
    name: 'new 数组与 delete[]',
    source: 'int main() { int *a = new int[3]; a[0] = 1; a[1] = 2; a[2] = 3; printf("%d\\n", a[0] + a[2]); delete[] a; return 0; }',
    expect: '4\n',
  },
  {
    name: 'UTF-8 字符串字面量输出',
    source: 'int main() { printf("%s\\n", "中文测试"); return 0; }',
    expect: '中文测试\n',
  },
  {
    name: 'UTF-8 字符串数组按字节存储',
    source: 'int main() { char s[] = "中文测试"; printf("%s %d %d\\n", s, (int)strlen(s), (int)sizeof(s)); return 0; }',
    expect: '中文测试 12 13\n',
  },
  {
    name: 'UTF-8 字符串复制',
    source: 'int main() { char a[20]; strcpy(a, "中文"); printf("%s %d\\n", a, (int)strlen(a)); return 0; }',
    expect: '中文 6\n',
  },
  {
    name: 'UTF-8 转义字节解码',
    source: 'int main() { printf("%s\\n", "\\xE4\\xB8\\xAD"); return 0; }',
    expect: '中\n',
  },
  {
    name: 'UTF-8 emoji 四字节',
    source: 'int main() { printf("%s %d\\n", "😀", (int)sizeof("😀")); return 0; }',
    expect: '😀 5\n',
  },
  {
    name: 'printf 返回 UTF-8 字节数',
    source: 'int main() { int n = printf("中文"); printf(" %d\\n", n); return 0; }',
    expect: '中文 6\n',
  },
  {
    name: 'printf %c 单字节字符',
    source: "int main() { printf(\"[%c]\\n\", 'A'); return 0; }",
    expect: '[A]\n',
  },
  {
    name: 'UTF-8 scanf 输入',
    source: 'int main() { char s[20]; scanf("%s", s); printf("%s %d\\n", s, (int)strlen(s)); return 0; }',
    expect: '中文 6\n',
    stdin: '中文',
  },
  {
    name: '全局结构体初始化',
    source: 'struct P { int x; int y; }; struct P p = {1, 2}; int main() { printf("%d %d\\n", p.x, p.y); return 0; }',
    expect: '1 2\n',
  },
  {
    name: '全局指针初始化',
    source: 'int g = 4; int *gp = &g; int main() { printf("%d\\n", *gp); return 0; }',
    expect: '4\n',
  },
  {
    name: 'typedef 数组与指针',
    source: 'typedef int Arr[3]; typedef struct Node { int v; } Node, *NodePtr; int main() { Arr a = {1, 2, 3}; Node n; n.v = 9; NodePtr p = &n; printf("%d %d\\n", a[1] + a[2], p->v); return 0; }',
    expect: '5 9\n',
  },
  {
    name: '结构体字符数组成员',
    source: 'struct S { char name[8]; int v; }; int main() { struct S s; strcpy(s.name, "hi"); s.v = 3; printf("%s %d\\n", s.name, s.v); return 0; }',
    expect: 'hi 3\n',
  },
  {
    name: '结构体 sizeof 对齐',
    source: 'struct S { char c; int x; }; int main() { printf("%d %d\\n", (int)sizeof(struct S), (int)sizeof(struct S *)); return 0; }',
    expect: '8 8\n',
  },
  {
    name: 'unsigned char 与 short',
    source: 'int main() { unsigned char c = 250; short s = 300; c = c + 10; s = s * 2; printf("%d %d\\n", c, s); return 0; }',
    expect: '4 600\n',
  },
  {
    name: 'unsigned long long 位移与格式',
    source: 'int main() { unsigned long long y = 1ULL << 63; printf("%llu\\n", y); return 0; }',
    expect: '9223372036854775808\n',
  },
  {
    name: '局部结构体声明无变量',
    source: 'int main() { struct Local { int v; }; struct Local x; x.v = 2; printf("%d\\n", x.v); return 0; }',
    expect: '2\n',
  },
  {
    name: 'while 中 continue',
    source: 'int main() { int i = 0, s = 0; while (i < 10) { i++; if (i % 2 == 0) continue; s += i; } printf("%d\\n", s); return 0; }',
    expect: '25\n',
  },
  {
    name: 'do-while 中 continue',
    source: 'int main() { int i = 0, s = 0; do { i++; if (i % 2) continue; s += i; } while (i < 5); printf("%d\\n", s); return 0; }',
    expect: '6\n',
  },
  {
    name: 'switch 字符分支',
    source: "char c = 'b'; int main() { switch (c) { case 'a': printf(\"A\"); break; case 'b': printf(\"B\"); break; default: printf(\"?\"); } printf(\"\\n\"); return 0; }",
    expect: 'B\n',
  },
  {
    name: '枚举值作为数组长度',
    source: 'enum { N = 3 }; int main() { int a[N] = {1,2,3}; printf("%d %d\\n", (int)sizeof(a), a[2]); return 0; }',
    expect: '12 3\n',
  },
  {
    name: 'for 初始化变量作用域结束',
    source: 'int main() { int s = 0; for (int i = 0; i < 4; i++) s += i; int i = 10; printf("%d %d\\n", s, i); return 0; }',
    expect: '6 10\n',
  },
  {
    name: '取地址对象的生命周期跟随变量作用域',
    source: 'int main() { int x = 5; int *p; { p = &x; } printf("%d\\n", *p); return 0; }',
    expect: '5\n',
  },
  {
    name: '二级指针动态二维数组',
    source: 'int main() { int **a = (int **)malloc(2 * sizeof(int *)); for (int i = 0; i < 2; i++) { a[i] = (int *)malloc(3 * sizeof(int)); for (int j = 0; j < 3; j++) a[i][j] = i * 3 + j; } printf("%d %d %d\\n", a[0][2], a[1][0], a[1][2]); free(a[0]); free(a[1]); free(a); return 0; }',
    expect: '2 3 5\n',
  },
  {
    name: '结构体中的数组成员',
    source: 'struct S { int a[3]; int n; }; int main() { struct S s; s.a[1] = 5; s.n = 2; printf("%d %d %d\\n", s.a[1], s.n, (int)sizeof(s.a)); return 0; }',
    expect: '5 2 12\n',
  },
  {
    name: '结构体数组指针遍历',
    source: 'struct P { int x; int y; }; int main() { struct P a[3] = {{1,2},{3,4},{5,6}}; struct P *p = a; p = p + 1; printf("%d %d\\n", p->x, p->y); return 0; }',
    expect: '3 4\n',
  },
  {
    name: '浮点除零遵循 IEEE754',
    source: 'int main() { double x = 1.0 / 0.0; printf("%d %d\\n", x > 0, x > 1000000); return 0; }',
    expect: '1 1\n',
  },
  {
    name: '引号系统头被忽略',
    source: '#include "stdio.h"\nint main() { printf("%d\\n", 3); return 0; }',
    expect: '3\n',
  },
  {
    name: 'main 省略 return',
    source: 'int main() { printf("ok\\n"); }',
    expect: 'ok\n',
  },
  {
    name: 'puts 与 putchar',
    source: 'int main() { puts("hi"); putchar(65); putchar(10); return 0; }',
    expect: 'hi\nA\n',
  },
  {
    name: 'abs 与 atoi',
    source: 'int main() { printf("%d %d\\n", abs(-7), atoi("  -123x")); return 0; }',
    expect: '7 -123\n',
  },
  {
    name: 'rand 确定性',
    source: 'int main() { srand(1); int a = rand(); srand(1); int b = rand(); printf("%d %d\\n", a == b, a >= 0); return 0; }',
    expect: '1 1\n',
  },
  {
    name: '对象宏',
    source: '#define N 5\n#define DOUBLE(x) ((x) * 2)\nint main() { printf("%d %d\\n", N, DOUBLE(N + 1)); return 0; }',
    expect: '5 12\n',
  },
  {
    name: '条件编译',
    source: '#define FOO 1\n#ifdef FOO\nint main() { printf("foo\\n"); return 0; }\n#else\nint main() { printf("bar\\n"); return 0; }\n#endif',
    expect: 'foo\n',
  },
  {
    name: '系统头忽略',
    source: '#include <stdio.h>\n#include <stdlib.h>\nint main() { printf("%d\\n", 1); return 0; }',
    expect: '1\n',
  },
];

describe('cinterp 语法与语义', () => {
  it.each(cases)('$name', (testCase) => {
    const trace = run(testCase.source, testCase.stdin);
    const text = trace.steps.map((step) => step.out ?? '').join('');
    expect(trace.error?.message).toBeUndefined();
    expect(text).toBe(testCase.expect);
    expect(validateTrace(trace)).toEqual([]);
  });
});
