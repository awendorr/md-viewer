// Theme definitions. Every theme defines every variable in VARS so the
// customization panel can show and override each one.

export const VAR_GROUPS = [
  {
    id: 'base',
    vars: ['bg', 'fg', 'muted', 'heading', 'link', 'border', 'borderMuted', 'selection', 'hr'],
  },
  {
    id: 'ui',
    vars: ['uiBg', 'uiFg', 'uiBorder', 'uiHover', 'accent', 'accentFg'],
  },
  {
    id: 'elements',
    vars: ['codeInlineBg', 'codeInlineFg', 'preBg', 'preFg', 'quoteFg', 'quoteBorder', 'tableHeaderBg', 'tableStripe', 'markBg', 'markFg'],
  },
  {
    id: 'alerts',
    vars: ['note', 'tip', 'important', 'warning', 'caution'],
  },
  {
    id: 'syntax',
    vars: ['hlKeyword', 'hlString', 'hlComment', 'hlNumber', 'hlTitle', 'hlAttr', 'hlBuiltIn', 'hlVariable', 'hlType', 'hlMeta', 'hlTag', 'hlRegexp', 'hlAdditionFg', 'hlAdditionBg', 'hlDeletionFg', 'hlDeletionBg'],
  },
];

export const VARS = VAR_GROUPS.flatMap((g) => g.vars);

export function cssVarName(key) {
  return '--md-' + key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
}

const githubDark = {
  dark: true,
  bg: '#0d1117', fg: '#f0f6fc', muted: '#9198a1', heading: '#f0f6fc', link: '#4493f8',
  border: '#3d444d', borderMuted: '#3d444db3', selection: '#264f78', hr: '#3d444d',
  uiBg: '#010409', uiFg: '#f0f6fc', uiBorder: '#3d444d', uiHover: '#656c7633', accent: '#1f6feb', accentFg: '#ffffff',
  codeInlineBg: '#656c7633', codeInlineFg: '#f0f6fc', preBg: '#151b23', preFg: '#f0f6fc',
  quoteFg: '#9198a1', quoteBorder: '#3d444d', tableHeaderBg: '#0d1117', tableStripe: '#151b23',
  markBg: '#bb800926', markFg: '#f0f6fc',
  note: '#4493f8', tip: '#3fb950', important: '#ab7df8', warning: '#d29922', caution: '#f85149',
  hlKeyword: '#ff7b72', hlString: '#a5d6ff', hlComment: '#9198a1', hlNumber: '#79c0ff', hlTitle: '#d2a8ff',
  hlAttr: '#79c0ff', hlBuiltIn: '#ffa657', hlVariable: '#ffa657', hlType: '#ff7b72', hlMeta: '#79c0ff',
  hlTag: '#7ee787', hlRegexp: '#a5d6ff', hlAdditionFg: '#aff5b4', hlAdditionBg: '#033a16',
  hlDeletionFg: '#ffdcd7', hlDeletionBg: '#67060c',
};

const githubLight = {
  dark: false,
  bg: '#ffffff', fg: '#1f2328', muted: '#59636e', heading: '#1f2328', link: '#0969da',
  border: '#d1d9e0', borderMuted: '#d1d9e0b3', selection: '#b6e3ff', hr: '#d1d9e0',
  uiBg: '#f6f8fa', uiFg: '#1f2328', uiBorder: '#d1d9e0', uiHover: '#818b981a', accent: '#0969da', accentFg: '#ffffff',
  codeInlineBg: '#818b981f', codeInlineFg: '#1f2328', preBg: '#f6f8fa', preFg: '#1f2328',
  quoteFg: '#59636e', quoteBorder: '#d1d9e0', tableHeaderBg: '#ffffff', tableStripe: '#f6f8fa',
  markBg: '#fff8c5', markFg: '#1f2328',
  note: '#0969da', tip: '#1a7f37', important: '#8250df', warning: '#9a6700', caution: '#d1242f',
  hlKeyword: '#cf222e', hlString: '#0a3069', hlComment: '#59636e', hlNumber: '#0550ae', hlTitle: '#8250df',
  hlAttr: '#0550ae', hlBuiltIn: '#953800', hlVariable: '#953800', hlType: '#cf222e', hlMeta: '#0550ae',
  hlTag: '#116329', hlRegexp: '#0a3069', hlAdditionFg: '#116329', hlAdditionBg: '#dafbe1',
  hlDeletionFg: '#82071e', hlDeletionBg: '#ffebe9',
};

