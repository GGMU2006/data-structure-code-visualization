import type { ProblemSolution } from './types';

export const ECNU_EXTRA_SOLUTIONS: Record<string, ProblemSolution> = {
  'eoj-1816': {
    code: `#include <iostream>
using namespace std;

// @panel G kind=graphMatrix label=无向图 directed=0 weighted=0 n=n
int G[20][20];
int visited[20];

void dfs(int u, int n) {
    visited[u] = 1;
    for (int v = 0; v < n; v++) {
        if (G[u][v] && !visited[v]) dfs(v, n);
    }
}

int main() {
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) G[i][j] = 0;
    }
    for (int k = 0; k < m; k++) {
        int u, v;
        cin >> u >> v;
        u--;
        v--;
        G[u][v] = 1;
        G[v][u] = 1;
    }
    dfs(0, n);
    int count = 0;
    for (int i = 0; i < n; i++) count += visited[i];
    cout << (count == n ? "yes" : "no") << '\\n';
    return 0;
}`,
  },

  'eoj-1817': {
    code: `#include <iostream>
using namespace std;

// @panel G kind=graphMatrix label=无向带权图 directed=0 weighted=1 n=n
int G[20][20];

int main() {
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            G[i][j] = 0;
        }
    }
    for (int k = 0; k < m; k++) {
        int u, v, w;
        cin >> u >> v >> w;
        u--;
        v--;
        G[u][v] = w;
        G[v][u] = w;
    }
    int dist[20];
    int used[20] = {0};
    for (int i = 0; i < n; i++) dist[i] = 1000000000;
    dist[0] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!used[i] && (u == -1 || dist[i] < dist[u])) u = i;
        }
        if (u == -1) break;
        used[u] = 1;
        for (int v = 0; v < n; v++) {
            if (G[u][v] > 0 && dist[u] + G[u][v] < dist[v]) {
                dist[v] = dist[u] + G[u][v];
            }
        }
    }
    cout << (dist[n - 1] >= 1000000000 ? -1 : dist[n - 1]) << '\\n';
    return 0;
}`,
  },
};
