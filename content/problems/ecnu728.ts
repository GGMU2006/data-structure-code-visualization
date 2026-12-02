import type { ProblemEntry } from './types';

/** ECNU OJ 728 程序设计入门题单（题面来源：2025 级程序设计课讲义，摘要与讲解为应用内整理）。 */
export const ECNU728_PROBLEMS: ProblemEntry[] = [
  {
    "id": "eoj728-1001",
    "platform": "ecnu",
    "pid": "1001",
    "title": "Output a string",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1001/",
    "summary": "直接输出题目要求的固定字符串，不需要读取输入。",
    "samples": [
      {
        "input": "（无输入）",
        "output": "Hello, class 2025!",
        "explain": "原题未给样例，按题面自检"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1002",
    "platform": "ecnu",
    "pid": "1002",
    "title": "A+B Problem",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1002/",
    "summary": "读入两个整数 a、b，计算并输出 a+b。",
    "samples": [
      {
        "input": "1 2",
        "output": "3",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1003",
    "platform": "ecnu",
    "pid": "1003",
    "title": "ADD",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1003/",
    "summary": "利用等差数列求和公式 1+2+...+n=n(n+1)/2，一次计算即可。",
    "samples": [
      {
        "input": "10",
        "output": "55",
        "explain": "原讲义样例"
      },
      {
        "input": "1",
        "output": "1",
        "explain": "原讲义样例"
      },
      {
        "input": "1000",
        "output": "500500",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1004",
    "platform": "ecnu",
    "pid": "1004",
    "title": "square root",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1004/",
    "summary": "调用标准库 sqrt(n) 求平方根，并按要求输出 6 位小数。",
    "samples": [
      {
        "input": "120",
        "output": "10.954451",
        "explain": "原讲义样例"
      },
      {
        "input": "100",
        "output": "10.000000",
        "explain": "原讲义样例"
      },
      {
        "input": "1",
        "output": "1.000000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1005",
    "platform": "ecnu",
    "pid": "1005",
    "title": "较大数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1005/",
    "summary": "比较 a 与 b，输出较大的一个。",
    "samples": [
      {
        "input": "46 19",
        "output": "Max=46",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1006",
    "platform": "ecnu",
    "pid": "1006",
    "title": "Compute the value of the Fahrenheit temperature",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1006/",
    "summary": "按 F=C×1.8+32 将摄氏温度转换成华氏温度。",
    "samples": [
      {
        "input": "25",
        "output": "celsius=25.000000, fahrenheit=77.000000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1007",
    "platform": "ecnu",
    "pid": "1007",
    "title": "Compute the value of the Celsius temperature",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1007/",
    "summary": "按 C=(F-32)×5/9 将华氏温度转换成摄氏温度。",
    "samples": [
      {
        "input": "78",
        "output": "fahrenheit=78.000000, celsius=25.555556",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1008",
    "platform": "ecnu",
    "pid": "1008",
    "title": "取值范围",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1008/",
    "summary": "直接输出 <climits> 中各整数类型的最小值和最大值宏。无符号类型最小值为 0。",
    "samples": [
      {
        "input": "（无输入）",
        "output": "-128 127\n-2147483648 2147483647\n0 4294967295\n-32768 32767\n-9223372036854775808 9223372036854775807\n0 18446744073709551615",
        "explain": "按当前平台 <climits> 宏输出；不同平台宽度可能不同。"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1009",
    "platform": "ecnu",
    "pid": "1009",
    "title": "计算对数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1009/",
    "summary": "使用换底公式 log_b(x)=log(x)/log(b)，再保留 6 位小数。",
    "samples": [
      {
        "input": "2 4",
        "output": "2.000000",
        "explain": "原讲义样例"
      },
      {
        "input": "10 1",
        "output": "0.000000",
        "explain": "原讲义样例"
      },
      {
        "input": "3 10",
        "output": "2.095903",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1010",
    "platform": "ecnu",
    "pid": "1010",
    "title": "线性插值法",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1010/",
    "summary": "先求两点连线斜率 k=(f(a)-f(b))/(a-b)，再算 f(c)=f(b)+k(c-b)。",
    "samples": [
      {
        "input": "4 8 2 2 3",
        "output": "5.000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1011",
    "platform": "ecnu",
    "pid": "1011",
    "title": "贷款计算",
    "difficulty": 1,
    "tags": [
      "结构体"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1011/",
    "summary": "把百分数利率 r 转为小数，代入题目给定公式计算月份，再用 round 四舍五入。",
    "samples": [
      {
        "input": "300000 6000 1",
        "output": "70",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1012",
    "platform": "ecnu",
    "pid": "1012",
    "title": "大小写转换",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1012/",
    "summary": "把小写英文字母转换成对应大写字母。",
    "samples": [
      {
        "input": "a",
        "output": "A",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1013",
    "platform": "ecnu",
    "pid": "1013",
    "title": "圆",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1013/",
    "summary": "欧氏距离下圆面积为 πr²；曼哈顿距离下图形是两条对角线均为 2r 的菱形，面积为 2r²。",
    "samples": [
      {
        "input": "1",
        "output": "3.141593\n2.000000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1014",
    "platform": "ecnu",
    "pid": "1014",
    "title": "ASCII",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1014/",
    "summary": "字符强制转换为整数得到 ASCII 码；统一转成小写后，用 c-'a'+1 得到字母表位置。",
    "samples": [
      {
        "input": "a",
        "output": "97 1",
        "explain": "原讲义样例"
      },
      {
        "input": "B",
        "output": "66 2",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1015",
    "platform": "ecnu",
    "pid": "1015",
    "title": "判断奇偶",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1015/",
    "summary": "n%2 的结果就是非负整数 n 的奇偶标志：奇数为 1，偶数为 0。",
    "samples": [
      {
        "input": "1",
        "output": "1",
        "explain": "原讲义样例"
      },
      {
        "input": "1000000000000000000",
        "output": "0",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1016",
    "platform": "ecnu",
    "pid": "1016",
    "title": "LeapYearConclusion",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1016/",
    "summary": "闰年条件为：能被 400 整除，或能被 4 整除但不能被 100 整除。",
    "samples": [
      {
        "input": "1995",
        "output": "0",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1017",
    "platform": "ecnu",
    "pid": "1017",
    "title": "平均数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1017/",
    "summary": "计算两个 int 的整数平均值，同时避免 a+b 溢出。可分解为 a/2+b/2+(a%2+b%2)/2。",
    "samples": [
      {
        "input": "2 7",
        "output": "4",
        "explain": "原讲义样例"
      },
      {
        "input": "2147483647 2147483647",
        "output": "2147483647",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1018",
    "platform": "ecnu",
    "pid": "1018",
    "title": "位求反",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1018/",
    "summary": "构造连续 n 位全 1 掩码，把它左移到目标区间，再用 x XOR mask 一次翻转这些位。",
    "samples": [
      {
        "input": "2147483647 3 4",
        "output": "2147483632",
        "explain": "原讲义样例"
      },
      {
        "input": "0 30 31",
        "output": "2147483647",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1019",
    "platform": "ecnu",
    "pid": "1019",
    "title": "估算身高",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1019/",
    "summary": "根据性别字符选择对应线性公式，代入股骨长度并保留 1 位小数。",
    "samples": [
      {
        "input": "F 15.0",
        "output": "57.8",
        "explain": "原讲义样例"
      },
      {
        "input": "M 15.0",
        "output": "60.2",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1020",
    "platform": "ecnu",
    "pid": "1020",
    "title": "逻辑运算与位运算",
    "difficulty": 1,
    "tags": [
      "进制",
      "位运算"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1020/",
    "summary": "分别计算逻辑与 a&&b 和位与 a&b；算术右移直接对 int 右移，逻辑右移先转成 unsigned int。",
    "samples": [
      {
        "input": "10 2",
        "output": "1\n2\n2\n2",
        "explain": "原讲义样例"
      },
      {
        "input": "-10 2",
        "output": "1\n2\n-3\n1073741821",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1021",
    "platform": "ecnu",
    "pid": "1021",
    "title": "位运算",
    "difficulty": 1,
    "tags": [
      "进制",
      "位运算"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1021/",
    "summary": "取出第 i、j 位；若两位不同，就用包含这两位的掩码异或 x，从而同时翻转它们。",
    "samples": [
      {
        "input": "38 2 4",
        "output": "50",
        "explain": "原讲义样例"
      },
      {
        "input": "1 0 2",
        "output": "4",
        "explain": "原讲义样例"
      },
      {
        "input": "-2 0 31",
        "output": "2147483647",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1022",
    "platform": "ecnu",
    "pid": "1022",
    "title": "重力加速度",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1022/",
    "summary": "先按楼层计算苹果离地高度，再由 s=gt²/2 得 t=sqrt(2s/g)。",
    "samples": [
      {
        "input": "3",
        "output": "1.549",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1023",
    "platform": "ecnu",
    "pid": "1023",
    "title": "二次方程的根",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1023/",
    "summary": "计算判别式 Δ=b²-4ac：Δ<0 无实根，Δ=0 一个根，Δ>0 用求根公式得到两个根并按升序输出。",
    "samples": [
      {
        "input": "1 2 1",
        "output": "-1.000000",
        "explain": "原讲义样例"
      },
      {
        "input": "4 2 1",
        "output": "No Answer",
        "explain": "原讲义样例"
      },
      {
        "input": "1 10 5",
        "output": "-9.472136 -0.527864",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1024",
    "platform": "ecnu",
    "pid": "1024",
    "title": "二进制表示",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1024/",
    "summary": "把字符按 unsigned char 解释，再输出固定 8 位二进制。",
    "samples": [
      {
        "input": "a",
        "output": "01100001",
        "explain": "原讲义样例"
      },
      {
        "input": "0",
        "output": "00110000",
        "explain": "原讲义样例"
      },
      {
        "input": "!",
        "output": "00100001",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1025",
    "platform": "ecnu",
    "pid": "1025",
    "title": "Compute e",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1025/",
    "summary": "从 1/1! 开始迭代维护阶乘或当前项，逐项累加，直到本次加入的项小于 10^-6。",
    "samples": [
      {
        "input": "（无输入）",
        "output": "2.718282",
        "explain": "逐项加到 1/10!（小于 1e-6）后的近似值。"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1026",
    "platform": "ecnu",
    "pid": "1026",
    "title": "灌水",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1026/",
    "summary": "需要的桶数是 ceil(M/L)，但最多只能使用 N 个桶，因此答案为 min(N,(M+L-1)/L)。",
    "samples": [
      {
        "input": "100 4 150",
        "output": "38",
        "explain": "原讲义样例"
      },
      {
        "input": "100 4 500",
        "output": "100",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1027",
    "platform": "ecnu",
    "pid": "1027",
    "title": "奶龙的宝石乘法挑战",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1027/",
    "summary": "依次相乘并判断最终乘积是否超过 10^9。若任一输入为 0，最终乘积一定为 0；否则可在乘法前用 product>LIMIT/x 判断溢出。",
    "samples": [
      {
        "input": "1 2 3 4 5 6 7 8 9 10",
        "output": "3628800",
        "explain": "原讲义样例"
      },
      {
        "input": "2 3 5 7 11 13 17 19 23 29",
        "output": "-1",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1028",
    "platform": "ecnu",
    "pid": "1028",
    "title": "棋盘格子的颜色",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1028/",
    "summary": "把列 a~h 映射成 1~8。由于 a1 为黑色，列号与行号之和为偶数时输出 B，否则输出 W。",
    "samples": [
      {
        "input": "a 1",
        "output": "B",
        "explain": "原讲义样例"
      },
      {
        "input": "h 1",
        "output": "W",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1029",
    "platform": "ecnu",
    "pid": "1029",
    "title": "重合线段长度",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1029/",
    "summary": "交集左端点为 max(a1,a2)，右端点为 min(b1,b2)，重合长度是 max(0,right-left)。",
    "samples": [
      {
        "input": "-10 10 -10 10",
        "output": "20",
        "explain": "原讲义样例"
      },
      {
        "input": "0 5 5 10",
        "output": "0",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1030",
    "platform": "ecnu",
    "pid": "1030",
    "title": "LLL 实验室招新解密挑战",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1030/",
    "summary": "由条件推出 p+q=m=n-ed+2，且 pq=n，因此 p、q 是 t²-mt+n=0 的整数根。检查判别式是否为非负完全平方数，并验证乘 积。",
    "samples": [
      {
        "input": "770 5 77",
        "output": "2 385",
        "explain": "原讲义样例"
      },
      {
        "input": "633 211 1",
        "output": "NO",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1031",
    "platform": "ecnu",
    "pid": "1031",
    "title": "成绩统计",
    "difficulty": 1,
    "tags": [
      "结构体"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1031/",
    "summary": "先求平均值，再累加每个成绩与平均值之差的平方，除以 n-1 后开方得到样本标准差。",
    "samples": [
      {
        "input": "5\n10002130201 90\n10002130230 80\n10002130231 85\n10002130148 48\n10002130167 90",
        "output": "78.60 17.60",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1032",
    "platform": "ecnu",
    "pid": "1032",
    "title": "简单斐波那契数列",
    "difficulty": 1,
    "tags": [
      "递归",
      "动态规划"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1032/",
    "summary": "从 F1=F2=1 开始迭代，依次计算 Fi=F(i-1)+F(i-2)，直到第 n 项。",
    "samples": [
      {
        "input": "1",
        "output": "1",
        "explain": "原讲义样例"
      },
      {
        "input": "5",
        "output": "5",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": [
      "dp/climb-stairs"
    ]
  },
  {
    "id": "eoj728-1033",
    "platform": "ecnu",
    "pid": "1033",
    "title": "歌德巴赫猜想",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1033/",
    "summary": "先用埃氏筛预处理 2~20000 的质数。对每个偶数从 n/2 向下找第一个质数 a 且 n-a 也是质数；这对质数最接近，乘积最大。",
    "samples": [
      {
        "input": "8\n10\n1000",
        "output": "3 5\n5 5\n491 509",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1034",
    "platform": "ecnu",
    "pid": "1034",
    "title": "集合运算",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1034/",
    "summary": "用 set 自动去重并排序，再调用 set_intersection、set_union、set_difference 得到交、并、差集。",
    "samples": [
      {
        "input": "5 6\n1 2 3 4 5\n15 14 13 12 11 10",
        "output": "{}\n{1,2,3,4,5,10,11,12,13,14,15}\n{1,2,3,4,5}",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1035",
    "platform": "ecnu",
    "pid": "1035",
    "title": "等差数列",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1035/",
    "summary": "读入所有整数，以前两项差作为公差，检查后续每对相邻项差是否相同。",
    "samples": [
      {
        "input": "1 3 5 7",
        "output": "Yes",
        "explain": "原讲义样例"
      },
      {
        "input": "1 2 3 5 8 10",
        "output": "No",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1036",
    "platform": "ecnu",
    "pid": "1036",
    "title": "数字和最大",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1036/",
    "summary": "排序后把最小与最大、次小与次大配对。交换论证可知这样能使最大组和最小；扫描所有配对和取最大值。",
    "samples": [
      {
        "input": "4\n1 5 2 8",
        "output": "9",
        "explain": "原讲义样例"
      },
      {
        "input": "2\n3 8",
        "output": "11",
        "explain": "原讲义样例"
      },
      {
        "input": "4\n1 9 3 8",
        "output": "11",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1037",
    "platform": "ecnu",
    "pid": "1037",
    "title": "计算内部回报率",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1037/",
    "summary": "把初始投资记为负现金流，定义给定利率下的净现值 NPV。题目保证唯一解，可在 (-1,1) 上对 NPV 做二分直到精度足够。",
    "samples": [
      {
        "input": "3\n2\n200 100 100\n3\n10000 3000 4000 5000\n5\n3000 100 100 100 100 100",
        "output": "case #0:\n0.0000%\ncase #1:\n8.8963%\ncase #2:\n-40.1791%",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1038",
    "platform": "ecnu",
    "pid": "1038",
    "title": "三角谜题",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1038/",
    "summary": "枚举前两根长度 a、b。第三根 c 必须满足 |a-b|<c<a+b，与 [l3,r3] 取交集后直接累加整数个数。",
    "samples": [
      {
        "input": "2 4\n3 4\n5 7",
        "output": "9",
        "explain": "原讲义样例"
      },
      {
        "input": "5 5\n7 7\n5 100",
        "output": "7",
        "explain": "原讲义样例"
      },
      {
        "input": "1 5001\n10000 15000\n100000 105000",
        "output": "0",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1039",
    "platform": "ecnu",
    "pid": "1039",
    "title": "反序输出数组",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1039/",
    "summary": "用 vector<vector<int>> 保存所有变长数组，然后外层从后往前、每个内层也从后往前输出。",
    "samples": [
      {
        "input": "3\n1 1\n2 2 3\n3 4444 55555 666666",
        "output": "666666 55555 4444\n3 2\n1",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1040",
    "platform": "ecnu",
    "pid": "1040",
    "title": "旋转积木墙",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1040/",
    "summary": "把 2×n 外圈看成一个长度 2n 的环。顺时针时左下角移到左上，其余沿环移动；逆时针做相反映射。",
    "samples": [
      {
        "input": "3 1\nbdf\nace",
        "output": "abd\ncef",
        "explain": "原讲义样例"
      },
      {
        "input": "5 2\naa123\n123ZZ",
        "output": "a123Z\na123Z",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1041",
    "platform": "ecnu",
    "pid": "1041",
    "title": "月份天数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1041/",
    "summary": "2 月由闰年决定为 28/29 天；4、6、9、11 月为 30 天，其余为 31 天。",
    "samples": [
      {
        "input": "2021 3",
        "output": "31",
        "explain": "原讲义样例"
      },
      {
        "input": "2020 2",
        "output": "29",
        "explain": "原讲义样例"
      },
      {
        "input": "1800 2",
        "output": "28",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1042",
    "platform": "ecnu",
    "pid": "1042",
    "title": "进制转换",
    "difficulty": 1,
    "tags": [
      "进制",
      "位运算"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1042/",
    "summary": "不断对 n 做除 k 取余，余数 0~25 映射为 A~Z；得到的数字是逆序，最后反转。",
    "samples": [
      {
        "input": "2\n1",
        "output": "B",
        "explain": "原讲义样例"
      },
      {
        "input": "4\n198",
        "output": "DABC",
        "explain": "原讲义样例"
      },
      {
        "input": "10\n100",
        "output": "BAA",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1043",
    "platform": "ecnu",
    "pid": "1043",
    "title": "二分查找",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1043/",
    "summary": "分别二分寻找 T 的第一次和最后一次出现位置，也可用 lower_bound/upper_bound。找到后把下限放高 16 位、上限放低 16 位。",
    "samples": [
      {
        "input": "5\n1 2 2 3 4\n2",
        "output": "10002",
        "explain": "原讲义样例"
      },
      {
        "input": "5\n1 2 2 3 4\n3",
        "output": "30003",
        "explain": "原讲义样例"
      },
      {
        "input": "5\n1 2 2 3 4\n13",
        "output": "FFFFFFFF",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": [
      "search/binary-search"
    ]
  },
  {
    "id": "eoj728-1044",
    "platform": "ecnu",
    "pid": "1044",
    "title": "二分查找",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1044/",
    "summary": "数组严格降序。二分时若 a[mid]>x，目标只能在右侧；若 a[mid]<x，目标在左侧。",
    "samples": [
      {
        "input": "5\n9 7 5 3 1\n3\n7 4 1",
        "output": "1\n-1\n4",
        "explain": "严格降序数组：7 在下标 1，4 不存在，1 在下标 4。"
      }
    ],
    "relatedAlgorithms": [
      "search/binary-search"
    ]
  },
  {
    "id": "eoj728-1045",
    "platform": "ecnu",
    "pid": "1045",
    "title": "LCM",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1045/",
    "summary": "两数最小公倍数为 a/gcd(a,b)*b；从 1 开始依次合并所有数。",
    "samples": [
      {
        "input": "5\n31 34 35 86 46",
        "output": "36484210",
        "explain": "原讲义样例"
      },
      {
        "input": "1\n25",
        "output": "25",
        "explain": "原讲义样例"
      },
      {
        "input": "2\n4 6",
        "output": "12",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1046",
    "platform": "ecnu",
    "pid": "1046",
    "title": "查找字符串",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1046/",
    "summary": "从 s 中最后一个可能的起点 len(s)-len(t) 向左枚举，逐字符判断 t 是否匹配，首次成功的位置就是答案。",
    "samples": [
      {
        "input": "ababab ab",
        "output": "4",
        "explain": "ab 在 s 中最右出现位置为下标 4；找不到时返回 -1。"
      }
    ],
    "relatedAlgorithms": [
      "array-string/kmp"
    ]
  },
  {
    "id": "eoj728-1047",
    "platform": "ecnu",
    "pid": "1047",
    "title": "整数的二进制倒置",
    "difficulty": 1,
    "tags": [
      "进制",
      "位运算"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1047/",
    "summary": "不断取 n 的最低位，把结果左移一位后拼上该位，再把 n 右移，直到 n 为 0。只反转有效二进制位。",
    "samples": [
      {
        "input": "12",
        "output": "3",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1048",
    "platform": "ecnu",
    "pid": "1048",
    "title": "真素数",
    "difficulty": 1,
    "tags": [
      "进制",
      "位运算"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1048/",
    "summary": "先判断 P 是否为素数，再反转十进制数字并判断反序数是否为素数，两者都为素数才输出 Yes。",
    "samples": [
      {
        "input": "2\n34\n13",
        "output": "No\nYes",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1049",
    "platform": "ecnu",
    "pid": "1049",
    "title": "合并字符串",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1049/",
    "summary": "从下标 0 开始同时扫描两个字符串；若当前位置存在就依次追加 s[i]、t[i]，较长字符串的剩余字符自然追加到末尾。",
    "samples": [
      {
        "input": "abcd xy",
        "output": "axbycd",
        "explain": "原讲义样例"
      },
      {
        "input": "A bcd",
        "output": "Abcd",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1050",
    "platform": "ecnu",
    "pid": "1050",
    "title": "整除数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1050/",
    "summary": "保存原数 n，逐位取 digit=x%10。若 digit==0 或 n%digit!=0，立即判 No；否则删掉末位继续。",
    "samples": [
      {
        "input": "15",
        "output": "Yes",
        "explain": "原讲义样例"
      },
      {
        "input": "123",
        "output": "No",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1051",
    "platform": "ecnu",
    "pid": "1051",
    "title": "奶龙接力跳",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1051/",
    "summary": "利用位置总和不变量：每次 i 关于 j 中心对称，所有位置之和改变 2(pos_j-pos_i)；沿接力序列望远镜相消，最终有 Q_t=P_s+(ΣQ-ΣP)/2。计算目标坐标后在最终位置中查找编号。",
    "samples": [
      {
        "input": "3 1\n6 3 2 3\n4 3 2 5\n3 4 1 6",
        "output": "2",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1052",
    "platform": "ecnu",
    "pid": "1052",
    "title": "奶龙的木棍",
    "difficulty": 1,
    "tags": [
      "查找",
      "数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1052/",
    "summary": "二分答案长度 x。可切出的段数为 Σ floor(Li/x)，若不少于 k，说明 x 可行并尝试更长；否则缩短。",
    "samples": [
      {
        "input": "4 11\n802 743 457 539",
        "output": "200",
        "explain": "原讲义样例"
      },
      {
        "input": "3 5\n100 50 30",
        "output": "30",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": [
      "dp/knapsack-01"
    ]
  },
  {
    "id": "eoj728-1053",
    "platform": "ecnu",
    "pid": "1053",
    "title": "奶龙的魔法水晶",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1053/",
    "summary": "对 i=l..r，取 (x>>i)&1 并累加，即得到区间中 1 的数量。也可构造掩码后使用 popcount。",
    "samples": [
      {
        "input": "4\n5 0 0\n5 1 1\n5 2 2\n5 0 2",
        "output": "1\n0\n1\n2",
        "explain": "原讲义样例"
      },
      {
        "input": "3\n7 0 2\n15 1 3\n1000000000 10 20",
        "output": "3\n3\n6",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1054",
    "platform": "ecnu",
    "pid": "1054",
    "title": "Compute",
    "difficulty": 1,
    "tags": [
      "递归",
      "动态规划"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1054/",
    "summary": "递归关系为 sum(n)=sum(n-1)+term(n)，其中 n 为奇数时 term=1/n，偶数时 term=-1/n；边界 sum(1)=1。",
    "samples": [
      {
        "input": "29358",
        "output": "0.693130",
        "explain": "原讲义样例"
      },
      {
        "input": "1",
        "output": "1.000000",
        "explain": "原讲义样例"
      },
      {
        "input": "3",
        "output": "0.833333",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1055",
    "platform": "ecnu",
    "pid": "1055",
    "title": "itob",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1055/",
    "summary": "对整数绝对值反复除以 b 取余，0~9 映射为字符 0~9，10~35 映射为 A~Z；反转后补负号。",
    "samples": [
      {
        "input": "-489968884 18",
        "output": "-E757FBA",
        "explain": "原讲义样例"
      },
      {
        "input": "900479765 35",
        "output": "H52FIA",
        "explain": "原讲义样例"
      },
      {
        "input": "7 2",
        "output": "111",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1056",
    "platform": "ecnu",
    "pid": "1056",
    "title": "atof",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1056/",
    "summary": "依次解析可选符号、整数部分、小数部分，再解析 e/E 后的可选符号与指数；最终乘以 10^exponent。",
    "samples": [
      {
        "input": "123.45e-6",
        "output": "0.000123",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1057",
    "platform": "ecnu",
    "pid": "1057",
    "title": "Cube root",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1057/",
    "summary": "对正数使用牛顿迭代 x_next=x-(x³-n)/(3x²)，直到相邻两次足够接近；负数先取绝对值，最后恢复符号。",
    "samples": [
      {
        "input": "0",
        "output": "0.0000000000",
        "explain": "原讲义样例"
      },
      {
        "input": "-27.000000",
        "output": "-3.0000000000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1058",
    "platform": "ecnu",
    "pid": "1058",
    "title": "GrayCode",
    "difficulty": 1,
    "tags": [
      "字符串"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1058/",
    "summary": "整数 x 的标准 Gray 码可直接计算为 g=x XOR (x>>1)，再把 g 转成无前导零的二进制字符串。",
    "samples": [
      {
        "input": "0",
        "output": "0",
        "explain": "原讲义样例"
      },
      {
        "input": "7",
        "output": "100",
        "explain": "原讲义样例"
      },
      {
        "input": "8",
        "output": "1100",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1059",
    "platform": "ecnu",
    "pid": "1059",
    "title": "RPG",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1059/",
    "summary": "攻击力构成等比数列。倍率 r=(d2/d1)^(1/(l2-l1))，目标为 d1*r^(l-l1)；也可直接做指数插值。",
    "samples": [
      {
        "input": "1 1 3 2 2",
        "output": "1.414213562373095",
        "explain": "原讲义样例"
      },
      {
        "input": "10 100 20 102400 11",
        "output": "200",
        "explain": "原讲义样例"
      },
      {
        "input": "1 1000000000 100 1000000000 20",
        "output": "1000000000",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1060",
    "platform": "ecnu",
    "pid": "1060",
    "title": "按整数的质因子个数排序",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1060/",
    "summary": "对每个数分解质因数，只统计不同质因子的个数。按个数降序，若相同按数值降序排序。",
    "samples": [
      {
        "input": "4\n1 6 9 16",
        "output": "6 16 9 1",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1061",
    "platform": "ecnu",
    "pid": "1061",
    "title": "排序去重",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1061/",
    "summary": "先排序，再用 unique 把重复元素移到末尾并 erase；若要求降序，再 reverse 或使用 greater 排序。",
    "samples": [
      {
        "input": "A\n20 40 32 67 40 20 89 300 400 15",
        "output": "15 20 32 40 67 89 300 400",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1062",
    "platform": "ecnu",
    "pid": "1062",
    "title": "按整数最高位的值排序",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1062/",
    "summary": "取绝对值后不断除以 10 得到十进制最高位。排序关键字为：最高位降序、原数值升序。0 的最高位按 0 处理。",
    "samples": [
      {
        "input": "3\n1\n1234\n5\n100 -15 0 30 7\n10\n1 1 3 4 5 6 -7 -8 123456789012345678 10000000",
        "output": "case #0:\n1234\ncase #1:\n7 30 -15 100 0\ncase #2:\n-8 -7 6 5 4 3 1 1 10000000 123456789012345678",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1063",
    "platform": "ecnu",
    "pid": "1063",
    "title": "台阶走法数",
    "difficulty": 1,
    "tags": [
      "递归",
      "动态规划"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1063/",
    "summary": "设 dp[n] 为走到第 n 级的方法数，则 dp[n]=dp[n-1]+dp[n-2]+dp[n-3]+dp[n-4]，并令 dp[0]=1、负下标为 0。可预处理到 50。",
    "samples": [
      {
        "input": "3\n1\n4\n50",
        "output": "case #0:\n1\ncase #1:\n8\ncase #2:\n100808458960497",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": [
      "dp/climb-stairs"
    ]
  },
  {
    "id": "eoj728-1064",
    "platform": "ecnu",
    "pid": "1064",
    "title": "达到回文数",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1064/",
    "summary": "循环执行 n=n+reverse(n)，计数加 1；每次更新后判断是否回文，直到成功。",
    "samples": [
      {
        "input": "195",
        "output": "4 9339",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1065",
    "platform": "ecnu",
    "pid": "1065",
    "title": "矩阵转置",
    "difficulty": 1,
    "tags": [
      "二维数组"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1065/",
    "summary": "原地转置方阵，只遍历主对角线上方的元素 (i,j)，与 (j,i) 交换。",
    "samples": [
      {
        "input": "3\n1 2 3\n4 5 6\n7 8 9",
        "output": "1 4 7\n2 5 8\n3 6 9",
        "explain": "方阵沿主对角线交换，输出转置后的 n 行。"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1066",
    "platform": "ecnu",
    "pid": "1066",
    "title": "SortPoints",
    "difficulty": 1,
    "tags": [
      "C++ 基础"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1066/",
    "summary": "为每个点计算 |x|+|y|，按距离降序；距离相同按 x 升序，再按 y 升序。",
    "samples": [
      {
        "input": "2\n1 2\n-5 0",
        "output": "(-5,0)(1,2)",
        "explain": "原讲义样例"
      },
      {
        "input": "4\n1 1\n-1 -1\n-1 1\n1 -1",
        "output": "(-1,-1)(-1,1)(1,-1)(1,1)",
        "explain": "原讲义样例"
      },
      {
        "input": "2\n1 2\n2 1",
        "output": "(1,2)(2,1)",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1067",
    "platform": "ecnu",
    "pid": "1067",
    "title": "综合排序",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1067/",
    "summary": "每行先按“最高位降序、数值升序”排序并去重；再按去重后长度降序稳定排列各行，长度相同保持输入顺序。",
    "samples": [
      {
        "input": "9 2\n7 7\n5 4\n3 7\n4 2\n7 1\n5 7\n7 6\n7 2\n7 2",
        "output": "5 4\n7 3\n4 2\n7 1\n7 5\n7 6\n7 2\n7 2\n7",
        "explain": "原讲义样例"
      },
      {
        "input": "9 6\n3 7 7 1 6 9\n4 4 6 9 6 6\n4 3 8 5 5 1\n6 6 0 8 2 9\n4 4 0 0 4 9\n9 2 4 9 4 5\n6 6 6 9 4 0\n1 6 5 4 4 9\n9 1 6 8 7 0",
        "output": "9 8 7 6 1 0\n9 7 6 3 1\n8 5 4 3 1\n9 8 6 2 0\n9 6 5 4 1\n9 5 4 2\n9 6 4 0\n9 6 4\n9 4 0",
        "explain": "原讲义样例"
      },
      {
        "input": "7 7\n0 8 7 4 0 3 9\n0 6 7 0 8 3 0\n2 5 7 6 4 2 9\n1 3 8 5 7 1 1\n2 9 4 4 4 3 8\n6 8 6 9 3 9 9\n7 6 0 4 8 0 5",
        "output": "9 8 7 4 3 0\n9 7 6 5 4 2\n8 7 6 5 4 0\n8 7 6 3 0\n8 7 5 3 1\n9 8 4 3 2\n9 8 6 3",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  },
  {
    "id": "eoj728-1068",
    "platform": "ecnu",
    "pid": "1068",
    "title": "Sort Students",
    "difficulty": 1,
    "tags": [
      "排序"
    ],
    "url": "https://acm.ecnu.edu.cn/problem/1068/",
    "summary": "动态创建 n 个 STUDENT，读入信息。排序时比较三科总分（等价于平均分）降序；总分相同按学号升序。",
    "samples": [
      {
        "input": "5\n5 you 59 59 59\n4 will 58 59 59\n3 fail 58 58 59\n2 the 58 58 58\n1 exam 59 59 59",
        "output": "1 exam 59 59 59\n5 you 59 59 59\n4 will 58 59 59\n3 fail 58 58 59\n2 the 58 58 58",
        "explain": "原讲义样例"
      }
    ],
    "relatedAlgorithms": []
  }
];