const githubDimmed = {
  ...githubDark,
  bg: '#212830', fg: '#d1d7e0', muted: '#9198a1', heading: '#d1d7e0', link: '#478be6',
  border: '#3d444d', borderMuted: '#3d444db3', selection: '#2e4a6b', hr: '#3d444d',
  uiBg: '#151b23', uiFg: '#d1d7e0', uiBorder: '#3d444d', accent: '#316dca',
  codeInlineBg: '#656c7633', codeInlineFg: '#d1d7e0', preBg: '#262c36', preFg: '#d1d7e0',
  tableHeaderBg: '#212830', tableStripe: '#262c36', markFg: '#d1d7e0',
  note: '#478be6', tip: '#57ab5a', important: '#986ee2', warning: '#c69026', caution: '#e5534b',
  hlKeyword: '#f47067', hlString: '#96d0ff', hlComment: '#768390', hlNumber: '#6cb6ff', hlTitle: '#dcbdfb',
  hlAttr: '#6cb6ff', hlBuiltIn: '#f69d50', hlVariable: '#f69d50', hlType: '#f47067', hlMeta: '#6cb6ff',
  hlTag: '#8ddb8c', hlRegexp: '#96d0ff', hlAdditionFg: '#b4f1b4', hlAdditionBg: '#1b4721',
  hlDeletionFg: '#ffd8d3', hlDeletionBg: '#78191b',
};

const sepia = {
  dark: false,
  bg: '#f4ecd8', fg: '#433422', muted: '#7a6650', heading: '#3a2c1c', link: '#9c4f1a',
  border: '#d8c8a8', borderMuted: '#e2d5b9', selection: '#e3cf9f', hr: '#d8c8a8',
  uiBg: '#ece2c8', uiFg: '#433422', uiBorder: '#d8c8a8', uiHover: '#c9b28a40', accent: '#9c4f1a', accentFg: '#fff8ea',
  codeInlineBg: '#e6d9bb', codeInlineFg: '#433422', preBg: '#ede3cb', preFg: '#433422',
  quoteFg: '#7a6650', quoteBorder: '#cdb98f', tableHeaderBg: '#ece2c8', tableStripe: '#efe6cf',
  markBg: '#f0d48a', markFg: '#433422',
  note: '#3a6ea5', tip: '#4f7a28', important: '#7a4fa0', warning: '#a86b00', caution: '#b23a2a',
  hlKeyword: '#a33a2a', hlString: '#4f6b1f', hlComment: '#93806a', hlNumber: '#2f5f8f', hlTitle: '#7a3f8a',
  hlAttr: '#2f5f8f', hlBuiltIn: '#a8590f', hlVariable: '#a8590f', hlType: '#a33a2a', hlMeta: '#2f5f8f',
  hlTag: '#3f6f2f', hlRegexp: '#4f6b1f', hlAdditionFg: '#2f5a1a', hlAdditionBg: '#dbe8c0',
  hlDeletionFg: '#7a1f12', hlDeletionBg: '#f1cdbf',
};

const solarizedLight = {
  dark: false,
  bg: '#fdf6e3', fg: '#586e75', muted: '#93a1a1', heading: '#073642', link: '#268bd2',
  border: '#e4dcc4', borderMuted: '#eee8d5', selection: '#eee8d5', hr: '#e4dcc4',
  uiBg: '#eee8d5', uiFg: '#586e75', uiBorder: '#e4dcc4', uiHover: '#93a1a133', accent: '#268bd2', accentFg: '#fdf6e3',
  codeInlineBg: '#eee8d5', codeInlineFg: '#586e75', preBg: '#eee8d5', preFg: '#586e75',
  quoteFg: '#93a1a1', quoteBorder: '#d6ccb0', tableHeaderBg: '#eee8d5', tableStripe: '#f5eedb',
  markBg: '#f5e2a0', markFg: '#073642',
  note: '#268bd2', tip: '#859900', important: '#6c71c4', warning: '#b58900', caution: '#dc322f',
  hlKeyword: '#859900', hlString: '#2aa198', hlComment: '#93a1a1', hlNumber: '#d33682', hlTitle: '#268bd2',
  hlAttr: '#b58900', hlBuiltIn: '#cb4b16', hlVariable: '#b58900', hlType: '#b58900', hlMeta: '#cb4b16',
  hlTag: '#268bd2', hlRegexp: '#2aa198', hlAdditionFg: '#859900', hlAdditionBg: '#eef3d0',
  hlDeletionFg: '#dc322f', hlDeletionBg: '#fbe0d8',
};

