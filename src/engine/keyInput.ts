/** keydown イベントから必要な部分だけを取り出した形（テストしやすくするため） */
export interface KeyLike {
  key: string;
  isComposing?: boolean;
  keyCode?: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

/** IME がオンで変換中のキー入力か（isComposing / "Process" / keyCode 229） */
export function isImeKey(e: KeyLike): boolean {
  return e.isComposing === true || e.key === 'Process' || e.keyCode === 229;
}

/** お題の入力として扱うキーか（1文字のキーで、Ctrl/Alt/Meta なし） */
export function isTypingKey(e: KeyLike): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return e.key.length === 1;
}
