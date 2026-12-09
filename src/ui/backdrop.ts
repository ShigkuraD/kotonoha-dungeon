const DEFAULT = 'radial-gradient(ellipse at top, #241d45 0%, #12101f 60%)';

/** 画面全体の背景を切り替える（階層ごとの雰囲気づけ） */
export function setBackdrop(css: string = DEFAULT) {
  document.body.style.background = css;
}
