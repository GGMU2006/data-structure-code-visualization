import { ALGORITHMS } from '@content/catalog/registry';

export interface G0Probe {
  id: string;
  title: string;
  category: string;
  sourceKind: 'course' | 'modern';
  entry: string;
  files: Record<string, string>;
  stdin: string;
  expectedOutput: string;
}

const QUOTA: Record<string, number> = {
  linear: 6,
  'stack-queue': 4,
  'array-string': 5,
  tree: 5,
  graph: 5,
  search: 3,
  sort: 5,
  dp: 6,
  greedy: 4,
  backtracking: 3,
  advanced: 2,
};

const COURSE = Object.entries(QUOTA).flatMap(([category, count]) =>
  ALGORITHMS.filter((meta) => meta.category === category)
    .slice(0, count)
    .map((meta) => {
      const preset = meta.input?.presets[meta.input.defaultIndex ?? 0];
      return {
        id: meta.id,
        title: meta.title,
        category: meta.category,
        sourceKind: 'course' as const,
        entry: meta.entry,
        files: meta.files,
        stdin: preset?.text ?? '',
        expectedOutput: meta.expectedOutput ?? '',
      };
    }),
);

function modern(
  id: string,
  title: string,
  stdin: string,
  expectedOutput: string,
  source: string,
): G0Probe {
  return {
    id,
    title,
    category: 'modern-oj',
    sourceKind: 'modern',
    entry: 'main.cpp',
    files: { 'main.cpp': source },
    stdin,
    expectedOutput,
  };
}

const MODERN: G0Probe[] = [
  modern('modern/pair-sort', 'vector<pair> + lambda', '3\n3 1\n1 2\n2 0\n', '1 2\n2 0\n3 1', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;vector<pair<int,int>> v;for(int i=0;i<n;i++){int a,b;cin>>a>>b;v.push_back({a,b});}sort(v.begin(),v.end(),[](auto&x,auto&y){return x.first<y.first;});for(auto&p:v)cout<<p.first<<" "<<p.second<<"\\n";}`),
  modern('modern/map-vector', 'map<string, vector<int>>', '3\na 1\na 2\nb 3\n', 'a:2\nb:1', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;map<string,vector<int>> m;for(int i=0;i<n;i++){string s;int x;cin>>s>>x;m[s].push_back(x);}for(auto&[k,v]:m)cout<<k<<":"<<v.size()<<"\\n";}`),
  modern('modern/set-unique', 'set 去重与有序输出', '6\n3 1 3 2 1 4\n', '1 2 3 4', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;set<int> s;for(int i=0;i<n;i++){int x;cin>>x;s.insert(x);}for(int x:s)cout<<x<<" ";}`),
  modern('modern/stack-brackets', 'stack 括号匹配', '3\n()\n(]\n((()))\n', 'YES\nNO\nYES', `#include <bits/stdc++.h>
using namespace std;
int main(){int T;cin>>T;while(T--){string s;cin>>s;stack<char> st;bool ok=true;for(char c:s){if(c=='('||c=='['||c=='{')st.push(c);else{if(st.empty()){ok=false;break;}char t=st.top();st.pop();if((c==')'&&t!='(')||(c==']'&&t!='[')||(c=='}'&&t!='{'))ok=false;}}if(!st.empty())ok=false;cout<<(ok?"YES":"NO")<<"\\n";}}`),
  modern('modern/queue-rotate', 'queue 轮转', '5 2\n1 2 3 4 5\n', '3 4 5 1 2', `#include <bits/stdc++.h>
using namespace std;
int main(){int n,k;cin>>n>>k;queue<int> q;for(int i=0;i<n;i++){int x;cin>>x;q.push(x);}for(int i=0;i<k;i++){q.push(q.front());q.pop();}while(!q.empty()){cout<<q.front()<<" ";q.pop();}}`),
  modern('modern/priority-queue', 'priority_queue 大根堆', '5\n3 1 5 2 4\n', '5 4 3 2 1', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;priority_queue<int> q;for(int i=0;i<n;i++){int x;cin>>x;q.push(x);}while(!q.empty()){cout<<q.top()<<" ";q.pop();}}`),
  modern('modern/struct-sort', 'struct + 自定义比较器', '3\n2 90\n1 80\n2 70\n', '1 80\n2 90\n2 70', `#include <bits/stdc++.h>
using namespace std;
struct Node{int id,score;};
int main(){int n;cin>>n;vector<Node> v(n);for(auto&x:v)cin>>x.id>>x.score;sort(v.begin(),v.end(),[](const Node&a,const Node&b){if(a.id!=b.id)return a.id<b.id;return a.score>b.score;});for(auto&x:v)cout<<x.id<<" "<<x.score<<"\\n";}`),
  modern('modern/stable-string', 'string 排序与稳定比较', '3\nbb\naa\ncc\n', 'aa\nbb\ncc', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;vector<string> v(n);for(auto&s:v)cin>>s;stable_sort(v.begin(),v.end());for(auto&s:v)cout<<s<<"\\n";}`),
  modern('modern/tuple', 'tuple 结构化绑定', '2\n1 2 3\n4 5 6\n', '5\n6', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;vector<tuple<int,int,int>> v;for(int i=0;i<n;i++){int a,b,c;cin>>a>>b>>c;v.push_back({a,b,c});}auto [a,b,c]=v[0];cout<<b+c<<"\\n";auto [d,e,f]=v[1];cout<<f<<"\\n";}`),
  modern('modern/bitset', 'bitset 位运算', '5\n', '2', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;bitset<8> b;b.set(n);b.set(1);cout<<b.count();}`),
  modern('modern/stringstream', 'stringstream 分词', '3\na b c\n', 'c b a', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;cin.ignore();string line;getline(cin,line);stringstream ss(line);vector<string> v;string s;while(ss>>s)v.push_back(s);for(int i=(int)v.size()-1;i>=0;i--)cout<<v[i]<<" ";}`),
  modern('modern/array-max', 'array + 范围 for', '5\n1 9 3 7 2\n', '9', `#include <bits/stdc++.h>
using namespace std;
int main(){int n;cin>>n;array<int,16> a{};for(int i=0;i<n;i++)cin>>a[i];int best=a[0];for(int x:a)best=max(best,x);cout<<best;}`),
];

/** G0 统一探针：48 个课程程序 + 12 个现代 STL/lambda/struct 最小程序。 */
export const G0_PROBES: G0Probe[] = [...COURSE, ...MODERN];
