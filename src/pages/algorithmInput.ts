/** 返回用户上次保存的算法输入；没有则用预设。 */
export function savedAlgorithmInput(id: string, fallback: string): string {
  try {
    return localStorage.getItem(`codeverse:algo-input:${id}`) ?? fallback;
  } catch {
    return fallback;
  }
}