const solarizedDark = {
  ...solarizedLight,
  dark: true,
  bg: '#002b36', fg: '#93a1a1', muted: '#657b83', heading: '#eee8d5', link: '#268bd2',
  border: '#0e4452', borderMuted: '#073642', selection: '#0e4452', hr: '#0e4452',
  uiBg: '#00212b', uiFg: '#93a1a1', uiBorder: '#0e4452', uiHover: '#586e7533', accent: '#268bd2', accentFg: '#fdf6e3',
  codeInlineBg: '#073642', codeInlineFg: '#93a1a1', preBg: '#073642', preFg: '#93a1a1',
  quoteFg: '#657b83', quoteBorder: '#0e4452', tableHeaderBg: '#073642', tableStripe: '#04313c',
  markBg: '#b5890040', markFg: '#eee8d5',
  hlComment: '#657b83', hlAdditionBg: '#1f3a10', hlDeletionBg: '#4a1512',
};

const nord = {
  dark: true,
  bg: '#2e3440', fg: '#d8dee9', muted: '#8a93a6', heading: '#eceff4', link: '#88c0d0',
  border: '#434c5e', borderMuted: '#3b4252', selection: '#434c5e', hr: '#434c5e',
  uiBg: '#272c36', uiFg: '#d8dee9', uiBorder: '#3b4252', uiHover: '#4c566a66', accent: '#5e81ac', accentFg: '#eceff4',
  codeInlineBg: '#3b4252', codeInlineFg: '#e5e9f0', preBg: '#3b4252', preFg: '#d8dee9',
  quoteFg: '#8a93a6', quoteBorder: '#4c566a', tableHeaderBg: '#3b4252', tableStripe: '#323946',
  markBg: '#ebcb8b40', markFg: '#eceff4',
  note: '#81a1c1', tip: '#a3be8c', important: '#b48ead', warning: '#ebcb8b', caution: '#bf616a',
  hlKeyword: '#81a1c1', hlString: '#a3be8c', hlComment: '#7b88a1', hlNumber: '#b48ead', hlTitle: '#88c0d0',
  hlAttr: '#8fbcbb', hlBuiltIn: '#8fbcbb', hlVariable: '#d8dee9', hlType: '#8fbcbb', hlMeta: '#5e81ac',
  hlTag: '#81a1c1', hlRegexp: '#ebcb8b', hlAdditionFg: '#a3be8c', hlAdditionBg: '#a3be8c26',
  hlDeletionFg: '#bf616a', hlDeletionBg: '#bf616a26',
};

const dracula = {
  dark: true,
  bg: '#282a36', fg: '#f8f8f2', muted: '#a0a8cd', heading: '#f8f8f2', link: '#8be9fd',
  border: '#44475a', borderMuted: '#3a3c4e', selection: '#44475a', hr: '#44475a',
  uiBg: '#21222c', uiFg: '#f8f8f2', uiBorder: '#44475a', uiHover: '#6272a440', accent: '#bd93f9', accentFg: '#282a36',
  codeInlineBg: '#44475a', codeInlineFg: '#f8f8f2', preBg: '#21222c', preFg: '#f8f8f2',
  quoteFg: '#a0a8cd', quoteBorder: '#6272a4', tableHeaderBg: '#21222c', tableStripe: '#2d2f3d',
  markBg: '#f1fa8c40', markFg: '#f8f8f2',
  note: '#8be9fd', tip: '#50fa7b', important: '#bd93f9', warning: '#ffb86c', caution: '#ff5555',
  hlKeyword: '#ff79c6', hlString: '#f1fa8c', hlComment: '#6272a4', hlNumber: '#bd93f9', hlTitle: '#50fa7b',
  hlAttr: '#50fa7b', hlBuiltIn: '#8be9fd', hlVariable: '#f8f8f2', hlType: '#8be9fd', hlMeta: '#ff79c6',
  hlTag: '#ff79c6', hlRegexp: '#f1fa8c', hlAdditionFg: '#50fa7b', hlAdditionBg: '#50fa7b1f',
  hlDeletionFg: '#ff5555', hlDeletionBg: '#ff55551f',
};

export const THEMES = {
  'github-dark': githubDark,
  'github-light': githubLight,
  'github-dark-dimmed': githubDimmed,
  sepia,
  'solarized-light': solarizedLight,
  'solarized-dark': solarizedDark,
  nord,
  dracula,
};

export const THEME_IDS = Object.keys(THEMES);
