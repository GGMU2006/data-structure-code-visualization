import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { createTraceView } from '@shared/trace';
import { inferPanels } from '@/viz/inferPanels';
function trace(source: string, stdin = '') { return runC({ files: [{ id: 'main.cpp', path: 'main.cpp', source }], entry: 'main.cpp', language: 'cpp', stdin, limits: { maxTraceSteps: 8000, maxExecSteps: 200000, timeMs: 8000 } }); }
function output(source: string, stdin=''){ const r=trace(source,stdin); if(r.error) throw new Error(`${r.error.message} @${r.error.line}`); return r.output??''; }
function varAt(result: ReturnType<typeof trace>, name: string){ for(let i=result.steps.length-1;i>=0;i--){ const v=result.steps[i].frames.flatMap(f=>f.vars).find(x=>x.name===name); if(v) return {v,index:i}; } return null; }
function lastObject(source:string,name:string){ const r=trace(source); expect(r.error,r.error?.message).toBeUndefined(); const found=varAt(r,name); expect(found).toBeTruthy(); expect(found!.v.val.k).toBe('ref'); return createTraceView(r).objectAt(found!.index).get((found!.v.val as {id:number}).id); }
const preamble='#include <vector>\nusing namespace std;\n';
describe('受限 vector 常用子集',()=>{
 it('V01',()=>{const s=`${preamble}int main(){ vector<int> a(3,0); a[1]=7; for(int x:a) cout<<x<<" "; }`;expect(output(s)).toBe('0 7 0 ');const r=trace(s);const o=lastObject(s,'a');expect(o?.kind).toBe('vector');expect(o?.elems?.map(x=>x.k==='prim'?x.v:'?')).toEqual(['0','7','0']);expect(inferPanels(r).some(p=>p.id==='a'&&p.kind==='array')).toBe(true);});
 it('V02',()=>{expect(output(`${preamble}int main(){ vector<int> a{3,1,2}; sort(a.begin(),a.end()); for(int x:a) cout<<x; }`)).toBe('123');expect(output(`${preamble}int main(){ vector<int> a(3,1); for(int x:a) cout<<x; }`)).toBe('111');});
 it('V03',()=>expect(output(`${preamble}int main(){ vector<int> a{1,2}; vector<int> b=a; b[0]=9; cout<<a[0]<<b[0]; }`)).toBe('19'));
 it('V04',()=>{expect(output(`${preamble}int main(){ vector<int> a{1,2}; for(auto &x:a) x+=10; for(auto x:a) cout<<x<<","; }`)).toBe('11,12,');expect(output(`${preamble}int main(){ vector<int> a{1,2}; for(auto x:a) x+=10; cout<<a[0]<<a[1]; }`)).toBe('12');});
 it('V05',()=>expect(output(`${preamble}int main(){ vector<int> a{1,9}; a.resize(1); a.resize(3,7); for(int x:a) cout<<x; a.clear(); a.push_back(4); cout<<"|"<<a.size(); }`)).toBe('177|1'));
 it('V08',()=>{const s=`${preamble}int main(){ vector<vector<int>> dp(2, vector<int>(3,0)); dp[0][1]=7; for(int i=0;i<2;i++){for(int j=0;j<3;j++) cout<<dp[i][j]<<","; cout<<"|";} }`;expect(output(s)).toBe('0,7,0,|0,0,0,|');const r=trace(s);const o=lastObject(s,'dp');expect(o?.kind).toBe('matrix');expect(o?.rows?.map(x=>x.map(v=>v.k==='prim'?v.v:'?'))).toEqual([['0','7','0'],['0','0','0']]);expect(inferPanels(r).some(p=>p.id==='dp'&&p.kind==='matrix')).toBe(true);expect(inferPanels(r).find(p=>p.id==='dp')?.options.trim).toBeUndefined();});
 it('2d copy',()=>expect(output(`${preamble}int main(){ vector<vector<int>> a(2, vector<int>(2,0)); vector<vector<int>> b=a; b[0][0]=9; cout<<a[0][0]<<b[0][0]; }`)).toBe('09'));
 it('methods',()=>expect(output(`${preamble}int main(){ vector<int> a; cout<<a.empty()<<a.size(); a.push_back(3); a.push_back(5); cout<<"|"<<a.front()<<a.back()<<a.size(); a.pop_back(); cout<<"|"<<a.size(); }`)).toBe('10|352|1'));
 it('sort cmp',()=>expect(output(`${preamble}bool cmp(int a,int b){ return a>b; } int main(){ vector<int> a{1,3,2}; sort(a.begin(),a.end(),cmp); for(int x:a) cout<<x; }`)).toBe('321'));
 it('LCS',()=>{const s=`${preamble}int main(){ char x[]="ABC", y[]="AC"; int n=3,m=2; vector<vector<int>> dp(n+1, vector<int>(m+1,0)); for(int i=1;i<=n;i++){ for(int j=1;j<=m;j++){ if(x[i-1]==y[j-1]) dp[i][j]=dp[i-1][j-1]+1; else dp[i][j]=max(dp[i-1][j],dp[i][j-1]); } } cout<<dp[n][m]; }`;expect(output(s)).toBe('2');});
 it('knapsack',()=>expect(output(`${preamble}int main(){ int cap=5; int w[3]={2,3,4}, v[3]={3,4,5}; vector<vector<int>> dp(4, vector<int>(cap+1,0)); for(int i=1;i<=3;i++){ for(int j=0;j<=cap;j++){ if(j>=w[i-1]) dp[i][j]=max(dp[i-1][j],dp[i-1][j-w[i-1]]+v[i-1]); else dp[i][j]=dp[i-1][j]; } } cout<<dp[3][5]; }`)).toBe('7'));
 it('replay',()=>{const s=`${preamble}int main(){ vector<int> a(3,0); a[1]=7; }`;const r=trace(s);const found=varAt(r,'a');expect(found).toBeTruthy();const o=createTraceView(r).objectAt(found!.index).get((found!.v.val as {id:number}).id);expect(o?.elems?.length).toBe(3);});
 it('assign init list and row size',()=>{expect(output(`${preamble}int main(){ vector<int> a; a={3,1,2}; for(int x:a) cout<<x; }`)).toBe('312');expect(output(`${preamble}int main(){ vector<vector<int>> dp(2, vector<int>(3,0)); cout<<dp.size()<<dp[0].size(); }`)).toBe('23');});
 it('unsupported insert is explicit',()=>{const r=trace(`${preamble}int main(){ vector<int> a{1,2}; a.insert(a.begin(),9); }`);expect(r.error?.message).toContain('insert');});
 it('greater comparator is explicit',()=>{const r=trace(`${preamble}int main(){ vector<int> a{1,3,2}; sort(a.begin(),a.end(),greater<int>()); }`);expect(r.error?.message).toContain('greater');});
 it('vector reference declaration is explicit',()=>{const r=trace(`${preamble}int main(){ vector<int> a{1}; vector<int> &r=a; r[0]=2; }`);expect(r.error?.message).toContain('vector');expect(r.error?.message).toContain('引用');});
 it('std vector and const auto ref',()=>{const src=`${preamble}int main(){ std::vector<int> a(3,2); for(const auto &x:a) std::cout<<x; }`;expect(output(src)).toBe('222');});
 it('element budget checked before allocation',()=>{const r=trace(`${preamble}int main(){ vector<int> a(10001,0); }`);expect(r.error?.message).toContain('10000');});
});
