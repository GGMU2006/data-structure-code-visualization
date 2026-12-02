import type { ProblemSolution } from './types';

/** ECNU 728 讲义中的 Accepted/补充参考代码；用于题库详情的逐行阅读。 */
export const ECNU728_SOLUTIONS: Record<string, ProblemSolution> = {
  "eoj728-1001": {
    "code": "#include<iostream>\nusing namespace std;\nint main()\n{\n  cout <<\"Hello, class 2025!\" << endl;\n  return 0;\n}"
  },
  "eoj728-1002": {
    "code": "#include<stdio.h>\nint main()\n\n{\n  int a;\n  int b;\n  scanf(\"%d %d\",&a,&b);\n  printf(\"%d\",a+b);\n  return 0;\n}"
  },
  "eoj728-1003": {
    "code": "#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    cout << n * (n + 1) / 2 << endl;\n    return 0;\n}"
  },
  "eoj728-1004": {
    "code": "#include <stdio.h>\n#include <math.h>\nint main() {\n    int n;\n    scanf(\"%d\", &n);\n    double result = sqrt(n);\n    printf(\"%.6f\\n\", result);\n    return 0;\n}"
  },
  "eoj728-1005": {
    "code": "#include <stdio.h>\nint main() {\n    int a, b;\n    scanf(\"%d %d\", &a, &b);\n    if (a > b) {\n        printf(\"Max=%d\\n\", a);\n    } else {\n        printf(\"Max=%d\\n\", b);\n    }\n    return 0;\n}"
  },
  "eoj728-1006": {
    "code": "#include<iostream>\n#include<iomanip>\n\nusing namespace std;\nint main()\n{\n    double cels,fahr;\n    cin >> cels;\n    fahr = cels*1.8 + 32;\n    cout << \"celsius=\" <<fixed<<setprecision(6)<<cels<<\", fahrenheit=\" << fahr << endl;\n    return 0;\n}"
  },
  "eoj728-1007": {
    "code": "#include<iostream>\n#include<iomanip>\nusing namespace std;\nint main()\n{\n\n    double cels,fahr;\n    cin >> fahr;\n    cels = (fahr - 32)*5.0/9;\n    cout << \"fahrenheit=\" <<fixed<<setprecision(6)<< fahr <<\", celsius=\" << cels << endl;\n    return 0;\n}"
  },
  "eoj728-1008": {
    "code": "#include <stdio.h>\n#include <limits.h>\nint main() {\n    printf(\"%d %d\\n\", CHAR_MIN, CHAR_MAX);\n    printf(\"%d %d\\n\", INT_MIN, INT_MAX);\n    printf(\"%u %u\\n\", 0, UINT_MAX);\n    printf(\"%d %d\\n\", SHRT_MIN, SHRT_MAX);\n    printf(\"%lld %lld\\n\", LLONG_MIN, LLONG_MAX);\n    printf(\"%llu %llu\\n\", 0ULL, ULLONG_MAX);\n    return 0;\n}"
  },
  "eoj728-1009": {
    "code": "#include <stdio.h>\n#include <math.h>\nint main() {\n    int b;\n    double x;\n    scanf(\"%d %lf\", &b, &x);\n    double result = log(x) / log(b);\n    printf(\"%.6f\\n\", result);\n    return 0;\n}"
  },
  "eoj728-1010": {
    "code": "#include <iostream>\n#include <iomanip>\n#include <cmath>\nusing namespace std;\nint main() {\n    double a, fa, b, fb, c;\n    cin >> a >> fa >> b >> fb >> c;\n    double k = (fa - fb) / (a - b);\n    double fc = fb + k * (c - b);\n    cout << fixed << setprecision(3) << fc << endl;\n    return 0;\n}"
  },
  "eoj728-1011": {
    "code": "#include <iostream>\n#include <cmath>\nusing namespace std;\nint main() {\n    int d, p, r_percent;\n    cin >> d >> p >> r_percent;\n    double r = r_percent / 100.0;\n    double numerator = log10(p / (p - d * r));\n    double denominator = log10(1 + r);\n    double months = numerator / denominator;\n    int result = round(months);\n    cout << result << endl;\n    return 0;\n}"
  },
  "eoj728-1012": {
    "code": "#include <iostream>\nint main() {\n    char c;\n    std::cin >> c;\n\n    std::cout << (char)(c - 32) << std::endl;  // 'a' - 'A' = 32\n    return 0;\n}"
  },
  "eoj728-1013": {
    "code": "#include<iostream>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\nint main()\n{\n    double r;\n    cin >> r ;\n    double S1 = M_PI * r * r;\n    double S2 = 2 * r * r;\n    cout << fixed << setprecision(6) << S1 <<endl;\n    cout << fixed << setprecision(6) << S2 <<endl;\n    return 0;\n}"
  },
  "eoj728-1014": {
    "code": "#include<iostream>\nusing namespace std;\nint main()\n{\n    char a;\n    int position;\n    cin >> a;\n    int AS = int(a);\n    a >= 97 && a <= 122 ? position = a - 32 -64 : position = a - 64;\n    cout << AS <<\" \" << position <<endl;\n    return 0;\n}"
  },
  "eoj728-1015": {
    "code": "#include<iostream>\nusing namespace std;\nint main()\n{\n    long long int a;\n    cin >> a;\n    int result = a % 2;\n    cout << result;\n    return 0;\n}"
  },
  "eoj728-1016": {
    "code": "#include<iostream>\nusing namespace std;\nint main()\n{\n    int year;\n    cin >> year;\n    if ((year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)) {\n        cout << 1;\n    } else {\n        cout << 0;\n    }\n    return 0;\n}"
  },
  "eoj728-1017": {
    "code": "#include<iostream>\n#include<climits>\n#include<cmath>\n#include<algorithm>\nusing namespace std;\nint main()\n{\n    int a, b;\n    int average;\n    cin >> a >> b;  // \u0000\u0000\u0000\u0000\u0000\u0000\n    // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n    if ((a >= 0 && b >= 0) || (a <= 0 && b <= 0)) {\n        // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n        average = a / 2 + b / 2 + (a % 2 + b % 2) / 2;\n    }\n    else {\n        // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n        average = (a + b) / 2;\n    }\n    cout << average;\n    return 0;\n}"
  },
  "eoj728-1018": {
    "code": "#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n    unsigned int x,p,n;\n    cin >> x >> p >> n;\n    unsigned int x1 = x >> (p + 1 - n);\n    x1 = ~x1;\n    unsigned mask =  (1 << n) - 1;\n    unsigned int x2 = mask & x1;\n    unsigned int mask1 =  ~ (mask <<(p + 1 - n));\n    unsigned int result = (x & mask1)|(x2 << (p + 1 - n));\n    cout << result<<endl;\n    return 0;\n}"
  },
  "eoj728-1019": {
    "code": "#include <iostream>\n#include <iomanip>\n#include <cmath>\nusing namespace std;\nint main()\n{\n    char sex;\n    double femur;\n    cin >> sex >> femur;\n    double height;\n    if (sex == 'F') {\n        height = femur * 1.94 + 28.7;\n    } else {\n        if(sex == 'M'){\n        height = femur * 1.88 + 32.0;\n        }else{\n            printf(\"error\");\n        }\n    }\n    cout << fixed <<setprecision(1) << height << endl;\n    return 0;\n}"
  },
  "eoj728-1020": {
    "code": "#include<iostream>\nusing namespace std;\nint main(){\n     int a,b;\n     cin >> a >> b;\n     cout << (a && b) << endl;\n     cout << (a & b) << endl;\n     if(b >=0 && b <= 31){\n         cout << (a>>b) << endl;\n         cout << (static_cast<unsigned int>(a) >> b) << endl;\n        return 0;\n     }\n}"
  },
  "eoj728-1021": {
    "code": "#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n    int x,i,j;\n    cin >> x >> i >> j;\n    int xi = (x >> i) & 1;\n    int xj = (x >> j) & 1;\n    if (xi == xj){\n        cout << x << endl;\n    } else{\n        int x1 = (1 << i) | (1 << j);\n        x = x^x1;\n        cout << x << endl;\n    }\n       return 0;\n}"
  },
  "eoj728-1022": {
    "code": "#include <iostream>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\n#define g 9.8\nint main() {\n    int n;\n    double height = 1.75;\n    double s,t;\n    cin >> n;\n    if (n <= 2 && n >=1){\n        s = (n - 1) * 5 + height;\n        t =  sqrt(2*s/g);\n        }else{\n            s = 10 + (n-3)*3 + height;\n            t = sqrt(2*s/g);\n        }\n    cout << fixed << setprecision(3) << t << endl;\n    return 0;\n}"
  },
  "eoj728-1023": {
    "code": "#include <iostream>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\nint main() {\n    int a,b,c;\n    cin >> a >> b >> c ;\n    double delta = 1.0*b*b - 4.0*a*c;\n    double x1,x2;\n    if(delta < 0){\n        cout << \"No Answer\" << endl;\n    }\n    else if(delta == 0){\n        x1 = -b/(2.0*a);\n        cout << fixed << setprecision(6) << x1 << endl;\n    }\n    else{\n        x1 = (-b - sqrt(delta))/(2.0*a);\n        x2 = (-b + sqrt(delta))/(2.0*a);\n        cout << fixed << setprecision(6)<< x1 << \" \" << x2 <<endl;\n    }\n    return 0;\n}"
  },
  "eoj728-1024": {
    "code": "#include <iostream>\n#include<cmath>\n#include<iomanip>\n#include<bitset>\nusing namespace std;\nint main() {\n    char c;\n    cin >> c;\n    unsigned char uc = static_cast<unsigned char>(c);\n    cout << bitset<8>(uc)<<endl;\n    return 0;\n}"
  },
  "eoj728-1025": {
    "code": "#include <iostream>\n#include<iomanip>\nusing namespace std;\n#define eps 1e-6\nint main(){\n    double e = 1.0;\n    double term = .0;\n    double a = 1.0;\n    for(int i = 1; ;++i){\n        a *= i;\n        term = 1.0 / a;\n\n        e += term;\n        if (term < 1e-6){\n            break;\n        }\n    }\n    cout <<fixed<<setprecision(6)<< e << endl;\n}"
  },
  "eoj728-1026": {
    "code": "#include <algorithm>\n#include <iostream>\nusing namespace std;\nint main() {\n    int N, L, M;\n    cin >> N >> L >> M;\n    int need = (M + L - 1) / L;\n    cout << min(N, need) << '\\n';\n    return 0;\n}"
  },
  "eoj728-1027": {
    "code": "#include<iostream>\nusing namespace std;\n#define eps 1e9\nint main(){\n    long long a[10];\n    long long ACC = 1;\n    bool flag = 0;\n    for(int i = 0;i < 10;i ++){\n        cin >> a[i];\n        ACC*=a[i];\n        if (ACC > eps){\n            flag = 1;\n            break;\n        }\n    }\n    if(flag == 1) cout << \"-1\" << endl;\n    else cout << ACC << endl;\n    return 0;\n}"
  },
  "eoj728-1028": {
    "code": "#include <iostream>\nusing namespace std;\nint main() {\n    char file;\n    int rank;\n    cin >> file >> rank;\n    int column = file - 'a' + 1;\n    cout << (((column + rank) % 2 == 0) ? 'B' : 'W') << '\\n';\n    return 0;\n}"
  },
  "eoj728-1029": {
    "code": "#include <algorithm>\n#include <iostream>\nusing namespace std;\nint main() {\n    int a1, b1, a2, b2;\n    cin >> a1 >> b1 >> a2 >> b2;\n    int left = max(a1, a2);\n    int right = min(b1, b2);\n    cout << max(0, right - left) << '\\n';\n    return 0;\n}"
  },
  "eoj728-1030": {
    "code": "#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n   long long n,e,d,m;\n   double p,q,delta;\n   cin >> n >> e >> d;\n   m = n+2-e*d;\n   if (m*m - 4*n < 0){\n       cout << \"NO\";\n   }\n   else{\n       delta = sqrt(m*m - 4*n);\n       p = (m - delta)/2.0;\n       q = (m + delta)/2.0;\n       if (p == (long long)p && q == (long long)q){\n           cout << (long long)p << \" \" << (long long)q <<endl;\n       }\n    else{\n        cout << \"NO\" << endl;\n    }\n   }\n   return 0;\n   }"
  },
  "eoj728-1031": {
    "code": "#include<iostream>\n#include<vector>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\nint main(){\n    int n; cin >> n;\n    vector<int> grade(n);\n    vector<long long> number(n);\n    int sum = 0;\n    for(int i = 0;i < n;++i){\n        cin >> number[i] >> grade[i];\n        sum += grade[i];\n    }\n    double average = 1.0*sum/n;\n    double s = 0;\n    for(int j = 0;j < n;++j){\n        s += (grade[j] - average)*(grade[j] - average);\n    }\n    s = s/(n - 1);\n    s = sqrt(s);\n    cout << fixed << setprecision(2)<<average << \" \" << fixed << setprecision(2) << s;\n    return 0;\n}"
  },
  "eoj728-1032": {
    "code": "#include<iostream>\nusing namespace std;\nlong long fib(int n){\n    if(n <= 2) return 1;\n    long long f1 = 1;\n    long long f2 = 1;\n    long long v = 0;\n    for(int i = 3;i <= n;i++){\n        v = f1 + f2;\n        f1 = f2;\n        f2 = v;\n    }\n    return v;\n}\nint main(){\n    int n; cin >> n;\n    cout << fib(n);\n    return 0;\n}"
  },
  "eoj728-1033": {
    "code": "#include<iostream>\n#include<vector>\n#include<cmath>\n#define MAXN 20000\nusing namespace std;\nint main(){\n    vector<bool> isPrime(MAXN,true);\n    isPrime[0] = isPrime[1] = false;\n    for(int i = 2;i <= sqrt(MAXN);++i){\n        if(isPrime[i]){\n            for(int j = i*i;j <= MAXN;j += i) isPrime[j] = false;\n        }\n    }\n    int n;\n    while(cin >> n){\n    for(int a = n/2;a > 0;--a){\n        if(isPrime[n -a] && isPrime[a]){\n            cout << a << \" \" << n - a << endl;\n            break;\n        }\n    }\n    }\n    return 0;\n}"
  },
  "eoj728-1034": {
    "code": "#include <iostream>\n#include <set>\n#include <algorithm>\n#include <iterator>\nusing namespace std;\nvoid printSet(const set<int>& s) {\n    cout << '{';\n    bool first = true;\n    for (int x : s) {\n        if (!first) cout << ',';\n        cout << x;\n        first = false;\n    }\n    cout << '}';\n}\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int na, nb;\n    cin >> na >> nb;\n    cin.ignore();\n    set<int> A, B;\n    int x;\n    // \u0000 A\n    for (int i = 0; i < na; ++i) {\n        cin >> x;\n        A.insert(x);\n    }\n    cin.ignore();\n    // \u0000 B\n    for (int i = 0; i < nb; ++i) {\n        cin >> x;\n        B.insert(x);\n    }\n    set<int> C, D, E;\n    set_intersection(A.begin(), A.end(), B.begin(), B.end(),\n                     inserter(C, C.begin()));\n    set_union(A.begin(), A.end(), B.begin(), B.end(),\n              inserter(D, D.begin()));\n    set_difference(A.begin(), A.end(), B.begin(), B.end(),\n                   inserter(E, E.begin()));\n    printSet(C); cout << '\\n';\n    printSet(D); cout << '\\n';\n    printSet(E); cout << '\\n';\n    return 0;\n}"
  },
  "eoj728-1035": {
    "code": "#include<iostream>\n#include<vector>\n#define MAX 1000000\nusing namespace std;\nint main(){\n    vector<int> a;\n    int x;\n    while(cin >> x) a.push_back(x);\n    int d = a[1] - a[0];\n    bool flag = true;\n    for(int i = 2;i < (int)a.size();++i){\n        if(a[i] - a[i-1] != d){\n            flag = false;\n            break;\n        }\n    }\n    if(flag) cout << \"Yes\" << endl;\n    else cout << \"No\" << endl;\n    return 0;\n}"
  },
  "eoj728-1036": {
    "code": "#include<iostream>\n#include<vector>\n#include <algorithm>\nusing namespace std;\nint main(){\n    int n;cin >> n;\n    vector<int> a(n);\n    for(int i = 0;i < n;++i){\n        cin >> a[i];\n    }\n    sort(a.begin(),a.end());\n    int maxpos = 0;\n    for(int k = n - 1;k >= n/2;k--){\n        if(a[k] + a[n-1-k] >= maxpos){\n            maxpos = a[k] + a[n-1-k];\n        }\n    }\n    cout << maxpos << endl;\n    return 0;\n}"
  },
  "eoj728-1037": {
    "code": "#include <bits/stdc++.h>\nusing namespace std;\nconst double EPS = 1e-8;\n/* \u0000\u0000\u0000\u0000\u0000 NPV */\ndouble calculateNPV(const vector<double>& cashFlows, double r) {\n    double npv = 0.0;\n    for (int i = 0; i < (int)cashFlows.size(); ++i)\n        npv += cashFlows[i] / pow(1 + r, i);\n    return npv;\n}\n/* \u0000\u0000\u0000\u0000 IRR */\ndouble findIRR(const vector<double>& cashFlows) {\n    double low  = -0.999999;\n    double high = 1.0;\n    double mid;\n    while (high - low > EPS) {\n        mid = (low + high) / 2;\n        double npv = calculateNPV(cashFlows, mid);\n        if (npv > 0)        low  = mid;\n        else if (npv < 0)   high = mid;\n        else                return mid;   // \u0000\u0000\u0000\u0000\n    }\n    return (low + high) / 2;\n}\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int T;\n    cin >> T;\n    for (int caseNum = 0; caseNum < T; ++caseNum) {\n        int n;\n        cin >> n;\n        vector<double> cashFlows(n + 1);\n        cin >> cashFlows[0];\n        cashFlows[0] = -cashFlows[0];      // \u0000\u0000\u0000\u0000\u0000 0 \u0000\u0000\u0000\u0000\n        for (int i = 1; i <= n; ++i)\n            cin >> cashFlows[i];\n        double irr = findIRR(cashFlows);\n        cout << \"case #\" << caseNum << \":\\n\";\n        double pct = irr * 100;\n        if (fabs(pct) < 0.00005) pct = 0.0; // \u0000\u0000 -0.0000\n        cout << fixed << setprecision(4) << pct << \"%\\n\";\n    }\n    return 0;\n}"
  },
  "eoj728-1038": {
    "code": "#include <iostream>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int r1,r2,r3,l1,l2,l3;\n    cin >> l1 >> r1;\n    cin >> l2 >> r2;\n    cin >> l3 >> r3;\n    long long ans = 0;\n    for (int i = l1;i <= r1;i ++){\n        int a = i;\n        for (int j = l2;j <= r2;j++){\n            int b = j;\n            int c_l = max(l3,abs(a - b)+1);\n            int c_r = min(r3,a+b - 1);\n            if(c_l <= c_r){\n                ans += (c_r - c_l + 1);\n            }\n        }\n    }\n    cout << ans << endl;\n    return 0;\n}"
  },
  "eoj728-1039": {
    "code": "#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){\n    int n;cin >> n;\n    vector<vector<int>> a(n);\n    for(int i = 0;i < n;++i){\n        int c;cin >> c;\n        a[i].resize(c);\n        for(int j = 0;j < c;j++) cin >> a[i][j];\n    }\n    for(int i = n-1;i >= 0;i--){\n        auto arr = a[i];\n        for(int j = (int)arr.size() - 1;j >= 0;j--){\n            cout << arr[j] << \" \";\n        }\n    cout << \"\\n\";\n    }\n    return 0;\n}"
  },
  "eoj728-1040": {
    "code": "#include<iostream>\n#include<cstring>\nusing namespace std;\nint main(){\n    string r1,r2;\n    int n,r;\n    cin >> n >> r;\n    cin >> r1 >> r2;\n    string new_r1,new_r2;\n    if(r == 1){\n        new_r1 = r2[0] + r1.substr(0,n - 1);\n        new_r2 = r2.substr(1,n - 1) + r1[n - 1];\n    }\n    if(r == 2){\n        new_r1 = r1.substr(1,n - 1) + r2[n - 1];\n        new_r2 = r1[0] + r2.substr(0,n - 1);\n    }\n    cout << new_r1 << \"\\n\" << new_r2 <<endl;\n    return 0;\n}"
  },
  "eoj728-1041": {
    "code": "#include <iostream>\nusing namespace std;\nint main() {\n    int year, month;\n    if (!(cin >> year >> month)) return 0;\n    int days;\n    switch (month) {\n        case 2:\n            days = ((year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)) ? 29 : 28;\n            break;\n        case 4: case 6: case 9: case 11:\n            days = 30;\n            break;\n        default:\n            days = 31;\n    }\n    cout << days << endl;\n    return 0;\n}"
  },
  "eoj728-1042": {
    "code": "#include<iostream>\n#include<cstring>\n#include<algorithm>\nusing namespace std;\nint main(){\n     int k;\n     long long n;\n     cin >> k >> n;\n     string ans;\n    if(n <= k) cout << (char)(n + 'A') << endl;\n    else{\n         while(n != 0){\n             int r = n%k;\n            ans.push_back('A' + r);\n             n /= k;\n         }\n     }\n     reverse(ans.begin(),ans.end());\n     cout << ans;\n     return 0;\n }"
  },
  "eoj728-1043": {
    "code": "#include <iostream>\n#include <vector>\n#include <sstream>\n#include <iomanip>\nusing namespace std;\nint findFirst(const vector<int>& A, int a) {\n    int low = 0, high = A.size() - 1, result = -1;\n    while (low <= high) {\n        int mid = (low + high) / 2;\n        if (A[mid] == a) {\n            result = mid;\n            high = mid - 1;\n        } else if (A[mid] < a) low = mid + 1;\n        else high = mid - 1;\n    }\n    return result;\n}\nint findLast(const vector<int>& A, int a) {\n    int low = 0, high = A.size() - 1, result = -1;\n    while (low <= high) {\n        int mid = (low + high) / 2;\n        if (A[mid] == a) {\n            result = mid;\n            low = mid + 1;\n        } else if (A[mid] < a) low = mid + 1;\n        else high = mid - 1;\n    }\n    return result;\n}\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> A(n);\n    for (int i = 0; i < n; ++i) cin >> A[i];\n    int a;\n    cin >> a;\n    int first = findFirst(A, a);\n    if (first == -1) {\n        cout << \"FFFFFFFF\\n\";\n    } else {\n        int last = findLast(A, a);\n        unsigned int result = (static_cast<unsigned>(first) << 16) | static_cast<unsigned>(last);\n        stringstream ss;\n        ss << uppercase << hex << setw(8) << setfill('0') << result;\n        string s = ss.str();\n\n        s.erase(0, s.find_first_not_of('0'));\n        if (s.empty()) s = \"0\";\n        cout << s << '\\n';\n    }\n    return 0;\n}"
  },
  "eoj728-1044": {
    "code": "#include<iostream>\nusing namespace std;\n#define N 100000\nint binarySearch(const int a[],int n,int x){\n    int low = 0,high =n-1,mid;\n    while(low <= high){\n        mid = (low + high)/2;\n        if(a[mid] == x ) return mid;\n        else if(a[mid] > x) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}\nint a[N];\nint main() {\n    int n;\n    scanf(\"%d\", &n);\n    for (int i = 0; i < n; i++)\n        scanf(\"%d\", &a[i]);\n    int q, x;\n    scanf(\"%d\", &q);\n    for (int i = 0; i < q; i++) {\n        scanf(\"%d\", &x);\n        printf(\"%d\\n\", binarySearch(a, n, x));\n    }\n    return 0;\n}"
  },
  "eoj728-1045": {
    "code": "#include <iostream>\nusing namespace std;\n#define N 9\nlong long GCD(long long a,long long b){\n    while (b != 0) {\n            long long r = a % b;\n            a = b;\n            b = r;\n        }\n    return a;\n}\n    long long LCMTwo(long long a, long long b) {\n        return a*b/GCD(a,b) ;\n    }\n    long long LCM(int a[], int n) {\n        long long result = 1;\n        for (int i = 0; i < n; i++) {\n            result = LCMTwo(result, a[i]);\n        }\n        return result;\n    }\n    int main() {\n        int n;\n        cin >> n;\n        int a[9];\n        for (int i = 0; i < n; i++) {\n            cin >> a[i];\n        }\n        cout << LCM(a, n) << endl;\n        return 0;\n\n    }"
  },
  "eoj728-1046": {
    "code": "#include <stdio.h>\n#include<cstring>\nusing namespace std;\nint strReverseIndex(char s[],char t[]){\n    int len_s = strlen(s);\n    int len_t = strlen(t);\n    if (len_t == 0 || len_s < len_t) return -1;\n    int i,j,k;\n    for( i = len_s - len_t;i >= 0;i--)//\u0000\u0000\u0000\u0000\u0000\u0000\u0000s\u0000\u0000\u0000\u0000\u0000\u0000\n    {\n        for( j=i,k=0;t[k] && s[j] == t[k];j++,k++) ;\n            if(k > 0 && t[k] == 0) return i;\n    }\n    return -1;\n}\n#define N 80\nint main()\n{\n    char s[N+1],t[N+1];\n    scanf(\"%s%s\",s,t);\n    //********** strReverseIndex is called here ********************\n    printf(\"%d\\n\",strReverseIndex(s,t));\n    //**************************************************\n    return 0;\n}"
  },
  "eoj728-1047": {
    "code": "#include<iostream>\n#include<vector>\n\nusing namespace std;\nint reverseBinary(int a){\n    unsigned int  rev = 0;\n    while(a != 0){\n        rev = (rev << 1)|(a & 1);\n        a = a >> 1;\n    }\n    return rev;\n}\nint main(){\n    int n;\n    cin >> n;\n    cout << reverseBinary(n);\n}"
  },
  "eoj728-1048": {
    "code": "#include<iostream>\n#include<vector>\n#include<cmath>\nusing namespace std;\nbool isPrime(int n){\n    if(n == 1 || n == 0) return 0;\n    for(int i = 2;i <= sqrt(n);i++){\n        if(n % i == 0) return 0;\n    }\n    return 1;\n}\nint reverse(int n){\n    int rev = 0;\n    while(n > 0){\n        int digit = n % 10;\n        rev = rev *10 + digit;\n        n = n / 10;\n    }\n    return rev;\n}\nint main()\n{\n    int T;cin >> T;\n    for(int i = 1;i <= T;i ++){\n        int N;cin >> N;\n        if(isPrime(N) && isPrime(reverse(N))) cout << \"Yes\" << endl;\n        else cout << \"No\" << endl;\n    }\n    return 0;\n}"
  },
  "eoj728-1049": {
    "code": "#include <algorithm>\n#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string s, t, answer;\n    cin >> s >> t;\n    for (size_t i = 0; i < max(s.size(), t.size()); ++i) {\n        if (i < s.size()) answer += s[i];\n        if (i < t.size()) answer += t[i];\n    }\n    cout << answer << '\\n';\n    return 0;\n}"
  },
  "eoj728-1050": {
    "code": "#include <iostream>\nusing namespace std;\nint main() {\n    unsigned long long n;\n    cin >> n;\n    unsigned long long x = n;\n    bool ok = true;\n    while (x > 0) {\n        unsigned digit = static_cast<unsigned>(x % 10);\n        if (digit == 0 || n % digit != 0) {\n            ok = false;\n            break;\n        }\n        x /= 10;\n    }\n    cout << (ok ? \"Yes\" : \"No\") << '\\n';\n    return 0;\n}"
  },
  "eoj728-1051": {
    "code": "#include <bits/stdc++.h>\nusing namespace std;\nconst int MAXN = 2000005;\nlong long x1v[MAXN], y1v[MAXN], x2v[MAXN], y2v[MAXN];\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n, s;\n    cin >> n >> s;\n    s--;  // \u0000\u0000 0-based\n    long long sumx = 0, sumy = 0;\n    for (int i = 0; i < n; i++) {\n        cin >> x1v[i] >> y1v[i] >> x2v[i] >> y2v[i];\n        sumx += (x2v[i] - x1v[i]);\n        sumy += (y2v[i] - y1v[i]);\n    }\n    // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n    long long dx = sumx / 2;\n    long long dy = sumy / 2;\n    // \u0000\u0000\u0000\u0000\u0000 s \u0000\u0000\u0000\u0000 + (dx, dy)\n    long long tx = x1v[s] + dx;\n    long long ty = y1v[s] + dy;\n    // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n    for (int i = 0; i < n; i++) {\n        if (x2v[i] == tx && y2v[i] == ty) {\n            cout << (i + 1) << \"\\n\";\n            return 0;\n        }\n    }\n    return 0;\n}"
  },
  "eoj728-1052": {
    "code": "#include <bits/stdc++.h>\nusing namespace std;\ntypedef long long ll;\nint main() {\n    int n, k;\n    cin >> n >> k;\n    vector<int> L(n);\n    for (int i = 0; i < n; i++) cin >> L[i];\n    int left = 1, right = *max_element(L.begin(), L.end());\n    int ans = 0;\n    while (left <= right) {\n        int mid = left + (right - left) / 2;\n        ll total = 0;\n        for (size_t i = 0; i < L.size(); ++i)  {\n            int x = L[i];\n            total += x / mid;//\u0000\u0000\u0000\u0000\u0000\u0000\n            }\n        if (total >= k) {\n            ans = mid;\n            left = mid + 1;\n        } else {\n            right = mid - 1;\n        }\n    }\n    cout << ans << '\\n';\n    return 0;\n}"
  },
  "eoj728-1053": {
    "code": "#include<iostream>\nusing namespace std;\nint countBinary(int x,int l,int r){\n    int cnt = 0;\n    for(int i = l;i <= r;++i){\n        cnt += (x >> i)&1;\n    }\n    return cnt;\n}\nint main(){\n    int T;\n    cin >> T;\n    for(int i = 0;i < T;++i){\n        int x,l,r;\n        cin >> x >> l >> r;\n        cout << countBinary(x,l,r)  <<\"\\n\";\n    }\n    return 0;\n}"
  },
  "eoj728-1054": {
    "code": "#include <stdio.h>\ndouble sum(int n)\n{\n    if(n==1) return 1.0;\n    else{\n        double sign;\n        if(n % 2 == 0) sign = -1;\n        else if(n % 2 == 1) sign = 1;\n        return sum(n - 1) + sign*1.0/n;\n    }\n}\nint main()\n{\n    int n;\n    scanf(\"%d\",&n);\n    printf(\"%f\\n\",sum(n));\n    return 0;\n}"
  },
  "eoj728-1055": {
    "code": "/***************************************************************/\n/*                                                             */\n/*  DON'T MODIFY main function ANYWAY!                         */\n/*                                                             */\n/***************************************************************/\n#include <stdio.h>\n#include<string.h>\nvoid reverse(char s[]){\n    int i = 0;int j = strlen(s) - 1;\n    while(i < j){\n        char c = s[i];s[i] = s[j];s[j] = c;\n        i++,j--;\n    }\n}\nvoid itob(int n,char s[100],int b)\n{\n     int i = 0;\n     if(n > 0){\n         int a = n;\n         while(a != 0){\n             int res = a % b;\n             s[i++] = (res < 10)? res + '0':res - 10 + 'A';\n             a /= b;\n     }\n     }\n     else if(n < 0){\n         int a = -n;\n\n         while(a != 0){\n                      int res = a % b;\n                      s[i++] = (res < 10)? res + '0':res - 10 + 'A';\n                      a /= b;\n              }\n        s[i++] = '-';\n     }\n     else s[i++] = '0';\n     s[i] = '\\0';\n     reverse(s);\n}\nint main()\n{\n    int n,b;\n    char s[100];\n    scanf(\"%d%d\",&n,&b);\n    itob(n,s,b);\n    printf(\"%s\\n\",s);\n    return 0;\n}"
  },
  "eoj728-1056": {
    "code": "#include <stdio.h>\n/***************************************************************/\n/*                                                             */\n/*  DON'T MODIFY main function ANYWAY!                         */\n/*                                                             */\n/***************************************************************/\ndouble power10(int n){\n    double base = 10.0;\n    double ret = 1.0;\n    int absn = n < 0 ? -n : n;\n    for (int j = 0; j < absn; j++) ret *= base;\n    return n < 0 ? 1.0 / ret : ret;\n    }\ndouble atof(char s[]) {\n   double v = 0.0;\n   int sign = 1;\n   int exp = 0;\n   int i = 0;\n   if(s[i] == '-'){\n       sign = -1;\n       i++;}\n   while(s[i] >= '0' && s[i] <= '9')\n   v = v * 10.0 + (s[i++] - '0');\n   if(s[i] == '.'){\n       double power = 0.1;\n       i++;\n    while(s[i] >= '0' && s[i] <= '9'){\n        v = v + power*(s[i++] - '0');\n        power/=10;\n    }\n   }\n   if (s[i] == 'e' || s[i] == 'E') {\n       int esign = 1;\n       int e = 0;\n       i++;\n       if (s[i] == '-') { esign = -1; i++; }\n       else if(s[i] == '+') i++;\n       while (s[i] >= '0' && s[i] <= '9') {\n           e = e * 10 + (s[i++] - '0');\n       }\n       exp = esign * e;\n   }\n   v *=power10(exp);\n   v *= sign;\n   return v;\n}\n#define MAXLINE 80  /* maximum input line length */\nint main() {\n    char s[MAXLINE];\n    scanf(\"%s\", s);\n    printf(\"%f\\n\", atof(s));\n}"
  },
  "eoj728-1057": {
    "code": "#include<iostream>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\n#define EPS 1e-12\ndouble CubeRoot(double n){\n    if(n==0.0) return 0.0000000000;\n    double sign = (n > 0) ? 1.0 :-1.0;\n    if(n < 0) n = -n;\n    double x0,x1;\n    x0 = max(1.0, fabs(n) / 3.0);\n    x1 = x0;\n    do{\n        x0 = x1;\n        x1 = x0 - (x0*x0*x0 - n)/(3 * x0 * x0);\n    } while(fabs(x1 - x0) > EPS);\n    return x1*sign;\n}\nint main(){\n     double n ;\n     cin >> n;\n     cout << fixed << setprecision(10) << CubeRoot(n) << endl;\n     return 0;\n}"
  },
  "eoj728-1058": {
    "code": "string graycode(int x)\n{\n    unsigned int g = x ^ (x >> 1);   // \u0000\u0000 Gray \u0000\n    if (g == 0) return \"0\";          // \u0000\u0000 0\n    string s;\n    while (g) {\n        s = char('0' + (g & 1)) + s; // \u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\n        g >>= 1;\n    }\n    return s;\n}"
  },
  "eoj728-1059": {
    "code": "#include<iostream>\n#include<cmath>\n#include<iomanip>\nusing namespace std;\nint main(){\n    long long l1,d1,l2,d2,l;\n    cin >> l1 >> d1 >> l2 >> d2 >> l;\n    double r = pow(1.0*d2/d1,1.0/(l2 - l1));\n    double ans = d1 * pow(r,l - l1);\n    cout << fixed << setprecision(16) << ans << endl;\n    return 0;\n}"
  },
  "eoj728-1060": {
    "code": "#include<iostream>\n#include<cmath>\n#include<vector>\n#include<algorithm>\nusing namespace std;\nint countPrimeFactor(const int& a){\n    int x = a;\n    int cnt = 0;\n    int limit = sqrt(x);\n    for(int i = 2;i <= limit;++i){\n        if(x % i == 0) cnt++;\n        while(x % i == 0) x /= i;\n    }\n    if (x > 1) cnt++;\n    return cnt;\n}\nbool cmp(const int element1 , const int element2){\n    if(countPrimeFactor(element1) != countPrimeFactor(element2))\n    return countPrimeFactor(element1) > countPrimeFactor(element2);\n    else\n    return element1 > element2;\n}\nint main(){\n    int t;\n    cin >> t;\n    vector<int> a(t);\n    for(int i = 0 ; i < t; ++i) cin >> a[i];\n    sort(a.begin(),a.end(),cmp);\n    for(int j = 0 ; j < t ; ++j) cout << a[j] << \" \";\n    return 0;\n}"
  },
  "eoj728-1061": {
    "code": "#include<iostream>\n#include<vector>\n#include<algorithm>\nusing namespace std;\nvoid POP1(vector<int>& a)\n{\n    sort(a.begin(), a.end());\n    auto last = unique(a.begin(), a.end());\n    a.erase(last, a.end());\n}\nvoid POP2(vector<int>& a){\n    for(auto i = a.begin(); i != a.end() ;++i){\n        auto last = remove(i + 1 , a.end() , *i);\n        a.erase(last, a.end());\n    }\n}\nbool cmpA(const int e1 , const int e2){\n    return e1 < e2;\n}\nbool cmpD(const int e1 , const int e2){\n    return e1 > e2;\n}\nint main(){\n    char T;\n    cin >> T;\n    vector<int> a;\n    int x;\n    while(cin >> x ) a.push_back(x);\n    POP1(a);\n    if(T == 'A') sort(a.begin(),a.end(),cmpA);\n    else if(T == 'D') sort(a.begin(),a.end(),cmpD);\n    for(int i = 0 ; i < a.size() ; ++i)  cout << a[i] << \" \";\n    return 0;\n}"
  },
  "eoj728-1062": {
    "code": "#include<iostream>\n#include<vector>\n#include<algorithm>\n#include<cmath>\nusing namespace std;\nint highestINT(long long num) ;\nbool cmp(const long long elem1,const long long elem2);\nint main(){\n    int T;\n    cin >> T;\n    for(int i = 0 ; i < T ; i++){\n        cout << \"case #\" << i << \":\" << endl;\n        int n;\n        cin >> n;\n        vector<long long> a(n);\n        for(int z = 0 ; z < n ; z++) cin >> a[z];\n        sort(a.begin() , a.end() , cmp);\n        for(int j = 0 ; j < n ; j++) cout << a[j] << \" \";\n        cout << endl;\n    }\n    return 0;\n}\nint highestINT(long long num){\n    if(num == 0) return 0;\n    else if(num < 0) num = abs(num);\n    while(num >= 10) num/=10;\n    return num;\n}\nbool cmp(const long long elem1,const long long elem2){\n    if(highestINT(elem1) != highestINT(elem2))\n    return highestINT(elem1) > highestINT(elem2);\n    return elem1 < elem2;\n}"
  },
  "eoj728-1063": {
    "code": "#include<iostream>\n#include<array>\nusing namespace std;\nlong long Step(int n);\narray<long long , 51> memo;\nlong long Step1(int n);\nint main(){\n    memo.fill(-1);\n    int T;\n    cin >> T;\n    for(int i = 0 ; i < T ;i++){\n        cout << \"case #\" << i << \":\" << endl;\n        int n;\n        cin  >> n;\n        cout << Step1(n) << endl;\n    }\n    return 0;\n}\nlong long Step(int n){\n    if(n == 0) return 1;\n    else if(n < 0) return 0;\n    return Step(n - 1) + Step(n - 2) + Step(n - 3) + Step(n - 4);//\u0000\u0000\u0000\n}\nlong long Step1(int n){\n    if(n == 0) return 1;\n    else if(n < 0) return 0;\n    if(memo[n] != -1) return memo[n];\n    long long ans = Step1(n - 1) + Step1(n - 2) + Step1(n - 3) + Step1(n - 4);\n    memo[n] = ans;\n    return ans;//return memo[n] = Step(n-1) + Step(n-2) + Step(n-3) + Step(n-4);\n}"
  },
  "eoj728-1064": {
    "code": "#include<iostream>\nusing namespace std;\nint rev(long long n);\nbool ifrev(long long n);\nint huiwen(long long& n);\nint main(){\n    long long n;\n    cin >> n;\n    long long num = huiwen(n);\n    cout << num <<\" \" << n ;\n    return 0;\n}\nint rev(long long n){\n    int res = 0;\n    while(n > 0){\n        res = res * 10 + n % 10;\n        n /= 10;\n    }\n    return res;\n}\nbool ifrev(long long n){\n    if(n == rev(n)) return 1;\n    return 0;\n}\nint huiwen(long long& n){\n     int cnt = 0;\n     while(ifrev(n) == 0){\n        n += rev(n);\n        cnt += 1;\n     }\n     return cnt;\n}"
  },
  "eoj728-1065": {
    "code": "#include <stdio.h>\n#include <stdlib.h>\n/*\n**************************************************************/\n/*                                                             */\n/*  DON'T MODIFY main function ANYWAY!                         */\n/*                                                             */\n/***************************************************************/\n#define N 10\n/********** Specification of transpose **********/\nvoid Transpose(void *a, int n)\n{\n    int *p = static_cast<int*>(a);\n    for (int i = 0; i < n; ++i)\n        for (int j = i + 1; j < n; ++j) {\n            int tmp     = p[i * n + j];\n            p[i * n + j] = p[j * n + i];\n            p[j * n + i] = tmp;\n        }\n}\n/***************************************************************/\nint main()\n{   int *a,n,i; scanf(\"%d\",&n);\n    a=(int*)malloc(n*n*sizeof(int));\n    for (i=0;i<n*n;i++) scanf(\"%d\",a+i);\n    Transpose(a,n);\n    for (i=0;i<n*n;i++)\n    { printf(\"%d \",a[i]); if ((i+1)%n==0) printf(\"\\n\"); }\n    free(a);\n    return 0;\n}"
  },
  "eoj728-1066": {
    "code": "#include<iostream>\n#include<algorithm>\n#include<vector>\nusing namespace std;\nstruct point{long long int x,y;};\nunsigned long long Manhaton(const point& a){\n    unsigned long long d;\n    d = llabs(a.x) + llabs(a.y);\n    return d;\n}\nbool cmp(const point& a,const point& b){\n    if(Manhaton(a) != Manhaton(b))\n    return Manhaton(a) > Manhaton(b);\n    else{\n        if(a.x != b.x) return a.x < b.x;\n        return a.y < b.y;\n    }\n}\nint main(){\n    int n;\n    cin >> n;\n    vector<point> Point(n);\n    for(int i = 0 ; i < n ; i++){\n        long long x,y;\n        cin >> x >> y;\n        Point[i].x = x;\n        Point[i].y = y;\n    }\n    sort(Point.begin(),Point.end(),cmp);\n    for(int i = 0 ; i < n ;i++){\n        cout << \"(\" <<Point[i].x << \",\" << Point[i].y << \")\";\n    }\n  return 0;\n}"
  },
  "eoj728-1067": {
    "code": "#include<iostream>\n#include<vector>\n#include<algorithm>\nusing namespace std;\nstruct line{\n    vector<long long> data;\n    int linenum;\n};\nint highest(long long n){\n    long long res;\n    res = n <= 0 ? -n : n;\n    while(res >= 10){\n        res /= 10;\n    }\n    return res;\n}\nbool cmp1(long long e1,long long e2){\n    if(highest(e1) != highest(e2))\n    return highest(e1) > highest(e2);\n    else return e1 < e2;\n}\n\nint cntline(line a){\n    int cnt = 0;\n    for(int i = 1 ; i < a.data.size() ; i++){\n        if (a.data[i] == a.data[i - 1]){\n            cnt++;\n        }\n    }\n    return cnt;\n}\nbool cmp2(const line& a,const line& b){\n    if(cntline(a) != cntline(b)){\n        return cntline(a) < cntline(b);\n    }\n    else{\n        return a.linenum < b.linenum;\n    }\n}\nint main(){\n    int m,n;\n    cin >> n >> m;\n    vector<line> matrix(n);\n    for(int i = 0 ; i < n ; i++){\n        for(int j = 0 ; j < m ; j ++){\n            int t;\n            scanf(\"%d\",&t);\n            matrix[i].data.push_back(t);\n        }\n        matrix[i].linenum = i;\n    }\n    for(int i = 0 ; i < n ; i++){\n        sort(matrix[i].data.begin(),matrix[i].data.end(),cmp1);\n    }\n    sort(matrix.begin(),matrix.end(),cmp2) ;\n    for(int i= 0 ; i < n ; i++){\n        cout << matrix[i].data[0] << \" \";\n        for(int j = 1 ; j < m ; j++){\n            if(matrix[i].data[j] != matrix[i].data[j - 1]){\n                cout << matrix[i].data[j] << \" \";\n            }\n        }\n        cout << \"\\n\";\n    }\n    return 0;\n}"
  },
  "eoj728-1068": {
    "code": "#include <cstdio>\n#include <algorithm>\nusing namespace std;\ntypedef struct {\n    long long num;\n    char name[15];\n    int score[3];\n} STUDENT;\nSTUDENT* Input(int n)\n{\n    STUDENT *ps = new STUDENT[n];\n    for (int i = 0; i < n; ++i)\n        scanf(\"%lld %s %d %d %d\",\n              &ps[i].num, ps[i].name,\n              &ps[i].score[0], &ps[i].score[1], &ps[i].score[2]);\n    return ps;\n}\n\nvoid Sort(STUDENT *ps, int n)\n{\n    sort(ps, ps + n, [](const STUDENT &a, const STUDENT &b) {\n        int sa = a.score[0] + a.score[1] + a.score[2];\n        int sb = b.score[0] + b.score[1] + b.score[2];\n        if (sa != sb) return sa > sb;   // \u0000\u0000\u0000\u0000\u0000\n        return a.num < b.num;           // \u0000\u0000\u0000\u0000\n    });\n}\n#define N 100000\nint main() {\n    STUDENT* a = NULL;\n    int i, n;\n    scanf(\"%d\\n\", &n);\n    a = Input(n);\n    Sort(a, n);\n    for (i = 0; i < n; i++)\n        printf(\"%lld %s %d %d %d\\n\", a[i].num, a[i].name,\n               a[i].score[0], a[i].score[1], a[i].score[2]);\n    return 0;\n}"
  }
};
