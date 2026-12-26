/**
 * 美化工作台（真·融合一体版 · 全量导出优先从服务端直读完整主题JSON防止丢失CSS v68）
 * 入口：酒馆魔棒菜单 -> 「美化工作台」（自带悬浮球、拖拽缩放、日夜间切换）
 * 侧边栏 6 大融合页面：
 * 1. CSS（代码高亮、自动补全、快捷符号、撤回/重做/重置）
 * 2. 颜色（可视化调色盘、页面元素高亮定位）
 * 3. 图源（CSS 图片/SVG 扫描、WebP 本地替换、图床链接一键替换、预设与清理）
 * 4. 主题（融合中心：主题分类与批量管理 / 角色卡绑定美化 / 主题背景绑定 / 批量导入）
 * 5. 笔记（分类备忘录）
 * 6. 设置（字体/图标/符号栏/补全库/分类与绑定全量备份导入导出）
 */
(function () {
  'use strict';
  const topWin = (window.parent && window.parent.document) ? window.parent : window;
  if (typeof topWin.__USB_SUITE_CLEANUP__ === 'function') {
    try { topWin.__USB_SUITE_CLEANUP__(); } catch (_) {}
  }
  topWin.__USB_SUITE_CLEANUP__ = () => {
    topWin.__USB_QCE_SETTINGS_BOUND__ = false;
    if (topWin.__USB_QCE_CM_RO__) {
      try { topWin.__USB_QCE_CM_RO__.disconnect(); } catch (_) {}
      topWin.__USB_QCE_CM_RO__ = null;
    }
    if (topWin.__USB_QCE_VP_HANDLER__ && topWin.visualViewport) {
      try { topWin.visualViewport.removeEventListener('resize', topWin.__USB_QCE_VP_HANDLER__); } catch (_) {}
      topWin.__USB_QCE_VP_HANDLER__ = null;
    }
    if (topWin.$) {
      try { topWin.$(topWin).off('resize.quickcss'); } catch (_) {}
      try { topWin.$(topWin.document).off('.quickcss'); } catch (_) {}
      try { topWin.$('#themes', topWin.document).off('change.quickcss_theme'); } catch (_) {}
    }
    if (topWin.__USB_THEME_SYNC_TIMERS__) {
      topWin.__USB_THEME_SYNC_TIMERS__.forEach((t) => clearTimeout(t));
      topWin.__USB_THEME_SYNC_TIMERS__ = [];
    }
    if (topWin.__USB_QCE_SYNC_TIMER__) {
      clearInterval(topWin.__USB_QCE_SYNC_TIMER__);
      topWin.__USB_QCE_SYNC_TIMER__ = null;
    }
    if (topWin.__USB_QCE_THEME_POLL_TIMER__) {
      clearInterval(topWin.__USB_QCE_THEME_POLL_TIMER__);
      topWin.__USB_QCE_THEME_POLL_TIMER__ = null;
    }
    if (topWin.__USB_QCE_HINTS_OBS__) {
      try { topWin.__USB_QCE_HINTS_OBS__.disconnect(); } catch (_) {}
      topWin.__USB_QCE_HINTS_OBS__ = null;
    }
    if (typeof topWin.__USB_BGB_CLEANUP__ === 'function') {
      try { topWin.__USB_BGB_CLEANUP__(); } catch (_) {}
    }
    if (typeof topWin.__USB_CHAR_BIND_CLEANUP__ === 'function') {
      try { topWin.__USB_CHAR_BIND_CLEANUP__(); } catch (_) {}
    }
    if (typeof topWin.__USB_MS_CLEANUP__ === 'function') {
      try { topWin.__USB_MS_CLEANUP__(); } catch (_) {}
    }
    try {
      const pDoc = topWin.document;
      ['quick-css-overlay', 'quick-css-floating-ball', 'quick-css-styles'].forEach((id) => {
        const el = pDoc.getElementById(id);
        if (el) el.remove();
      });
    } catch (_) {}
  };

  (() => {
  'use strict';

  // ========== 常量定义 ==========
  const STUDIO_VERSION = 'v68';
  let hasShownVersionToast = false;
  function showStudioVersionToast(force = false) {
    if (!force && hasShownVersionToast) return;
    hasShownVersionToast = true;
    try {
      const pWin = window.parent || window;
      const isCloud = typeof pWin.__USB_CLOUD_FORCE_UPDATE__ === 'function';
      const modeText = isCloud ? 'GitHub 云端版' : '本地离线版';
      const t = pWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
      if (t && typeof t.info === 'function') {
        t.info(`当前使用版本：${STUDIO_VERSION}（${modeText}）`, '美化工作台');
      }
    } catch (_) {}
  }

  const BUTTON_ID = 'quick-css-ext-button';
  const OVERLAY_ID = 'quick-css-overlay';
  const PANEL_ID = 'quick-css-panel';
  const EDITOR_CONTAINER_ID = 'quick-css-editor';
  const PALETTE_CONTAINER_ID = 'quick-css-palette';
  const MEMO_CONTAINER_ID = 'quick-css-memo';
  const CLOSE_BUTTON_ID = 'quick-css-close-btn';
  const MINIMIZE_BUTTON_ID = 'quick-css-minimize-btn';
  const TOOLBAR_COLLAPSE_BTN_ID = 'quick-css-toolbar-collapse-btn';
  const THEME_TOGGLE_BTN_ID = 'quick-css-theme-toggle-btn';
  const FULLSCREEN_TOGGLE_BTN_ID = 'quick-css-fullscreen-toggle-btn';
  const SIDEBAR_TOGGLE_BTN_ID = 'quick-css-sidebar-toggle-btn';
  const FLOATING_BALL_ID = 'quick-css-floating-ball';
  const STYLE_ID = 'quick-css-styles';
  const NATIVE_CSS_TEXTAREA_ID = 'customCSS';

  const COLOR_REGEX = /(#[0-9a-fA-F]{3,8}|rgba?\([\d\s,.\/%]+\)|hsla?\([\d\s,.\/%]+\)|transparent|white|black|red|green|blue|yellow|cyan|magenta|gray|grey|orange|pink|purple|brown|silver|gold|navy|olive|teal)/gi;
  const CSS_BLOCK_REGEX = /([^{]+)\{([^}]+)\}/g;

  // ========== 默认配置及变量定义 ==========
  const DEFAULT_SETTINGS = {
    fontSize: 14,
    uiFontSize: 14,
    iconSize: 14,
    symSize: 13,
    acVariables: ``,
    acProperties: ``,
    acValues: ``,
    acFunctions: ``,
    symbols: [
      { display: '#', insert: '#', loc: 'main' },
      { display: '.', insert: '.', loc: 'main' },
      { display: ',', insert: ',', loc: 'main' },
      { display: '{}', insert: '{}', loc: 'main' },
      { display: ':', insert: ':', loc: 'main' },
      { display: ';', insert: ';', loc: 'main' },
      { display: '!', insert: '!important', loc: 'main' },
      { display: '()', insert: '()', loc: 'more' },
      { display: '[]', insert: '[]', loc: 'more' },
      { display: '""', insert: '""', loc: 'more' },
      { display: '-', insert: '-', loc: 'more' },
      { display: '%', insert: '%', loc: 'more' },
      { display: '_', insert: '_', loc: 'more' },
      { display: '/*  */', insert: '/*  */', loc: 'more' }
    ]
  };

  let appSettings = {};
  let codeEditorInstance = null;
  let isDragging = false;
  let panelOffsetX = 0, panelOffsetY = 0;
  let isResizing = false;
  let resizeDirection = '';
  let hasUserResized = false;
  let isFullscreenMode = false;
  let savedPanelGeometry = null;
  let syncTimeout = null;
  let isSelectionMode = false;
  let activeLineHandle = null; 
  let lastScrollInfo = { left: 0, top: 0 }; 
  let currentEditingMemoId = null;
  let currentEditingAcType = null;
  let lastEditTime = 0; 
  
  let isBallDragging = false;
  let ballStartX, ballStartY;
  let ballOffsetX = 0, ballOffsetY = 0;

  let lastScreenWidth = 0;
  let isCurrentlySmallScreen = (window.innerWidth || document.documentElement.clientWidth) <= 850;
  let desktopPanelState = { w: '', h: '', l: '', t: '' };
  let desktopBallState = { l: '', t: '' };
  
  let initialSessionCss = null;
  let lastSyncedCss = '';
  let braceMarks = [];

  const DEFAULT_MEMO_DATA = [];
  let memoData = [];

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const log = (message, ...args) => console.log(`[QuickCSSEditor] ${message}`, ...args);

  // ========== 颜色转换工具 ==========
  function parseColor(c) {
      const div = window.parent.document.createElement('div');
      div.style.color = c;
      window.parent.document.body.appendChild(div);
      const rgb = window.getComputedStyle(div).color;
      window.parent.document.body.removeChild(div);
      const match = rgb.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s\/]+([\d.]+))?\s*\)/);
      if (!match) return null;
      return {
          r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]),
          a: match[4] !== undefined ? parseFloat(match[4]) : 1
      };
  }

  function toHex(cObj) {
      const toHexStr = n => Math.round(n).toString(16).padStart(2, '0');
      if (cObj.a === 1) return `#${toHexStr(cObj.r)}${toHexStr(cObj.g)}${toHexStr(cObj.b)}`;
      return `#${toHexStr(cObj.r)}${toHexStr(cObj.g)}${toHexStr(cObj.b)}${toHexStr(cObj.a * 255)}`;
  }

  function toRgba(cObj) {
      if (cObj.a === 1) return `rgb(${cObj.r}, ${cObj.g}, ${cObj.b})`;
      return `rgba(${cObj.r}, ${cObj.g}, ${cObj.b}, ${cObj.a})`;
  }

  function toHsla(cObj) {
      let r = cObj.r / 255, g = cObj.g / 255, b = cObj.b / 255;
      let max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h, s, l = (max + min) / 2;
      if (max === min) { h = s = 0; }
      else {
          let d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
              case r: h = (g - b) / d + (g < b ? 6 : 0); break;
              case g: h = (b - r) / d + 2; break;
              case b: h = (r - g) / d + 4; break;
          }
          h /= 6;
      }
      h = Math.round(h * 360); s = Math.round(s * 100); l = Math.round(l * 100);
      if (cObj.a === 1) return `hsl(${h}, ${s}%, ${l}%)`;
      return `hsla(${h}, ${s}%, ${l}%, ${cObj.a})`;
  }

  function autoFitPanelWidth() {
    const parentDoc = window.parent.document;
    const panel = parentDoc.getElementById(PANEL_ID);
    if (!panel) return;
    const screenWidth = window.parent.innerWidth || window.innerWidth;
    const screenHeight = window.parent.innerHeight || window.innerHeight;
    
    if (isMobile && lastScreenWidth > 0 && Math.abs(screenWidth - lastScreenWidth) < 50) {
        return; 
    }
    lastScreenWidth = screenWidth;

    let targetWidth, leftPos;
    if (isMobile) {
      targetWidth = screenWidth * 0.95;
      panel.style.height = Math.round(screenHeight * 0.72) + 'px';
    } else {
      targetWidth = Math.min(1200, screenWidth * 0.92);
      panel.style.height = Math.min(850, screenHeight * 0.85) + 'px';
    }
    
    leftPos = (screenWidth - targetWidth) / 2;
    panel.style.width = `${targetWidth}px`;
    panel.style.left = `${leftPos}px`;
    
    if (!hasUserResized) {
        panel.style.top = '60px';
    }
  }

  function blurActiveInput() {
    try {
      const pDoc = window.parent && window.parent.document ? window.parent.document : document;
      const ae = pDoc.activeElement;
      if (ae && ae !== pDoc.body && typeof ae.blur === 'function') ae.blur();
    } catch (_) {}
    try {
      if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    } catch (_) {}
  }

  function getNativeCssEl() {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    return (
      pDoc.getElementById(NATIVE_CSS_TEXTAREA_ID) ||
      pDoc.getElementById('CustomCSS') ||
      pDoc.getElementById('custom_css') ||
      pDoc.querySelector('#CustomCSS-textAreaBlock textarea') ||
      null
    );
  }

  function getNativeCssText() {
    const el = getNativeCssEl();
    if (el && typeof el.value === 'string' && el.value.length > 0) return el.value;
    try {
      const pWin = window.parent || window;
      const stCtx = (pWin.SillyTavern && typeof pWin.SillyTavern.getContext === 'function') ? pWin.SillyTavern.getContext() : null;
      const pu = (stCtx && stCtx.powerUserSettings) || pWin.power_user || (typeof power_user !== 'undefined' ? power_user : null);
      if (pu && typeof pu.custom_css === 'string' && pu.custom_css.length > 0) return pu.custom_css;
    } catch (_) {}
    return el ? (el.value || '') : '';
  }

  function loadScript(url, parentDoc) {
    return new Promise((resolve, reject) => {
      const script = parentDoc.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = reject;
      parentDoc.head.appendChild(script);
    });
  }

  function loadStylesheet(url, parentDoc) {
    return new Promise((resolve) => {
      if (parentDoc.querySelector(`link[href="${url}"]`)) return resolve();
      const link = parentDoc.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.setAttribute('data-usb-cm', '1');
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      link.onload = finish;
      link.onerror = finish;
      setTimeout(finish, 3000);
      parentDoc.head.appendChild(link);
    });
  }

  let cmAssetsPromise = null;
  function ensureCodeMirrorLoaded() {
    const parentDoc = window.parent.document;
    const codemirrorBaseUrl = 'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.15/';
    const cssReady = Boolean(parentDoc.querySelector('link[data-usb-cm="1"]'));
    if (window.parent.CodeMirror && cssReady) return Promise.resolve(true);
    if (cmAssetsPromise) return cmAssetsPromise;

    cmAssetsPromise = (async () => {
      try {
        const cssTask = Promise.all([
          loadStylesheet(`${codemirrorBaseUrl}codemirror.min.css`, parentDoc),
          loadStylesheet(`${codemirrorBaseUrl}theme/material-darker.min.css`, parentDoc),
          loadStylesheet(`${codemirrorBaseUrl}addon/hint/show-hint.min.css`, parentDoc),
        ]);
        const jsTask = (async () => {
          if (!window.parent.CodeMirror) {
            await loadScript(`${codemirrorBaseUrl}codemirror.min.js`, parentDoc);
          }
          await Promise.all([
            loadScript(`${codemirrorBaseUrl}mode/css/css.min.js`, parentDoc),
            loadScript(`${codemirrorBaseUrl}addon/hint/show-hint.min.js`, parentDoc),
          ]);
        })();
        await Promise.all([cssTask, jsTask]);
        return true;
      } catch (error) {
        cmAssetsPromise = null;
        try { toastr.error('CSS编辑器依赖库加载失败'); } catch (_) {}
        return false;
      }
    })();
    return cmAssetsPromise;
  }

  function injectBaseStyles(force = false) {
    const parentDoc = window.parent.document;
    let styleEl = parentDoc.getElementById(STYLE_ID);
    if (styleEl && !force && styleEl.dataset.v68 === '1') return;

    const styles = `

      @keyframes vce-target-glow {
          0% { box-shadow: 0 0 15px 5px rgba(255, 0, 127, 0.8), inset 0 0 15px 5px rgba(255, 0, 127, 0.8); outline: 4px solid rgba(255, 0, 127, 1); filter: brightness(1.2); }
          50% { box-shadow: 0 0 30px 10px rgba(255, 0, 127, 0.3), inset 0 0 30px 10px rgba(255, 0, 127, 0.3); outline: 4px solid rgba(255, 0, 127, 0.5); filter: brightness(1); }
          100% { box-shadow: 0 0 15px 5px rgba(255, 0, 127, 0.8), inset 0 0 15px 5px rgba(255, 0, 127, 0.8); outline: 4px solid rgba(255, 0, 127, 1); filter: brightness(1.2); }
      }
      .vce-highlight-target {
          outline: 4px solid #ff007f !important;
          outline-offset: 2px !important;
          animation: vce-target-glow 1s ease-in-out 3 !important;
          z-index: 999999 !important;
          border-radius: 4px !important;
          transition: all 0.3s !important;
      }

      #${OVERLAY_ID} { position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 9999; display: none; pointer-events: none; }
      #${OVERLAY_ID}.vce-active { display: block; }
      
      #${PANEL_ID} *::-webkit-scrollbar { width: 8px; height: 8px; }
      #${PANEL_ID} *::-webkit-scrollbar-track { background: rgba(0,0,0,0.1); border-radius: 4px; }
      #${PANEL_ID} *::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 4px; }
      #${PANEL_ID} *::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.4); }
      #${PANEL_ID} * { -webkit-tap-highlight-color: transparent !important; }
      
      #${PANEL_ID} {
        --ui-font-size: 14px;
        --icon-size: 14px;
        --sym-size: 13px;
        width: 850px; background-color: #1e1e20; color: #ececec; border: 1px solid #333336; border-radius: 14px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05) !important; display: flex; flex-direction: column; pointer-events: auto;
        position: fixed; top: 60px; left: calc(50% - 425px); z-index: 10000; overflow: hidden;
        min-width: 320px; max-width: 95vw; max-height: 95vh;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif !important;
      }
      #${PANEL_ID} input:focus, #${PANEL_ID} textarea:focus { border-color: #3e5898 !important; box-shadow: 0 0 0 2px rgba(92,140,255,0.2) !important; }
      #${PANEL_ID} input, #${PANEL_ID} textarea { margin: 0 !important; box-shadow: none !important; font-family: inherit; }
      #${PANEL_ID} input[type="checkbox"] { -webkit-appearance: checkbox !important; appearance: auto !important; width: 16px !important; height: 16px !important; background-color: #252528 !important; border-radius: 4px !important; cursor: pointer !important; margin: 0 !important; position: static !important; opacity: 1 !important; outline: none !important; border: none !important; box-shadow: none !important; }
      #${PANEL_ID} .panel-top-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 15px; background: #1f1f22; border-bottom: 1px solid #3b3b3b; cursor: grab; flex-shrink: 0; user-select: none; }
      #${PANEL_ID} .panel-title-area { display: flex; align-items: center; gap: 5px; }
      #${PANEL_ID} .panel-title-area span { font-weight: 600; font-size: calc(var(--ui-font-size) + 1px); color: #ececec; letter-spacing: 0.7px; font-family: inherit; margin-top: -2px; }
      #${PANEL_ID} .panel-buttons { display: flex; gap: 8px; }
      #${PANEL_ID} .panel-body { display: flex; flex: 1 1 0%; min-height: 0; overflow: hidden; position: relative; }
      #${PANEL_ID} .panel-sidebar { position: absolute !important; top: 0 !important; left: 0 !important; bottom: 0 !important; width: 150px !important; background: #161618; border-right: 1px solid #333336; display: none !important; flex-direction: column !important; padding: 14px 10px; transform: translateX(-100%) !important; visibility: hidden !important; pointer-events: none !important; z-index: 20 !important; box-shadow: 2px 0 10px rgba(0,0,0,0.35); }
      #${PANEL_ID} .panel-sidebar.open { display: flex !important; transform: translateX(0) !important; visibility: visible !important; pointer-events: auto !important; }
      #${PANEL_ID} .panel-sidebar-overlay { position: absolute !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 100% !important; background: rgba(0,0,0,0.4); z-index: 19 !important; display: none !important; }
      #${PANEL_ID} .panel-sidebar.open + .panel-sidebar-overlay { display: block !important; }
      #${PANEL_ID} .sidebar-btn { padding: 10px 14px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 10px; font-size: calc(var(--ui-font-size) + 1px); transition: all 0.2s; user-select: none; margin-bottom: 6px; color: #a9a9a9; font-family: inherit; }
      #${PANEL_ID} .sidebar-btn i { color: #a9a9a9 !important; transition: color 0.2s !important; font-size: var(--icon-size) !important; }
      #${PANEL_ID} .sidebar-btn:hover { background: #252528; color: #ececec; }
      #${PANEL_ID} .sidebar-btn:hover i { color: #ececec !important; }
      #${PANEL_ID} .sidebar-btn.active { background: #252528; font-weight: 600; color: #ffffff; border-left: none; }
      #${PANEL_ID} .sidebar-btn.active i { color: #5c8cff !important; }
      #${PANEL_ID} .panel-content { flex: 1 1 0%; min-height: 0; position: relative; display: flex; flex-direction: column; background: #1e1e20; min-width: 0; width: 100%; }
      #${PANEL_ID} .tab-page { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: none; flex-direction: column; overflow: hidden; }
      #${PANEL_ID} .tab-page.active { display: flex; }
      #${PANEL_ID} .vce-toolbar, #${PANEL_ID} .code-tools-row { padding: 0 20px; display: flex; flex-direction: row; align-items: center; background: #1f1f22; gap: 10px; flex-shrink: 0; height: 50px; box-sizing: border-box; transition: height 0.3s ease, padding 0.3s ease, opacity 0.2s ease, min-height 0.3s ease; overflow: visible; }
      #${PANEL_ID}.toolbar-hidden .vce-toolbar, #${PANEL_ID}.toolbar-hidden .code-tools-row, #${PANEL_ID}.toolbar-hidden #code-search-bar-container { height: 0 !important; min-height: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; border: none !important; opacity: 0 !important; pointer-events: none !important; overflow: hidden !important; display: none !important; }
      #${PANEL_ID} .vce-search-wrapper { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; }
      #${PANEL_ID} input.vce-search-input { width: 100%; height: 30px !important; padding: 0 14px !important; border-radius: 50px !important; font-size: var(--ui-font-size) !important; border: 1px solid #424350; background: #1b1b1d !important; color: #ececec !important; outline: none !important; transition: border-color 0.2s, box-shadow 0.2s; }
      #${PANEL_ID} .code-tools-btn { width: 30px; height: 30px; border-radius: 50px; border: 1px solid #3d3d42; background: #252528; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
      #${PANEL_ID} .code-tools-btn i { font-size: var(--icon-size) !important; color: #96969c !important; transition: color 0.2s !important; }
      #${PANEL_ID} .code-tools-btn:hover i { color: #ececec !important; }
      #${PANEL_ID} .vce-symbols-bar { display:flex; flex-wrap:wrap; justify-content: center; align-items:center; gap:10px; padding: 5px 10px; }
      #${PANEL_ID} .sym-btn { background: #252528; color: #a1a1aa; border-radius: 6px; padding: 2px 9px; cursor: pointer; transition: all 0.2s; font-size: var(--sym-size); flex-shrink: 0; border: 1px solid #3a3a3e; font-family: inherit; }
      #${PANEL_ID} .sym-btn:hover { background: #2d2d30; color: #ececec; }
      #${PANEL_ID} .vce-card { background: #252528; border: 1px solid #333336; border-radius: 12px; margin-bottom: 16px; padding: 15px 15px 0px; transition: 0.2s; position: relative; }
      #${PANEL_ID} .vce-card-header { display: flex; align-items: center; justify-content: space-between; font-size: calc(var(--ui-font-size) + 1px); font-weight: 600; color: #ffffff; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #333336; font-family: inherit; }
      #${PANEL_ID} .vce-card-title-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-grow: 1; }
      #${PANEL_ID} .vce-prop-row { margin-bottom: 14px; }
      #${PANEL_ID} .vce-prop-name { font-size: calc(var(--ui-font-size) - 1px); color: #a1a1aa; margin-bottom: 5px; font-weight: 600; letter-spacing: 0.5px; font-family: inherit; }
      #${PANEL_ID} .vce-color-wrapper { display: flex; align-items: center; background: #1e1e20; border-radius: 0px; padding: 3px 10px 3px 5px; gap: 10px; margin-bottom: 10px; }
      #${PANEL_ID} .vce-color-fmt-btn { background: #2b2b30 !important; border: 1px solid #3a3a3e !important; color: #a1a1aa !important; border-radius: 4px !important; padding: 2px 6px !important; font-size: calc(var(--ui-font-size) - 3px) !important; cursor: pointer !important; transition: 0.2s !important; margin-left: auto !important; font-family: inherit !important; }
      #${PANEL_ID} .vce-color-fmt-btn:hover { background: #3a3a3e !important; color: #ececec !important; }
      #${PANEL_ID} .memo-toolbar-actions { display: flex; gap: 10px; }
      #${PANEL_ID} .memo-selection-btns { display: none; gap: 10px; }
      #${PANEL_ID} .memo-mode-active .memo-selection-btns { display: flex; }
      #${PANEL_ID} .memo-category-block { margin-bottom: 16px; background: #252528; border: 1px solid #333336; border-radius: 0px; overflow: hidden; }
      #${PANEL_ID} .memo-cat-header { background: #252528; padding: 10px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #333336; cursor: pointer; user-select: none; transition: background 0.2s; }
      #${PANEL_ID} .memo-cat-header.memo-collapsed { border-bottom: none !important; }
      #${PANEL_ID} .memo-cat-header:hover { background: #2d2d30; }
      #${PANEL_ID} .memo-cat-header-left { display: flex; align-items: center; gap: 10px; flex-grow: 1; }
      #${PANEL_ID} .memo-cat-title { font-weight: 600; color: #ffffff; font-size: calc(var(--ui-font-size) + 1px); letter-spacing: 0.3px; line-height: 1.4 !important; font-family: inherit; }
      #${PANEL_ID} .memo-cat-body { padding: 8px 14px; display: block; }
      #${PANEL_ID} .memo-collapsed + .memo-cat-body { display: none; }
      #${PANEL_ID} .memo-sub-block { margin: 10px 0; border-left: 2px solid #4a4a4e; padding: 5px 0 5px 14px; }
      #${PANEL_ID} .memo-sub-header { display: flex; align-items: center; justify-content: space-between; padding: 0 0 3px; cursor: pointer; }
      #${PANEL_ID} .memo-sub-header:hover .memo-sub-title { color: #ffffff; }
      #${PANEL_ID} .memo-sub-title { font-size: var(--ui-font-size); color: #a1a1aa; font-weight: 600; transition: color 0.2s; line-height: 1.4 !important; font-family: inherit; }
      #${PANEL_ID} .memo-item-row { display: flex; flex-direction: column; gap: 5px; padding: 8px; background: #2c2c31; border-radius: 0px; margin: 8px 0; border: 1px solid #3a3a3e; transition: border-color 0.2s, background 0.2s; }
      #${PANEL_ID} .memo-item-top { display: flex; align-items: center; justify-content: space-between; cursor: pointer; }
      #${PANEL_ID} .memo-item-name { font-size: var(--ui-font-size); color: #ffffff; font-weight: 600; display: flex; align-items: center; gap: 8px; font-family: inherit; }
      #${PANEL_ID} .memo-item-name span { line-height: 1.4 !important; }
      #${PANEL_ID} .memo-item-val { font-size: calc(var(--ui-font-size) - 1px); color: #a1a1aa; white-space: pre-wrap; word-break: break-all; padding: 12px; background: #26262b; border-radius: 0px; border: 1px solid #333336; display: block; margin-top: 6px; line-height: 1.5; max-height: 350px !important; overflow-y: auto !important; font-family: inherit; }
      #${PANEL_ID} .memo-item-hidden .memo-item-val { display: none; }
      #${PANEL_ID} .memo-edit-title-wrapper { display: flex; align-items: center; gap: 8px; flex-grow: 1; width: 100%; }
      #${PANEL_ID} .memo-edit-title-wrapper textarea.edit-title { flex-grow: 1; background: #39393f !important; color: #ececec !important; border-radius: 3px !important; padding: 5px 8px !important; font-size: var(--ui-font-size); box-shadow: none !important; line-height: 1.4 !important; outline: none !important; resize: none; overflow: hidden; }
      #${PANEL_ID} .memo-edit-title-wrapper .save-edit-btn { background: #404c69 !important; width: 28px; height: 28px; border-radius: 3px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; border: none; margin: 0; }
      #${PANEL_ID} .memo-edit-title-wrapper .save-edit-btn i { font-size: var(--icon-size) !important; color: #fff !important; }
      #${PANEL_ID} .memo-arrow { transition: transform 0.2s !important; color: #8a8a8e !important; font-size: calc(var(--icon-size) - 2px) !important; width: 14px; text-align: center; }
      #${PANEL_ID} .memo-collapsed .memo-arrow { transform: rotate(-90deg) !important; }
      #${PANEL_ID} .memo-checkbox { display: none !important; }
      #${PANEL_ID} .memo-mode-active .memo-checkbox { display: inline-block !important; }
      #${PANEL_ID} .memo-btn-group { display: none; gap: 5px; }
      #${PANEL_ID} .show-btns > .memo-btn-group, #${PANEL_ID} .show-btns .memo-btn-group { display: flex; animation: fadeIn 0.2s; }
      #${PANEL_ID} .memo-icon-btn { cursor: pointer; padding: 4px; background: transparent; border: none; transition: background 0.2s; }
      #${PANEL_ID} .memo-icon-btn i { font-size: var(--icon-size) !important; color: #8a8a8e !important; transition: color 0.2s !important; }
      #${PANEL_ID} .memo-icon-btn:hover i { color: #ececec !important; }
      #${PANEL_ID} .memo-modal-overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: #1e1e20; z-index: 10002; display: none; overflow-y: auto; border-radius: 0; }
      #${PANEL_ID} .memo-modal { background: #1e1e20; border: none; border-radius: 0; width: 100%; min-height: 100%; max-width: none; display: flex; flex-direction: column; box-shadow: none; }
      #${PANEL_ID} .memo-modal-header { padding: 10px 17px; font-weight: 600; font-size: calc(var(--ui-font-size) + 1px); color: #ffffff; font-family: inherit; }
      #${PANEL_ID} .memo-modal-body { padding: 10px 15px; display: flex; flex-direction: column; gap: 10px; flex-grow: 1; }
      #${PANEL_ID} .memo-modal-body label { font-size: calc(var(--ui-font-size) - 1px); color: #8a8a8e; margin-bottom: -6px; font-family: inherit; }
      #${PANEL_ID} .memo-modal-body input, #${PANEL_ID} .memo-modal-body textarea { background: #242427 !important; color: #ececec !important; border: 1px solid #3e3e43; border-radius: 5px !important; padding: 8px !important; outline: none !important; resize: none; overflow: hidden; font-size: calc(var(--ui-font-size) + 1px) !important; line-height: 1.5 !important; }
      #${PANEL_ID} .memo-modal-footer { padding: 10px 15px; border-top: 1px solid #333336; display: flex; justify-content: flex-end; gap: 10px; position: sticky; bottom: 0; z-index: 10; background: #1e1e20; }
      #${PANEL_ID} .settings-block { margin-bottom: 16px; background: #252528; border: 1px solid #333336; border-radius: 0px; overflow: hidden; }
      #${PANEL_ID} .settings-block-header { background: #252528; padding: 10px; display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; transition: background 0.2s; border-radius: 0; }
      #${PANEL_ID} .settings-title-text { font-weight: 600; color: #ffffff; font-size: calc(var(--ui-font-size) + 1px); letter-spacing: 0.3px; font-family: inherit; }
      #${PANEL_ID} .settings-arrow { transition: transform 0.2s !important; color: #8a8a8e !important; font-size: calc(var(--icon-size) - 2px) !important; width: 14px !important; text-align: center !important; transform: rotate(0deg) !important; }
      #${PANEL_ID} .settings-block-header.collapsed .settings-arrow { transform: rotate(-90deg) !important; }
      #${PANEL_ID} .settings-block-body { padding: 15px 15px; }
      #${PANEL_ID} .ac-edit-btn { background: #2b2b30; border: 1px solid #3a3a3e; color: #ececec; border-radius: 3px; padding: 5px 10px; cursor: pointer; transition: all 0.2s; font-size: var(--ui-font-size); text-align: center; margin-right: 6px; flex: 1 1 calc(50% - 12px); font-family: inherit; }
      #${PANEL_ID} .ac-edit-btn:hover { border-color: #4a4a4e; background: #333336; color: #ffffff; }
      #${PANEL_ID} .sym-edit-row { display: flex; align-items: center; background: #1e1e20; padding: 3px 7px; margin: 10px 0; border-radius: 0px !important; gap: 10px; }
      #${PANEL_ID} .sym-edit-display { width: 60px; text-align: center; font-weight: 600; color:#ececec; font-family: inherit; }
      #${PANEL_ID} .sym-edit-actions { margin-left: auto; display: flex; gap: 6px; }
      #${PANEL_ID} .sym-action-btn { background: none !important; border: none !important; padding: 4px 8px !important; cursor: pointer !important; transition: 0.2s !important; display:flex !important; align-items:center !important; justify-content:center !important;}
      #${PANEL_ID} .sym-action-btn i { font-size: var(--icon-size) !important; color: #8a8a8e !important; transition: color 0.2s !important; }
      #${PANEL_ID} .sym-action-btn:hover i { color: #ececec !important; }
      #${PANEL_ID} .sym-action-btn.active i { color: #5c8cff !important; }
      #${PANEL_ID} #st-import-lite-btn span, #${PANEL_ID} #st-import-full-btn span, #${PANEL_ID} #st-export-lite-btn span, #${PANEL_ID} #st-export-full-btn span { color: #ececec !important; font-size: var(--ui-font-size) !important; transition: color 0.2s !important; font-family: inherit; }
      #${PANEL_ID} #st-import-lite-btn i, #${PANEL_ID} #st-import-full-btn i, #${PANEL_ID} #st-export-lite-btn i, #${PANEL_ID} #st-export-full-btn i { color: #ececec !important; font-size: var(--icon-size) !important; margin-right: 8px !important; transition: color 0.2s !important; }
      #${PANEL_ID} #st-import-btn:hover span, #${PANEL_ID} #st-export-btn:hover span { color: #fff !important; }
      #${PANEL_ID} #st-import-btn:hover i, #${PANEL_ID} #st-export-btn:hover i { color: #fff !important; }
      #${PANEL_ID} .vce-set-input { width:80px !important; background:#333339 !important; color:#ececec !important; border: none; padding:5px !important; border-radius:3px !important; text-align:center !important; outline:none !important; font-size:calc(var(--ui-font-size) - 1px) !important; box-shadow:none !important; margin:0 !important; transition: border-color 0.2s; font-family: inherit; }
      #${PANEL_ID} .vce-set-input:focus { border-color: #5c8cff !important; }
      #${PANEL_ID} .vce-btn { width: 30px; height: 30px; border-radius: 50px; border: 1px solid #3a3a3e; background: #252528; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; font-family: inherit; }
      #${PANEL_ID} .vce-btn i { font-size: var(--icon-size) !important; color: #a1a1aa !important; transition: color 0.2s !important; }
      #${PANEL_ID} .vce-btn:hover { background: #2d2d30; border-color: #4a4a4e; }
      #${PANEL_ID} .vce-btn:hover i { color: #ffffff !important; }
      #${PANEL_ID} .memo-del-btn i { color: #ff5c5c !important; }
      #${PANEL_ID} .vce-scroll-area { flex-grow: 1; overflow-y: auto; overflow-x: hidden; padding: 15px; position: relative; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
      #${PANEL_ID}.vce-mobile-mode { box-shadow: 0 8px 22px rgba(0,0,0,0.38) !important; }
      #${PANEL_ID} .vce-search-dropdown { position: absolute; top: 40px; left: 0; right: 0; background: #252528; border-radius: 10px; z-index: 10001; display: none; overflow-y: auto; box-shadow: 0 12px 30px rgba(0,0,0,0.6); overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
      #${PANEL_ID} .vce-search-item { padding: 10px; font-size: calc(var(--ui-font-size) - 1px); color: #a1a1aa; cursor: pointer; border-bottom: 1px solid #2d2d30; word-break: break-all; transition: background 0.2s; font-family: inherit; }
      #${PANEL_ID} .vce-search-item:hover { background: #2d2d30; color: #ffffff; }
      #${PANEL_ID} .vce-line-num { margin-right: 12px; color: rgba(255, 255, 255, 0.2); font-size: calc(var(--ui-font-size) - 3px); user-select: none; }
      #${PANEL_ID} .vce-highlight-text { color: #ffffff; background: rgba(92, 140, 255, 0.4); border-radius: 2px; }
      #${PANEL_ID} .vce-flash-highlight { animation: vce-flash 1.2s ease-out; border-color: #5c8cff !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} { flex: 1 1 0% !important; min-height: 0 !important; display: flex !important; flex-direction: column !important; position: relative !important; overflow: hidden !important; width: 100% !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} > .CodeMirror { position: relative !important; flex: 1 1 0% !important; height: 100% !important; min-height: 0 !important; max-height: 100% !important; width: 100% !important; font-size: 14px; background: #1e1e20 !important; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace !important; box-sizing: border-box !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-scroll { height: 100% !important; margin-right: 0 !important; padding-right: 0 !important; overflow: auto !important; -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; touch-action: pan-y pan-x !important; transform: translateZ(0); will-change: scroll-position; box-sizing: border-box !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-wrap .CodeMirror-sizer { min-width: 0 !important; max-width: 100% !important; box-sizing: border-box !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror pre, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line-like { margin: 0 !important; text-indent: 0 !important; background: transparent !important; background-color: transparent !important; background-image: none !important; border: none !important; box-shadow: none !important; box-sizing: border-box !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-code, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-sizer, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-lines { background: transparent !important; background-color: transparent !important; background-image: none !important; border: none !important; box-shadow: none !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line-like { padding: 0 12px 0 4px !important; max-width: 100% !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-wrap pre.CodeMirror-line, #${PANEL_ID} #${EDITOR_CONTAINER_ID} .CodeMirror-wrap pre.CodeMirror-line-like { white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
      #${PANEL_ID} #${EDITOR_CONTAINER_ID} *::before, #${PANEL_ID} #${EDITOR_CONTAINER_ID} *::after { content: none !important; display: none !important; background: none !important; }
      #${PANEL_ID} .CodeMirror-gutters { background: #1e1e20 !important; border-right: 1px solid #333336 !important; }
      #${PANEL_ID} .CodeMirror-lines { padding-bottom: 80px !important; }
      #${PANEL_ID} #code-target-bar {
        display: flex; align-items: center; gap: 8px; padding: 5px 14px;
        background: #1a1a1d; border-bottom: 1px solid #2e2e33; flex-shrink: 0; box-sizing: border-box;
      }
      #${PANEL_ID}.toolbar-hidden #code-target-bar { display: none !important; }
      #${PANEL_ID} #code-target-bar .vce-target-label { font-size: 11.5px; color: #a1a1aa; white-space: nowrap; flex-shrink: 0; font-weight: 600; }
      #${PANEL_ID} #code-target-picker-wrap {
        position: relative; flex: 1; min-width: 0;
      }
      #${PANEL_ID} #code-target-picker-btn {
        width: 100%; height: 28px; padding: 0 24px 0 9px; border-radius: 7px;
        border: 1px solid #3f3f46; background: #25252a; color: #f0f0f4;
        font-size: 12px; text-align: left; cursor: pointer; position: relative;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box;
      }
      #${PANEL_ID} #code-target-picker-btn::after {
        content: "▾"; position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
        font-size: 11px; opacity: 0.7; pointer-events: none;
      }
      #${PANEL_ID} #code-target-picker-menu {
        display: none; position: absolute; top: calc(100% + 4px); left: 0; right: 0;
        max-height: 52vh; overflow-y: auto; z-index: 10020; border-radius: 10px;
        background: #252528; border: 1px solid #3f3f46; box-shadow: 0 12px 28px rgba(0,0,0,0.45);
        padding: 4px; box-sizing: border-box; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
      }
      #${PANEL_ID} #code-target-picker-menu.is-open { display: block; }
      #${PANEL_ID} .vce-target-opt {
        display: block; width: 100%; text-align: left; padding: 7px 10px; border: none;
        border-radius: 7px; background: transparent; color: #e4e4e7; font-size: 12.5px;
        cursor: pointer; word-break: break-word; line-height: 1.35; box-sizing: border-box;
      }
      #${PANEL_ID} .vce-target-opt:hover { background: rgba(92, 140, 255, 0.16); }
      #${PANEL_ID} .vce-target-opt.is-selected { background: rgba(79, 140, 255, 0.24); color: #6ea3ff; font-weight: 600; }
      #${PANEL_ID} #code-target-new-btn {
        height: 28px; padding: 0 9px; border-radius: 7px; border: 1px solid #3f3f46;
        background: #25252a; color: #ececec; font-size: 11.5px; font-weight: 600;
        cursor: pointer; white-space: nowrap; flex-shrink: 0;
      }
      #${PANEL_ID} #code-target-new-btn:hover { border-color: #5c8cff; color: #ffffff; }
      #${PANEL_ID} #code-target-save-scheme-btn {
        height: 28px; padding: 0 9px; border-radius: 7px; border: 1px solid #4f8cff;
        background: #4f8cff; color: #ffffff; font-size: 11.5px; font-weight: 600;
        cursor: pointer; white-space: nowrap; flex-shrink: 0;
      }
      #${PANEL_ID} #code-target-save-scheme-btn:hover { background: #3b7bff; }
      #${PANEL_ID} #usb-block-editor-view {
        display: none; flex-direction: column; flex: 1 1 0%; min-height: 0; width: 100%;
        background: #1e1e20; position: relative; z-index: 8; box-sizing: border-box;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-view { background: #ffffff !important; color: #24292f !important; }
      #${PANEL_ID} #usb-block-editor-header {
        display: flex; align-items: center; gap: 6px; padding: 7px 14px; flex-wrap: wrap;
        background: rgba(79, 140, 255, 0.12); border-bottom: 1px solid rgba(79, 140, 255, 0.38);
        flex-shrink: 0; box-sizing: border-box;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-header {
        background: #eef4ff !important; border-bottom-color: #c5d9ff !important; color: #1f2328 !important;
      }
      #${PANEL_ID} #usb-block-editor-name {
        flex: 1; min-width: 130px; height: 28px; padding: 0 9px; border-radius: 7px;
        border: 1px solid #4f8cff; background: #25252a !important; color: #f0f0f4 !important;
        -webkit-text-fill-color: #f0f0f4 !important; font-size: 12px; outline: none; box-sizing: border-box;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-name {
        background: #ffffff !important; color: #1f2328 !important; -webkit-text-fill-color: #1f2328 !important;
      }
      #${PANEL_ID} #usb-block-editor-cm {
        flex: 1 1 0% !important; min-height: 0 !important; width: 100% !important; height: 100% !important;
        display: flex !important; flex-direction: column !important; position: relative !important; overflow: hidden !important;
      }
      #${PANEL_ID} #usb-block-editor-cm > .CodeMirror {
        position: relative !important; flex: 1 1 0% !important; height: 100% !important; min-height: 0 !important;
        max-height: 100% !important; width: 100% !important; font-size: 14px; background: #1e1e20 !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace !important; box-sizing: border-box !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-scroll {
        height: 100% !important; margin-right: 0 !important; padding-right: 0 !important; overflow: auto !important;
        -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important;
        touch-action: pan-y pan-x !important; transform: translateZ(0); will-change: scroll-position; box-sizing: border-box !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-wrap .CodeMirror-sizer {
        min-width: 0 !important; max-width: 100% !important; box-sizing: border-box !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror pre,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror pre.CodeMirror-line,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror pre.CodeMirror-line-like {
        margin: 0 !important; text-indent: 0 !important; background: transparent !important;
        background-color: transparent !important; background-image: none !important;
        border: none !important; box-shadow: none !important; box-sizing: border-box !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-code,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-sizer,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-lines {
        background: transparent !important; background-color: transparent !important;
        background-image: none !important; border: none !important; box-shadow: none !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror pre.CodeMirror-line,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror pre.CodeMirror-line-like {
        padding: 0 12px 0 4px !important; max-width: 100% !important;
      }
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-wrap pre.CodeMirror-line,
      #${PANEL_ID} #usb-block-editor-cm .CodeMirror-wrap pre.CodeMirror-line-like {
        white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important;
      }
      #${PANEL_ID} #usb-block-editor-cm *::before,
      #${PANEL_ID} #usb-block-editor-cm *::after {
        content: none !important; display: none !important; background: none !important;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm,
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm > .CodeMirror,
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror-scroll {
        background: #ffffff !important; color: #24292f !important;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror-gutters {
        background: #f6f8fa !important; border-right: 1px solid #d9dce2 !important; color: #626873 !important;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror pre,
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror pre.CodeMirror-line { color: #24292f !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror-cursor { border-left: 1.5px solid #24292f !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .CodeMirror-selected { background: rgba(79, 140, 255, 0.22) !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-comment { color: #6e7781 !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-property { color: #0550ae !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-atom { color: #953800 !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-number { color: #0550ae !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-keyword { color: #cf222e !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-string, #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-string-2 { color: #0a3069 !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-variable, #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-variable-2, #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-variable-3 { color: #8250df !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-tag { color: #116329 !important; }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-qualifier, #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-builtin, #${PANEL_ID}.vce-light-theme #usb-block-editor-cm .cm-def { color: #6639ba !important; }
      #${PANEL_ID} #usb-block-editor-textarea {
        display: none; flex: 1 1 0% !important; min-height: 0 !important; width: 100% !important; height: 100% !important;
        box-sizing: border-box !important; padding: 12px 14px 60px 14px !important; margin: 0 !important;
        border: none !important; outline: none !important; resize: none !important; border-radius: 0 !important;
        background: #1e1e20 !important; color: #ececec !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace !important;
        font-size: 14px; line-height: 1.55 !important; white-space: pre-wrap !important; word-break: break-word !important;
        overflow: auto !important; -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important;
        tab-size: 2;
      }
      #${PANEL_ID}.vce-light-theme #usb-block-editor-textarea {
        background: #ffffff !important; color: #24292f !important;
      }

      #${PANEL_ID} #code-scheme-drawer {
        display: none; flex-direction: column; gap: 8px; padding: 10px 14px;
        background: #1b1b1f; border-bottom: 1px solid #333338; flex-shrink: 0;
        max-height: 55%; overflow-y: auto; box-sizing: border-box;
      }
      #${PANEL_ID}.vce-light-theme #code-scheme-drawer { background: #f8f9fb !important; border-bottom-color: #d5d8de !important; color: #222 !important; }
      #${PANEL_ID} .vce-scheme-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      #${PANEL_ID} .vce-scheme-chip {
        display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 6px;
        border: 1px solid rgba(128,128,128,0.32); background: rgba(128,128,128,0.08);
        font-size: 11.5px; cursor: pointer; user-select: none;
      }
      #${PANEL_ID} .vce-scheme-chip.is-on { background: rgba(79,140,255,0.22); border-color: #4f8cff; color: #4f8cff; font-weight: 600; }
      #${PANEL_ID}.vce-light-theme #code-target-bar { background: #eff1f5 !important; border-bottom-color: #d5d8de !important; }
      #${PANEL_ID}.vce-light-theme #code-target-bar .vce-target-label { color: #525866 !important; }
      #${PANEL_ID}.vce-light-theme #code-target-picker-btn {
        background: #ffffff !important; color: #1f2328 !important; border-color: #cbd0d8 !important;
      }
      #${PANEL_ID}.vce-light-theme #code-target-picker-menu {
        background: #ffffff !important; border-color: #d5d8de !important;
        box-shadow: 0 12px 28px rgba(34, 39, 49, 0.18) !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-target-opt { color: #24292f !important; }
      #${PANEL_ID}.vce-light-theme .vce-target-opt:hover { background: #f2f5fa !important; }
      #${PANEL_ID}.vce-light-theme .vce-target-opt.is-selected { background: #e8f0fe !important; color: #1d4ed8 !important; }
      #${PANEL_ID}.vce-light-theme #code-target-new-btn { background: #ffffff !important; color: #24262b !important; border-color: #cbd0d8 !important; }
      #${PANEL_ID} .vce-code-statusbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 12px; background: #18181b; border-top: 1px solid #2e2e33; font-size: 11.5px; color: #a1a1aa; flex-shrink: 0; user-select: none; }
      #${PANEL_ID} .vce-code-statusbar-left { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #${PANEL_ID} .vce-code-statusbar-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      #${PANEL_ID} .vce-status-pill { padding: 4px 10px; border-radius: 999px; border: 1px solid #3f3f46; background: #252528; color: #d4d4d8; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
      #${PANEL_ID} .vce-status-pill.is-editing { background: #4f8cff; border-color: #4f8cff; color: #ffffff; }
      #${PANEL_ID} #quick-css-fast-textarea {
        display: none; flex: 1 1 0% !important; min-height: 0 !important; width: 100% !important; height: 100% !important;
        box-sizing: border-box !important; padding: 10px 12px 60px 12px !important; margin: 0 !important;
        border: none !important; outline: none !important; resize: none !important; border-radius: 0 !important;
        background: #1e1e20 !important; color: #ececec !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace !important;
        font-size: 14px; line-height: 1.55 !important; white-space: pre !important; overflow: auto !important;
        -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important;
        tab-size: 2;
      }
      #${PANEL_ID} #quick-css-fast-textarea.is-wrap { white-space: pre-wrap !important; word-break: break-word !important; }
      #${PANEL_ID}.vce-light-theme #quick-css-fast-textarea { background: #ffffff !important; color: #24292f !important; }
      #${PANEL_ID} #page-code.vce-fast-mode #${EDITOR_CONTAINER_ID} { display: none !important; }
      #${PANEL_ID} #page-code.vce-fast-mode #quick-css-fast-textarea { display: block !important; }
      #${PANEL_ID} #page-code.vce-block-isolated #${EDITOR_CONTAINER_ID},
      #${PANEL_ID} #page-code.vce-block-isolated #quick-css-fast-textarea,
      #${PANEL_ID} #page-code.vce-block-isolated #quick-css-fast-highlight,
      #${PANEL_ID} #page-code.vce-block-isolated #code-symbols-bar-container,
      #${PANEL_ID} #page-code.vce-block-isolated #code-statusbar { display: none !important; }
      #${PANEL_ID} #page-code.vce-block-isolated #usb-block-editor-view { display: flex !important; }
      #${PANEL_ID} .CodeMirror .cm-error { background: transparent !important; text-decoration: none !important; color: inherit !important; }
      #${PANEL_ID} .cm-s-material-darker .cm-comment { color: #8a8a8e !important; }
      #${PANEL_ID} .cm-flash-highlight { background-color: rgba(92, 140, 255, 0.34) !important; box-shadow: inset 3px 0 0 #5c8cff !important; transition: background-color 0.35s ease; }
      #${PANEL_ID}.vce-light-theme .cm-flash-highlight { background-color: rgba(79, 140, 255, 0.22) !important; box-shadow: inset 3px 0 0 #4f8cff !important; }
      #${PANEL_ID} .cm-search-hit-mark { background-color: rgba(255, 196, 0, 0.45) !important; color: inherit !important; border-radius: 3px; box-shadow: 0 0 0 1px rgba(255, 196, 0, 0.75); }
      #${PANEL_ID}.vce-light-theme .cm-search-hit-mark { background-color: rgba(255, 212, 59, 0.65) !important; box-shadow: 0 0 0 1px rgba(230, 162, 0, 0.7); }
      #${PANEL_ID} .vce-ta-hl-clip {
        position: absolute; pointer-events: none; z-index: 6; overflow: hidden; display: none; box-sizing: border-box;
      }
      #${PANEL_ID} .vce-ta-hl-layer {
        position: absolute; top: 0; left: 0; width: 100%; height: 100%; will-change: transform; pointer-events: none;
      }
      #${PANEL_ID} .vce-ta-hl-row {
        position: absolute; left: 0; min-width: 100%; pointer-events: none; box-sizing: border-box;
        background: rgba(92, 140, 255, 0.32); border-left: 3px solid #5c8cff;
      }
      #${PANEL_ID}.vce-light-theme .vce-ta-hl-row {
        background: rgba(79, 140, 255, 0.22); border-left: 3px solid #4f8cff;
      }
      #${PANEL_ID} .vce-ta-hl-kw {
        position: absolute; pointer-events: none; box-sizing: border-box; border-radius: 3px;
        background: rgba(255, 196, 0, 0.45); box-shadow: 0 0 0 1px rgba(255, 196, 0, 0.78);
      }
      #${PANEL_ID}.vce-light-theme .vce-ta-hl-kw {
        background: rgba(255, 212, 59, 0.65); box-shadow: 0 0 0 1px rgba(230, 162, 0, 0.72);
      }
      #${PANEL_ID} .CodeMirror-selected { background: rgba(92, 140, 255, 0.3) !important; }
      #${PANEL_ID} .CodeMirror-line::selection, #${PANEL_ID} .CodeMirror-line > span::selection, #${PANEL_ID} .CodeMirror-line > span > span::selection { background: rgba(92, 140, 255, 0.3) !important; }
      #${PANEL_ID} .CodeMirror-line::-moz-selection, #${PANEL_ID} .CodeMirror-line > span::-moz-selection, #${PANEL_ID} .CodeMirror-line > span > span::-moz-selection { background: rgba(92, 140, 255, 0.3) !important; }
      #${PANEL_ID} .cm-unclosed-brace { background-color: rgba(255, 92, 92, 0.4) !important; }
      #${PANEL_ID} .CodeMirror div[contenteditable="true"] { caret-color: #a1a1aa !important; }

      #${PANEL_ID}.vce-fullscreen {
        inset: 0 !important; top: 0 !important; left: 0 !important;
        width: 100vw !important; height: 100vh !important; max-width: 100vw !important; max-height: 100vh !important;
        min-width: 0 !important; border-radius: 0 !important; box-sizing: border-box !important;
      }
      #${PANEL_ID}.vce-fullscreen .resize-handle { display: none !important; }
      #${PANEL_ID}.vce-light-theme {
        background: #f5f6f8 !important; color: #222 !important; border-color: #d5d8de !important;
        --vce-bg: #f5f6f8; --vce-surface: #ffffff; --vce-border: #d9dce2; --vce-text: #24262b; --vce-muted: #626873;
      }
      #${PANEL_ID}.vce-light-theme .panel-top-row,
      #${PANEL_ID}.vce-light-theme .vce-toolbar,
      #${PANEL_ID}.vce-light-theme .code-tools-row,
      #${PANEL_ID}.vce-light-theme #code-search-bar-container { background: #e9ecf1 !important; border-color: #d5d8de !important; }
      #${PANEL_ID}.vce-light-theme .panel-title-area span,
      #${PANEL_ID}.vce-light-theme .vce-card-header,
      #${PANEL_ID}.vce-light-theme .memo-cat-title,
      #${PANEL_ID}.vce-light-theme .memo-item-name,
      #${PANEL_ID}.vce-light-theme .settings-title-text { color: #222 !important; }
      #${PANEL_ID}.vce-light-theme .panel-content,
      #${PANEL_ID}.vce-light-theme .tab-page,
      #${PANEL_ID}.vce-light-theme .vce-scroll-area,
      #${PANEL_ID}.vce-light-theme .memo-modal-overlay,
      #${PANEL_ID}.vce-light-theme .memo-modal,
      #${PANEL_ID}.vce-light-theme .memo-modal-footer { background: #f5f6f8 !important; color: #24262b !important; }
      #${PANEL_ID}.vce-light-theme .panel-sidebar,
      #${PANEL_ID}.vce-light-theme .vce-card,
      #${PANEL_ID}.vce-light-theme .settings-block,
      #${PANEL_ID}.vce-light-theme .memo-category-block,
      #${PANEL_ID}.vce-light-theme .memo-cat-header { background: #fff !important; border-color: #d9dce2 !important; }
      #${PANEL_ID}.vce-light-theme .vce-search-input,
      #${PANEL_ID}.vce-light-theme .vce-search-dropdown,
      #${PANEL_ID}.vce-light-theme .vce-search-item,
      #${PANEL_ID}.vce-light-theme .memo-item-val,
      #${PANEL_ID}.vce-light-theme .vce-color-wrapper,
      #${PANEL_ID}.vce-light-theme .sym-edit-row { background: #fff !important; color: #24262b !important; border-color: #d9dce2 !important; }
      #${PANEL_ID}.vce-light-theme .CodeMirror,
      #${PANEL_ID}.vce-light-theme .CodeMirror-gutters { background: #fff !important; color: #24262b !important; }
      #${PANEL_ID}.vce-light-theme .vce-code-statusbar { background: #e9ecf1 !important; border-top-color: #d5d8de !important; color: #525866 !important; }
      #${PANEL_ID}.vce-light-theme .vce-status-pill:not(.is-editing) { background: #ffffff !important; border-color: #cfd4dc !important; color: #24262b !important; }
      #${PANEL_ID}.vce-light-theme .CodeMirror-gutters { border-color: #d9dce2 !important; }
      #${PANEL_ID}.vce-light-theme .CodeMirror-linenumber,
      #${PANEL_ID}.vce-light-theme .vce-prop-name,
      #${PANEL_ID}.vce-light-theme .memo-sub-title,
      #${PANEL_ID}.vce-light-theme .vce-search-item { color: #626873 !important; }
      #${PANEL_ID}.vce-light-theme .vce-btn,
      #${PANEL_ID}.vce-light-theme .code-tools-btn,
      #${PANEL_ID}.vce-light-theme .sym-btn { background: #fff !important; border-color: #d0d4dc !important; }
      #${PANEL_ID}.vce-light-theme .vce-btn i,
      #${PANEL_ID}.vce-light-theme .code-tools-btn i { color: #424751 !important; }
      /* 日间模式可读性与侧栏阴影修复 */
      #${PANEL_ID}.vce-light-theme .settings-block,
      #${PANEL_ID}.vce-light-theme .settings-block-header,
      #${PANEL_ID}.vce-light-theme .settings-block-body,
      #${PANEL_ID}.vce-light-theme .settings-row,
      #${PANEL_ID}.vce-light-theme .setting-row,
      #${PANEL_ID}.vce-light-theme .setting-item,
      #${PANEL_ID}.vce-light-theme .setting-label,
      #${PANEL_ID}.vce-light-theme .setting-description,
      #${PANEL_ID}.vce-light-theme .settings-label,
      #${PANEL_ID}.vce-light-theme .settings-desc,
      #${PANEL_ID}.vce-light-theme .settings-value,
      #${PANEL_ID}.vce-light-theme label,
      #${PANEL_ID}.vce-light-theme .form-group,
      #${PANEL_ID}.vce-light-theme .form-label,
      #${PANEL_ID}.vce-light-theme .vce-card-body,
      #${PANEL_ID}.vce-light-theme .vce-card-content,
      #${PANEL_ID}.vce-light-theme .memo-item,
      #${PANEL_ID}.vce-light-theme .memo-item-label {
        color: #252830 !important;
      }
      #${PANEL_ID}.vce-light-theme input:not([type="color"]):not([type="checkbox"]):not([type="radio"]),
      #${PANEL_ID}.vce-light-theme textarea,
      #${PANEL_ID}.vce-light-theme select,
      #${PANEL_ID}.vce-light-theme .settings-block input,
      #${PANEL_ID}.vce-light-theme .settings-block select {
        background-color: #fff !important; color: #20232a !important;
        border-color: #cbd0d8 !important; text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme input::placeholder,
      #${PANEL_ID}.vce-light-theme textarea::placeholder { color: #777e89 !important; opacity: 1 !important; }
      #${PANEL_ID}.vce-light-theme .panel-sidebar {
        background: #fff !important; border-right-color: #d9dce2 !important;
        box-shadow: none !important; color: #24262b !important;
      }
      #${PANEL_ID}.vce-light-theme .panel-sidebar *,
      #${PANEL_ID}.vce-light-theme .panel-sidebar button,
      #${PANEL_ID}.vce-light-theme .panel-sidebar i { color: #424751 !important; }
      #${PANEL_ID}.vce-light-theme .panel-body,
      #${PANEL_ID}.vce-light-theme .panel-content,
      #${PANEL_ID}.vce-light-theme .tab-page,
      #${PANEL_ID}.vce-light-theme .vce-scroll-area { box-shadow: none !important; }
      #${PANEL_ID} .vce-search-dropdown { max-height: min(78vh, 760px); overflow-y: auto !important; overflow-x: hidden !important; touch-action: pan-y !important; }
      /* V5：日夜切换按钮与工具栏折叠按钮交换标题栏位置 */
      #${PANEL_ID} .code-tools-row { display: flex !important; flex-wrap: nowrap !important; gap: 6px !important; padding-left: 10px !important; padding-right: 10px !important; box-sizing: border-box !important; overflow-x: hidden !important; }
      #${PANEL_ID} .code-tools-row .code-tools-btn { flex: 0 1 42px !important; min-width: 0 !important; width: 42px !important; height: 42px !important; }
      #${PANEL_ID} .code-tools-row > div[style*="width:1px"] { flex: 0 0 1px !important; margin-left: 2px !important; margin-right: 2px !important; background: #bfc3cb !important; opacity: .38 !important; }
      /* V8：日间模式四个设置折叠框使用标题栏同款浅灰白色，文字黑色 */
      #${PANEL_ID}.vce-light-theme .settings-block {
        background: #e9ecf1 !important;
        border: 1px solid #d5d8de !important;
        box-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block-header,
      #${PANEL_ID}.vce-light-theme .settings-block-title {
        background: #e9ecf1 !important;
        color: #111111 !important;
        border-color: #d5d8de !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block-body,
      #${PANEL_ID}.vce-light-theme .settings-row,
      #${PANEL_ID}.vce-light-theme .setting-row,
      #${PANEL_ID}.vce-light-theme .setting-item {
        background: #fdfdfd !important;
        color: #111111 !important;
        border-color: #e2e4e9 !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block *,
      #${PANEL_ID}.vce-light-theme .settings-block-header *,
      #${PANEL_ID}.vce-light-theme .settings-block-body * {
        color: #111111 !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block input,
      #${PANEL_ID}.vce-light-theme .settings-block select,
      #${PANEL_ID}.vce-light-theme .settings-block textarea {
        background: #ffffff !important; color: #111111 !important;
      }
      #${PANEL_ID} .vce-search-dropdown { max-height: min(55vh, 560px) !important; }
      #${PANEL_ID}.vce-fullscreen .vce-search-dropdown { max-height: min(62vh, 700px) !important; }
      /* 最终覆盖：搜索结果适度缩短，工具栏分隔线淡化 */
      #${PANEL_ID} .vce-search-dropdown { max-height: 55vh !important; }
      #${PANEL_ID}.vce-fullscreen .vce-search-dropdown { max-height: 62vh !important; }
      #${PANEL_ID} .code-tools-row > div[style*="width:1px"] { background-color: #bfc3cb !important; opacity: .32 !important; }
      #${PANEL_ID}.vce-light-theme .code-tools-row { border-top-color: #dfe2e7 !important; border-bottom-color: #dfe2e7 !important; }


      #${PANEL_ID}.vce-interacting { will-change: left, top, width, height; contain: layout style; }
      #${PANEL_ID}.vce-interacting .panel-body { pointer-events: none !important; user-select: none !important; }
      #${PANEL_ID} .resize-handle { position: absolute; background: transparent; z-index: 10005; touch-action: none; }
      #${PANEL_ID} .resize-handle.right { right: 0; top: 0; bottom: 22px; width: 10px; cursor: ew-resize; }
      #${PANEL_ID} .resize-handle.bottom { bottom: 0; left: 0; right: 22px; height: 14px; cursor: ns-resize; }
      #${PANEL_ID} .resize-handle.corner { right: 0; bottom: 0; width: 24px; height: 24px; cursor: nwse-resize; }

      #${CLOSE_BUTTON_ID}, #${MINIMIZE_BUTTON_ID}, #${SIDEBAR_TOGGLE_BTN_ID}, #${TOOLBAR_COLLAPSE_BTN_ID}, #${THEME_TOGGLE_BTN_ID} { background: transparent; border: none; cursor: pointer; width: 30px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: background 0.2s; }
      #${CLOSE_BUTTON_ID} i, #${MINIMIZE_BUTTON_ID} i, #${SIDEBAR_TOGGLE_BTN_ID} i, #${TOOLBAR_COLLAPSE_BTN_ID} i, #${THEME_TOGGLE_BTN_ID} i { color: #8a8a8e !important; transition: color 0.2s !important; font-size: var(--icon-size) !important; }
      #${CLOSE_BUTTON_ID}:hover { background: #ff5c5c; }
      #${CLOSE_BUTTON_ID}:hover i { color: white !important; }
      #${MINIMIZE_BUTTON_ID}:hover, #${SIDEBAR_TOGGLE_BTN_ID}:hover, #${TOOLBAR_COLLAPSE_BTN_ID}:hover, #${THEME_TOGGLE_BTN_ID}:hover { background: #2d2d30; }
      #${MINIMIZE_BUTTON_ID}:hover i, #${SIDEBAR_TOGGLE_BTN_ID}:hover i, #${TOOLBAR_COLLAPSE_BTN_ID}:hover i, #${THEME_TOGGLE_BTN_ID}:hover i { color: white !important; }
      
      #code-search-bar-container { display: none; padding: 0px 20px 10px; background: #1f1f22; animation: fadeIn 0.2s; }
      
      body input.vce-color-input { background: transparent !important; border: none !important; color: #a1a1aa !important; font-size: calc(var(--ui-font-size) - 2px) !important; outline: none !important; box-shadow: none !important; border-radius: 0 !important; width: auto; min-width: 0; padding: 0 !important; line-height: 1.8 !important; font-family: inherit !important; }

      .CodeMirror-hints { 
          background: #252528 !important; border: 1px solid #333336 !important; border-radius: 10px !important; 
          box-shadow: 0 12px 30px rgba(0,0,0,0.6) !important; padding: 0 !important; z-index: 20000 !important; 
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace !important; 
          min-width: 260px !important; max-height: 250px !important; overflow-y: auto !important; overflow-x: hidden !important; 
          overscroll-behavior: contain !important; -webkit-overflow-scrolling: touch !important;
      }
      .CodeMirror-hints::-webkit-scrollbar { width: 8px; height: 8px; }
      .CodeMirror-hints::-webkit-scrollbar-track { background: rgba(0,0,0,0.1); border-radius: 4px; }
      .CodeMirror-hints::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 4px; }
      .CodeMirror-hints::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.4); }
      
      .CodeMirror-hint { 
          color: #a1a1aa !important; border-radius: 0 !important; padding: 10px !important; font-size: calc(var(--ui-font-size) - 1px) !important; 
          margin: 0 !important; white-space: pre-wrap !important; word-break: break-all !important; border-bottom: 1px solid #2d2d30 !important; transition: background 0.2s !important;
      }
      .CodeMirror-hint:last-child { border-bottom: none !important; }
      .CodeMirror-hint-active { background: #2d2d30 !important; color: #ffffff !important; }
      .CodeMirror-hint:hover { background: #2d2d30 !important; color: #ffffff !important; cursor: pointer; }

      @media (max-width: 768px) {
          .CodeMirror-hints { font-size: calc(var(--ui-font-size) + 1px) !important; line-height: 1.5 !important; width: 60vw !important; }
          .CodeMirror-hint { padding: 10px !important; }
      }

      #quick-css-floating-ball { position: fixed; top: calc(50vh - 24px); left: calc(50vw - 24px); width: 48px; height: 48px; background: #1e1e20; border: 1px solid #333336; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 9998; box-shadow: 0 8px 24px rgba(0,0,0,0.5); user-select: none; touch-action: none; transition: transform 0.1s; }
      #quick-css-floating-ball i { color: #ececec !important; font-size: calc(var(--icon-size) + 4px) !important; }
      #quick-css-floating-ball:active { transform: scale(0.95); background: #252528; }
      #quick-css-floating-ball.hidden { display: none; }

      @keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes vce-flash { 0% { background: #333336; } 100% { background: #252528; } }
      @keyframes cm-flash { 0% { background-color: rgba(92, 140, 255, 0.2); } 100% { background-color: transparent; } }

    
      /* V3：日间模式下深色设置块使用白字；工具栏紧凑不溢出；搜索结果加高；恢复清晰分隔线 */
      #${PANEL_ID}.vce-light-theme .settings-block,
      #${PANEL_ID}.vce-light-theme .settings-block-header,
      #${PANEL_ID}.vce-light-theme .settings-block-body,
      #${PANEL_ID}.vce-light-theme .settings-row,
      #${PANEL_ID}.vce-light-theme .setting-row,
      #${PANEL_ID}.vce-light-theme .setting-item,
      #${PANEL_ID}.vce-light-theme .setting-label,
      #${PANEL_ID}.vce-light-theme .setting-description,
      #${PANEL_ID}.vce-light-theme .settings-label,
      #${PANEL_ID}.vce-light-theme .settings-desc,
      #${PANEL_ID}.vce-light-theme .settings-value,
      #${PANEL_ID}.vce-light-theme .form-group,
      #${PANEL_ID}.vce-light-theme .form-label,
      #${PANEL_ID}.vce-light-theme .vce-card-body,
      #${PANEL_ID}.vce-light-theme .vce-card-content {
        color: #fff !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block,
      #${PANEL_ID}.vce-light-theme .settings-block-header,
      #${PANEL_ID}.vce-light-theme .settings-block-body {
        background: #292a2e !important;
        border-color: #484a50 !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block input,
      #${PANEL_ID}.vce-light-theme .settings-block select,
      #${PANEL_ID}.vce-light-theme .settings-block textarea,
      #${PANEL_ID}.vce-light-theme .settings-block button,
      #${PANEL_ID}.vce-light-theme .settings-row input,
      #${PANEL_ID}.vce-light-theme .settings-row select,
      #${PANEL_ID}.vce-light-theme .setting-row input,
      #${PANEL_ID}.vce-light-theme .setting-row select {
        color: #fff !important;
        background-color: #3a3b40 !important;
        border-color: #62646b !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-block input::placeholder,
      #${PANEL_ID}.vce-light-theme .settings-block textarea::placeholder {
        color: #c5c7cc !important;
      }
      #${PANEL_ID} .code-tools-row {
        width: 100% !important;
        min-width: 0 !important;
        padding-left: clamp(8px, 2.5vw, 20px) !important;
        padding-right: clamp(8px, 2.5vw, 20px) !important;
        gap: clamp(5px, 1.2vw, 10px) !important;
        justify-content: space-between !important;
        overflow: hidden !important;
      }
      #${PANEL_ID} .code-tools-row .code-tools-btn {
        flex: 0 1 38px !important;
        min-width: 0 !important;
        width: clamp(30px, 5.3vw, 38px) !important;
        height: clamp(30px, 5.3vw, 38px) !important;
        flex-shrink: 1 !important;
      }
      #${PANEL_ID} .code-tools-row > div[style*="width:1px"] {
        flex: 0 0 1px !important;
        width: 1px !important;
        height: 30px !important;
        margin: 0 clamp(1px, .8vw, 5px) !important;
        background: #a9adb6 !important;
        opacity: 1 !important;
      }
      #${PANEL_ID}.vce-light-theme .code-tools-row {
        border-top: 1px solid #c7cbd3 !important;
        border-bottom: 1px solid #c7cbd3 !important;
      }
      #${PANEL_ID} .vce-search-dropdown {
        max-height: 66vh !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        overscroll-behavior: contain !important;
        -webkit-overflow-scrolling: touch !important;
      }
      #${PANEL_ID} #code-search-dropdown {
        max-height: 66vh !important;
        min-height: 0 !important;
      }

      /* V9 最终覆盖：日间模式设置折叠框使用接近白色的底色。放在样式末尾，覆盖前面旧版本重复规则。 */
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block,
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-header,
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-title {
        background: #fffefa !important;
        color: #111111 !important;
        border-color: #e7e5e2 !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-container .settings-title-text,
      #${PANEL_ID}.vce-light-theme .settings-container .settings-arrow,
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-header * {
        color: #111111 !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-body,
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-body * {
        color: #202126 !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .settings-container .settings-block-body {
        background: #fffefa !important;
        border-color: #e7e5e2 !important;
      }
      /* 工具栏按钮分隔线保留原有分组结构，但弱化视觉存在感。 */
      #${PANEL_ID}.vce-light-theme .code-tools-row > div[style*="width:1px"],
      #${PANEL_ID}.vce-light-theme .code-tools-row > div[style*="width: 1px"] {
        background: #c9cbd0 !important;
        opacity: .22 !important;
      }
      /* 搜索结果仍可滚动，略缩短高度，避免未全屏时顶到面板底部。 */
      #${PANEL_ID} .vce-search-dropdown,
      #${PANEL_ID} #code-search-dropdown {
        max-height: min(50vh, 480px) !important;
        overflow-y: auto !important;
        overscroll-behavior: contain !important;
      }

      /* V10：日间模式统一修复所有深色卡片、按钮与输入区域，使用暖白底黑字 */
      #${PANEL_ID}.vce-light-theme .vce-card,
      #${PANEL_ID}.vce-light-theme .vce-card-header,
      #${PANEL_ID}.vce-light-theme .memo-category-block,
      #${PANEL_ID}.vce-light-theme .memo-cat-header,
      #${PANEL_ID}.vce-light-theme .memo-item-row,
      #${PANEL_ID}.vce-light-theme .memo-item-val,
      #${PANEL_ID}.vce-light-theme .memo-modal,
      #${PANEL_ID}.vce-light-theme .memo-modal-overlay,
      #${PANEL_ID}.vce-light-theme .memo-modal-footer,
      #${PANEL_ID}.vce-light-theme .vce-search-dropdown,
      #${PANEL_ID}.vce-light-theme .vce-search-item,
      #${PANEL_ID}.vce-light-theme .vce-color-wrapper,
      #${PANEL_ID}.vce-light-theme .sym-edit-row,
      #${PANEL_ID}.vce-light-theme .vce-search-input,
      #${PANEL_ID}.vce-light-theme .ac-edit-btn,
      #${PANEL_ID}.vce-light-theme .sym-btn,
      #${PANEL_ID}.vce-light-theme .vce-btn,
      #${PANEL_ID}.vce-light-theme .code-tools-btn,
      #${PANEL_ID}.vce-light-theme .vce-color-fmt-btn,
      #${PANEL_ID}.vce-light-theme .vce-set-input,
      #${PANEL_ID}.vce-light-theme .memo-edit-title-wrapper textarea.edit-title,
      #${PANEL_ID}.vce-light-theme .memo-modal-body input,
      #${PANEL_ID}.vce-light-theme .memo-modal-body textarea,
      #${PANEL_ID}.vce-light-theme .vce-search-item div {
        background-color: #fffefa !important;
        color: #171717 !important;
        border-color: #e7e2dc !important;
        text-shadow: none !important;
        box-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-card *,
      #${PANEL_ID}.vce-light-theme .memo-item-row *,
      #${PANEL_ID}.vce-light-theme .memo-item-val,
      #${PANEL_ID}.vce-light-theme .vce-search-item *,
      #${PANEL_ID}.vce-light-theme .ac-edit-btn,
      #${PANEL_ID}.vce-light-theme .sym-btn,
      #${PANEL_ID}.vce-light-theme .vce-color-fmt-btn,
      #${PANEL_ID}.vce-light-theme .sym-edit-display {
        color: #171717 !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .memo-sub-block { border-left-color: #e1dcd5 !important; }
      #${PANEL_ID}.vce-light-theme .memo-item-row,
      #${PANEL_ID}.vce-light-theme .vce-card,
      #${PANEL_ID}.vce-light-theme .memo-category-block { border-color: #e7e2dc !important; }
      #${PANEL_ID}.vce-light-theme .vce-search-input { height: 34px !important; }
      #${PANEL_ID}.vce-light-theme.vce-fullscreen #code-search-bar-container {
        padding: 12px 20px 16px !important;
      }
      #${PANEL_ID}.vce-fullscreen #code-search-bar-container .vce-search-wrapper { min-height: 58px !important; }
      #${PANEL_ID}.vce-fullscreen input.vce-search-input {
        height: 54px !important; min-height: 54px !important; font-size: calc(var(--ui-font-size) + 2px) !important;
        padding: 0 20px !important; box-sizing: border-box !important;
      }
      #${PANEL_ID}.vce-fullscreen #code-search-dropdown { top: 62px !important; }
      #${FLOATING_BALL_ID}.vce-light-theme {
        background: #fffefa !important; border-color: #d9d3cc !important;
        box-shadow: 0 8px 24px rgba(70, 55, 40, .18) !important;
      }
      #${FLOATING_BALL_ID}.vce-light-theme i { color: #24211e !important; }
      #${FLOATING_BALL_ID}.vce-light-theme:active { background: #f2eee8 !important; }
      #${FLOATING_BALL_ID}.vce-dark-theme {
        background: #1e1e20 !important; border-color: #333336 !important;
      }
      #${FLOATING_BALL_ID}.vce-dark-theme i { color: #ececec !important; }


      /* 修正：日间模式只把设置页中红框标出的深色操作按钮改为暖白底黑字。
         不覆盖搜索栏、搜索结果框、编辑器工具栏或主题颜色。 */
      #${PANEL_ID}.vce-light-theme #st-import-btn,
      #${PANEL_ID}.vce-light-theme #st-export-btn,
      #${PANEL_ID}.vce-light-theme .sym-edit-actions .sym-action-btn,
      #${PANEL_ID}.vce-light-theme .settings-block-body .ac-edit-btn,
      #${PANEL_ID}.vce-light-theme .settings-block-body .vce-color-fmt-btn {
        background: #fffefa !important;
        background-color: #fffefa !important;
        color: #24211e !important;
        border: 1px solid #e2dbd2 !important;
        box-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme #st-import-btn span,
      #${PANEL_ID}.vce-light-theme #st-import-btn i,
      #${PANEL_ID}.vce-light-theme #st-export-btn span,
      #${PANEL_ID}.vce-light-theme #st-export-btn i,
      #${PANEL_ID}.vce-light-theme .sym-edit-actions .sym-action-btn i,
      #${PANEL_ID}.vce-light-theme .settings-block-body .ac-edit-btn,
      #${PANEL_ID}.vce-light-theme .settings-block-body .vce-color-fmt-btn {
        color: #24211e !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme #st-import-btn:hover,
      #${PANEL_ID}.vce-light-theme #st-export-btn:hover,
      #${PANEL_ID}.vce-light-theme .sym-edit-actions .sym-action-btn:hover,
      #${PANEL_ID}.vce-light-theme .settings-block-body .ac-edit-btn:hover,
      #${PANEL_ID}.vce-light-theme .settings-block-body .vce-color-fmt-btn:hover {
        background: #f4efe8 !important;
        background-color: #f4efe8 !important;
        border-color: #d5cbbf !important;
      }

      /* 全屏时实际使用的是颜色页 #visual-search-input；
         原规则只命中了代码页搜索栏，所以颜色页输入框一直没有增高。 */
      #${PANEL_ID}.vce-fullscreen #page-visual .vce-search-wrapper {
        min-height: 72px !important;
        align-self: stretch !important;
      }
      #${PANEL_ID}.vce-fullscreen #visual-search-input {
        height: 68px !important;
        min-height: 68px !important;
        box-sizing: border-box !important;
        padding: 0 24px !important;
        font-size: calc(var(--ui-font-size) + 3px) !important;
      }
      #${PANEL_ID}.vce-fullscreen #visual-search-dropdown {
        top: 76px !important;
      }

      /* 恢复原图中的日间搜索栏外观：白色圆角输入框、蓝色聚焦光晕、
         白色圆角建议列表与柔和阴影。仅调整外观，不覆盖全屏高度规则。 */
      #${PANEL_ID}.vce-light-theme input.vce-search-input {
        background: #ffffff !important;
        background-color: #ffffff !important;
        color: #626873 !important;
        border: 1px solid #cfd4dc !important;
        box-shadow: 0 2px 7px rgba(48, 60, 82, 0.08) !important;
        outline: none !important;
      }
      #${PANEL_ID}.vce-light-theme input.vce-search-input::placeholder {
        color: #858b95 !important;
        opacity: 1 !important;
      }
      #${PANEL_ID}.vce-light-theme input.vce-search-input:focus {
        border-color: #c3d2f2 !important;
        box-shadow: 0 0 0 4px rgba(159, 185, 239, 0.32),
                    0 3px 10px rgba(48, 60, 82, 0.10) !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-search-dropdown {
        background: #ffffff !important;
        color: #626873 !important;
        border: 1px solid #eceef2 !important;
        border-radius: 20px !important;
        box-shadow: 0 14px 32px rgba(34, 39, 49, 0.20) !important;
        overflow: auto !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-search-item {
        background: #ffffff !important;
        color: #737985 !important;
        border-bottom: 1px solid #e1e4e9 !important;
        text-shadow: none !important;
        box-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-search-item:hover {
        background: #f5f7fa !important;
        color: #343943 !important;
      }
      /* 阴影比参考图略深一点，保留原有白底、圆角与淡蓝聚焦光晕。 */
      #${PANEL_ID}.vce-light-theme input.vce-search-input {
        box-shadow: 0 3px 9px rgba(48, 60, 82, 0.12) !important;
      }
      #${PANEL_ID}.vce-light-theme input.vce-search-input:focus {
        box-shadow: 0 0 0 4px rgba(159, 185, 239, 0.34),
                    0 4px 12px rgba(48, 60, 82, 0.14) !important;
      }
      #${PANEL_ID}.vce-light-theme .vce-search-dropdown {
        box-shadow: 0 16px 36px rgba(34, 39, 49, 0.25) !important;
      }

      /* 全屏时保持搜索输入框原始高度；增高的是下方可滚动的搜索结果列表。 */
      #${PANEL_ID}.vce-fullscreen #code-search-bar-container {
        padding: 8px 20px 12px !important;
        box-sizing: border-box !important;
      }
      #${PANEL_ID}.vce-fullscreen #code-search-bar-container .vce-search-wrapper,
      #${PANEL_ID}.vce-fullscreen #page-visual .vce-search-wrapper {
        min-height: 34px !important;
        height: 34px !important;
        align-self: stretch !important;
      }
      #${PANEL_ID}.vce-fullscreen #code-search-input,
      #${PANEL_ID}.vce-fullscreen #visual-search-input {
        height: 30px !important;
        min-height: 30px !important;
        max-height: 30px !important;
        box-sizing: border-box !important;
        padding: 0 14px !important;
        font-size: var(--ui-font-size) !important;
      }
      #${PANEL_ID}.vce-fullscreen #code-search-dropdown,
      #${PANEL_ID}.vce-fullscreen #visual-search-dropdown {
        top: 40px !important;
        max-height: 78vh !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        overscroll-behavior: contain !important;
      }
      /* 搜索结果列表在全屏模式下获得更多可滚动空间；输入框尺寸与普通窗口一致。 */

      /* 融合模块统一按钮与日夜间适配样式 */
      #${PANEL_ID} .dlb-pane { color: inherit; }
      #${PANEL_ID} .dlb-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 5px;
        padding: 6px 10px; border-radius: 7px; border: 1px solid rgba(128,128,128,0.32);
        background: #2b2b30; color: #ececec; font-size: 12px; font-weight: 500;
        cursor: pointer; transition: all 0.15s; box-sizing: border-box;
      }
      #${PANEL_ID} .dlb-btn:hover { background: #36363c; border-color: #5c8cff; }
      #${PANEL_ID} .dlb-btn.is-primary { background: #4f8cff; border-color: #4f8cff; color: #ffffff; font-weight: 600; }
      #${PANEL_ID} .dlb-btn.is-primary:hover { background: #3b7bff; }
      #${PANEL_ID} .dlb-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      #${PANEL_ID}.vce-light-theme .dlb-btn { background: #ffffff !important; color: #222 !important; border-color: #d0d4dc !important; }
      #${PANEL_ID}.vce-light-theme .dlb-btn.is-primary { background: #4f8cff !important; color: #ffffff !important; border-color: #4f8cff !important; }
      #${PANEL_ID}.vce-light-theme .usb-bti-cat-box,
      #${PANEL_ID}.vce-light-theme .usb-bti-picker-panel,
      #${PANEL_ID}.vce-light-theme .usb-bti-char-card,
      #${PANEL_ID}.vce-light-theme .usb-bti-item,
      #${PANEL_ID}.vce-light-theme .usb-bgb-card,
      #${PANEL_ID}.vce-light-theme .usb-ms-item,
      #${PANEL_ID}.vce-light-theme .usb-ms-card { background: #ffffff !important; border-color: #dfe2e8 !important; color: #222 !important; }
      #${PANEL_ID}.vce-light-theme .usb-bti-tab:not(.is-active),
      #${PANEL_ID}.vce-light-theme .usb-bti-cat-pill:not(.is-active),
      #${PANEL_ID}.vce-light-theme .usb-bti-cat-row:not(.is-active),
      #${PANEL_ID}.vce-light-theme .usb-bti-picker-opt:not(.is-active),
      #${PANEL_ID}.vce-light-theme .usb-bti-toggle:not(.is-on),
      #${PANEL_ID}.vce-light-theme .usb-bti-mini-btn:not(.is-primary),
      #${PANEL_ID}.vce-light-theme .usb-bgb-mini-btn:not(.is-apply),
      #${PANEL_ID}.vce-light-theme .usb-bgb-item-op:not(.is-active),
      #${PANEL_ID}.vce-light-theme .usb-ms-mini-btn,
      #${PANEL_ID}.vce-light-theme .usb-ms-url-btn:not(.is-apply) { background: #f5f6f8 !important; color: #222 !important; border-color: #d0d4dc !important; }
      /* V10 最终兜底：日间模式 CodeMirror 纯白底 + 清晰浅色语法高亮（彻底覆盖深色背景与外部 pre 污染） */
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID},
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} > .CodeMirror,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror-scroll,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror-gutters {
        background: #ffffff !important;
        background-color: #ffffff !important;
        color: #24292f !important;
      }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror-gutters {
        background: #f6f8fa !important;
        background-color: #f6f8fa !important;
        border-right: 1px solid #d9dce2 !important;
      }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror pre,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror pre.CodeMirror-line-like {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        color: #24292f !important;
      }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror div[contenteditable="true"] { caret-color: #24292f !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror-cursor { border-left: 1.5px solid #24292f !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .CodeMirror-selected { background: rgba(79, 140, 255, 0.22) !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-comment { color: #6e7781 !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-property { color: #0550ae !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-atom { color: #953800 !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-number { color: #0550ae !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-keyword { color: #cf222e !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-string,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-string-2 { color: #0a3069 !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-variable,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-variable-2,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-variable-3 { color: #8250df !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-tag { color: #116329 !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-qualifier,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-builtin,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-def { color: #6639ba !important; }
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-operator,
      #${PANEL_ID}.vce-light-theme #${EDITOR_CONTAINER_ID} .cm-meta { color: #24292f !important; }

      /* V10 最终兜底：彻底隔离夜间/日间模式所有搜索框与下拉框，防止酒馆全局浅色主题把夜间搜索框染白导致字看不清 */
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bti-search,
      #${PANEL_ID}:not(.vce-light-theme) select.usb-bti-select,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bti-page-input,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bgb-input,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bgb-page-input,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-ms-url-input,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-ms-page-input {
        background: #25252a !important;
        background-color: #25252a !important;
        color: #f0f0f4 !important;
        -webkit-text-fill-color: #f0f0f4 !important;
        border: 1px solid #3f3f46 !important;
        border-radius: 8px !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bti-search::placeholder,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-bgb-input::placeholder,
      #${PANEL_ID}:not(.vce-light-theme) input.usb-ms-url-input::placeholder {
        color: #90909a !important;
        -webkit-text-fill-color: #90909a !important;
        opacity: 1 !important;
      }
      #${PANEL_ID}:not(.vce-light-theme) select.usb-bti-select option {
        background-color: #25252a !important;
        color: #f0f0f4 !important;
      }
      #${PANEL_ID}.vce-light-theme input.usb-bti-search,
      #${PANEL_ID}.vce-light-theme select.usb-bti-select,
      #${PANEL_ID}.vce-light-theme input.usb-bti-page-input,
      #${PANEL_ID}.vce-light-theme input.usb-bgb-input,
      #${PANEL_ID}.vce-light-theme input.usb-bgb-page-input,
      #${PANEL_ID}.vce-light-theme input.usb-ms-url-input,
      #${PANEL_ID}.vce-light-theme input.usb-ms-page-input {
        background: #ffffff !important;
        background-color: #ffffff !important;
        color: #1f2328 !important;
        -webkit-text-fill-color: #1f2328 !important;
        border: 1px solid #cbd0d8 !important;
        border-radius: 8px !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }
      #${PANEL_ID}.vce-light-theme input.usb-bti-search::placeholder,
      #${PANEL_ID}.vce-light-theme input.usb-bgb-input::placeholder,
      #${PANEL_ID}.vce-light-theme input.usb-ms-url-input::placeholder {
        color: #777e89 !important;
        -webkit-text-fill-color: #777e89 !important;
        opacity: 1 !important;
      }
`;
    if (!styleEl) {
      styleEl = parentDoc.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.setAttribute('data-usb-ignore', '1');
      (parentDoc.head || parentDoc.documentElement).appendChild(styleEl);
    }
    styleEl.dataset.v68 = '1';
    styleEl.textContent = styles;
  }

  // ========== UI 创建 ==========
  function createAndInjectUI() {
    const parentDoc = window.parent.document;
    const parent$ = window.parent.$;
    if (parent$(`#extensionsMenu`, parentDoc).length > 0 && parent$(`#${BUTTON_ID}`, parentDoc).length === 0) {
      parent$('<div/>', {
        id: BUTTON_ID,
        class: 'list-group-item flex-container flexGap5 interactable',
        html: `<i class="fa-solid fa-wand-magic-sparkles"></i><span>美化工作台</span>`,
      }).appendTo(parent$(`#extensionsMenu`, parentDoc));
    }
    if (parent$(`#${OVERLAY_ID}`, parentDoc).length === 0) {
      const $overlay = parent$('<div/>', { id: OVERLAY_ID });
      const $panel = parent$('<div/>', { id: PANEL_ID });
      if (isMobile) $panel.addClass('vce-mobile-mode');
      
      $panel.html(`
        <div class="panel-top-row">
          <div class="panel-title-area" style="min-width:0;flex:1;overflow:hidden;">
            <button id="${SIDEBAR_TOGGLE_BTN_ID}" title="菜单"><i class="fa-solid fa-bars"></i></button>
            <span style="flex-shrink:0;">美化工作台</span><span id="quick-css-version-badge" style="font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:999px;background:rgba(79,140,255,0.2);color:#5c8cff;cursor:pointer;flex-shrink:0;margin-left:2px;" title="点击查看当前版本信息">${STUDIO_VERSION}</span>
            <span id="quick-css-active-theme" style="font-size:11.5px;font-weight:500;opacity:0.75;margin-left:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46vw;" title="当前正在编辑的美化主题"></span>
          </div>
          <div class="panel-buttons">
            <button id="${THEME_TOGGLE_BTN_ID}" title="切换日间/夜间模式"><i class="fa-solid fa-sun"></i></button>
            <button id="${TOOLBAR_COLLAPSE_BTN_ID}" title="折叠/展开工具栏"><i class="fa-solid fa-chevron-up"></i></button>
            <button id="${MINIMIZE_BUTTON_ID}" title="最小化"><i class="fa-solid fa-minus"></i></button>
            <button id="${CLOSE_BUTTON_ID}" title="关闭"><i class="fa-solid fa-xmark"></i></button>
          </div>
        </div>
        <div class="panel-body">
            <div class="panel-sidebar">
                <div class="sidebar-btn active" data-tab="code"><i class="fa-solid fa-code"></i> CSS</div>
                <div class="sidebar-btn" data-tab="visual"><i class="fa-solid fa-palette"></i> 颜色</div>
                <div class="sidebar-btn" data-tab="media"><i class="fa-solid fa-images"></i> 图源</div>
                <div class="sidebar-btn" data-tab="themes"><i class="fa-solid fa-swatchbook"></i> 主题</div>
                <div class="sidebar-btn" data-tab="memo"><i class="fa-solid fa-note-sticky"></i> 笔记</div>
                <div class="sidebar-btn" data-tab="settings"><i class="fa-solid fa-gear"></i> 设置</div>
            </div>
            <div class="panel-sidebar-overlay"></div>
            
            <div class="panel-content">
                <!-- CODE TAB -->
                <div id="page-code" class="tab-page active">
                    <div class="code-tools-row">
                        <button class="code-tools-btn" id="code-btn-undo" title="撤回"><i class="fa-solid fa-rotate-left"></i></button>
                        <button class="code-tools-btn" id="code-btn-redo" title="重做"><i class="fa-solid fa-rotate-right"></i></button>
                        <button class="code-tools-btn" id="code-btn-reset" title="一键重置（恢复到本次打开编辑器时的状态）"><i class="fa-solid fa-clock-rotate-left"></i></button>
                        <div style="width:1px;height:20px;background:#333336;margin:0 5px;"></div>
                        <button class="code-tools-btn" id="code-scroll-btn" title="回底"><i class="fa-solid fa-arrow-down"></i></button>
                        <button class="code-tools-btn" id="${FULLSCREEN_TOGGLE_BTN_ID}" title="放大至全屏"><i class="fa-solid fa-expand"></i></button>
                        <button class="code-tools-btn" id="code-btn-symbols" title="快捷符号栏"><i class="fa-solid fa-cube"></i></button>
                        <div style="width:1px;height:20px;background:#333336;margin:0 5px;"></div>
                        <button class="code-tools-btn" id="code-save-btn" title="保存"><i class="fa-solid fa-floppy-disk"></i></button>
                        <button class="code-tools-btn" id="code-btn-search" title="搜索"><i class="fa-solid fa-magnifying-glass"></i></button>
                    </div>
                    <div id="code-target-bar">
                        <span class="vce-target-label">编辑对象</span>
                        <div id="code-target-picker-wrap">
                            <button type="button" id="code-target-picker-btn" title="切换编辑当前主题 CSS 或某个自定义 CSS 块">🎨 主题 CSS</button>
                            <div id="code-target-picker-menu"></div>
                        </div>
                        <button type="button" id="code-target-new-btn" title="新建一个独立的自定义 CSS 美化块">+ 新建块</button>
                        <button type="button" id="code-target-save-scheme-btn" title="将当前主题编辑后的 CSS 存为单个方案或叠加 CSS 块的复合方案">存方案</button>
                    </div>
                    <div id="code-scheme-drawer"></div>
                    <div id="code-search-bar-container">
                        <div class="vce-search-wrapper">
                            <input type="search" id="code-search-input" class="vce-search-input" placeholder="Search CSS...">
                            <div id="code-search-dropdown" class="vce-search-dropdown"></div>
                        </div>
                    </div>
                    <div id="usb-block-editor-view">
                        <div id="usb-block-editor-header">
                            <span id="usb-block-editor-badge" style="font-size:11.5px;font-weight:700;color:#4f8cff;white-space:nowrap;">🧩 独立块</span>
                            <input type="text" id="usb-block-editor-name" placeholder="输入 CSS 块名称...">
                            <button type="button" class="vce-status-pill is-editing" id="usb-block-editor-save-btn">保存</button>
                            <button type="button" class="vce-status-pill" id="usb-block-editor-back-btn">返回</button>
                        </div>
                        <div id="usb-block-editor-cm"></div>
                        <textarea id="usb-block-editor-textarea" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" placeholder="在这里单独编写或修改此 CSS 块的代码（与主题 CSS 完全独立，互不干扰）..."></textarea>
                    </div>
                    <div id="${EDITOR_CONTAINER_ID}"></div>
                    <textarea id="quick-css-fast-textarea" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" placeholder="CSS 代码..."></textarea>
                    <div id="quick-css-fast-highlight"></div>
                    <div id="code-symbols-bar-container" style="display:none; background: #1e1e20; z-index: 10; flex-shrink: 0;">
                        <div id="code-symbols-bar" class="vce-symbols-bar">
                            <!-- 动态注入 -->
                        </div>
                    </div>
                    <div class="vce-code-statusbar" id="code-statusbar">
                        <span class="vce-code-statusbar-left" id="code-status-info">共 0 行 · 0 字符</span>
                        <div class="vce-code-statusbar-right">
                            <button type="button" class="vce-status-pill" id="code-fast-mode-btn" title="手机端大美化推荐开启极速纯文本模式：原生选区/全选/删除零错乱、零卡顿">极速: 关</button>
                            <button type="button" class="vce-status-pill" id="code-wrap-toggle-btn" title="切换自动换行（含超长 Base64 时关闭换行更流畅）">换行: 开</button>
                            <button type="button" class="vce-status-pill" id="code-edit-lock-btn" title="浏览防误弹模式下滑动代码不会弹出键盘；双击代码或点击此按钮进入编辑">浏览防误弹</button>
                        </div>
                    </div>
                </div>

                <!-- VISUAL TAB -->
                <div id="page-visual" class="tab-page">
                    <div class="vce-toolbar">
                        <div style="display:flex; gap:10px; flex-shrink:0;">
                            <button id="visual-save-btn" class="vce-btn" title="保存"><i class="fa-solid fa-floppy-disk"></i></button>
                            <button id="visual-scroll-btn" class="vce-btn" title="回底"><i class="fa-solid fa-arrow-down"></i></button>
                        </div>
                        <div class="vce-search-wrapper" style="flex: 1;">
                            <input type="search" id="visual-search-input" class="vce-search-input" placeholder="Search Color...">
                            <div id="visual-search-dropdown" class="vce-search-dropdown"></div>
                        </div>
                    </div>
                    <div id="${PALETTE_CONTAINER_ID}" class="vce-scroll-area"></div>
                </div>

                <!-- MEDIA SWAPPER TAB -->
                <div id="page-media" class="tab-page">
                    <div class="vce-toolbar">
                        <span style="font-weight:600;font-size:var(--ui-font-size);flex:1;">CSS 图源替换</span>
                        <button id="usb-media-refresh-btn" class="vce-btn" title="重新扫描 CSS 图源"><i class="fa-solid fa-arrows-rotate"></i></button>
                    </div>
                    <div id="usb-slot-media" class="vce-scroll-area" style="padding:4px 8px;"></div>
                </div>

                <!-- UNIFIED THEME & BINDING HUB TAB -->
                <div id="page-themes" class="tab-page">
                    <div class="vce-toolbar">
                        <span style="font-weight:600;font-size:var(--ui-font-size);flex:1;">主题 · 角色 · 背景中心</span>
                        <button id="usb-themes-refresh-btn" class="vce-btn" title="刷新当前分页数据"><i class="fa-solid fa-arrows-rotate"></i></button>
                    </div>
                    <div id="usb-slot-themes" class="vce-scroll-area" style="padding:4px 8px;"></div>
                    <div id="usb-slot-bg-hidden" style="display:none;"></div>
                </div>

                <!-- MEMO TAB -->
                <div id="page-memo" class="tab-page">
                    <div class="vce-toolbar">
                        <div class="memo-toolbar-actions">
                             <button id="memo-mode-btn" class="vce-btn" title="管理/选择"><i class="fa-solid fa-list-check"></i></button>
                             <div class="memo-selection-btns">
                                 <button id="memo-copy-multi-btn" class="vce-btn" title="复制选中内容"><i class="fa-solid fa-copy"></i></button>
                                 <button id="memo-delete-multi-btn" class="vce-btn memo-del-btn" title="删除选中项"><i class="fa-solid fa-trash-can"></i></button>
                             </div>
                             <button id="memo-add-cat-btn" class="vce-btn" title="添加分类"><i class="fa-solid fa-plus"></i></button>
                        </div>
                        <div class="vce-search-wrapper">
                            <input type="search" id="memo-search-input" class="vce-search-input" placeholder="Search Memo...">
                            <div id="memo-search-dropdown" class="vce-search-dropdown"></div>
                        </div>
                    </div>
                    <div id="${MEMO_CONTAINER_ID}" class="vce-scroll-area"></div>
                    
                    <!-- Memo Edit Modal -->
                    <div id="memo-edit-modal" class="memo-modal-overlay">
                        <div class="memo-modal">
                            <div class="memo-modal-header">编辑条目</div>
                            <div class="memo-modal-body">
                                <label>名称</label>
                                <textarea id="memo-modal-name" rows="1"></textarea>
                                <label>内容</label>
                                <textarea id="memo-modal-content"></textarea>
                            </div>
                            <div class="memo-modal-footer">
                                <button id="memo-modal-cancel" class="vce-btn" style="width:auto;padding:0 15px;background:#3a3a3e;color:#ececec !important;font-size:calc(var(--ui-font-size) - 1px) !important;">取消</button>
                                <button id="memo-modal-save" class="vce-btn" style="width:auto;padding:0 15px;background:#5c8cff;color:#fff !important;font-size:calc(var(--ui-font-size) - 1px) !important;border:none;">保存</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- SETTINGS TAB -->
                <div id="page-settings" class="tab-page">
                    <div class="vce-scroll-area settings-container">
                        
                        <!-- 配置文件卡片 -->
                        <div class="settings-block">
                            <div class="settings-block-header collapsed">
                                <i class="fa-solid fa-chevron-down settings-arrow"></i>
                                <span class="settings-title-text">配置文件（轻量 / 全量备份）</span>
                            </div>
                            <div class="settings-block-body" style="display:none; padding:15px 15px;">
                                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
                                    <button id="st-export-lite-btn" class="vce-btn" style="width:auto !important; padding:0 16px !important;" title="仅导出设置/分组/绑定/CSS块/方案/笔记（不含截图与美化本体，体积极小）"><i class="fa-solid fa-feather"></i><span>轻量导出</span></button>
                                    <button id="st-export-full-btn" class="vce-btn" style="width:auto !important; padding:0 16px !important;" title="导出全部配置 + 所有已上传缩略图 + 所有已安装美化主题（分片防刷新）"><i class="fa-solid fa-box-archive"></i><span>全量导出</span></button>
                                </div>
                                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                                    <button id="st-import-lite-btn" class="vce-btn" style="width:auto !important; padding:0 16px !important;" title="仅导入配置/分组/绑定/CSS块/方案/笔记，跳过截图与美化本体"><i class="fa-solid fa-file-import"></i><span>轻量导入</span></button>
                                    <button id="st-import-full-btn" class="vce-btn" style="width:auto !important; padding:0 16px !important;" title="导入全部配置 + 缩略图 + 美化主题（分批写入防刷新）"><i class="fa-solid fa-cloud-arrow-up"></i><span>全量导入</span></button>
                                </div>
                                <div id="st-backup-status" style="margin-top:8px; font-size:12px; opacity:0.78; line-height:1.45;">提示：轻量备份不含截图与美化本体；全量备份采用单文件流式打包（NDJSON），包含所有大美化与全部截图、一个不漏，导入导出均逐条流式读写，防止手机内存爆掉刷新。</div>
                            </div>
                        </div>
                        
                        <!-- 界面设置卡片 -->
                        <div class="settings-block">
                            <div class="settings-block-header collapsed">
                                <i class="fa-solid fa-chevron-down settings-arrow"></i>
                                <span class="settings-title-text">界面设置</span>
                            </div>
                            <div class="settings-block-body" style="display:none; flex-direction:column; padding: 10px 15px 15px;">
                                <div style="display:flex; align-items:center; margin-bottom: 15px;">
                                    <label style="font-size:calc(var(--ui-font-size)); color:#a1a1aa; margin:0; flex-shrink:0; width:135px; letter-spacing: 1px;">代码字体 (px):</label>
                                    <input type="number" id="set-font-size" class="vce-set-input" style="width:80px !important; margin-left:15px !important;">
                                </div>
                                <div style="display:flex; align-items:center; margin-bottom: 15px;">
                                    <label style="font-size:calc(var(--ui-font-size)); color:#a1a1aa; margin:0; flex-shrink:0; width:135px; letter-spacing: 1px;">界面字体 (px):</label>
                                    <input type="number" id="set-ui-font-size" class="vce-set-input" style="width:80px !important; margin-left:15px !important;">
                                </div>
                                <div style="display:flex; align-items:center; margin-bottom: 15px;">
                                    <label style="font-size:calc(var(--ui-font-size)); color:#a1a1aa; margin:0; flex-shrink:0; width:135px; letter-spacing: 1px;">图标大小 (px):</label>
                                    <input type="number" id="set-icon-size" class="vce-set-input" style="width:80px !important; margin-left:15px !important;">
                                </div>
                                <div style="display:flex; align-items:center; margin-bottom: 5px;">
                                    <label style="font-size:calc(var(--ui-font-size)); color:#a1a1aa; margin:0; flex-shrink:0; width:135px; letter-spacing: 1px;">快捷符号 (px):</label>
                                    <input type="number" id="set-sym-size" class="vce-set-input" style="width:80px !important; margin-left:15px !important;">
                                </div>
                            </div>
                        </div>

                        <!-- 快捷符号栏卡片 -->
                        <div class="settings-block">
                            <div class="settings-block-header collapsed">
                                <i class="fa-solid fa-chevron-down settings-arrow"></i>
                                <span class="settings-title-text">快捷符号栏</span>
                            </div>
                            <div class="settings-block-body" style="display:none;">
                                <div id="settings-symbols-list"></div>
                            </div>
                        </div>

                        <!-- 自动补全列表卡片 -->
                        <div class="settings-block">
                            <div class="settings-block-header collapsed">
                                <i class="fa-solid fa-chevron-down settings-arrow"></i>
                                <span class="settings-title-text">自动补全列表</span>
                            </div>
                            <div class="settings-block-body" style="display:none; flex-direction:row; flex-wrap:wrap; gap:10px; padding:15px 15px;">
                                <button class="ac-edit-btn" data-type="acVariables">变量</button>
                                <button class="ac-edit-btn" data-type="acProperties">属性</button>
                                <button class="ac-edit-btn" data-type="acValues">值与类</button>
                                <button class="ac-edit-btn" data-type="acFunctions">函数</button>
                            </div>
                        </div>
                    </div>
                    
                    <!-- 设置编辑 Modal -->
                    <div id="settings-edit-modal" class="memo-modal-overlay">
                        <div class="memo-modal">
                            <div class="memo-modal-header" id="settings-modal-title"></div>
                            <div class="memo-modal-body">
                                <textarea id="settings-modal-content" style="white-space: pre-wrap !important; overflow-y: auto !important;"></textarea>
                            </div>
                            <div class="memo-modal-footer">
                                <button id="settings-modal-cancel" class="vce-btn" style="width:auto;padding:0 15px;background:#3a3a3e;color:#ececec !important;font-size:calc(var(--ui-font-size) - 1px) !important;">取消</button>
                                <button id="settings-modal-save" class="vce-btn" style="width:auto;padding:0 15px;background:#5c8cff;color:#fff !important;font-size:calc(var(--ui-font-size) - 1px) !important;border:none;">保存</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="resize-handle right"></div><div class="resize-handle bottom"></div><div class="resize-handle corner"></div>
        <input type="file" id="st-file-input" style="display:none" accept=".json">
      `);
      $overlay.append($panel).appendTo(parent$('body', parentDoc));
      parent$('<div/>', { id: FLOATING_BALL_ID, class: 'hidden', html: '<i class="fa-solid fa-code"></i>' }).appendTo(parent$('body', parentDoc));
    }
  }

  // ========== 设置数据管理 ==========
  function loadSettings() {
      const localSettings = localStorage.getItem('quickCssSettings_ST');
      if (localSettings) {
          try {
              appSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) };
          } catch (e) {
              appSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
          }
      } else {
          appSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      }
      if(appSettings.uiFontSize === undefined) appSettings.uiFontSize = DEFAULT_SETTINGS.uiFontSize;
      if(appSettings.iconSize === undefined) appSettings.iconSize = DEFAULT_SETTINGS.iconSize;
      if(appSettings.symSize === undefined) appSettings.symSize = DEFAULT_SETTINGS.symSize;
  }

  function loadMemoData() {
      const localMemo = localStorage.getItem('quickCssMemoData_ST');
      if (localMemo) {
          try {
              memoData = JSON.parse(localMemo);
          } catch (e) {
              memoData = [];
          }
      } else {
          memoData = [];
      }
  }

  function saveSettings() {
      localStorage.setItem('quickCssSettings_ST', JSON.stringify(appSettings));
  }

  function applySizes(skipRefresh = false) {
      const parentDoc = window.parent.document;
      const container = parentDoc.querySelector(`#${PANEL_ID} .CodeMirror`);
      if (container) {
          container.style.fontSize = appSettings.fontSize + 'px';
          if (codeEditorInstance && !skipRefresh) codeEditorInstance.refresh();
      }
      const panel = parentDoc.getElementById(PANEL_ID);
      if (panel) {
          panel.style.setProperty('--ui-font-size', (appSettings.uiFontSize || 14) + 'px');
          panel.style.setProperty('--icon-size', (appSettings.iconSize || 14) + 'px');
          panel.style.setProperty('--sym-size', (appSettings.symSize || 13) + 'px');
      }
  }

  function renderSymbolsBar() {
      const parent$ = window.parent.$;
      const bar = parent$('#code-symbols-bar');
      bar.empty();
      let moreItemsHtml = '';
      
      appSettings.symbols.forEach(sym => {
          if (sym.loc === 'main') {
              bar.append($(`<button class="sym-btn" data-sym="${sym.insert.replace(/"/g, '&quot;')}">${sym.display}</button>`));
          } else {
              moreItemsHtml += `<div class="vce-search-item sym-drop-item" data-sym="${sym.insert.replace(/"/g, '&quot;')}" style="padding:10px 0; text-align:center;">${sym.display}</div>`;
          }
      });
      
      bar.append($(`
          <div style="position:relative; flex-shrink: 0;">
              <button class="sym-btn" id="sym-more-btn" style="padding: 5px 12px;"><i class="fa-solid fa-ellipsis-vertical" style="color:#8a8a8e !important;"></i></button>
              <div id="sym-more-dropdown" class="vce-search-dropdown" style="width:60px; right:0; left:auto; bottom:100%; margin-bottom:5px; top:auto; text-align:center;">
                  ${moreItemsHtml}
              </div>
          </div>
      `));
  }

  function renderSettingsSymbols() {
      const parent$ = window.parent.$;
      const container = parent$('#settings-symbols-list');
      container.empty();
      appSettings.symbols.forEach((sym, idx) => {
          container.append($(`
              <div class="sym-edit-row" data-idx="${idx}">
                  <div class="sym-edit-display">${sym.display}</div>
                  <div class="sym-edit-actions">
                      <button class="sym-action-btn ${sym.loc === 'main' ? 'active' : ''}" data-action="main" title="显示在主栏"><i class="fa-solid fa-eye"></i></button>
                      <button class="sym-action-btn ${sym.loc === 'more' ? 'active' : ''}" data-action="more" title="收纳于更多"><i class="fa-solid fa-eye-slash"></i></button>
                      <div style="width:1px;background:#3a3a3e;margin:0 5px;"></div>
                      <button class="sym-action-btn" data-action="up" title="上移"><i class="fa-solid fa-arrow-up"></i></button>
                      <button class="sym-action-btn" data-action="down" title="下移"><i class="fa-solid fa-arrow-down"></i></button>
                  </div>
              </div>
          `));
      });
  }

  function setupSettingsEvents(parent$, parentDoc) {
      parent$('#set-font-size').val(appSettings.fontSize);
      parent$('#set-ui-font-size').val(appSettings.uiFontSize);
      parent$('#set-icon-size').val(appSettings.iconSize);
      parent$('#set-sym-size').val(appSettings.symSize);

      parent$('.settings-block-header').off('click').on('click', function() {
          $(this).toggleClass('collapsed');
          $(this).next('.settings-block-body').slideToggle(200);
      });

      parent$('#set-font-size').off('change').on('change', function() {
          appSettings.fontSize = parseInt($(this).val()) || 14;
          saveSettings();
          applySizes();
      });
      parent$('#set-ui-font-size').off('change').on('change', function() {
          appSettings.uiFontSize = parseInt($(this).val()) || 14;
          saveSettings();
          applySizes();
      });
      parent$('#set-icon-size').off('change').on('change', function() {
          appSettings.iconSize = parseInt($(this).val()) || 14;
          saveSettings();
          applySizes();
      });
      parent$('#set-sym-size').off('change').on('change', function() {
          appSettings.symSize = parseInt($(this).val()) || 13;
          saveSettings();
          applySizes();
      });

      parent$('#settings-symbols-list').off('click').on('click', '.sym-action-btn', function(e) {
          e.stopPropagation();
          const action = $(this).data('action');
          const idx = $(this).closest('.sym-edit-row').data('idx');
          
          if (action === 'main' || action === 'more') {
              appSettings.symbols[idx].loc = action;
          } else if (action === 'up' && idx > 0) {
              const temp = appSettings.symbols[idx];
              appSettings.symbols[idx] = appSettings.symbols[idx - 1];
              appSettings.symbols[idx - 1] = temp;
          } else if (action === 'down' && idx < appSettings.symbols.length - 1) {
              const temp = appSettings.symbols[idx];
              appSettings.symbols[idx] = appSettings.symbols[idx + 1];
              appSettings.symbols[idx + 1] = temp;
          }
          saveSettings();
          renderSettingsSymbols();
          renderSymbolsBar();
      });

      parent$('.ac-edit-btn').off('click').on('click', function() {
          currentEditingAcType = $(this).data('type');
          const title = $(this).text();
          parent$('#settings-modal-title').text(title);
          parent$('#settings-modal-content').val(appSettings[currentEditingAcType]);
          parent$('#settings-edit-modal').css('display', 'block');
          setTimeout(() => {
              const elContent = parent$('#settings-modal-content')[0];
              elContent.style.height = 'auto'; 
              elContent.style.height = elContent.scrollHeight + 2 + 'px';
          }, 10);
      });

      parent$('#settings-modal-cancel').off('click').on('click', function() {
          parent$('#settings-edit-modal').hide();
          currentEditingAcType = null;
      });

      parent$('#settings-modal-save').off('click').on('click', function() {
          if (currentEditingAcType) {
              appSettings[currentEditingAcType] = parent$('#settings-modal-content').val();
              saveSettings();
          }
          parent$('#settings-edit-modal').hide();
          currentEditingAcType = null;
      });

      parent$('#settings-modal-content').on('input', function() {
          const container = parent$('#settings-edit-modal')[0];
          const st = container.scrollTop;
          const oldHeight = this.offsetHeight;
          this.style.height = 'auto';
          const newHeight = this.scrollHeight + 2;
          this.style.height = newHeight + 'px';
          if (newHeight > oldHeight) {
              container.scrollTop = st + (newHeight - oldHeight);
          } else {
              container.scrollTop = st;
          }
      });

      let pendingImportMode = 'lite'; // 'lite' | 'full'
      let isBackupBusy = false;

      const setBackupStatus = (msg) => {
          const el = parentDoc.getElementById('st-backup-status');
          if (el) el.textContent = msg;
      };

      const collectLiteBackupObject = () => {
          const stStore = window.parent.localStorage || localStorage;
          const readJson = (key, fallback = null) => {
              try {
                  const r = stStore.getItem(key);
                  return r ? JSON.parse(r) : fallback;
              } catch (_) { return fallback; }
          };
          const themeMeta = readJson('USB_BTI_ThemeMeta_v1', null);
          const charBindings = readJson('USB_BTI_CharBindings_v1', null);
          const scriptBindings = readJson('USB_BTI_ScriptBindings_v1', null);
          const bgConfig = readJson('ST_Theme_BG_Binder_Config_v1', null);
          const cssLibrary = readJson('USB_BTI_CSS_Library_v1', {});
          const themeSchemes = readJson('USB_BTI_ThemeSchemes_v1', []);
          const activeScheme = readJson('USB_BTI_ActiveScheme_v1', null);
          const bgRecentUploads = readJson('ST_Theme_BG_Binder_Recent_v1', []);
          const mediaOriginMap = readJson('USB_MediaSwapper_OriginMap_v1', {});
          const mediaWebpDefault = stStore.getItem('USB_MediaSwapper_WebpDefault_v1');
          let uiTheme = 'dark';
          try { const r = stStore.getItem('quickCssTheme_ST'); if (r === 'light' || r === 'dark') uiTheme = r; } catch (_) {}

          return {
              backupVersion: 3,
              backupMode: 'lite',
              exportedAt: new Date().toISOString(),
              memoData: memoData,
              settings: appSettings,
              uiTheme: uiTheme,
              themeMeta: themeMeta,
              cssLibrary: cssLibrary,
              themeSchemes: themeSchemes,
              activeScheme: activeScheme,
              charBindings: charBindings,
              scriptBindings: scriptBindings,
              bgConfig: bgConfig,
              bgRecentUploads: bgRecentUploads,
              mediaOriginMap: mediaOriginMap,
              mediaWebpDefault: mediaWebpDefault,
          };
      };

      const triggerBlobDownload = (blob, filename) => {
          const url = URL.createObjectURL(blob);
          const a = parentDoc.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 4000);
      };

      // 轻量导出：不含缩略图与美化主题本体
      parent$('#st-export-lite-btn').off('click').on('click', () => {
          if (isBackupBusy) return;
          try {
              const data = collectLiteBackupObject();
              const json = JSON.stringify(data, null, 2);
              const blob = new Blob([json], { type: 'application/json' });
              triggerBlobDownload(blob, 'BeautifyStudio_Lite_Backup.json');
              const kb = (blob.size / 1024).toFixed(1);
              setBackupStatus(`轻量导出完成（${kb} KB，不含缩略图与美化本体）`);
              toastr.success(`轻量备份已导出（${kb} KB）`, '美化工作台');
          } catch (err) {
              toastr.error('轻量导出失败', '美化工作台');
          }
      });

      // 全量导出：单文件 NDJSON 流式分块打包（不跳过任何大美化，每 1MB 刷入原生 Blob 释放 JS 堆内存，防手机 OOM 刷新）
      parent$('#st-export-full-btn').off('click').on('click', async () => {
          if (isBackupBusy) return;
          isBackupBusy = true;
          try {
              setBackupStatus('正在准备单文件全量备份（流式打包中，请勿关闭页面）...');
              const baseObj = collectLiteBackupObject();
              baseObj.backupVersion = 4;
              baseObj.backupMode = 'full';

              const blobParts = [];
              let textBuf = [];
              let bufBytes = 0;
              let totalBytes = 0;
              const FLUSH_THRESHOLD = 1024 * 1024; // 每满 1MB 刷成独立原生 Blob，立即释放 JS 字符串内存

              const pushLine = (lineStr) => {
                  const s = lineStr + '\n';
                  textBuf.push(s);
                  bufBytes += s.length;
                  totalBytes += s.length;
                  if (bufBytes >= FLUSH_THRESHOLD) {
                      blobParts.push(new Blob(textBuf, { type: 'text/plain;charset=utf-8' }));
                      textBuf = [];
                      bufBytes = 0;
                  }
              };
              const flushNow = () => {
                  if (textBuf.length) {
                      blobParts.push(new Blob(textBuf, { type: 'text/plain;charset=utf-8' }));
                      textBuf = [];
                      bufBytes = 0;
                  }
              };

              // 第 1 行：配置元数据
              pushLine(JSON.stringify({ _usb_stream: 1, backupVersion: 4, backupMode: 'full', type: 'meta', data: baseObj }));
              let thumbCount = 0;
              let themeCount = 0;

              // 第 2 段：逐条流式写入全部缩略图
              const thumbApi = (window.parent || window).__USB_THUMB_API__;
              if (thumbApi && typeof thumbApi.exportAllThumbsChunked === 'function') {
                  await thumbApi.exportAllThumbsChunked(async (name, dataUrl, idx, total) => {
                      pushLine(JSON.stringify({ _usb_stream: 1, type: 'thumb', name, dataUrl }));
                      thumbCount++;
                      if (idx % 10 === 0) {
                          setBackupStatus(`全量导出中：缩略图 ${idx + 1}/${total}（已打包 ${(totalBytes / (1024 * 1024)).toFixed(2)} MB）...`);
                      }
                      return true;
                  });
              }

              // 第 3 段：逐条流式写入全部绑定的背景图文件
              let bgFileCount = 0;
              const bgBackupApi = (window.parent || window).__USB_BG_BACKUP_API__;
              if (bgBackupApi && typeof bgBackupApi.exportBoundBgFilesChunked === 'function') {
                  await bgBackupApi.exportBoundBgFilesChunked(async (fileName, dataUrl, idx, total) => {
                      pushLine(JSON.stringify({ _usb_stream: 1, type: 'bgfile', name: fileName, dataUrl }));
                      bgFileCount++;
                      setBackupStatus(`全量导出中：背景图 ${idx + 1}/${total}（已打包 ${(totalBytes / (1024 * 1024)).toFixed(2)} MB）...`);
                      return true;
                  });
              }

              // 第 4 段：逐条流式写入全部 UI 主题（优先直读服务端完整 JSON，确保包含完整 CSS）
              let themeWithCssCount = 0;
              const themeApi = (window.parent || window).__USB_THEME_BACKUP_API__;
              if (themeApi && typeof themeApi.exportThemesChunked === 'function') {
                  await themeApi.exportThemesChunked(async (themeObj, idx, total) => {
                      if (themeObj && typeof themeObj.custom_css === 'string' && themeObj.custom_css.trim().length > 0) {
                          themeWithCssCount++;
                      }
                      pushLine(JSON.stringify({ _usb_stream: 1, type: 'theme', data: themeObj }));
                      themeCount++;
                      if (idx % 5 === 0 || idx === total - 1) {
                          setBackupStatus(`全量导出中：主题 ${idx + 1}/${total}（含CSS:${themeWithCssCount}，已打包 ${(totalBytes / (1024 * 1024)).toFixed(2)} MB）...`);
                      }
                      return true;
                  });
              }

              flushNow();
              const finalBlob = new Blob(blobParts, { type: 'application/json' });
              blobParts.length = 0;
              triggerBlobDownload(finalBlob, 'BeautifyStudio_Full_Backup.json');
              const mbStr = (finalBlob.size / (1024 * 1024)).toFixed(2);
              setBackupStatus(`单文件全量导出完成：${mbStr} MB · 含 ${thumbCount} 张缩略图 · ${bgFileCount} 张背景图 · ${themeCount} 个主题（其中 ${themeWithCssCount} 个含完整 CSS）`);
              toastr.success(`单文件全量备份已导出（${mbStr} MB，${themeCount} 个主题中 ${themeWithCssCount} 个含 CSS）`, '美化工作台');
          } catch (err) {
              setBackupStatus('全量导出失败，请重试或使用「轻量导出」');
              toastr.error('全量导出失败', '美化工作台');
          } finally {
              isBackupBusy = false;
          }
      });

      parent$('#st-import-lite-btn').off('click').on('click', () => {
          if (isBackupBusy) return;
          pendingImportMode = 'lite';
          parent$('#st-file-input').click();
      });

      parent$('#st-import-full-btn').off('click').on('click', () => {
          if (isBackupBusy) return;
          pendingImportMode = 'full';
          parent$('#st-file-input').click();
      });

      const applyMetaBackupObject = (data) => {
          if (!data || typeof data !== 'object') return { needThemeRefresh: false, needBgRefresh: false, needMediaRefresh: false };
          if (data.memoData) memoData = data.memoData;
          if (data.settings) appSettings = { ...DEFAULT_SETTINGS, ...data.settings };
          const stStore = window.parent.localStorage || localStorage;
          let needThemeRefresh = false;
          let needBgRefresh = false;
          let needMediaRefresh = false;
          if (data.themeMeta && typeof data.themeMeta === 'object') {
              try { stStore.setItem('USB_BTI_ThemeMeta_v1', JSON.stringify(data.themeMeta)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (data.charBindings && typeof data.charBindings === 'object') {
              try { stStore.setItem('USB_BTI_CharBindings_v1', JSON.stringify(data.charBindings)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (data.scriptBindings && typeof data.scriptBindings === 'object') {
              try { stStore.setItem('USB_BTI_ScriptBindings_v1', JSON.stringify(data.scriptBindings)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (data.cssLibrary && typeof data.cssLibrary === 'object') {
              try { stStore.setItem('USB_BTI_CSS_Library_v1', JSON.stringify(data.cssLibrary)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (Array.isArray(data.themeSchemes)) {
              try { stStore.setItem('USB_BTI_ThemeSchemes_v1', JSON.stringify(data.themeSchemes)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (data.activeScheme && typeof data.activeScheme === 'object' && data.activeScheme.schemeId) {
              try { stStore.setItem('USB_BTI_ActiveScheme_v1', JSON.stringify(data.activeScheme)); } catch (_) {}
              needThemeRefresh = true;
          }
          if (Array.isArray(data.bgRecentUploads)) {
              try { stStore.setItem('ST_Theme_BG_Binder_Recent_v1', JSON.stringify(data.bgRecentUploads)); } catch (_) {}
              needBgRefresh = true;
          }
          if (data.bgConfig && typeof data.bgConfig === 'object') {
              try { stStore.setItem('ST_Theme_BG_Binder_Config_v1', JSON.stringify(data.bgConfig)); } catch (_) {}
              needBgRefresh = true;
          }
          if (data.mediaOriginMap && typeof data.mediaOriginMap === 'object') {
              try { stStore.setItem('USB_MediaSwapper_OriginMap_v1', JSON.stringify(data.mediaOriginMap)); } catch (_) {}
              needMediaRefresh = true;
          }
          if (data.mediaWebpDefault !== undefined && data.mediaWebpDefault !== null) {
              try { stStore.setItem('USB_MediaSwapper_WebpDefault_v1', String(data.mediaWebpDefault)); } catch (_) {}
              needMediaRefresh = true;
          }
          if (data.uiTheme === 'light' || data.uiTheme === 'dark') {
              try { stStore.setItem('quickCssTheme_ST', data.uiTheme); } catch (_) {}
              if (typeof window.parent.__USB_APPLY_UI_THEME__ === 'function') {
                  window.parent.__USB_APPLY_UI_THEME__(data.uiTheme === 'light');
              }
          }
          return { needThemeRefresh, needBgRefresh, needMediaRefresh };
      };

      const finishBackupImportUI = ({ needBgRefresh, needThemeRefresh, needMediaRefresh }) => {
          if (needBgRefresh && fusedInstances.bg && typeof fusedInstances.bg.onRefresh === 'function') {
              fusedInstances.bg.onRefresh();
          }
          if (needThemeRefresh && fusedInstances.themes && typeof fusedInstances.themes.onRefresh === 'function') {
              fusedInstances.themes.onRefresh();
          }
          if (needMediaRefresh && fusedInstances.media && typeof fusedInstances.media.onRefresh === 'function') {
              fusedInstances.media.onRefresh(true);
          }
          saveMemoData();
          saveSettings();
          renderMemo();
          renderSymbolsBar();
          renderSettingsSymbols();
          refreshCodeTargetSelect(true);
          parent$('#set-font-size').val(appSettings.fontSize);
          parent$('#set-ui-font-size').val(appSettings.uiFontSize);
          parent$('#set-icon-size').val(appSettings.iconSize);
          parent$('#set-sym-size').val(appSettings.symSize);
          applySizes();
      };

      parent$('#st-file-input').off('change').on('change', async function(e) {
          const file = e.target.files[0];
          if (!file) return;
          isBackupBusy = true;
          const mode = pendingImportMode;
          const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
          setBackupStatus(`正在检测备份文件（${sizeMB} MB）...`);

          try {
              const headText = await file.slice(0, 256).text();
              const isStreamFormat = headText.trimStart().startsWith('{"_usb_stream":1');
              const thumbApi = (window.parent || window).__USB_THUMB_API__;
              const themeApi = (window.parent || window).__USB_THEME_BACKUP_API__;

              let flags = { needThemeRefresh: false, needBgRefresh: false, needMediaRefresh: false };
              let importedThumbs = 0;
              let importedBgFiles = 0;
              let importedThemes = 0;
              let failedThemes = 0;
              const failThemeSamples = [];
              const bgBackupApi = (window.parent || window).__USB_BG_BACKUP_API__;

              if (isStreamFormat) {
                  // 2MB 切片流式读取 + 逐行解析写入，即使单文件 100MB+ 内存占用也极低，绝不触发刷新
                  const CHUNK_SIZE = 2 * 1024 * 1024;
                  const decoder = new TextDecoder('utf-8');
                  let offset = 0;
                  let carry = '';
                  let authHeaders = (mode === 'full' && themeApi && typeof themeApi.getHeaders === 'function')
                      ? await themeApi.getHeaders()
                      : null;

                  const processLine = async (rawLine) => {
                      const line = rawLine.trim();
                      if (!line) return;
                      let rec = null;
                      try { rec = JSON.parse(line); } catch (_) { return; }
                      if (!rec || typeof rec !== 'object') return;
                      if (rec.type === 'meta' && rec.data) {
                          const f = applyMetaBackupObject(rec.data);
                          flags.needThemeRefresh = flags.needThemeRefresh || f.needThemeRefresh;
                          flags.needBgRefresh = flags.needBgRefresh || f.needBgRefresh;
                          flags.needMediaRefresh = flags.needMediaRefresh || f.needMediaRefresh;
                      } else if (rec.type === 'thumb' && mode === 'full' && thumbApi && typeof thumbApi.importSingleThumb === 'function') {
                          if (await thumbApi.importSingleThumb(rec.name, rec.dataUrl)) {
                              importedThumbs++;
                              flags.needThemeRefresh = true;
                          }
                      } else if (rec.type === 'bgfile' && mode === 'full' && bgBackupApi && typeof bgBackupApi.importSingleBgFile === 'function') {
                          if (await bgBackupApi.importSingleBgFile(rec.name, rec.dataUrl)) {
                              importedBgFiles++;
                              flags.needBgRefresh = true;
                          }
                          await new Promise((r) => setTimeout(r, 20));
                      } else if (rec.type === 'theme' && mode === 'full' && themeApi && typeof themeApi.importSingleTheme === 'function') {
                          const res = await themeApi.importSingleTheme(rec.data, authHeaders);
                          if (res && res.ok) {
                              importedThemes++;
                              if (res.headers) authHeaders = res.headers;
                              flags.needThemeRefresh = true;
                          } else {
                              failedThemes++;
                              if (failThemeSamples.length < 3) {
                                  failThemeSamples.push(`${(res && res.name) || '未知'}(${(res && res.reason) || '失败'})`);
                              }
                          }
                          if ((importedThemes + failedThemes) % 3 === 0) await new Promise((r) => setTimeout(r, 20));
                      }
                  };

                  while (offset < file.size) {
                      const slice = file.slice(offset, Math.min(offset + CHUNK_SIZE, file.size));
                      const buf = await slice.arrayBuffer();
                      offset += buf.byteLength;
                      const chunkStr = decoder.decode(buf, { stream: offset < file.size });
                      const parts = (carry + chunkStr).split('\n');
                      carry = parts.pop() || '';

                      for (let i = 0; i < parts.length; i++) {
                          await processLine(parts[i]);
                      }
                      const pct = Math.min(100, Math.round((offset / Math.max(1, file.size)) * 100));
                      setBackupStatus(
                          mode === 'full'
                              ? `流式全量导入中 (${pct}%)：已恢复 ${importedThumbs} 张缩略图 · ${importedBgFiles} 张背景图 · ${importedThemes} 个主题...`
                              : `流式轻量导入中 (${pct}%)：正在提取配置并跳过截图/背景/美化...`
                      );
                      // 若为轻量导入且已读完 meta 行，直接提前结束，无需继续扫描几十 MB 的主题数据！
                      if (mode === 'lite' && (flags.needThemeRefresh || flags.needBgRefresh || flags.needMediaRefresh)) {
                          break;
                      }
                      await new Promise((r) => setTimeout(r, 12));
                  }
                  if (mode === 'full' && carry.trim()) {
                      await processLine(carry);
                  }
                  if (mode === 'full' && importedThemes > 0 && themeApi && typeof themeApi.finishImportThemes === 'function') {
                      await themeApi.finishImportThemes();
                  }
              } else {
                  // 兼容旧版标准 JSON 备份文件
                  const text = await file.text();
                  const data = JSON.parse(text);
                  flags = applyMetaBackupObject(data);
                  if (mode === 'full') {
                      if (data.themeThumbs && typeof data.themeThumbs === 'object' && thumbApi && typeof thumbApi.importThumbsChunked === 'function') {
                          importedThumbs = await thumbApi.importThumbsChunked(data.themeThumbs, (done, total) => {
                              setBackupStatus(`全量导入中：恢复缩略图 ${done}/${total}...`);
                          });
                          flags.needThemeRefresh = true;
                      }
                      if (Array.isArray(data.installedThemes) && data.installedThemes.length && themeApi && typeof themeApi.importThemesChunked === 'function') {
                          const r = await themeApi.importThemesChunked(data.installedThemes, (done, total) => {
                              setBackupStatus(`全量导入中：恢复美化主题 ${done}/${total}...`);
                          });
                          importedThemes = (r && r.ok) || 0;
                          failedThemes = (r && r.failed) || 0;
                          if (r && Array.isArray(r.failSamples)) failThemeSamples.push(...r.failSamples);
                          flags.needThemeRefresh = true;
                      }
                  }
              }

              finishBackupImportUI(flags);
              if (mode === 'full') {
                  const failTxt = failedThemes > 0 ? `；另有 ${failedThemes} 个主题保存失败（${failThemeSamples.join(' / ')}）` : '（建议刷新一次页面让酒馆原生列表完全同步）';
                  setBackupStatus(`全量导入完成：已恢复 ${importedThumbs} 张缩略图 · ${importedBgFiles} 张背景图 · ${importedThemes} 个美化主题${failTxt}`);
                  if (failedThemes > 0) {
                      toastr.warning(`全量导入完成：背景图 ${importedBgFiles} 张，主题成功 ${importedThemes} / 失败 ${failedThemes}（${failThemeSamples[0] || ''}）`, '美化工作台');
                  } else {
                      toastr.success(`全量导入成功（${importedThumbs} 张缩略图 · ${importedBgFiles} 张背景图 · ${importedThemes} 个主题）`, '美化工作台');
                  }
              } else {
                  setBackupStatus('轻量导入完成（已恢复全部配置与分组，已跳过截图与美化本体）');
                  toastr.success('轻量导入成功（已跳过截图与美化本体）', '美化工作台');
              }
          } catch (err) {
              setBackupStatus('导入失败：文件格式错误或已损坏');
              toastr.error('导入失败，文件格式错误', '美化工作台');
          } finally {
              isBackupBusy = false;
              parent$('#st-file-input').val('');
          }
      });
  }

  // ========== 核心逻辑 ==========
  
  let lastActiveThemeName = '';
  let editorBoundTheme = '';
  let isEditorDirty = false;
  let codeEditTargetType = 'theme'; // 'theme' | 'css_block' | 'new_css_block'
  let codeEditBlockName = '';
  let prevTargetBeforeNew = { type: 'theme', blockName: '' };
  const codeTargetDrafts = new Map();
  const codeTargetScrolls = new Map();

  function isEditingCssBlockMode() {
    return codeEditTargetType === 'css_block' || codeEditTargetType === 'new_css_block';
  }

  function getCurrentTargetKey() {
    if (codeEditTargetType === 'new_css_block') return '__NEW_BLOCK__';
    return codeEditTargetType === 'css_block' && codeEditBlockName ? `block:${codeEditBlockName}` : '__THEME__';
  }

  function saveCurrentTargetViewState() {
    const key = getCurrentTargetKey();
    const ta = getFastTextarea();
    if (isFastTextMode && ta) {
      codeTargetDrafts.set(key, ta.value);
      codeTargetScrolls.set(key, ta.scrollTop || 0);
    } else if (codeEditorInstance) {
      codeTargetDrafts.set(key, codeEditorInstance.getValue());
      const info = codeEditorInstance.getScrollInfo();
      codeTargetScrolls.set(key, info ? info.top : 0);
    }
  }

  function getCssBlockLibStorage() {
    const stStore = (window.parent && window.parent.localStorage) ? window.parent.localStorage : localStorage;
    try {
      const raw = stStore.getItem('USB_BTI_CSS_Library_v1');
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function saveCssBlockLibStorage(lib) {
    const stStore = (window.parent && window.parent.localStorage) ? window.parent.localStorage : localStorage;
    try { stStore.setItem('USB_BTI_CSS_Library_v1', JSON.stringify(lib || {})); } catch (_) {}
  }

  function listAllCssBlocksForEditor() {
    const rawCss = getNativeCssText();
    const activeMap = new Map();
    const re = /\/\* === \[USB美化: ([^\]]+)\] === \*\/([\s\S]*?)\/\* === \[\/USB美化: \1\] === \*\//g;
    let m;
    while ((m = re.exec(rawCss)) !== null) {
      activeMap.set(m[1], m[2].trim());
    }
    const lib = getCssBlockLibStorage();
    const names = Array.from(new Set([...Object.keys(lib), ...activeMap.keys()]));
    return names.map((name) => {
      const active = activeMap.has(name);
      const css = active ? activeMap.get(name) : ((lib[name] && lib[name].css) || '');
      return { name, active, css };
    });
  }

  let blockCodeEditorInstance = null;

  function closeCodeTargetMenu() {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const menu = pDoc.getElementById('code-target-picker-menu');
    if (menu) menu.classList.remove('is-open');
  }

  function refreshCodeTargetSelect(forceRebuild = false) {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const btn = pDoc.getElementById('code-target-picker-btn');
    const menu = pDoc.getElementById('code-target-picker-menu');
    if (!btn || !menu) return;
    const curTheme = getActiveTavernThemeName() || '当前主题';
    const blocks = listAllCssBlocksForEditor();
    if (codeEditTargetType === 'css_block') {
      const matched = blocks.find((b) => b.name === codeEditBlockName || b.name.trim() === codeEditBlockName.trim());
      if (matched) {
        codeEditBlockName = matched.name;
      } else {
        codeEditTargetType = 'theme';
        codeEditBlockName = '';
      }
    }
    const desiredOpts = [];
    if (codeEditTargetType === 'new_css_block') {
      desiredOpts.push({ value: '__NEW_BLOCK__', text: '✨ 新建空白 CSS 块（未保存）' });
    }
    desiredOpts.push({ value: '__THEME__', text: `🎨 主题 CSS：${curTheme}` });
    blocks.forEach((b) => {
      desiredOpts.push({
        value: `block:${b.name}`,
        text: `🧩 CSS块：${b.name}${b.active ? '（生效中）' : '（未启用）'}`,
      });
    });

    const targetVal =
      codeEditTargetType === 'new_css_block'
        ? '__NEW_BLOCK__'
        : (codeEditTargetType === 'css_block' ? `block:${codeEditBlockName}` : '__THEME__');

    const activeOpt = desiredOpts.find((o) => o.value === targetVal) || desiredOpts[0];
    if (activeOpt) btn.textContent = activeOpt.text;

    const sig = desiredOpts.map((o) => `${o.value}	${o.text}`).join('\n') + '\nSEL:' + targetVal;
    if (forceRebuild || menu.dataset.optSig !== sig) {
      menu.innerHTML = '';
      desiredOpts.forEach((o) => {
        const item = pDoc.createElement('button');
        item.type = 'button';
        item.className = 'vce-target-opt' + (o.value === targetVal ? ' is-selected' : '');
        item.textContent = o.text;
        item.dataset.val = o.value;
        item.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeCodeTargetMenu();
          if (o.value === '__THEME__') {
            loadEditorTarget('theme', '', { notify: true });
          } else if (o.value.startsWith('block:')) {
            loadEditorTarget('css_block', o.value.slice(6), { notify: true });
          }
        });
        menu.appendChild(item);
      });
      menu.dataset.optSig = sig;
    }
  }

  function getIsolatedBlockTextarea() {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    return pDoc.getElementById('usb-block-editor-textarea');
  }

  function getIsolatedBlockValue() {
    if (blockCodeEditorInstance) return blockCodeEditorInstance.getValue();
    const ta = getIsolatedBlockTextarea();
    return ta ? ta.value : '';
  }

  function setIsolatedBlockValue(val) {
    const text = typeof val === 'string' ? val : '';
    const ta = getIsolatedBlockTextarea();
    if (ta) {
      ta.value = text;
      ta.style.fontSize = (appSettings.fontSize || 14) + 'px';
      ta.scrollTop = 0;
    }
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const cmBox = pDoc.getElementById('usb-block-editor-cm');
    if (blockCodeEditorInstance) {
      if (cmBox) cmBox.style.setProperty('display', 'flex', 'important');
      if (ta) ta.style.setProperty('display', 'none', 'important');
      blockCodeEditorInstance.setValue(text);
      blockCodeEditorInstance.clearHistory();
      blockCodeEditorInstance.scrollTo(0, 0);
      setTimeout(() => { if (blockCodeEditorInstance) blockCodeEditorInstance.refresh(); }, 40);
      return;
    }
    if (!cmBox) return;
    cmBox.style.setProperty('display', 'flex', 'important');
    if (ta) ta.style.setProperty('display', 'none', 'important');
    cmBox.innerHTML = '<div style="padding:16px;opacity:0.65;font-size:13px;">正在加载高亮编辑器...</div>';
    ensureCodeMirrorLoaded().then((ok) => {
      if (!ok || !window.parent.CodeMirror) {
        cmBox.style.setProperty('display', 'none', 'important');
        if (ta) ta.style.setProperty('display', 'block', 'important');
        return;
      }
      if (!blockCodeEditorInstance) {
        cmBox.innerHTML = '';
        blockCodeEditorInstance = window.parent.CodeMirror(cmBox, {
          mode: 'css',
          theme: 'material-darker',
          lineNumbers: true,
          lineWrapping: true,
          maxHighlightLength: 600,
          viewportMargin: isMobile ? 5 : 15,
          inputStyle: isMobile ? 'contenteditable' : 'textarea',
          spellcheck: false,
          autocorrect: false,
          autocapitalize: false,
          extraKeys: {
            Enter: handleEnterKey,
            'Ctrl-S': () => { triggerSave(); },
            'Cmd-S': () => { triggerSave(); },
          },
        });
        const cmEl = cmBox.querySelector('.CodeMirror');
        if (cmEl) cmEl.style.fontSize = (appSettings.fontSize || 14) + 'px';
      }
      const latestText = ta ? ta.value : text;
      blockCodeEditorInstance.setValue(latestText);
      blockCodeEditorInstance.clearHistory();
      blockCodeEditorInstance.scrollTo(0, 0);
      setTimeout(() => { if (blockCodeEditorInstance) blockCodeEditorInstance.refresh(); }, 40);
    });
  }

  function setIsolatedBlockViewActive(active) {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const isIso = Boolean(active);
    const pageCode = pDoc.getElementById('page-code');
    if (pageCode) pageCode.classList.toggle('vce-block-isolated', isIso);

    const searchDrop = pDoc.getElementById('code-search-dropdown');
    if (searchDrop) { searchDrop.innerHTML = ''; searchDrop.style.display = 'none'; }
    pDoc.querySelectorAll(`#${PANEL_ID} .vce-ta-hl-clip`).forEach((el) => { try { el.remove(); } catch (_) {} });

    const blkView = pDoc.getElementById('usb-block-editor-view');
    const cmBox = pDoc.getElementById(EDITOR_CONTAINER_ID);
    const fastTa = pDoc.getElementById('quick-css-fast-textarea');
    const fastHl = pDoc.getElementById('quick-css-fast-highlight');
    const symBar = pDoc.getElementById('code-symbols-bar-container');
    const statusBar = pDoc.getElementById('code-statusbar');

    if (isIso) {
      if (blkView) blkView.style.setProperty('display', 'flex', 'important');
      if (cmBox) cmBox.style.setProperty('display', 'none', 'important');
      if (fastTa) fastTa.style.setProperty('display', 'none', 'important');
      if (fastHl) fastHl.style.setProperty('display', 'none', 'important');
      if (symBar) symBar.style.setProperty('display', 'none', 'important');
      if (statusBar) statusBar.style.setProperty('display', 'none', 'important');
    } else {
      if (blkView) blkView.style.setProperty('display', 'none', 'important');
      if (statusBar) statusBar.style.removeProperty('display');
      if (isFastTextMode) {
        if (cmBox) cmBox.style.setProperty('display', 'none', 'important');
        if (fastTa) fastTa.style.setProperty('display', 'block', 'important');
      } else {
        if (fastTa) fastTa.style.setProperty('display', 'none', 'important');
        if (cmBox) cmBox.style.setProperty('display', 'flex', 'important');
      }
    }
  }

  function startNewBlankCssBlock() {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    codeEditTargetType = 'new_css_block';
    codeEditBlockName = '';

    const badge = pDoc.getElementById('usb-block-editor-badge');
    if (badge) badge.textContent = '✨ 新建空白块';
    const nameInp = pDoc.getElementById('usb-block-editor-name');
    if (nameInp) {
      nameInp.value = '';
      nameInp.readOnly = false;
    }
    setIsolatedBlockValue('');
    const schemeDrawer = pDoc.getElementById('code-scheme-drawer');
    if (schemeDrawer) schemeDrawer.style.display = 'none';

    setIsolatedBlockViewActive(true);
    refreshCodeTargetSelect();
    if (nameInp && !isMobile) nameInp.focus();
  }

  function loadEditorTarget(targetType, blockName = '', { preservePrev = true, notify = false } = {}) {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const nextType = targetType === 'css_block' && blockName ? 'css_block' : 'theme';

    if (nextType === 'css_block') {
      const blocks = listAllCssBlocksForEditor();
      const hitBlock = blocks.find((b) => b.name === String(blockName) || b.name.trim() === String(blockName).trim());
      const nextBlock = hitBlock ? hitBlock.name : String(blockName);
      codeEditTargetType = 'css_block';
      codeEditBlockName = nextBlock;

      const badge = pDoc.getElementById('usb-block-editor-badge');
      if (badge) badge.textContent = hitBlock && hitBlock.active ? '🧩 独立块（生效中）' : '🧩 独立块（未启用）';
      const nameInp = pDoc.getElementById('usb-block-editor-name');
      if (nameInp) {
        nameInp.value = nextBlock;
        nameInp.readOnly = true;
      }
      setIsolatedBlockValue(hitBlock ? hitBlock.css : '');
      setIsolatedBlockViewActive(true);
      refreshCodeTargetSelect();
      if (notify) {
        try { toastr.info(`已打开独立 CSS 块：${nextBlock}`, '美化工作台'); } catch (_) {}
      }
      return;
    }

    // 切回主题 CSS（主题编辑器一直保持原样，无需重新覆盖）
    codeEditTargetType = 'theme';
    codeEditBlockName = '';
    setIsolatedBlockViewActive(false);
    refreshCodeTargetSelect();
    if (codeEditorInstance && !isFastTextMode && window.parent.$('#page-code').hasClass('active')) {
      codeEditorInstance.refresh();
    }
    updateCodeStatusBar();
    if (notify) {
      try { toastr.info('已返回当前主题 CSS', '美化工作台'); } catch (_) {}
    }
  }

  function openCssBlockInEditor(blockName) {
    const cleanName = String(blockName || '').trim();
    if (!cleanName) return;
    const parent$ = window.parent.$;
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    parent$('.sidebar-btn').removeClass('active');
    parent$('.sidebar-btn[data-tab="code"]').addClass('active');
    parent$('.tab-page').removeClass('active');
    parent$('#page-code').addClass('active');
    parent$('.panel-sidebar').removeClass('open');
    bindCodeStatusBarControls(pDoc);
    loadEditorTarget('css_block', cleanName);
    if (!codeEditorInstance && !isFastTextMode) {
      const editorBox = pDoc.getElementById(EDITOR_CONTAINER_ID);
      if (editorBox) {
        ensureCodeMirrorLoaded().then((ok) => {
          if (!ok) return;
          editorBox.innerHTML = '';
          initCodeMirror(true);
          loadEditorTarget('css_block', cleanName);
        });
      }
    }
    try { toastr.info(`正在编辑 CSS 块：${cleanName}`, '美化工作台'); } catch (_) {}
  }
  (window.parent || window).__USB_EDIT_CSS_BLOCK__ = openCssBlockInEditor;

  function loadThemeSchemesStore() {
    const stStore = (window.parent && window.parent.localStorage) ? window.parent.localStorage : localStorage;
    try {
      const raw = stStore.getItem('USB_BTI_ThemeSchemes_v1');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveThemeSchemesStore(arr) {
    const stStore = (window.parent && window.parent.localStorage) ? window.parent.localStorage : localStorage;
    try { stStore.setItem('USB_BTI_ThemeSchemes_v1', JSON.stringify(Array.isArray(arr) ? arr : [])); } catch (_) {}
  }

  function stripUsbCssBlocksFromText(cssText) {
    return String(cssText || '')
      .replace(/\n?\/\* === \[USB美化: [^\]]+\] === \*\/[\s\S]*?\/\* === \[\/USB美化: [^\]]+\] === \*\/\n?/g, '\n')
      .trim();
  }

  function renderCodeSchemeDrawer() {
    const pDoc = window.parent && window.parent.document ? window.parent.document : document;
    const drawer = pDoc.getElementById('code-scheme-drawer');
    if (!drawer) return;
    const curTheme = getActiveTavernThemeName() || '当前主题';
    const allBlocks = listAllCssBlocksForEditor();
    let schemeType = 'single'; // 'single' | 'composite'
    const selectedBlocks = new Set(allBlocks.filter((b) => b.active).map((b) => b.name));

    const draw = () => {
      drawer.innerHTML = '';
      const head = pDoc.createElement('div');
      head.className = 'vce-scheme-row';
      head.style.justifyContent = 'space-between';
      head.innerHTML = `<strong style="font-size:12.5px;">保存为「${curTheme}」的独立方案</strong>`;
      const closeBtn = pDoc.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'vce-status-pill';
      closeBtn.textContent = '关闭';
      closeBtn.onclick = () => { drawer.style.display = 'none'; };
      head.appendChild(closeBtn);
      drawer.appendChild(head);

      const typeRow = pDoc.createElement('div');
      typeRow.className = 'vce-scheme-row';
      const btnSingle = pDoc.createElement('button');
      btnSingle.type = 'button';
      btnSingle.className = `vce-status-pill${schemeType === 'single' ? ' is-editing' : ''}`;
      btnSingle.textContent = '单个方案（仅存当前主题 CSS）';
      btnSingle.onclick = () => { schemeType = 'single'; draw(); };

      const btnComp = pDoc.createElement('button');
      btnComp.type = 'button';
      btnComp.className = `vce-status-pill${schemeType === 'composite' ? ' is-editing' : ''}`;
      btnComp.textContent = `复合方案（主题 CSS + 多选叠加块）`;
      btnComp.onclick = () => { schemeType = 'composite'; draw(); };
      typeRow.append(btnSingle, btnComp);
      drawer.appendChild(typeRow);

      const nameRow = pDoc.createElement('div');
      nameRow.className = 'vce-scheme-row';
      const nameInp = pDoc.createElement('input');
      nameInp.type = 'text';
      nameInp.className = 'usb-bti-search';
      nameInp.placeholder = '输入方案名称（如：夜间柔和版 / 极简无顶栏版）...';
      nameInp.value = drawer.dataset.draftName || '';
      nameInp.addEventListener('input', () => { drawer.dataset.draftName = nameInp.value; });
      nameRow.appendChild(nameInp);
      drawer.appendChild(nameRow);

      if (schemeType === 'composite') {
        const blkHeader = pDoc.createElement('div');
        blkHeader.className = 'vce-scheme-row';
        blkHeader.innerHTML = `<span style="font-size:11.5px;opacity:0.8;">选择要叠加的自定义 CSS 块（可多选，已选 ${selectedBlocks.size} 个）：</span>`;
        drawer.appendChild(blkHeader);

        const blkWrap = pDoc.createElement('div');
        blkWrap.className = 'vce-scheme-row';
        if (!allBlocks.length) {
          blkWrap.innerHTML = `<span style="font-size:11.5px;opacity:0.6;">暂无自定义 CSS 块，请先点「+ 新建块」或在批量导入中导入 .css</span>`;
        } else {
          allBlocks.forEach((b) => {
            const on = selectedBlocks.has(b.name);
            const chip = pDoc.createElement('span');
            chip.className = `vce-scheme-chip${on ? ' is-on' : ''}`;
            chip.textContent = `${on ? '✓ ' : ''}${b.name}`;
            chip.onclick = () => {
              if (selectedBlocks.has(b.name)) selectedBlocks.delete(b.name);
              else selectedBlocks.add(b.name);
              draw();
            };
            blkWrap.appendChild(chip);
          });
        }
        drawer.appendChild(blkWrap);
      }

      const foot = pDoc.createElement('div');
      foot.className = 'vce-scheme-row';
      foot.style.justifyContent = 'flex-end';
      const saveBtn = pDoc.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'vce-status-pill is-editing';
      saveBtn.textContent = schemeType === 'composite' ? '另存为复合方案' : '另存为单个方案';
      saveBtn.onclick = () => {
        const rawName = (nameInp.value || '').trim();
        if (!rawName) {
          try { toastr.warning('请先输入方案名称', '美化工作台'); } catch (_) {}
          return;
        }
        const rawBase = codeEditTargetType === 'theme' ? getCurrentEditorValue() : getNativeCssText();
        const cleanBase = stripUsbCssBlocksFromText(rawBase);
        const blocksArr = schemeType === 'composite' ? Array.from(selectedBlocks) : [];
        const list = loadThemeSchemesStore();
        // 单独另存，不覆盖已有方案；若同名则自动追加序号区分
        let finalName = rawName;
        let suffix = 2;
        while (list.some((x) => x && x.themeName === curTheme && x.name === finalName)) {
          finalName = `${rawName} (${suffix++})`;
        }
        const rec = {
          id: 'sch_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name: finalName,
          themeName: curTheme,
          type: schemeType,
          baseCss: cleanBase,
          cssBlocks: blocksArr,
          updatedAt: Date.now(),
        };
        list.unshift(rec);
        saveThemeSchemesStore(list);
        drawer.dataset.draftName = '';
        drawer.style.display = 'none';
        if (fusedInstances.themes && typeof fusedInstances.themes.onActivate === 'function' && window.parent.$('#page-themes').hasClass('active')) {
          try { fusedInstances.themes.onActivate(); } catch (_) {}
        }
        try {
          toastr.success(
            schemeType === 'composite'
              ? `已单独另存复合方案「${finalName}」（含 ${blocksArr.length} 个 CSS 块）`
              : `已单独另存单个方案「${finalName}」`,
            '美化工作台'
          );
        } catch (_) {}
      };
      foot.appendChild(saveBtn);
      drawer.appendChild(foot);
    };

    draw();
    drawer.style.display = 'flex';
  }

  function getActiveTavernThemeName() {
    try {
      const pDoc = window.parent && window.parent.document ? window.parent.document : document;
      const sel = pDoc.querySelector('#themes');
      if (sel && sel.value) return String(sel.value).trim();
      const pWin = window.parent || window;
      const stCtx = (pWin.SillyTavern && typeof pWin.SillyTavern.getContext === 'function') ? pWin.SillyTavern.getContext() : null;
      const pu = (stCtx && stCtx.powerUserSettings) || pWin.power_user || (typeof power_user !== 'undefined' ? power_user : null);
      if (pu && pu.theme) return String(pu.theme).trim();
    } catch (_) {}
    return '';
  }

  function updateActiveThemeTitle(themeName) {
    try {
      const pDoc = window.parent && window.parent.document ? window.parent.document : document;
      const el = pDoc.getElementById('quick-css-active-theme');
      if (el) {
        const name = themeName || getActiveTavernThemeName();
        el.textContent = name ? `· ${name}` : '';
        el.title = name ? `当前美化：${name}` : '当前美化';
      }
    } catch (_) {}
  }

  function syncAllPanelsForThemeSwitch(forceRefresh = false) {
    clearTimeout(syncTimeout);
    const parent$ = window.parent.$;
    const pWin = window.parent || window;
    const curTheme = getActiveTavernThemeName();
    const themeChanged = Boolean(curTheme && (curTheme !== lastActiveThemeName || curTheme !== editorBoundTheme));
    if (!forceRefresh && !themeChanged) return;

    if (curTheme) {
      lastActiveThemeName = curTheme;
      editorBoundTheme = curTheme;
    }
    isEditorDirty = false;
    updateActiveThemeTitle(curTheme);

    codeTargetDrafts.delete('__THEME__');
    refreshCodeTargetSelect();
    if (isEditingCssBlockMode()) {
      // 正在独立编辑或新建 CSS 块时，切主题不覆盖编辑器里的内容
      lastRenderedVisualCss = null;
      return;
    }
    // 1. 立即单向拉取酒馆当前主题的 CSS 到编辑器并清空撤销栈，绝不反向覆盖酒馆
    const newCss = getNativeCssText();
    initialSessionCss = newCss;
    lastSyncedCss = newCss;
    cachedCssCharLen = newCss.length;
    cachedDynamicVars = [];
    cachedDynamicVarsTime = 0;

    const fastTaSync = getFastTextarea();
    if (fastTaSync) {
      fastTaSync.value = newCss;
      resetFastHistory(newCss);
    }
    if (isMobile && isHeavyCssText(newCss) && !isFastTextMode) {
      setFastTextMode(true, 0);
    }
    if (codeEditorInstance && !isFastTextMode) {
      const curEditorVal = codeEditorInstance.getValue();
      if (newCss.length !== curEditorVal.length || newCss !== curEditorVal) {
        if (isMobile && isHeavyCssText(newCss) && isCodeLineWrap) {
          isCodeLineWrap = false;
          codeEditorInstance.setOption('lineWrapping', false);
        }
        codeEditorInstance.setValue(newCss);
        codeEditorInstance.clearHistory();
        if (parent$('#page-code').hasClass('active')) {
          codeEditorInstance.refresh();
        }
      }
    }
    updateCodeStatusBar(newCss.length);

    // 2. 重置颜色页缓存；若当前在颜色页则立刻重绘
    lastRenderedVisualCss = null;
    if (parent$('#page-visual').hasClass('active')) {
      readAndRenderCSS(true);
    }

    // 3. 静默刷新图源页（扫描新美化的图片与名称，不弹出重复提示框）
    if (fusedInstances.media) {
      try {
        if (typeof fusedInstances.media.onRefresh === 'function') fusedInstances.media.onRefresh(true);
        else if (typeof fusedInstances.media.onActivate === 'function') fusedInstances.media.onActivate();
      } catch (_) {}
    }

    // 4. 自动刷新主题中心与背景绑定页
    if (fusedInstances.bg && typeof fusedInstances.bg.onActivate === 'function') {
      try { fusedInstances.bg.onActivate(); } catch (_) {}
    }
    if (fusedInstances.themes && parent$('#page-themes').hasClass('active') && typeof fusedInstances.themes.onActivate === 'function') {
      try { fusedInstances.themes.onActivate(); } catch (_) {}
    }
  }

  function scheduleThemeSwitchSync() {
    const pWin = window.parent || window;
    if (!Array.isArray(pWin.__USB_THEME_SYNC_TIMERS__)) pWin.__USB_THEME_SYNC_TIMERS__ = [];
    pWin.__USB_THEME_SYNC_TIMERS__.forEach((t) => clearTimeout(t));
    pWin.__USB_THEME_SYNC_TIMERS__ = [
      setTimeout(() => syncAllPanelsForThemeSwitch(true), 150),
      setTimeout(() => syncAllPanelsForThemeSwitch(true), 500),
      setTimeout(() => syncAllPanelsForThemeSwitch(true), 1000),
    ];
  }
  (window.parent || window).__USB_ON_THEME_SWITCHED__ = scheduleThemeSwitchSync;

  function syncEditorFromNativeCss(force = false) {
    refreshCodeTargetSelect();
    if (isEditingCssBlockMode()) return;
    const newCss = getNativeCssText();
    const curVal = getCurrentEditorValue();
    if (!force && newCss.length === curVal.length && newCss === curVal) return;
    lastSyncedCss = newCss;
    cachedCssCharLen = newCss.length;
    cachedDynamicVars = [];
    cachedDynamicVarsTime = 0;
    isEditorDirty = false;
    const ta = getFastTextarea();
    if (ta) {
      ta.value = newCss;
      resetFastHistory(newCss);
    }
    if (codeEditorInstance && !isFastTextMode) {
      if (codeEditorInstance.getValue() !== newCss) {
        codeEditorInstance.setValue(newCss);
      }
      if (window.parent.$('#page-code').hasClass('active')) {
        codeEditorInstance.refresh();
      }
    }
    lastRenderedVisualCss = null;
    updateCodeStatusBar(newCss.length);
  }
  (window.parent || window).__USB_SYNC_EDITOR_FROM_NATIVE__ = syncEditorFromNativeCss;

  function triggerSave() {
    clearTimeout(syncTimeout);
    const parent$ = window.parent.$;
    const parentDoc = window.parent.document;
    const pWin = window.parent || window;
    const isCodePage = parent$('#page-code').hasClass('active');

    // 分支 A0：正在「新建空白 CSS 块」独立编辑页保存
    if (isCodePage && codeEditTargetType === 'new_css_block') {
      const nameInp = parentDoc.getElementById('usb-block-editor-name');
      let newName = nameInp ? String(nameInp.value || '').trim() : '';
      if (!newName) {
        if (nameInp) nameInp.focus();
        try { toastr.warning('请先在上方输入框填写新 CSS 块名称，再点保存', '新建 CSS 块'); } catch (_) {}
        return;
      }
      const lib = getCssBlockLibStorage();
      if (lib[newName]) {
        const okOverwrite = typeof pWin.confirm === 'function'
          ? pWin.confirm(`已存在名为「${newName}」的自定义 CSS 块，是否覆盖？`)
          : confirm(`已存在名为「${newName}」的自定义 CSS 块，是否覆盖？`);
        if (!okOverwrite) return;
      }
      const val = getIsolatedBlockValue().trim();
      lib[newName] = { css: val, updatedAt: Date.now() };
      saveCssBlockLibStorage(lib);

      codeEditTargetType = 'css_block';
      codeEditBlockName = newName;
      if (nameInp) nameInp.readOnly = true;
      const badge = parentDoc.getElementById('usb-block-editor-badge');
      if (badge) badge.textContent = '🧩 独立块（未启用）';
      refreshCodeTargetSelect(true);
      if (fusedInstances.themes && typeof fusedInstances.themes.onActivate === 'function' && parent$('#page-themes').hasClass('active')) {
        try { fusedInstances.themes.onActivate(); } catch (_) {}
      }
      try { toastr.success(`已保存新 CSS 块「${newName}」（可在「主题管理」中一键应用）`, '美化工作台'); } catch (_) {}
      return;
    }

    // 分支 A：正在独立编辑页编辑自定义 CSS 块
    if (isCodePage && codeEditTargetType === 'css_block' && codeEditBlockName) {
      const val = getIsolatedBlockValue().trim();
      const lib = getCssBlockLibStorage();
      lib[codeEditBlockName] = { css: val, updatedAt: Date.now() };
      saveCssBlockLibStorage(lib);
      lastSyncedCss = val;
      isEditorDirty = false;

      // 若该 CSS 块当前已在主题中启用，则同步替换回 #customCSS 并实时生效
      const nativeEl = getNativeCssEl();
      const rawCss = getNativeCssText();
      const escapedName = codeEditBlockName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blockRegex = new RegExp(
        `\\/\\* === \\[USB美化: ${escapedName}\\] === \\*\\/[\\s\\S]*?\\/\\* === \\[\\/USB美化: ${escapedName}\\] === \\*\\/`,
        'g'
      );
      let appliedLive = false;
      if (blockRegex.test(rawCss)) {
        const wrapped = `/* === [USB美化: ${codeEditBlockName}] === */\n${val}\n/* === [/USB美化: ${codeEditBlockName}] === */`;
        const nextCss = rawCss.replace(blockRegex, wrapped);
        if (nativeEl) {
          nativeEl.value = nextCss;
          nativeEl.dispatchEvent(new Event('input', { bubbles: true }));
          nativeEl.dispatchEvent(new Event('change', { bubbles: true }));
          try { parent$(nativeEl).val(nextCss).trigger('input').trigger('change'); } catch (_) {}
        }
        const stCtxSave = (pWin.SillyTavern && typeof pWin.SillyTavern.getContext === 'function') ? pWin.SillyTavern.getContext() : null;
        try {
          const pu = (stCtxSave && stCtxSave.powerUserSettings) || pWin.power_user || (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu === 'object') pu.custom_css = nextCss;
        } catch (_) {}
        try {
          const customStyleEl = parentDoc.getElementById('custom-style');
          if (customStyleEl) customStyleEl.textContent = nextCss;
        } catch (_) {}
        if (stCtxSave && typeof stCtxSave.saveSettingsDebounced === 'function') {
          try { stCtxSave.saveSettingsDebounced(); } catch (_) {}
        } else if (typeof pWin.saveSettingsDebounced === 'function') {
          try { pWin.saveSettingsDebounced(); } catch (_) {}
        }
        appliedLive = true;
      }
      codeTargetDrafts.delete(getCurrentTargetKey());
      refreshCodeTargetSelect();
      updateCodeStatusBar(val.length);
      if (fusedInstances.themes && typeof fusedInstances.themes.onActivate === 'function' && parent$('#page-themes').hasClass('active')) {
        try { fusedInstances.themes.onActivate(); } catch (_) {}
      }
      try {
        toastr.success(
          appliedLive ? `CSS 块「${codeEditBlockName}」已保存并实时生效` : `CSS 块「${codeEditBlockName}」已保存（当前未启用）`,
          '美化工作台'
        );
      } catch (_) {}
      return;
    }

    // 分支 B：编辑当前主题整份 CSS（防串改保护：校验编辑器绑定的主题与当前酒馆生效主题是否一致）
    const curThemeNow = getActiveTavernThemeName();
    if (curThemeNow && ((lastActiveThemeName && curThemeNow !== lastActiveThemeName) || (editorBoundTheme && curThemeNow !== editorBoundTheme))) {
      syncAllPanelsForThemeSwitch(true);
      try { toastr.warning(`检测到美化已切换为「${curThemeNow}」，已自动刷新为新美化内容，请确认后再保存`, '防串改保护'); } catch (_) {}
      return;
    }
    if (curThemeNow) {
      lastActiveThemeName = curThemeNow;
      editorBoundTheme = curThemeNow;
    }
    isEditorDirty = false;
    const nativeEl = getNativeCssEl();
    const val = isCodePage ? getCurrentEditorValue() : getNativeCssText();
    lastSyncedCss = val;

    // 1. 立即同步写入原生 #customCSS、power_user.custom_css 与页面 #custom-style，确保零延迟生效
    if (nativeEl) {
      nativeEl.value = val;
      nativeEl.dispatchEvent(new Event('input', { bubbles: true }));
      nativeEl.dispatchEvent(new Event('change', { bubbles: true }));
      try { parent$(nativeEl).val(val).trigger('input').trigger('change'); } catch (_) {}
    }
    const stCtxSave = (pWin.SillyTavern && typeof pWin.SillyTavern.getContext === 'function') ? pWin.SillyTavern.getContext() : null;
    try {
      const pu = (stCtxSave && stCtxSave.powerUserSettings) || pWin.power_user || (typeof power_user !== 'undefined' ? power_user : null);
      if (pu && typeof pu === 'object') pu.custom_css = val;
    } catch (_) {}
    try {
      const customStyleEl = parentDoc.getElementById('custom-style');
      if (customStyleEl) customStyleEl.textContent = val;
    } catch (_) {}

    // 2. 触发酒馆主题更新按钮并立即持久化设置，避免主题显示未应用或回弹
    const btn = parentDoc.querySelector('#ui-preset-update-button');
    if (btn && pWin.getComputedStyle(btn).display !== 'none') {
      btn.click();
    }
    if (stCtxSave && typeof stCtxSave.saveSettingsDebounced === 'function') {
      try { stCtxSave.saveSettingsDebounced(); } catch (_) {}
    } else if (typeof pWin.saveSettings === 'function') {
      try { pWin.saveSettings(); } catch (_) {}
    } else if (typeof pWin.saveSettingsDebounced === 'function') {
      try { pWin.saveSettingsDebounced(); } catch (_) {}
    }
    updateCodeStatusBar(val.length);
    try { toastr.success('CSS 已保存并实时生效', '美化工作台'); } catch (_) {}
  }

  let lastRenderedVisualCss = null;
  let visualRenderSeq = 0;
  function readAndRenderCSS(force = false) {
      const parent$ = window.parent.$;
      const cssText = parent$(`#${NATIVE_CSS_TEXTAREA_ID}`).val() || '';
      const container = parent$(`#${PALETTE_CONTAINER_ID}`);
      if (!force && cssText === lastRenderedVisualCss && container.children().length > 0) {
          return;
      }
      lastRenderedVisualCss = cssText;
      const mySeq = ++visualRenderSeq;
      container.empty();

      const blocks = [];
      CSS_BLOCK_REGEX.lastIndex = 0;
      let match;
      while ((match = CSS_BLOCK_REGEX.exec(cssText)) !== null) {
        const rawHeader = match[1], body = match[2];
        const cleanBody = body.replace(/\/\*[\s\S]*?\*\//g, '');
        let displayTitle = '';
        const commentRegex = /\/\*([\s\S]*?)\*\//g;
        let lastMatch = null, temp;
        while ((temp = commentRegex.exec(rawHeader)) !== null) lastMatch = temp;
        if (lastMatch) {
            let comment = lastMatch[1].replace(/^\/\*+|\*+\/$/g, '').trim();
            comment = comment.replace(/[=\-]/g, '').trim();
            const selector = rawHeader.substring(lastMatch.index + lastMatch[0].length).trim();
            displayTitle = comment ? (selector ? `${comment} | ${selector}` : comment) : selector;
        } else {
            displayTitle = rawHeader.trim().replace(/\s+/g, ' ');
        }
        displayTitle = displayTitle.replace(/[{}]/g, '').trim();
        if (displayTitle.toLowerCase().includes('root')) displayTitle = 'root';

        const props = [];
        cleanBody.split(';').forEach(line => {
            const colon = line.indexOf(':');
            if (colon !== -1) {
                let k = line.substring(0, colon).trim();
                let v = line.substring(colon + 1).trim();
                if (v.length > 800 && v.includes('data:image')) return;
                COLOR_REGEX.lastIndex = 0;
                if (COLOR_REGEX.test(v)) props.push({ k, v });
            }
        });
        if (props.length > 0) blocks.push({ rawHeader, displayTitle, props });
      }

      if (blocks.length === 0) {
          container.html('<div style="text-align:center;padding:30px;opacity:0.6;">当前 CSS 中未检测到颜色属性</div>');
          return;
      }

      // 分帧渲染（每帧 8 张卡片），彻底杜绝切换颜色页瞬间卡死
      let cursor = 0;
      const CHUNK = 8;
      const pWin = window.parent || window;
      const pDoc = pWin.document || document;

      function renderChunk() {
          if (mySeq !== visualRenderSeq) return;
          const frag = pDoc.createDocumentFragment();
          const end = Math.min(cursor + CHUNK, blocks.length);
          for (; cursor < end; cursor++) {
              const { rawHeader, displayTitle, props } = blocks[cursor];
              const card = $('<div class="vce-card"></div>');
              const cardHeader = $('<div class="vce-card-header"></div>');
              cardHeader.append($(`<div class="vce-card-title-text" title="${displayTitle}">${displayTitle}</div>`));

              const targetBtn = $('<button class="vce-btn target-btn" title="在页面中定位并高亮此元素" style="width:24px;height:24px;flex-shrink:0;margin-left:8px;"><i class="fa-solid fa-crosshairs" style="font-size:12px !important;"></i></button>');
              targetBtn.on('click', (e) => {
                  e.stopPropagation();
                  let cleanSelector = rawHeader.replace(/\/\*[\s\S]*?\*\//g, '').trim();
                  if (!cleanSelector) return toastr.warning('无法解析选择器', '美化工作台');
                  let els;
                  try {
                      els = pDoc.querySelectorAll(cleanSelector);
                  } catch (e1) {
                      try {
                          let stripped = cleanSelector.replace(/:+[\w-()]+/g, '');
                          els = pDoc.querySelectorAll(stripped);
                      } catch (e2) {
                          return toastr.warning('选择器包含无法在页面定位的语法', '美化工作台');
                      }
                  }
                  if (!els || els.length === 0) {
                      toastr.info('页面中未找到该元素 (可能是动态生成或已被隐藏)', '美化工作台');
                      return;
                  }
                  if (els[0] && els[0].scrollIntoView) {
                      try { els[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' }); }
                      catch (err) { els[0].scrollIntoView(); }
                  }
                  els.forEach(el => {
                      el.classList.add('vce-highlight-target');
                      setTimeout(() => el.classList.remove('vce-highlight-target'), 3000);
                  });
                  toastr.success(`已定位并高亮 ${els.length} 个元素`, '美化工作台');
              });
              cardHeader.append(targetBtn);
              card.append(cardHeader);

              props.forEach(p => {
                  const row = $('<div class="vce-prop-row"><div class="vce-prop-name">' + p.k + '</div></div>');
                  const regex = new RegExp(COLOR_REGEX.source, COLOR_REGEX.flags);
                  let m, idx = 0;
                  while ((m = regex.exec(p.v)) !== null) row.append(createColorControl(rawHeader.trim(), p.k, m[0], idx++));
                  card.append(row);
              });
              frag.appendChild(card[0]);
          }
          container[0].appendChild(frag);
          if (cursor < blocks.length) {
              (pWin.requestAnimationFrame || setTimeout)(renderChunk, 16);
          }
      }
      renderChunk();
  }

  function autoResizeInput(input) {
      if (!input) return;
      const len = (input.value || '').length;
      input.style.width = Math.max(5, Math.min(36, len + 2)) + 'ch';
  }

  function createColorControl(selector, propKey, color, colorIndex) {
      const parent$ = window.parent.$;
      const wrapper = $('<div class="vce-color-wrapper"></div>');
      const pickerId = `vce-pk-${Math.random().toString(36).substr(2, 5)}`;
      const picker = $(`<toolcool-color-picker id="${pickerId}" color="${color}" class="vce-picker"></toolcool-color-picker>`);
      const input = $(`<input type="text" class="vce-color-input" value="${color}">`);
      setTimeout(() => autoResizeInput(input[0]), 0);

      let currentFmt = 'hex';
      if (color.trim().toLowerCase().startsWith('rgb')) currentFmt = 'rgb';
      else if (color.trim().toLowerCase().startsWith('hsl')) currentFmt = 'hsl';
      const formatBtn = $(`<button class="vce-color-fmt-btn" title="切换格式">${currentFmt.toUpperCase()}</button>`);

      wrapper.append(picker).append(input).append(formatBtn);
      
      const sync = newColor => {
          const $native = parent$(`#${NATIVE_CSS_TEXTAREA_ID}`);
          let cssText = $native.val();
          const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const blockRegex = new RegExp(`(${escaped}\\s*\\{)([^}]+)(\\})`, 'g');
          const newCss = cssText.replace(blockRegex, (m, prefix, content, suffix) => {
              const propRegex = new RegExp(`(^|[;\\{\\s])(${propKey}\\s*:\\s*)([^;]+)(;?)`, 'gi');
              return prefix + content.replace(propRegex, (m2, pStart, pPrefix, pValue, pSuffix) => {
                  let cur = 0;
                  const localCol = new RegExp(COLOR_REGEX.source, COLOR_REGEX.flags);
                  return `${pStart}${pPrefix}${pValue.replace(localCol, old => cur++ === colorIndex ? newColor : old)}${pSuffix}`;
              }) + suffix;
          });
          if (newCss !== cssText) {
              $native.val(newCss);
              $native[0].dispatchEvent(new Event('input', { bubbles: true }));
              $native[0].dispatchEvent(new Event('change', { bubbles: true }));
              if (codeEditorInstance && codeEditTargetType === 'theme') {
                  codeEditorInstance.setValue(newCss);
                  checkBraces(codeEditorInstance);
              }
          }
      };

      setTimeout(() => {
          picker.on('change', e => {
              const cObj = parseColor(e.detail.rgba);
              if (!cObj) return;
              let c = e.detail.rgba;
              if (currentFmt === 'hex') c = toHex(cObj);
              else if (currentFmt === 'rgb') c = toRgba(cObj);
              else if (currentFmt === 'hsl') c = toHsla(cObj);
              
              if (c !== input.val()) { input.val(c); autoResizeInput(input[0]); sync(c); }
          });
      }, 200);

      input.on('change', () => {
          const c = input.val();
          const el = window.parent.document.getElementById(pickerId);
          if (el) el.color = c;
          autoResizeInput(input[0]);
          sync(c);
      });
      
      formatBtn.on('click', () => {
          let c = input.val();
          let cObj = parseColor(c);
          if (!cObj) return;
          
          if (currentFmt === 'hex') { currentFmt = 'rgb'; c = toRgba(cObj); }
          else if (currentFmt === 'rgb') { currentFmt = 'hsl'; c = toHsla(cObj); }
          else { currentFmt = 'hex'; c = toHex(cObj); }

          formatBtn.text(currentFmt.toUpperCase());
          input.val(c);
          autoResizeInput(input[0]);
          sync(c);
      });

      if (window.EyeDropper) {
          const dropperBtn = $('<i class="fa-solid fa-eye-dropper" title="吸取屏幕颜色" style="cursor:pointer; color:#8a8a8e !important; font-size:var(--icon-size) !important; margin-left:6px; transition:color 0.2s;"></i>');
          dropperBtn.on('mouseenter', function() { this.style.setProperty('color', '#ececec', 'important'); });
          dropperBtn.on('mouseleave', function() { this.style.setProperty('color', '#8a8a8e', 'important'); });
          dropperBtn.on('click', async (e) => {
              e.stopPropagation();
              try {
                  const eyeDropper = new EyeDropper();
                  const result = await eyeDropper.open();
                  const c = result.sRGBHex;
                  if (c !== input.val()) {
                      input.val(c);
                      const el = window.parent.document.getElementById(pickerId);
                      if (el) el.color = c;
                      autoResizeInput(input[0]);
                      sync(c);
                  }
              } catch (err) {
                  // User canceled
              }
          });
          wrapper.append(dropperBtn);
      }

      return wrapper;
  }

  // ========== CodeMirror 与自动补全 ==========
  function handleEnterKey(cm) {
      if (cm.state.completionActive && cm.state.completionActive.widget) {
          return parent.CodeMirror.Pass;
      }
      
      cm.execCommand('newlineAndIndent');
      let i = cm.getCursor().line - 1;
      let closedBraces = 0;
      while (i >= 0) {
        const text = cm.getLine(i);
        for (let charIdx = text.length - 1; charIdx >= 0; charIdx--) {
          const char = text[charIdx];
          if (char === '}') {
            closedBraces++;
          } else if (char === '{') {
            if (closedBraces > 0) {
              closedBraces--;
            } else {
              if (text.includes(':root')) {
                cm.replaceSelection('--');
              }
              return;
            }
          }
        }
        i--;
      }
  }

  function handleTyping(cm, text) {
    if (!text) return;
    const cur = cm.getCursor();
    
    if (text === '(') {
      cm.replaceRange(')', cur); 
      cm.setCursor(cur);
      return;
    } else if (text === '{') {
      const lineText = cm.getLine(cur.line);
      const indentMatch = lineText.match(/^\s*/);
      const baseIndent = indentMatch ? indentMatch[0] : '';
      const tabSize = cm.getOption("indentUnit") || 4;
      const extraIndent = ' '.repeat(tabSize);

      cm.replaceRange('\n' + baseIndent + extraIndent + '\n' + baseIndent + '}', cur);
      cm.setCursor({ line: cur.line + 1, ch: baseIndent.length + tabSize });
      return;
    } else if (text === '[') {
      cm.replaceRange(']', cur);
      cm.setCursor(cur);
      return;
    } else if (text === '"') {
      cm.replaceRange('"', cur);
      cm.setCursor(cur);
      return;
    } else if (text === ':') {
      cm.replaceRange(' ;', cur);
      cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
      return;
    } 
  }

  function getHintType(item, lists) {
      if (lists.props.includes(item)) return 1;
      if (lists.vars.includes(item) || item.startsWith('--')) return 2;
      return 0;
  }

  let cachedDynamicVars = [];
  let cachedDynamicVarsTime = 0;
  function getDynamicVars(cm) {
      const now = Date.now();
      if (cachedDynamicVars.length > 0 && now - cachedDynamicVarsTime < 10000) return cachedDynamicVars;
      const total = cm.lineCount();
      const limit = Math.min(total, 120);
      const vars = [];
      const regex = /(--[a-zA-Z0-9_\-\u4e00-\u9fa5]+)\s*:/g;
      for (let i = 0; i < limit; i++) {
          const line = cm.getLine(i) || '';
          if (line.length > 400) continue;
          let m;
          regex.lastIndex = 0;
          while ((m = regex.exec(line)) !== null) vars.push(m[1]);
      }
      cachedDynamicVars = [...new Set(vars)];
      cachedDynamicVarsTime = now;
      return cachedDynamicVars;
  }

  function checkBraces(cm) {
      if (!cm) return;
      braceMarks.forEach(mark => mark.clear());
      braceMarks = [];

      const doc = cm.getDoc();
      const text = doc.getValue();
      const len = text.length;
      if (len > 120000) return; // 超大 CSS（含 Base64/内联字体）跳过括号逐字扫描，防止卡死

      let inComment = false;
      const stack = []; 

      let line = 0;
      let ch = 0;

      const unclosedBraces = []; 

      for (let i = 0; i < len; i++) {
          const char = text[i];
          const nextChar = text[i + 1];

          if (!inComment && char === '/' && nextChar === '*') {
              inComment = true;
              i++; 
              ch++;
          } else if (inComment && char === '*' && nextChar === '/') {
              inComment = false;
              i++;
              ch++;
          } else if (!inComment) {
              if (char === '{') {
                  stack.push({ line, ch });
              } else if (char === '}') {
                  if (stack.length > 0) {
                      stack.pop();
                  } else {
                      unclosedBraces.push({ line, ch });
                  }
              }
          }

          if (char === '\n') {
              line++;
              ch = 0;
          } else {
              ch++;
          }
      }

      while (stack.length > 0) {
          unclosedBraces.push(stack.pop());
      }

      unclosedBraces.slice(0, 50).forEach(pos => {
          const mark = doc.markText(
              { line: pos.line, ch: pos.ch },
              { line: pos.line, ch: pos.ch + 1 },
              { className: 'cm-unclosed-brace' }
          );
          braceMarks.push(mark);
      });
  }

  function triggerAutocomplete(cm) {
    if (cm.state.completionActive) return; 
    
    const lists = {
        vars: appSettings.acVariables.split('\n').map(s=>s.trim()).filter(Boolean),
        props: appSettings.acProperties.split('\n').map(s=>s.trim()).filter(Boolean),
        vals: appSettings.acValues.split('\n').map(s=>s.trim()).filter(Boolean),
        funcs: appSettings.acFunctions.split('\n').map(s=>s.trim()).filter(Boolean)
    };
    const dynamicVars = getDynamicVars(cm);
    
    const hintOptions = {
        completeSingle: false, 
        closeOnUnfocus: true, 
        extraKeys: {
            "Space": function(cm) {
                cm.state.completionActive.close();
                return parent.CodeMirror.Pass;
            }
        },
        hint: function (cm) {
            const cursor = cm.getCursor();
            
            const lineTextStr = cm.getLine(cursor.line).substring(0, cursor.ch);
            const match = lineTextStr.match(/[#\.]?[a-zA-Z0-9_\-\u4e00-\u9fa5]*$/);
            
            const currentWordRaw = match ? match[0] : "";
            if (!currentWordRaw) return null;

            const start = cursor.ch - currentWordRaw.length;
            const end = cursor.ch;
            
            const currentWord = currentWordRaw.toLowerCase();
            const searchWord = currentWord.replace(/^[#\.\-]+/, '');

            let allItems = [...lists.props, ...lists.vars, ...dynamicVars, ...lists.funcs, ...lists.vals, 'root'];
            
            const list = allItems.filter(item => {
                const lowerItem = item.toLowerCase();
                const itemClean = lowerItem.replace(/^[#\.\-]+/, '');
                
                if (currentWordRaw === '.') return lowerItem.startsWith('.');
                if (currentWordRaw === '#') return lowerItem.startsWith('#');
                if (currentWordRaw === '--') return lowerItem.startsWith('--');
                
                if (currentWordRaw.startsWith('.') && !lowerItem.startsWith('.')) return false;
                if (currentWordRaw.startsWith('#') && !lowerItem.startsWith('#')) return false;
                if (currentWordRaw.startsWith('--') && !lowerItem.startsWith('--')) return false;

                return itemClean.includes(searchWord);
            }).map(item => {
                const type = getHintType(item, lists);
                let displayText = item, text = item, cursorOffset = 0;

                if (item === 'var()') { text = 'var(--)'; cursorOffset = -1; displayText = 'var()'; }
                else if (item === 'url()') { text = 'url("")'; cursorOffset = -2; } 
                else if (item.endsWith('()')) { text = item; cursorOffset = -1; }
                else if (item === 'root') { 
                    const curLineStr = cm.getLine(cursor.line);
                    const baseIndent = curLineStr.match(/^\s*/)[0] || '';
                    text = `:root {\n${baseIndent}  --\n${baseIndent}}`; 
                    cursorOffset = 'root'; 
                    displayText = ':root {}'; 
                } 
                else if (item === 'content') { text = 'content: "";'; cursorOffset = -2; displayText = 'content*'; } 
                else if (type === 1) { text = item + ': ;'; cursorOffset = -1; displayText = item + '*'; } 
                else if (type === 2) { cursorOffset = 0; }

                return {
                text: text, displayText: displayText,
                hint: function (cm, self, data) {
                    cm.replaceRange(text, { line: cursor.line, ch: start }, { line: cursor.line, ch: end });
                    if (cursorOffset === 'root') {
                        const curLineStr = cm.getLine(cursor.line);
                        const baseIndent = curLineStr.match(/^\s*/)[0] || '';
                        cm.setCursor({ line: cursor.line + 1, ch: baseIndent.length + 4 });
                    } else if (cursorOffset !== 0) {
                        const newCursor = cm.getCursor();
                        cm.setCursor({ line: newCursor.line, ch: newCursor.ch + cursorOffset });
                    }
                    
                    setTimeout(() => { if (!cm.hasFocus()) cm.focus(); }, 10);
                },
                };
            });
            
            if (list.length === 0) return null;

            return { list: list, from: parent.CodeMirror.Pos(cursor.line, start), to: parent.CodeMirror.Pos(cursor.line, end) };
        }
    };
    
    if (isMobile) {
        hintOptions.extraKeys["Up"] = function() {};
        hintOptions.extraKeys["Down"] = function() {};
    }
    
    cm.showHint(hintOptions);
  }

  let isCodeEditUnlocked = !isMobile;
  let isCodeLineWrap = true;
  let isFastTextMode = false;
  let cmHintTimer = null;
  let cmIsComposing = false;

  function getFastTextarea() {
      const pDoc = window.parent && window.parent.document ? window.parent.document : document;
      return pDoc.getElementById('quick-css-fast-textarea');
  }

  // 极速模式独立撤回/重做历史栈（最多保留 40 步，支持大美化零卡顿撤回/重做）
  let fastHistoryStack = [];
  let fastHistoryIdx = -1;
  let fastHistoryTimer = null;

  function resetFastHistory(initialText) {
      clearTimeout(fastHistoryTimer);
      fastHistoryStack = [{ text: typeof initialText === 'string' ? initialText : '', start: 0, end: 0 }];
      fastHistoryIdx = 0;
  }

  function pushFastHistorySnapshot(ta, immediate = false) {
      if (!ta) return;
      const commit = () => {
          const curVal = ta.value || '';
          const top = fastHistoryStack[fastHistoryIdx];
          if (top && top.text === curVal) return;
          if (fastHistoryIdx < fastHistoryStack.length - 1) {
              fastHistoryStack = fastHistoryStack.slice(0, fastHistoryIdx + 1);
          }
          fastHistoryStack.push({
              text: curVal,
              start: ta.selectionStart || 0,
              end: ta.selectionEnd || 0,
          });
          if (fastHistoryStack.length > 40) {
              fastHistoryStack.shift();
          }
          fastHistoryIdx = fastHistoryStack.length - 1;
      };
      clearTimeout(fastHistoryTimer);
      if (immediate) commit();
      else fastHistoryTimer = setTimeout(commit, 350);
  }

  function fastUndo() {
      const ta = getFastTextarea();
      if (!ta) return;
      clearTimeout(fastHistoryTimer);
      // 先把尚未入栈的最新编辑记录下来，再回退一步
      const top = fastHistoryStack[fastHistoryIdx];
      if (!top || top.text !== ta.value) {
          pushFastHistorySnapshot(ta, true);
      }
      if (fastHistoryIdx <= 0) {
          try { toastr.info('已撤回到最早一步', '美化工作台'); } catch (_) {}
          return;
      }
      fastHistoryIdx--;
      const snap = fastHistoryStack[fastHistoryIdx];
      const prevTop = ta.scrollTop;
      ta.value = snap.text;
      ta.scrollTop = prevTop;
      if (!ta.readOnly) {
          try { ta.setSelectionRange(snap.start, snap.end); } catch (_) {}
      }
      cachedCssCharLen = snap.text.length;
      updateCodeStatusBar(snap.text.length);
  }

  function fastRedo() {
      const ta = getFastTextarea();
      if (!ta) return;
      clearTimeout(fastHistoryTimer);
      if (fastHistoryIdx >= fastHistoryStack.length - 1) {
          try { toastr.info('已是最新一步', '美化工作台'); } catch (_) {}
          return;
      }
      fastHistoryIdx++;
      const snap = fastHistoryStack[fastHistoryIdx];
      const prevTop = ta.scrollTop;
      ta.value = snap.text;
      ta.scrollTop = prevTop;
      if (!ta.readOnly) {
          try { ta.setSelectionRange(snap.start, snap.end); } catch (_) {}
      }
      cachedCssCharLen = snap.text.length;
      updateCodeStatusBar(snap.text.length);
  }

  function getCurrentEditorValue() {
      if (isFastTextMode) {
          const ta = getFastTextarea();
          if (ta) return ta.value;
      }
      if (codeEditorInstance) return codeEditorInstance.getValue();
      return getNativeCssText();
  }

  function setCurrentEditorValue(val, clearHist = false) {
      const text = typeof val === 'string' ? val : '';
      cachedCssCharLen = text.length;
      const ta = getFastTextarea();
      if (ta) ta.value = text;
      if (codeEditorInstance) {
          codeEditorInstance.setValue(text);
          if (clearHist) codeEditorInstance.clearHistory();
      }
      updateCodeStatusBar(text.length);
  }

  function getLineOffsetInText(text, lineIdx) {
      if (!text || lineIdx <= 0) return 0;
      let pos = 0, cur = 0;
      while (cur < lineIdx && pos < text.length) {
          const nl = text.indexOf('\n', pos);
          if (nl === -1) return text.length;
          pos = nl + 1;
          cur++;
      }
      return pos;
  }

  function setFastTextMode(enable, jumpLine = null) {
      const pDoc = window.parent && window.parent.document ? window.parent.document : document;
      const cmBox = pDoc.getElementById(EDITOR_CONTAINER_ID);
      const ta = getFastTextarea();
      if (!cmBox || !ta) return;

      const next = Boolean(enable);
      if (next === isFastTextMode && ta.style.display === (next ? 'block' : 'none')) {
          updateCodeStatusBar();
          return;
      }

      const pageCode = pDoc.getElementById('page-code');
      if (next) {
          // 从 CodeMirror 或初始状态切到原生极速文本框（零卡顿直出）
          const val = (codeEditorInstance && !isFastTextMode) ? codeEditorInstance.getValue() : (isEditingCssBlockMode() ? getCurrentEditorValue() : getNativeCssText());
          let targetLine = typeof jumpLine === 'number' ? jumpLine : 0;
          if (jumpLine === null && codeEditorInstance && !isFastTextMode) {
              const info = codeEditorInstance.getScrollInfo();
              const topLine = codeEditorInstance.lineAtHeight(info.top, 'local');
              targetLine = Math.max(0, topLine || 0);
          }
          ta.value = val;
          resetFastHistory(val);
          ta.style.fontSize = (appSettings.fontSize || 14) + 'px';
          ta.classList.toggle('is-wrap', isCodeLineWrap);
          ta.readOnly = !isCodeEditUnlocked;
          if (pageCode) pageCode.classList.add('vce-fast-mode');
          if (!isEditingCssBlockMode()) {
              cmBox.style.setProperty('display', 'none', 'important');
              ta.style.setProperty('display', 'block', 'important');
          }
          isFastTextMode = true;
          if (targetLine > 0) {
              const lh = (appSettings.fontSize || 14) * 1.55;
              ta.scrollTop = Math.max(0, targetLine * lh - 20);
          }
          updateCodeStatusBar(val.length);
      } else {
          // 从原生极速文本框切回 CodeMirror（若尚未初始化，此时再按需懒加载）
          const val = ta.value;
          if (pageCode) pageCode.classList.remove('vce-fast-mode');
          if (!isEditingCssBlockMode()) {
              ta.style.setProperty('display', 'none', 'important');
              cmBox.style.setProperty('display', 'flex', 'important');
          }
          isFastTextMode = false;
          if (!codeEditorInstance) {
              cmBox.innerHTML = '<div style="padding:20px;opacity:0.65;font-size:13px;">正在加载高亮编辑器...</div>';
              ensureCodeMirrorLoaded().then((ok) => {
                  if (!ok) {
                      setFastTextMode(true, 0);
                      return;
                  }
                  cmBox.innerHTML = '';
                  initCodeMirror(true);
                  if (codeEditorInstance && codeEditorInstance.getValue() !== val) {
                      codeEditorInstance.setValue(val);
                  }
                  updateCodeStatusBar(val.length);
              });
              return;
          }
          if (codeEditorInstance.getValue() !== val) {
              codeEditorInstance.setValue(val);
          }
          codeEditorInstance.setOption('lineWrapping', isCodeLineWrap);
          codeEditorInstance.setOption('readOnly', isCodeEditUnlocked ? false : 'nocursor');
          codeEditorInstance.refresh();
          updateCodeStatusBar(val.length);
      }
  }

  let cachedCssCharLen = 0;
  function updateCodeStatusBar(knownLen) {
      const parentDoc = window.parent.document;
      const infoEl = parentDoc.getElementById('code-status-info');
      if (infoEl) {
          let lines = 0;
          if (isFastTextMode) {
              const ta = getFastTextarea();
              const v = ta ? ta.value : '';
              cachedCssCharLen = v.length;
              lines = v ? v.split('\n').length : 0;
          } else if (codeEditorInstance) {
              lines = codeEditorInstance.lineCount();
              if (typeof knownLen === 'number') cachedCssCharLen = knownLen;
              else if (cachedCssCharLen === 0) cachedCssCharLen = codeEditorInstance.getValue().length;
          }
          const len = cachedCssCharLen;
          const sizeStr = len >= 1024 ? `${(len / 1024).toFixed(1)} KB` : `${len} 字符`;
          infoEl.textContent = `共 ${lines} 行 · ${sizeStr}`;
      }
      const fastBtn = parentDoc.getElementById('code-fast-mode-btn');
      if (fastBtn) {
          fastBtn.textContent = isFastTextMode ? '极速: 开' : '极速: 关';
          fastBtn.classList.toggle('is-editing', isFastTextMode);
      }
      const lockBtn = parentDoc.getElementById('code-edit-lock-btn');
      if (lockBtn) {
          if (isCodeEditUnlocked) {
              lockBtn.textContent = isMobile ? '编辑中（点此锁键盘）' : '编辑模式';
              lockBtn.classList.add('is-editing');
          } else {
              lockBtn.textContent = '浏览防误弹（点此编辑）';
              lockBtn.classList.remove('is-editing');
          }
      }
      const wrapBtn = parentDoc.getElementById('code-wrap-toggle-btn');
      if (wrapBtn) {
          wrapBtn.textContent = isCodeLineWrap ? '换行: 开' : '换行: 关';
      }
  }

  function setCodeEditMode(unlocked, shouldFocus = false) {
      isCodeEditUnlocked = Boolean(unlocked);
      const ta = getFastTextarea();
      if (ta) ta.readOnly = !isCodeEditUnlocked;
      if (isFastTextMode && ta) {
          if (!isCodeEditUnlocked) blurActiveInput();
          else if (shouldFocus) ta.focus();
      } else if (codeEditorInstance) {
          codeEditorInstance.setOption('readOnly', isCodeEditUnlocked ? false : 'nocursor');
          if (!isCodeEditUnlocked) {
              blurActiveInput();
          } else if (shouldFocus) {
              codeEditorInstance.focus();
          }
      }
      updateCodeStatusBar();
  }

  function isHeavyCssText(txt) {
      if (!txt) return false;
      if (txt.length > 50000) return true;
      return txt.indexOf('data:image/') !== -1 && txt.length > 20000;
  }

  function bindCodeStatusBarControls(parentDoc) {
      const lockBtnEl = parentDoc.getElementById('code-edit-lock-btn');
      if (lockBtnEl && !lockBtnEl.dataset.boundLock) {
          lockBtnEl.dataset.boundLock = '1';
          lockBtnEl.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              const nextUnlocked = !isCodeEditUnlocked;
              isCodeEditUnlocked = nextUnlocked;
              updateCodeStatusBar();
              const pWin = window.parent || window;
              (pWin.requestAnimationFrame || setTimeout)(() => {
                  const ta = getFastTextarea();
                  if (ta) ta.readOnly = !nextUnlocked;
                  if (isFastTextMode && ta) {
                      if (!nextUnlocked) blurActiveInput();
                      return;
                  }
                  if (!codeEditorInstance) return;
                  codeEditorInstance.setOption('readOnly', nextUnlocked ? false : 'nocursor');
                  if (!nextUnlocked) {
                      blurActiveInput();
                  } else if (!isMobile) {
                      codeEditorInstance.focus();
                  }
              }, 0);
          };
      }
      const fastBtnEl = parentDoc.getElementById('code-fast-mode-btn');
      if (fastBtnEl && !fastBtnEl.dataset.boundFastBtn) {
          fastBtnEl.dataset.boundFastBtn = '1';
          fastBtnEl.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              setFastTextMode(!isFastTextMode);
          };
      }
      const fastTa = getFastTextarea();
      if (fastTa && !fastTa.dataset.boundFast) {
          fastTa.dataset.boundFast = '1';
          fastTa.addEventListener('input', () => {
              lastEditTime = Date.now();
              isEditorDirty = true;
              cachedCssCharLen = fastTa.value.length;
              pushFastHistorySnapshot(fastTa, false);
          });
          fastTa.addEventListener('keydown', (e) => {
              if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerSave();
              }
          });
          fastTa.addEventListener('blur', () => {
              updateCodeStatusBar(fastTa.value.length);
          });
      }
      const targetBtn = parentDoc.getElementById('code-target-picker-btn');
      if (targetBtn && !targetBtn.dataset.boundTarget) {
          targetBtn.dataset.boundTarget = '1';
          targetBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const menu = parentDoc.getElementById('code-target-picker-menu');
              if (!menu) return;
              const willOpen = !menu.classList.contains('is-open');
              if (willOpen) refreshCodeTargetSelect();
              menu.classList.toggle('is-open', willOpen);
          });
      }
      const newBlockBtn = parentDoc.getElementById('code-target-new-btn');
      if (newBlockBtn && !newBlockBtn.dataset.boundNewBlock) {
          newBlockBtn.dataset.boundNewBlock = '1';
          newBlockBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              startNewBlankCssBlock();
          });
      }
      const isoSaveBtn = parentDoc.getElementById('usb-block-editor-save-btn');
      if (isoSaveBtn && !isoSaveBtn.dataset.boundIsoSave) {
          isoSaveBtn.dataset.boundIsoSave = '1';
          isoSaveBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              triggerSave();
          });
      }
      const isoBackBtn = parentDoc.getElementById('usb-block-editor-back-btn');
      if (isoBackBtn && !isoBackBtn.dataset.boundIsoBack) {
          isoBackBtn.dataset.boundIsoBack = '1';
          isoBackBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              loadEditorTarget('theme', '', { notify: false });
          });
      }
      const isoNameInp = parentDoc.getElementById('usb-block-editor-name');
      if (isoNameInp && !isoNameInp.dataset.boundIsoName) {
          isoNameInp.dataset.boundIsoName = '1';
          isoNameInp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerSave();
              }
          });
      }
      const saveSchemeBtn = parentDoc.getElementById('code-target-save-scheme-btn');
      if (saveSchemeBtn && !saveSchemeBtn.dataset.boundSaveScheme) {
          saveSchemeBtn.dataset.boundSaveScheme = '1';
          saveSchemeBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const drawer = parentDoc.getElementById('code-scheme-drawer');
              if (drawer && drawer.style.display === 'flex') {
                  drawer.style.display = 'none';
              } else {
                  renderCodeSchemeDrawer();
              }
          });
      }
      refreshCodeTargetSelect();
      const wrapBtnEl = parentDoc.getElementById('code-wrap-toggle-btn');
      if (wrapBtnEl && !wrapBtnEl.dataset.boundWrap) {
          wrapBtnEl.dataset.boundWrap = '1';
          wrapBtnEl.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              isCodeLineWrap = !isCodeLineWrap;
              updateCodeStatusBar();
              const ta = getFastTextarea();
              if (ta) ta.classList.toggle('is-wrap', isCodeLineWrap);
              const pWin = window.parent || window;
              (pWin.requestAnimationFrame || setTimeout)(() => {
                  if (!codeEditorInstance || isFastTextMode) return;
                  const info = codeEditorInstance.getScrollInfo();
                  codeEditorInstance.setOption('lineWrapping', isCodeLineWrap);
                  codeEditorInstance.refresh();
                  codeEditorInstance.scrollTo(info.left, info.top);
              }, 0);
          };
      }
  }

  function initCodeMirror(skipAutoFast = false) {
      const parentDoc = window.parent.document;
      const container = parentDoc.getElementById(EDITOR_CONTAINER_ID);
      const initialVal = codeEditTargetType === 'new_css_block' ? '' : (codeEditTargetType === 'css_block' ? getCurrentEditorValue() : getNativeCssText());
      isCodeEditUnlocked = !isMobile;
      if (isMobile && isHeavyCssText(initialVal)) {
          isCodeLineWrap = false;
      }

      codeEditorInstance = parent.CodeMirror(container, {
        mode: 'css',
        theme: 'material-darker',
        lineNumbers: true,
        lineWrapping: isCodeLineWrap,
        maxHighlightLength: 600,
        viewportMargin: isMobile ? 5 : 15,
        readOnly: isCodeEditUnlocked ? false : 'nocursor',
        inputStyle: isMobile ? 'contenteditable' : 'textarea',
        spellcheck: false,
        autocorrect: false,
        autocapitalize: false,
        extraKeys: {
          Enter: handleEnterKey,
          'Ctrl-S': () => { triggerSave(); },
          'Cmd-S': () => { triggerSave(); },
        },
      });

      editorBoundTheme = getActiveTavernThemeName();
      isEditorDirty = false;
      codeEditorInstance.setValue(initialVal);
      lastSyncedCss = initialVal;
      codeEditorInstance.clearHistory();
      setTimeout(() => checkBraces(codeEditorInstance), 180);

      codeEditorInstance.on('focus', () => { lastEditTime = Date.now(); });
      codeEditorInstance.on('touchstart', () => { lastEditTime = Date.now(); });
      codeEditorInstance.on('blur', () => {
          // 安全策略：失焦时绝不自动把编辑器内容写回酒馆 #customCSS，防止切换主题/解绑瞬间把旧主题 CSS 覆盖到新主题
          setTimeout(() => checkBraces(codeEditorInstance), 80);
      });

      const inputDiv = codeEditorInstance.getInputField();
      if (inputDiv) {
          inputDiv.addEventListener('compositionstart', () => { cmIsComposing = true; });
          inputDiv.addEventListener('compositionend', () => { cmIsComposing = false; });
          // 移除旧版 deleteContentBackward 手动二次删除，防止在 Android contenteditable 下全选删除错乱
      }

      // 移动端：浏览防误弹状态下双击代码区域即可进入编辑，单指滑动浏览绝不乱弹键盘
      if (isMobile) {
          let lastTapTime = 0;
          let tapStartX = 0, tapStartY = 0;
          const wrapperEl = codeEditorInstance.getWrapperElement();
          wrapperEl.addEventListener('touchstart', (e) => {
              if (e.touches && e.touches.length === 1) {
                  tapStartX = e.touches[0].clientX;
                  tapStartY = e.touches[0].clientY;
              }
          }, { passive: true });
          wrapperEl.addEventListener('touchend', (e) => {
              if (isCodeEditUnlocked || !e.changedTouches || e.changedTouches.length !== 1) return;
              const dx = Math.abs(e.changedTouches[0].clientX - tapStartX);
              const dy = Math.abs(e.changedTouches[0].clientY - tapStartY);
              if (dx > 10 || dy > 10) return;
              const now = Date.now();
              if (now - lastTapTime < 340) {
                  lastTapTime = 0;
                  const prevScroll = codeEditorInstance.getScrollInfo();
                  const pos = codeEditorInstance.coordsChar({ left: e.changedTouches[0].clientX, top: e.changedTouches[0].clientY }, 'window');
                  isCodeEditUnlocked = true;
                  codeEditorInstance.setOption('readOnly', false);
                  if (pos) codeEditorInstance.setCursor(pos, null, { scroll: false });
                  codeEditorInstance.scrollTo(prevScroll.left, prevScroll.top);
                  codeEditorInstance.focus();
                  codeEditorInstance.scrollTo(prevScroll.left, prevScroll.top);
                  updateCodeStatusBar();
              } else {
                  lastTapTime = now;
              }
          }, { passive: true });
      }

      codeEditorInstance.on('cursorActivity', () => {
          const cur = codeEditorInstance.getCursor();
          const newHandle = codeEditorInstance.getLineHandle(cur.line);
          if (activeLineHandle && activeLineHandle !== newHandle) {
              codeEditorInstance.removeLineClass(activeLineHandle, 'wrap', 'vce-active-line');
          }
          if (activeLineHandle !== newHandle) {
              activeLineHandle = newHandle;
              codeEditorInstance.addLineClass(activeLineHandle, 'wrap', 'vce-active-line');
          }
      });
      activeLineHandle = codeEditorInstance.getLineHandle(0);
      if (activeLineHandle) codeEditorInstance.addLineClass(activeLineHandle, 'wrap', 'vce-active-line');

      if (!isMobile) {
          codeEditorInstance.on('inputRead', function (cm, change) {
              if (change.origin === '+input' && !cmIsComposing) {
                  const text = change.text[0];
                  handleTyping(cm, text);
                  if (/[a-zA-Z0-9_\-\u4e00-\u9fa5#\.]/.test(text) && text !== ',') {
                      clearTimeout(cmHintTimer);
                      cmHintTimer = setTimeout(() => triggerAutocomplete(cm), 80);
                  }
              }
          });
      }

      codeEditorInstance.on('change', (cm, change) => {
          const isInputOrDelete = change.origin !== 'setValue';
          if (isInputOrDelete) {
              lastEditTime = Date.now();
              isEditorDirty = true;
          } else {
              cachedCssCharLen = 0;
          }

          const isHeavy = cachedCssCharLen > 80000;
          clearTimeout(syncTimeout);
          syncTimeout = setTimeout(() => {
              const curT = getActiveTavernThemeName();
              if (curT && editorBoundTheme && curT !== editorBoundTheme) {
                  syncAllPanelsForThemeSwitch(true);
                  return;
              }
              if (!isHeavy) {
                  const val = cm.getValue();
                  updateCodeStatusBar(val.length);
                  if (codeEditTargetType === 'theme' && isInputOrDelete && isEditorDirty && val !== lastSyncedCss) {
                      lastSyncedCss = val;
                      const el = getNativeCssEl();
                      if (el && el.value !== val) {
                          el.value = val;
                          el.dispatchEvent(new Event('input', { bubbles: true }));
                      }
                  }
              } else {
                  // 大美化编辑时不每敲一字就整份拷贝 300KB+ 字符串，仅更新行数；点保存或失焦时立刻全量同步生效
                  updateCodeStatusBar(cachedCssCharLen);
              }
          }, isHeavy ? 1000 : 450);

          if (isMobile && isInputOrDelete && !cmIsComposing) {
              if (change.text && change.text.length === 1 && change.origin === '+input') {
                  const char = change.text[0];
                  if ([':', '(', '{', '[', '"', "'"].includes(char)) {
                     handleTyping(cm, char);
                  }
              }
              if (!isHeavy) {
                  clearTimeout(cmHintTimer);
                  cmHintTimer = setTimeout(() => {
                      if (!cm || !cm.hasFocus() || cmIsComposing) return;
                      const cur = cm.getCursor();
                      const lineTextStr = cm.getLine(cur.line).substring(0, cur.ch);
                      const match = lineTextStr.match(/[#\.]?[a-zA-Z0-9_\-\u4e00-\u9fa5]*$/);
                      if (match && match[0].trim().length > 1 && !cm.state.completionActive) {
                          triggerAutocomplete(cm);
                      }
                  }, 180);
              }
          } else if (!isMobile && change.origin === '+delete') {
               clearTimeout(cmHintTimer);
               cmHintTimer = setTimeout(() => {
                   if (!cm || !cm.hasFocus()) return;
                   const cur = cm.getCursor();
                   const lineTextStr = cm.getLine(cur.line).substring(0, cur.ch);
                   const match = lineTextStr.match(/[#\.]?[a-zA-Z0-9_\-\u4e00-\u9fa5]*$/);
                   if (match && match[0].trim().length > 0 && !match[0].endsWith(',') && !cm.state.completionActive) {
                       triggerAutocomplete(cm);
                   }
               }, 120);
          }

          const lastChange = change.text[0];
          if (lastChange && lastChange.includes('注释')) {
            const cur = cm.getCursor();
            const lineText = cm.getLine(cur.line);
            const pos = lineText.lastIndexOf('注释');
            if (pos !== -1) {
              cm.replaceRange('/*  */', { line: cur.line, ch: pos }, { line: cur.line, ch: pos + 2 });
              cm.setCursor({ line: cur.line, ch: pos + 3 });
            }
          }
      });

      bindCodeStatusBarControls(parentDoc);
      if (!skipAutoFast && isMobile && isHeavyCssText(initialVal)) {
          setFastTextMode(true, 0);
      }

      applySizes(true);
      updateCodeStatusBar();
      const pWin = window.parent || window;
      if (pWin.ResizeObserver && container) {
          if (pWin.__USB_QCE_CM_RO__) {
              try { pWin.__USB_QCE_CM_RO__.disconnect(); } catch (_) {}
          }
          let roTimer = null;
          let lastRoW = 0, lastRoH = 0;
          const ro = new pWin.ResizeObserver((entries) => {
              const pEl = parentDoc.getElementById(PANEL_ID);
              if (pEl && pEl.classList.contains('vce-interacting')) return;
              const r = entries && entries[0] && entries[0].contentRect;
              if (!r || (r.width < 10 && r.height < 10)) return;
              if (Math.abs(r.width - lastRoW) < 8 && Math.abs(r.height - lastRoH) < 8) return;
              lastRoW = r.width;
              lastRoH = r.height;
              clearTimeout(roTimer);
              roTimer = setTimeout(() => {
                  if (codeEditorInstance && parentDoc.getElementById('page-code')?.classList.contains('active')) {
                      codeEditorInstance.refresh();
                  }
              }, 240);
          });
          ro.observe(container);
          pWin.__USB_QCE_CM_RO__ = ro;
      }
      (pWin.requestAnimationFrame || setTimeout)(() => {
          if (codeEditorInstance) codeEditorInstance.refresh();
      });
      setTimeout(() => {
          if (codeEditorInstance) codeEditorInstance.refresh();
      }, 160);
  }

  // ========== 备忘录持久化 ==========
  function saveMemoData() { 
      localStorage.setItem('quickCssMemoData_ST', JSON.stringify(memoData));
  }

  function rebuildMemoDataFromDOM() {
      const newData = [];
      const parent$ = window.parent.$;
      parent$(`#${MEMO_CONTAINER_ID}`).children('.memo-category-block').each(function() {
          const catId = $(this).data('id');
          const [,, catNode] = findMemoNode(catId, memoData);
          if(!catNode) return;
          const newCat = { ...catNode, children: [] };
          $(this).children('.memo-cat-body').children().each(function() {
              if ($(this).hasClass('memo-sub-block')) {
                  const subId = $(this).data('id');
                  const [,, subNode] = findMemoNode(subId, memoData);
                  if(!subNode) return;
                  const newSub = { ...subNode, children: [] };
                  $(this).children('.memo-sub-body').children('.memo-item-row').each(function() {
                      const itemId = $(this).data('id');
                      const [,, itemNode] = findMemoNode(itemId, memoData);
                      if(itemNode) newSub.children.push(itemNode);
                  });
                  newCat.children.push(newSub);
              } else if ($(this).hasClass('memo-item-row')) {
                  const itemId = $(this).data('id');
                  const [,, itemNode] = findMemoNode(itemId, memoData);
                  if(itemNode) newCat.children.push(itemNode);
              }
          });
          newData.push(newCat);
      });
      memoData = newData;
      saveMemoData();
      renderMemo();
  }
  
  function generateId() { return 'id_' + Math.random().toString(36).substr(2, 9); }

  function copyText(text) {
      if (!text) return;
      const parentDoc = window.parent.document;
      const textArea = parentDoc.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed"; textArea.style.left = "-9999px"; textArea.style.top = "0";
      parentDoc.body.appendChild(textArea);
      textArea.focus(); textArea.select();
      try {
          const successful = parentDoc.execCommand('copy');
          if(successful) toastr.success('复制成功'); else toastr.error('复制失败');
      } catch (err) { toastr.error('无法复制: ' + err); }
      parentDoc.body.removeChild(textArea);
  }

  function renderMemo() {
      const parent$ = window.parent.$;
      const container = parent$(`#${MEMO_CONTAINER_ID}`);
      container.empty();
      
      memoData.forEach(cat => {
          const isCatCollapsed = cat.collapsed ?? true;
          const $catBlock = $(`<div class="memo-category-block" data-id="${cat.id}"></div>`);
          
          const $catHeader = $(`
              <div class="memo-cat-header ${isCatCollapsed ? 'memo-collapsed' : ''}">
                  <div class="memo-cat-header-left">
                     <i class="fa-solid fa-chevron-down memo-arrow"></i>
                     <input type="checkbox" class="memo-checkbox" data-id="${cat.id}">
                     <span class="memo-cat-title">${cat.title}</span>
                  </div>
                  <div class="memo-btn-group">
                      <button class="memo-icon-btn edit-btn" title="编辑"><i class="fa-solid fa-pencil"></i></button>
                      <button class="memo-icon-btn add-sub-btn" title="添加子分类"><i class="fa-solid fa-folder-plus"></i></button>
                      <button class="memo-icon-btn add-item-btn" title="添加条目"><i class="fa-solid fa-plus"></i></button>
                  </div>
              </div>
          `);
          
          $catHeader.find('.memo-checkbox').on('click', (e) => e.stopPropagation());

          const $catBody = $(`<div class="memo-cat-body"></div>`);
          
          cat.children.forEach(child => {
              if (child.type === 'subcategory') {
                  const isSubCollapsed = child.collapsed ?? true;
                  const $subBlock = $(`<div class="memo-sub-block" data-id="${child.id}"></div>`);
                  const $subHeader = $(`
                      <div class="memo-sub-header">
                          <div style="display:flex;align-items:center;gap:8px;flex-grow:1;">
                             <i class="fa-solid fa-chevron-down memo-arrow" style="font-size:10px;transform:${isSubCollapsed ? 'rotate(-90deg)' : 'none'}"></i>
                             <input type="checkbox" class="memo-checkbox" data-id="${child.id}">
                             <span class="memo-sub-title">${child.title}</span>
                          </div>
                          <div class="memo-btn-group">
                              <button class="memo-icon-btn edit-btn" title="编辑"><i class="fa-solid fa-pencil"></i></button>
                              <button class="memo-icon-btn add-item-btn" title="添加条目"><i class="fa-solid fa-plus"></i></button>
                          </div>
                      </div>
                  `);
                  
                  $subHeader.find('.memo-checkbox').on('click', (e) => e.stopPropagation());

                  const $subBody = $(`<div class="memo-sub-body" style="display:${isSubCollapsed ? 'none' : 'block'}"></div>`);
                  child.children.forEach(item => {
                      $subBody.append(createMemoItemRow(item));
                  });
                  
                  $subBlock.append($subHeader).append($subBody);
                  $catBody.append($subBlock);
                  $subHeader.on('click', function(e) {
                      if ($(e.target).closest('.memo-btn-group, .memo-checkbox, textarea, .memo-edit-title-wrapper').length) return;
                      parent$('.show-btns').removeClass('show-btns');
                      $(this).addClass('show-btns');
                      child.collapsed = !child.collapsed;
                      $subBody.toggle();
                      $(this).find('.memo-arrow').css('transform', child.collapsed ? 'rotate(-90deg)' : 'none');
                      saveMemoData();
                  });
              } else {
                  $catBody.append(createMemoItemRow(child));
              }
          });
          
          $catBlock.append($catHeader).append($catBody);
          container.append($catBlock);
          $catHeader.on('click', function(e) {
              if ($(e.target).closest('.memo-btn-group, .memo-checkbox, textarea, .memo-edit-title-wrapper').length) return;
              parent$('.show-btns').removeClass('show-btns');
              $(this).addClass('show-btns');
              cat.collapsed = !cat.collapsed;
              $(this).toggleClass('memo-collapsed');
              saveMemoData();
          });
      });
  }

  function createMemoItemRow(item) {
      const parent$ = window.parent.$;
      const isHidden = item.collapsed ?? true;
      const $row = $(`
          <div class="memo-item-row ${isHidden ? 'memo-item-hidden' : ''}" data-id="${item.id}">
              <div class="memo-item-top">
                  <div class="memo-item-name">
                     <i class="fa-solid fa-caret-down memo-arrow" style="transform:${isHidden ? 'rotate(-90deg)' : 'none'}"></i>
                     <input type="checkbox" class="memo-checkbox" data-id="${item.id}">
                     <span>${item.name || '未命名'}</span>
                  </div>
                  <div class="memo-btn-group">
                      <button class="memo-icon-btn copy-btn" title="复制内容"><i class="fa-solid fa-copy"></i></button>
                      <button class="memo-icon-btn edit-btn" title="编辑"><i class="fa-solid fa-pencil"></i></button>
                  </div>
              </div>
              <div class="memo-item-val">${item.content || ''}</div>
          </div>
      `);
      
      $row.find('.memo-checkbox').on('click', (e) => e.stopPropagation());

      $row.find('.memo-item-top').on('click', function(e) {
          if ($(e.target).closest('.memo-btn-group, .memo-checkbox').length) return;
          parent$('.show-btns').removeClass('show-btns');
          $(this).addClass('show-btns');
          item.collapsed = !item.collapsed;
          $row.toggleClass('memo-item-hidden');
          $(this).find('.memo-arrow').css('transform', item.collapsed ? 'rotate(-90deg)' : 'none');
          saveMemoData();
      });
      
      $row.find('.copy-btn').on('click', function(e) {
          e.stopPropagation();
          copyText(item.content);
      });
      
      return $row;
  }

  function findMemoNode(id, list = memoData) {
      for (let i = 0; i < list.length; i++) {
          if (list[i].id === id) return [list, i, list[i]];
          if (list[i].children) {
              const res = findMemoNode(id, list[i].children);
              if (res) return res;
          }
      }
      return null;
  }

  function setupMemoEvents(parent$, parentDoc) {
      const $container = parent$(`#${MEMO_CONTAINER_ID}`);
      const $page = parent$(`#page-memo`);
      
      parent$('#memo-mode-btn').on('click', function() {
          isSelectionMode = !isSelectionMode;
          if (isSelectionMode) {
              $page.addClass('memo-mode-active');
              $(this).addClass('active').find('i').css('color', '#5c8cff');
          } else {
              $page.removeClass('memo-mode-active');
              $(this).removeClass('active').find('i').css('color', '');
              $container.find('.memo-checkbox').prop('checked', false);
          }
      });

      $container.on('change', '.memo-checkbox', function(e) {
          const isChecked = $(this).prop('checked');
          if ($(this).closest('.memo-cat-header').length) {
              $(this).closest('.memo-category-block').find('.memo-checkbox').prop('checked', isChecked);
          } else if ($(this).closest('.memo-sub-header').length) {
              $(this).closest('.memo-sub-block').find('.memo-checkbox').prop('checked', isChecked);
          }
      });

      parent$('#memo-add-cat-btn').on('click', () => {
          memoData.push({ id: generateId(), title: '新分类', type: 'category', collapsed: false, children: [] });
          saveMemoData();
          renderMemo();
      });
      
      $container.on('click', '.add-sub-btn', function(e) {
          e.stopPropagation();
          const id = $(this).closest('.memo-category-block').data('id');
          const [list, idx, node] = findMemoNode(id);
          if (node) {
              node.collapsed = false;
              node.children.push({ id: generateId(), title: '新子分类', type: 'subcategory', collapsed: false, children: [] });
              saveMemoData();
              renderMemo();
          }
      });
      
      $container.on('click', '.add-item-btn', function(e) {
          e.stopPropagation();
          const $cat = $(this).closest('.memo-category-block');
          const $sub = $(this).closest('.memo-sub-block');
          let targetId = $sub.length ? $sub.data('id') : $cat.data('id');
          const [list, idx, node] = findMemoNode(targetId);
          if (node) {
              node.collapsed = false;
              node.children.push({ id: generateId(), name: '新条目', content: '内容', type: 'item', collapsed: false });
              saveMemoData();
              renderMemo();
          }
      });
      
      $container.on('click', '.edit-btn', function(e) {
          e.stopPropagation();
          const $row = $(this).closest('.memo-item-row, .memo-cat-header, .memo-sub-header');
          const isItem = $row.hasClass('memo-item-row');
          const id = isItem ? $row.data('id') : ($row.hasClass('memo-cat-header') ? $row.closest('.memo-category-block').data('id') : $row.closest('.memo-sub-block').data('id'));
          const [list, idx, node] = findMemoNode(id);
          if (!node) return;
          
          if (isItem) {
              currentEditingMemoId = id;
              parent$('#memo-modal-name').val(node.name);
              parent$('#memo-modal-content').val(node.content);
              parent$('#memo-edit-modal').css('display', 'block');
              setTimeout(() => {
                  const elName = parent$('#memo-modal-name')[0];
                  elName.style.height = 'auto'; elName.style.height = elName.scrollHeight + 2 + 'px';
                  const elContent = parent$('#memo-modal-content')[0];
                  elContent.style.height = 'auto'; elContent.style.height = elContent.scrollHeight + 2 + 'px';
              }, 10);
          } else {
              const $title = $row.hasClass('memo-cat-header') ? $row.find('.memo-cat-title') : $row.find('.memo-sub-title');
              const currentTitle = node.title;
              $title.hide().after(`
                  <div class="memo-edit-title-wrapper" data-id="${id}">
                      <textarea rows="1" class="edit-title">${currentTitle}</textarea>
                      <button class="save-edit-btn" title="保存"><i class="fa-solid fa-check"></i></button>
                  </div>
              `);
              $row.find('.memo-btn-group').hide();
              setTimeout(() => {
                  const el = $row.find('.edit-title')[0];
                  el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px';
              }, 10);
          }
      });
      
      $container.on('click', '.save-edit-btn', function(e) {
          e.stopPropagation();
          const $wrapper = $(this).closest('.memo-edit-title-wrapper');
          const id = $wrapper.data('id');
          const [list, idx, node] = findMemoNode(id);
          if (node) {
              node.title = $wrapper.find('.edit-title').val();
              saveMemoData();
              renderMemo();
          }
      });
      
      parent$('#memo-modal-save').on('click', function() {
          if (!currentEditingMemoId) return;
          const [list, idx, node] = findMemoNode(currentEditingMemoId);
          if (node) {
              node.name = parent$('#memo-modal-name').val();
              node.content = parent$('#memo-modal-content').val();
              saveMemoData();
              renderMemo();
          }
          parent$('#memo-edit-modal').hide();
          currentEditingMemoId = null;
      });

      parent$('#memo-modal-cancel').on('click', function() {
          parent$('#memo-edit-modal').hide();
          currentEditingMemoId = null;
      });

      parent$('#memo-modal-name, #memo-modal-content').on('input', function() {
          const container = parent$('#memo-edit-modal')[0];
          const st = container.scrollTop;
          const oldHeight = this.offsetHeight;
          this.style.height = 'auto';
          const newHeight = this.scrollHeight + 2;
          this.style.height = newHeight + 'px';
          
          if (newHeight > oldHeight) {
              container.scrollTop = st + (newHeight - oldHeight);
          } else {
              container.scrollTop = st;
          }
      });

      $container.on('input', '.edit-title', function() {
          const container = $(this).closest('.memo-category-block')[0] || window;
          const st = container.scrollTop;
          this.style.height = 'auto';
          this.style.height = this.scrollHeight + 2 + 'px';
          container.scrollTop = st;
      });
      
      parent$('#memo-delete-multi-btn').on('click', function() {
          const idsToDelete = [];
          $container.find('.memo-checkbox:checked').each(function() { idsToDelete.push($(this).data('id')); });
          if (idsToDelete.length === 0) return toastr.warning('请选择要删除的项目');
          if (!confirm(`确定删除 ${idsToDelete.length} 个项目?`)) return;
          function deleteRecursive(list) {
              for (let i = list.length - 1; i >= 0; i--) {
                  const node = list[i];
                  if (idsToDelete.includes(node.id)) list.splice(i, 1);
                  else if (node.children) deleteRecursive(node.children);
              }
          }
          deleteRecursive(memoData);
          saveMemoData();
          renderMemo();
      });

      parent$('#memo-copy-multi-btn').on('click', function() {
          const contentList = [];
          $container.find('.memo-checkbox:checked').each(function() {
              const id = $(this).data('id');
              function findItemContent(list) {
                  for (let node of list) {
                      if (node.id === id && node.type === 'item') contentList.push(node.content);
                      if (node.children) findItemContent(node.children);
                  }
              }
              findItemContent(memoData);
          });
          if (contentList.length === 0) return toastr.warning('未选择任何条目');
          copyText(contentList.join('\n\n'));
      });

      $container.on('click', function(e) {
          if (!$(e.target).closest('.memo-cat-header, .memo-sub-header, .memo-item-top').length) {
              parent$('.show-btns').removeClass('show-btns');
          }
      });
  }

  function bindEvents() {
    const parent$ = window.parent.$;
    const parentDoc = window.parent.document;
    const $panel = parent$(`#${PANEL_ID}`);
    
    $panel.on('mousedown pointerdown click', e => {
      e.stopPropagation();
      if (e.type === 'click' && !parent$(e.target).closest('#code-target-picker-wrap').length) closeCodeTargetMenu();
    });
    if ($panel[0]) {
      $panel[0].addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true });
    }

    parent$(`#${PANEL_ID}`).on('mousedown touchstart', `#${TOOLBAR_COLLAPSE_BTN_ID}, .code-tools-btn, .sym-btn, .sym-drop-item, .vce-color-fmt-btn, .target-btn`, function(e) {
        if (!$(this).hasClass('target-btn') && !$(this).hasClass('vce-color-fmt-btn')) e.preventDefault(); 
        if (e.type === 'touchstart' && !$(this).data('handled')) {
            $(this).data('handled', true);
            setTimeout(() => $(this).data('handled', false), 300);
            parent$(this).trigger('click');
        }
    });

    if (window.parent.__USB_QCE_HINTS_OBS__) {
        try { window.parent.__USB_QCE_HINTS_OBS__.disconnect(); } catch (_) {}
    }
    const hintsObserver = new MutationObserver((mutations) => {
        const ov = parentDoc.getElementById(OVERLAY_ID);
        if (!ov || !ov.classList.contains('vce-active')) return;
        mutations.forEach(m => {
            m.addedNodes.forEach(node => {
                if (node.nodeType === 1 && node.classList.contains('CodeMirror-hints')) {
                    node.addEventListener('mousedown', e => { 
                        e.preventDefault(); 
                        e.stopPropagation(); 
                    });
                    node.addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true });
                    
                    const stopIt = (e) => e.stopPropagation();
                    ['pointerdown', 'click'].forEach(evt => {
                        node.addEventListener(evt, stopIt);
                    });
                }
            });
        });
    });
    hintsObserver.observe(parentDoc.body, { childList: true });
    window.parent.__USB_QCE_HINTS_OBS__ = hintsObserver;

    parent$(parentDoc).off('mousedown touchstart pointerdown click', '.CodeMirror-hints, .CodeMirror-hint');
    parent$(parentDoc).on('mousedown touchstart pointerdown click', '.CodeMirror-hints, .CodeMirror-hint', function(e) {
        e.stopPropagation(); 
    });

    parent$(`#${TOOLBAR_COLLAPSE_BTN_ID}`).on('click', function (e) {
        e.stopPropagation();
        if (codeEditorInstance) {
            const info = codeEditorInstance.getScrollInfo();
            const isCollapsed = $panel.toggleClass('toolbar-hidden').hasClass('toolbar-hidden');
            $(this).find('i').attr('class', isCollapsed ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up');
            setTimeout(() => {
                codeEditorInstance.refresh();
                codeEditorInstance.scrollTo(info.left, info.top);
            }, 350);
        } else {
            const isCollapsed = $panel.toggleClass('toolbar-hidden').hasClass('toolbar-hidden');
            $(this).find('i').attr('class', isCollapsed ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up');
        }
    });



    // 日间/夜间主题切换
    const applyTheme = (light) => {
        $panel.toggleClass('vce-light-theme', !!light);
        const $ball = parent$(`#${FLOATING_BALL_ID}`);
        $ball.toggleClass('vce-light-theme', !!light).toggleClass('vce-dark-theme', !light);
        const $icon = parent$(`#${THEME_TOGGLE_BTN_ID} i`);
        $icon.attr('class', light ? 'fa-solid fa-moon' : 'fa-solid fa-sun');
        parent$(`#${THEME_TOGGLE_BTN_ID}`).attr('title', light ? '切换至夜间模式' : '切换至日间模式');
        try { window.parent.localStorage.setItem('quickCssTheme_ST', light ? 'light' : 'dark'); } catch (_) {}
        if (codeEditorInstance) {
            // 保持编辑器同步刷新；主题色由外层覆盖，不改动代码内容
            setTimeout(() => codeEditorInstance.refresh(), 50);
        }
    };
    window.parent.__USB_APPLY_UI_THEME__ = applyTheme;
    let savedTheme = 'dark';
    try { savedTheme = window.parent.localStorage.getItem('quickCssTheme_ST') || 'dark'; } catch (_) {}
    applyTheme(savedTheme === 'light');
    parent$(`#${THEME_TOGGLE_BTN_ID}`).off('click').on('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        applyTheme(!$panel.hasClass('vce-light-theme'));
    });

    // 全屏/还原窗口尺寸
    parent$(`#${FULLSCREEN_TOGGLE_BTN_ID}`).off('click').on('click', function(e) {
        e.preventDefault(); e.stopPropagation();
        if (!isFullscreenMode) {
            const rect = $panel[0].getBoundingClientRect();
            savedPanelGeometry = {
                width: $panel[0].style.width || rect.width + 'px',
                height: $panel[0].style.height || rect.height + 'px',
                left: $panel[0].style.left || rect.left + 'px',
                top: $panel[0].style.top || rect.top + 'px'
            };
            isFullscreenMode = true;
            $panel.addClass('vce-fullscreen');
            parent$(`#${FULLSCREEN_TOGGLE_BTN_ID} i`).attr('class', 'fa-solid fa-compress');
            parent$(`#${FULLSCREEN_TOGGLE_BTN_ID}`).attr('title', '还原窗口大小');
        } else {
            isFullscreenMode = false;
            $panel.removeClass('vce-fullscreen');
            if (savedPanelGeometry) {
                $panel[0].style.width = savedPanelGeometry.width;
                $panel[0].style.height = savedPanelGeometry.height;
                $panel[0].style.left = savedPanelGeometry.left;
                $panel[0].style.top = savedPanelGeometry.top;
            } else {
                autoFitPanelWidth();
            }
            parent$(`#${FULLSCREEN_TOGGLE_BTN_ID} i`).attr('class', 'fa-solid fa-expand');
            parent$(`#${FULLSCREEN_TOGGLE_BTN_ID}`).attr('title', '放大至全屏');
        }
        setTimeout(() => {
            if (codeEditorInstance) codeEditorInstance.refresh();
            parent$(window.parent).trigger('resize');
        }, 100);
    });

    parent$('#quick-css-version-badge').off('click').on('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showStudioVersionToast(true);
    });
    const toggleSidebar = () => { parent$('.panel-sidebar').toggleClass('open'); };
    parent$(`#${SIDEBAR_TOGGLE_BTN_ID}`).on('click', (e) => { e.stopPropagation(); toggleSidebar(); });
    parent$('.panel-sidebar-overlay').on('click', toggleSidebar);

    let memoRenderedOnce = false;
    $panel.on('click', '.sidebar-btn', function (e) {
      e.stopPropagation();
      closeCodeTargetMenu();
      blurActiveInput();
      if (isMobile && isCodeEditUnlocked) setCodeEditMode(false, false);
      const tab = $(this).data('tab');
      parent$(`.sidebar-btn`).removeClass('active');
      $(this).addClass('active');
      parent$(`.tab-page`).removeClass('active');
      parent$(`#page-${tab}`).addClass('active');
      parent$('.panel-sidebar').removeClass('open');

      // 延迟到下一帧执行模块激活，让侧边栏收起与页面切换 0ms 瞬切无卡顿
      const pWin = window.parent || window;
      (pWin.requestAnimationFrame || setTimeout)(() => {
        setTimeout(() => {
          syncAllPanelsForThemeSwitch(false);
          if (tab === 'visual') readAndRenderCSS(false);
          else if (tab === 'code') {
            if (!isEditorDirty) syncEditorFromNativeCss(false);
            if (codeEditorInstance && !isFastTextMode) codeEditorInstance.refresh();
          }
          else if (tab === 'memo') {
            if (!memoRenderedOnce || parent$(`#${MEMO_CONTAINER_ID}`).children().length === 0) {
              renderMemo();
              memoRenderedOnce = true;
            }
          }
          else if (tab === 'media') {
            ensureFusedMounted('media');
            if (fusedInstances.media && fusedInstances.media.onActivate) fusedInstances.media.onActivate();
          }
          else if (tab === 'themes') {
            ensureFusedMounted('themes');
            if (fusedInstances.themes && fusedInstances.themes.onActivate) fusedInstances.themes.onActivate();
          }
        }, 20);
      });
    });

    parent$('body')
      .off('click.quickcss', `#${BUTTON_ID}`)
      .on('click.quickcss', `#${BUTTON_ID}`, e => {
        e.stopPropagation();
        
        lastEditTime = Date.now();
        
        blurActiveInput();
        lastActiveThemeName = getActiveTavernThemeName();
        updateActiveThemeTitle(lastActiveThemeName);
        showStudioVersionToast(false);
        initialSessionCss = getNativeCssText();

        const $drawer = parent$('.drawer-content:visible, #extensionsMenu:visible');
        if ($drawer.length) {
          parent$('#settings_unfocus, .drawer-close-button').click();
          if ($drawer.is(':visible')) $drawer.hide();
        }
        const $ball = parent$(`#${FLOATING_BALL_ID}`);
        if ($ball.hasClass('hidden')) {
            parent$(`#${OVERLAY_ID}`).addClass('vce-active');
            if (!hasUserResized) {
                autoFitPanelWidth();
            } else {
                const panel = parentDoc.getElementById(PANEL_ID);
                if (panel) {
                    const screenWidth = window.parent.innerWidth || window.innerWidth;
                    const screenHeight = window.parent.innerHeight || window.innerHeight;
                    const currentWidth = parseInt(panel.style.width) || 850;
                    const currentHeight = parseInt(panel.style.height) || 600;
                    const currentLeft = parseInt(panel.style.left) || 0;
                    const currentTop = parseInt(panel.style.top) || 60;
                    if (currentLeft + currentWidth > screenWidth) panel.style.left = Math.max(0, screenWidth - currentWidth - 10) + 'px';
                    if (currentTop + currentHeight > screenHeight) panel.style.top = Math.max(0, screenHeight - currentHeight - 10) + 'px';
                }
            }
        } else {
          $ball.click();
          return;
        }

        injectBaseStyles(false);
        loadSettings();
        applySizes(true);
        if (!window.parent.__USB_QCE_SETTINGS_BOUND__) {
            renderSymbolsBar();
            renderSettingsSymbols();
            setupSettingsEvents(parent$, parentDoc);
            window.parent.__USB_QCE_SETTINGS_BOUND__ = true;
        }

        const pWin = window.parent || window;
        (pWin.requestAnimationFrame || setTimeout)(async () => {
            const editorBox = parentDoc.getElementById(EDITOR_CONTAINER_ID);
            const val = getNativeCssText();
            bindCodeStatusBarControls(parentDoc);

            // 移动端遇到大美化（>50KB 或含 Base64 图片）：直接 0ms 秒开原生极速文本框，完全跳过 CodeMirror 加载与解析，彻底消除卡死
            if (!codeEditorInstance && isMobile && isHeavyCssText(val)) {
                editorBoundTheme = getActiveTavernThemeName();
                isEditorDirty = false;
                isCodeEditUnlocked = false;
                isCodeLineWrap = false;
                lastSyncedCss = val;
                setFastTextMode(true, 0);
                return;
            }

            if (!codeEditorInstance) {
                if (editorBox && !editorBox.childElementCount) {
                    editorBox.innerHTML = '<div style="padding:20px;opacity:0.65;font-size:13px;">正在初始化代码编辑器...</div>';
                }
                const ok = await ensureCodeMirrorLoaded();
                if (!ok) return;
                if (editorBox) editorBox.innerHTML = '';
                initCodeMirror();
                return;
            }

            if (isMobile && isCodeEditUnlocked) setCodeEditMode(false, false);

            syncAllPanelsForThemeSwitch(false);
            if (isEditingCssBlockMode()) {
                refreshCodeTargetSelect();
                if (codeEditorInstance && !isFastTextMode && parent$('#page-code').hasClass('active')) {
                    codeEditorInstance.refresh();
                }
                updateCodeStatusBar();
                return;
            }
            if (isFastTextMode) {
                const ta = getFastTextarea();
                if (ta && ta.value !== val) {
                    ta.value = val;
                    resetFastHistory(val);
                    lastSyncedCss = val;
                }
                updateCodeStatusBar(val.length);
                return;
            }

            const curVal = codeEditorInstance.getValue();
            if (val.length !== curVal.length || val.replace(/\r\n/g, '\n') !== curVal.replace(/\r\n/g, '\n')) {
                if (isMobile && isHeavyCssText(val) && isCodeLineWrap) {
                    isCodeLineWrap = false;
                    codeEditorInstance.setOption('lineWrapping', false);
                }
                codeEditorInstance.setValue(val);
                lastSyncedCss = val;
                updateCodeStatusBar();
                setTimeout(() => checkBraces(codeEditorInstance), 160);
            }

            if (parent$('#page-code').hasClass('active')) {
                codeEditorInstance.refresh();
                setTimeout(() => { if (codeEditorInstance) codeEditorInstance.refresh(); }, 100);
            }
        });
      });
    
    parent$('#code-btn-undo').on('click', () => {
        if (isEditingCssBlockMode() && blockCodeEditorInstance) blockCodeEditorInstance.undo();
        else if (isFastTextMode) fastUndo();
        else if (codeEditorInstance) codeEditorInstance.undo();
    });
    parent$('#code-btn-redo').on('click', () => {
        if (isEditingCssBlockMode() && blockCodeEditorInstance) blockCodeEditorInstance.redo();
        else if (isFastTextMode) fastRedo();
        else if (codeEditorInstance) codeEditorInstance.redo();
    });
    parent$('#code-btn-search').on('click', () => { parent$('#code-search-bar-container').slideToggle(200); });
    
    parent$('#code-btn-reset').on('click', () => {
        if (confirm('确定要撤销本次打开编辑器后的所有修改，重置为初始状态吗？\n(这将会覆盖当前编辑器中的所有内容)')) {
            if (initialSessionCss !== null) {
                if (codeEditTargetType === 'theme') parent$(`#${NATIVE_CSS_TEXTAREA_ID}`).val(initialSessionCss);
                const ta = getFastTextarea();
                if (ta) {
                    ta.value = initialSessionCss;
                    resetFastHistory(initialSessionCss);
                }
                if (codeEditorInstance) {
                    codeEditorInstance.setValue(initialSessionCss);
                    checkBraces(codeEditorInstance);
                }
                lastSyncedCss = initialSessionCss;
                if (parent$(`#page-visual`).hasClass('active')) readAndRenderCSS();
                triggerSave();
                toastr.success('已重置为本次打开时的状态', 'CSS编辑器');
            }
        }
    });

    parent$('#code-scroll-btn').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const $icon = $(this).find('i');
        const isDown = $icon.hasClass('fa-arrow-down');
        if (isFastTextMode) {
            const ta = getFastTextarea();
            if (!ta) return;
            if (isDown) {
                ta.scrollTop = ta.scrollHeight;
                $icon.removeClass('fa-arrow-down').addClass('fa-arrow-up');
                $(this).attr('title', '回顶');
            } else {
                ta.scrollTop = 0;
                $icon.removeClass('fa-arrow-up').addClass('fa-arrow-down');
                $(this).attr('title', '回底');
            }
            return;
        }
        if (!codeEditorInstance) return;
        const info = codeEditorInstance.getScrollInfo();

        if (isDown) {
            codeEditorInstance.scrollTo(null, info.height);
            $icon.removeClass('fa-arrow-down').addClass('fa-arrow-up');
            $(this).attr('title', '回顶');
        } else {
            codeEditorInstance.scrollTo(null, 0);
            $icon.removeClass('fa-arrow-up').addClass('fa-arrow-down');
            $(this).attr('title', '回底');
        }
    });

    parent$('#code-btn-symbols').on('click', function() {
        parent$('#code-symbols-bar-container').slideToggle(200);
    });

    parent$('#code-symbols-bar').on('click', '.sym-btn, .sym-drop-item', function(e) {
        if ($(this).attr('id') === 'sym-more-btn') {
            parent$('#sym-more-dropdown').toggle();
            return;
        }
        parent$('#sym-more-dropdown').hide();
        
        const sym = $(this).attr('data-sym') || $(this).text().trim();
        if (isFastTextMode) {
            const ta = getFastTextarea();
            if (!ta || ta.readOnly) return;
            pushFastHistorySnapshot(ta, true);
            const start = ta.selectionStart || 0;
            const end = ta.selectionEnd || 0;
            const insertText = sym === '{}' ? '{\n  \n}' : sym;
            ta.value = ta.value.slice(0, start) + insertText + ta.value.slice(end);
            let cursorPos = start + insertText.length;
            if (sym === '{}') cursorPos = start + 4;
            else if (sym === '()' || sym === '[]' || sym === '""') cursorPos = start + 1;
            else if (sym === '/*  */') cursorPos = start + 3;
            ta.focus();
            try { ta.setSelectionRange(cursorPos, cursorPos); } catch (_) {}
            pushFastHistorySnapshot(ta, true);
            cachedCssCharLen = ta.value.length;
            updateCodeStatusBar(ta.value.length);
            return;
        }
        if (!codeEditorInstance) return;
        const doc = codeEditorInstance.getDoc();
        
        if (sym === '{}') {
            const cursor = doc.getCursor();
            const lineText = doc.getLine(cursor.line);
            const indentMatch = lineText.match(/^\s*/);
            const baseIndent = indentMatch ? indentMatch[0] : '';
            const tabSize = codeEditorInstance.getOption("indentUnit") || 4;
            const extraIndent = ' '.repeat(tabSize);

            doc.replaceSelection('{\n' + baseIndent + extraIndent + '\n' + baseIndent + '}');
            doc.setCursor({ line: cursor.line + 1, ch: baseIndent.length + tabSize });
        } else {
            const cursor = doc.getCursor();
            doc.replaceSelection(sym);
            if (sym === '()' || sym === '[]' || sym === '""') {
                doc.setCursor({line: cursor.line, ch: cursor.ch + 1});
            } else if (sym === '/*  */') {
                doc.setCursor({line: cursor.line, ch: cursor.ch + 3});
            }
        }
        if (!isMobile) codeEditorInstance.focus();
    });

    parent$('#visual-scroll-btn').off('click').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const container = parentDoc.getElementById(PALETTE_CONTAINER_ID);
        if (!container) return;
        const $icon = $(this).find('i');
        const isDown = $icon.hasClass('fa-arrow-down');

        if (isDown) {
            container.scrollTop = container.scrollHeight;
            $icon.removeClass('fa-arrow-down').addClass('fa-arrow-up');
            $(this).attr('title', '回顶');
        } else {
            container.scrollTop = 0;
            $icon.removeClass('fa-arrow-up').addClass('fa-arrow-down');
            $(this).attr('title', '回底');
        }
    });


    parent$('#visual-save-btn, #code-save-btn').on('click', triggerSave);
    lastActiveThemeName = getActiveTavernThemeName();
    updateActiveThemeTitle(lastActiveThemeName);
    parent$('#themes', parentDoc).off('change.quickcss_theme').on('change.quickcss_theme', () => {
        scheduleThemeSwitchSync();
    });
    if (window.parent.__USB_QCE_THEME_POLL_TIMER__) clearInterval(window.parent.__USB_QCE_THEME_POLL_TIMER__);
    window.parent.__USB_QCE_THEME_POLL_TIMER__ = setInterval(() => {
        try {
            const ov = parentDoc.getElementById(OVERLAY_ID);
            if (!ov || !ov.classList.contains('vce-active')) return;
            const curT = getActiveTavernThemeName();
            if (curT && (curT !== lastActiveThemeName || (editorBoundTheme && curT !== editorBoundTheme))) {
                scheduleThemeSwitchSync();
            }
        } catch (_) {}
    }, 800);
    setupMemoEvents(parent$, parentDoc);
    setupSearch(parent$, parentDoc);
    setupFloatingBase(parent$, parentDoc);

    const vp = window.parent.visualViewport || window.visualViewport;
    let vpResizeTimer = null;
    let lastVpKeyboardOpen = false;
    let lastVpAppliedHeight = 0;

    if (vp) {
        if (window.parent.__USB_QCE_VP_HANDLER__) {
            try { vp.removeEventListener('resize', window.parent.__USB_QCE_VP_HANDLER__); } catch (_) {}
        }
        const onVpResize = () => {
            if (!isMobile) return;
            const overlay = parentDoc.getElementById(OVERLAY_ID);
            const panel = parentDoc.getElementById(PANEL_ID);
            if (!overlay || !overlay.classList.contains('vce-active') || !panel) return;

            clearTimeout(vpResizeTimer);
            vpResizeTimer = setTimeout(() => {
                const ovNow = parentDoc.getElementById(OVERLAY_ID);
                if (!ovNow || !ovNow.classList.contains('vce-active')) return;
                const baseH = Math.max(window.parent.screen.height || 0, window.parent.innerHeight || 0);
                const isKbOpen = baseH > 0 && vp.height < baseH * 0.78;
                const targetH = Math.round(vp.height * 0.94);

                const isEditingCode = Boolean(
                    codeEditorInstance &&
                    window.parent.$(`#page-code`).hasClass('active') &&
                    codeEditorInstance.hasFocus()
                );
                if (isKbOpen) {
                    if (isEditingCode && (!lastVpKeyboardOpen || Math.abs(targetH - lastVpAppliedHeight) > 48)) {
                        lastVpKeyboardOpen = true;
                        lastVpAppliedHeight = targetH;
                        if (!isFullscreenMode) {
                            panel.style.height = targetH + 'px';
                            panel.style.top = '8px';
                        }
                        codeEditorInstance.refresh();
                        codeEditorInstance.scrollIntoView(codeEditorInstance.getCursor(), 40);
                    }
                } else if (lastVpKeyboardOpen) {
                    lastVpKeyboardOpen = false;
                    lastVpAppliedHeight = 0;
                    if (!isFullscreenMode) {
                        panel.style.height = hasUserResized && panel.dataset.userHeight ? panel.dataset.userHeight : (Math.round((window.parent.innerHeight || window.innerHeight) * 0.72) + 'px');
                        panel.style.top = hasUserResized && panel.dataset.userTop ? panel.dataset.userTop : '60px';
                    }
                    if (codeEditorInstance && window.parent.$(`#page-code`).hasClass('active')) {
                        codeEditorInstance.refresh();
                    }
                }
            }, 140);
        };
        window.parent.__USB_QCE_VP_HANDLER__ = onVpResize;
        vp.addEventListener('resize', onVpResize, { passive: true });
    }

    let winResizeTimer = null;
    let lastWinResizeWidth = window.parent.innerWidth || window.innerWidth;
    parent$(window.parent).off('resize.quickcss').on('resize.quickcss', () => {
        const screenWidth = window.parent.innerWidth || window.innerWidth;
        const overlay = parentDoc.getElementById(OVERLAY_ID);
        const panel = parentDoc.getElementById(PANEL_ID);
        const isPanelOpen = Boolean(overlay && overlay.classList.contains('vce-active'));

        // 移动端唤起/收起输入法只会改变高度，不改变宽度；此时直接跳过重排，彻底消除键盘弹出卡顿
        if (isMobile && Math.abs(screenWidth - lastWinResizeWidth) < 20) {
            return;
        }
        lastWinResizeWidth = screenWidth;

        clearTimeout(winResizeTimer);
        winResizeTimer = setTimeout(() => {
            const curW = window.parent.innerWidth || window.innerWidth;
            const curH = window.parent.innerHeight || window.innerHeight;
            const newIsSmallScreen = curW <= 850;
            const ball = parentDoc.getElementById(FLOATING_BALL_ID);

            if (!isCurrentlySmallScreen && newIsSmallScreen) {
                if (panel) desktopPanelState = { w: panel.style.width, h: panel.style.height, l: panel.style.left, t: panel.style.top };
                if (ball) desktopBallState = { l: ball.style.left, t: ball.style.top };
            } else if (isCurrentlySmallScreen && !newIsSmallScreen) {
                if (panel && hasUserResized) {
                    panel.style.width = desktopPanelState.w || '850px';
                    panel.style.height = desktopPanelState.h || '850px';
                    panel.style.left = desktopPanelState.l;
                    panel.style.top = desktopPanelState.t;
                }
                if (ball) {
                    ball.style.left = desktopBallState.l;
                    ball.style.top = desktopBallState.t;
                }
            }
            isCurrentlySmallScreen = newIsSmallScreen;

            if (panel && isPanelOpen && !isFullscreenMode) {
                if (!hasUserResized) {
                    autoFitPanelWidth();
                } else if (newIsSmallScreen) {
                    const rect = panel.getBoundingClientRect();
                    const currentWidth = parseInt(panel.style.width) || rect.width;
                    const currentHeight = parseInt(panel.style.height) || rect.height;

                    if (currentWidth > curW * 0.95) panel.style.width = (curW * 0.95) + 'px';
                    if (currentHeight > curH * 0.95) panel.style.height = (curH * 0.95) + 'px';

                    const newRect = panel.getBoundingClientRect();
                    if (newRect.left + newRect.width > curW) panel.style.left = Math.max(0, curW - newRect.width - 10) + 'px';
                    if (newRect.top + newRect.height > curH) panel.style.top = Math.max(0, curH - newRect.height - 10) + 'px';
                }
            }

            if (ball && !ball.classList.contains('hidden')) {
                if (ball.dataset.leftRatio !== undefined && ball.dataset.topRatio !== undefined && newIsSmallScreen) {
                    let newLeft = parseFloat(ball.dataset.leftRatio) * curW;
                    let newTop = parseFloat(ball.dataset.topRatio) * curH;
                    ball.style.left = Math.max(0, Math.min(newLeft, curW - 50)) + 'px';
                    ball.style.top = Math.max(0, Math.min(newTop, curH - 50)) + 'px';
                } else if (!hasUserResized && newIsSmallScreen) {
                    ball.style.left = (curW / 2 - 25) + 'px';
                    ball.style.top = (curH / 2 - 25) + 'px';
                }
            }

            if (isPanelOpen) {
                const $visibleDrops = window.parent.$('.vce-search-dropdown:visible');
                if ($visibleDrops.length) {
                    const $panelContent = window.parent.$('.panel-content');
                    if ($panelContent.length) {
                        $visibleDrops.css('max-height', Math.min(curH * 0.60, $panelContent.height() * 0.60) + 'px');
                    }
                }
            }
        }, 150);
    });
  }

  function setupFloatingBase(p$, pDoc) {
      const panel = pDoc.getElementById(PANEL_ID), topRow = panel.querySelector('.panel-top-row'), ball = pDoc.getElementById(FLOATING_BALL_ID);
      
      p$(`#${MINIMIZE_BUTTON_ID}`).on('click', e => {
          e.stopPropagation();
          closeCodeTargetMenu();
          blurActiveInput();
          if (isMobile && isCodeEditUnlocked) setCodeEditMode(false, false);
          if (codeEditorInstance) lastScrollInfo = codeEditorInstance.getScrollInfo();
          p$(`#${OVERLAY_ID}`).removeClass('vce-active');
          p$(ball).removeClass('hidden');
      });
      p$(`#${CLOSE_BUTTON_ID}`).on('click', e => {
          e.stopPropagation();
          closeCodeTargetMenu();
          blurActiveInput();
          if (isMobile && isCodeEditUnlocked) setCodeEditMode(false, false);
          if (codeEditorInstance) lastScrollInfo = codeEditorInstance.getScrollInfo();
          p$(`#${OVERLAY_ID}`).removeClass('vce-active');
          p$(ball).addClass('hidden');
      });
      
      const bindPanelDragListeners = () => {
          pDoc.addEventListener('mousemove', handleMove);
          pDoc.addEventListener('touchmove', handleMove, { passive: false });
          pDoc.addEventListener('mouseup', handleEnd);
          pDoc.addEventListener('touchend', handleEnd);
          pDoc.addEventListener('touchcancel', handleEnd);
      };
      const unbindPanelDragListeners = () => {
          pDoc.removeEventListener('mousemove', handleMove);
          pDoc.removeEventListener('touchmove', handleMove);
          pDoc.removeEventListener('mouseup', handleEnd);
          pDoc.removeEventListener('touchend', handleEnd);
          pDoc.removeEventListener('touchcancel', handleEnd);
      };
      let resizeBaseLeft = 0, resizeBaseTop = 0;
      let moveRafId = null;
      let pendingClientX = 0, pendingClientY = 0;
      const pWinRaf = window.parent.requestAnimationFrame ? window.parent.requestAnimationFrame.bind(window.parent) : (fn) => setTimeout(fn, 16);
      const pWinCancelRaf = window.parent.cancelAnimationFrame ? window.parent.cancelAnimationFrame.bind(window.parent) : clearTimeout;

      const flushMoveFrame = () => {
          moveRafId = null;
          if (isDragging) {
              panel.style.left = (pendingClientX - panelOffsetX) + 'px';
              panel.style.top = (pendingClientY - panelOffsetY) + 'px';
          } else if (isResizing) {
              const maxW = (window.parent.innerWidth || window.innerWidth) - resizeBaseLeft - 4;
              const maxH = (window.parent.innerHeight || window.innerHeight) - resizeBaseTop - 4;
              if (resizeDirection.includes('right') || resizeDirection.includes('corner')) {
                  panel.style.width = Math.max(300, Math.min(maxW, pendingClientX - resizeBaseLeft)) + 'px';
              }
              if (resizeDirection.includes('bottom') || resizeDirection.includes('corner')) {
                  panel.style.height = Math.max(240, Math.min(maxH, pendingClientY - resizeBaseTop)) + 'px';
              }
          }
      };

      const handleStart = e => {
          if (e.target.closest('button, .panel-tab')) return;
          isDragging = true; hasUserResized = true;
          const clientX = e.touches ? e.touches[0].clientX : e.clientX;
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          const rect = panel.getBoundingClientRect();
          panelOffsetX = clientX - rect.left; panelOffsetY = clientY - rect.top;
          panel.style.transition = 'none';
          panel.classList.add('vce-interacting');
          bindPanelDragListeners();
          if (!e.touches) e.preventDefault();
      };
      const handleMove = e => {
          if (!isDragging && !isResizing) return;
          pendingClientX = e.touches ? e.touches[0].clientX : e.clientX;
          pendingClientY = e.touches ? e.touches[0].clientY : e.clientY;
          if (e.touches) e.preventDefault();
          if (!moveRafId) moveRafId = pWinRaf(flushMoveFrame);
      };
      const handleEnd = () => {
          unbindPanelDragListeners();
          if (moveRafId) { pWinCancelRaf(moveRafId); moveRafId = null; }
          if (isDragging || isResizing) {
              const wasResizing = isResizing;
              isDragging = false;
              isResizing = false;
              panel.style.transition = '';
              panel.classList.remove('vce-interacting');
              panel.dataset.userLeft = panel.style.left;
              panel.dataset.userTop = panel.style.top;
              panel.dataset.userHeight = panel.style.height;
              if (wasResizing && codeEditorInstance && p$('#page-code').hasClass('active')) {
                  pWinRaf(() => { if (codeEditorInstance) codeEditorInstance.refresh(); });
              }
          }
      };
      topRow.addEventListener('mousedown', handleStart); topRow.addEventListener('touchstart', handleStart, { passive: true });
      
      const handles = panel.querySelectorAll('.resize-handle');
      handles.forEach(h => {
          const startResize = e => {
              isResizing = true; hasUserResized = true;
              resizeDirection = h.className.split(' ')[1];
              const rect = panel.getBoundingClientRect();
              resizeBaseLeft = rect.left;
              resizeBaseTop = rect.top;
              panel.style.transition = 'none';
              panel.classList.add('vce-interacting');
              bindPanelDragListeners();
              e.preventDefault(); e.stopPropagation();
          };
          h.addEventListener('mousedown', startResize); h.addEventListener('touchstart', startResize, { passive: false });
      });

      const bindBallDragListeners = () => {
          pDoc.addEventListener('mousemove', handleBallMove);
          pDoc.addEventListener('touchmove', handleBallMove, { passive: false });
          pDoc.addEventListener('mouseup', handleBallEnd);
          pDoc.addEventListener('touchend', handleBallEnd);
          pDoc.addEventListener('touchcancel', handleBallEnd);
      };
      const unbindBallDragListeners = () => {
          pDoc.removeEventListener('mousemove', handleBallMove);
          pDoc.removeEventListener('touchmove', handleBallMove);
          pDoc.removeEventListener('mouseup', handleBallEnd);
          pDoc.removeEventListener('touchend', handleBallEnd);
          pDoc.removeEventListener('touchcancel', handleBallEnd);
      };
      const handleBallStart = e => {
          e.stopPropagation();
          isBallDragging = true;
          ballStartX = e.touches ? e.touches[0].clientX : e.clientX;
          ballStartY = e.touches ? e.touches[0].clientY : e.clientY;
          const rect = ball.getBoundingClientRect();
          ballOffsetX = ballStartX - rect.left;
          ballOffsetY = ballStartY - rect.top;
          ball.style.transition = 'none';
          bindBallDragListeners();
      };

      const handleBallMove = e => {
          if (!isBallDragging) return;
          const clientX = e.touches ? e.touches[0].clientX : e.clientX;
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          if (Math.abs(clientX - ballStartX) > 5 || Math.abs(clientY - ballStartY) > 5) {
              ball.style.left = (clientX - ballOffsetX) + 'px';
              ball.style.top = (clientY - ballOffsetY) + 'px';
              if (e.touches) e.preventDefault();
          }
      };

      const handleBallEnd = e => {
          unbindBallDragListeners();
          if (e.target === ball || ball.contains(e.target)) {
              e.stopPropagation();
          }
          if (isBallDragging) {
              isBallDragging = false;
              ball.style.transition = '';
              ball.dataset.userLeft = ball.style.left;
              ball.dataset.userTop = ball.style.top;

              const screenWidth = window.parent.innerWidth || window.innerWidth;
              const screenHeight = window.parent.innerHeight || window.innerHeight;
              ball.dataset.leftRatio = parseFloat(ball.style.left) / screenWidth;
              ball.dataset.topRatio = parseFloat(ball.style.top) / screenHeight;
          }
      };

      ball.addEventListener('mousedown', handleBallStart);
      ball.addEventListener('touchstart', handleBallStart, { passive: true });

      p$(ball).on('click', e => {
          e.stopPropagation(); 
          e.preventDefault();
          const clientX = e.clientX || (e.changedTouches ? e.changedTouches[0].clientX : 0);
          const clientY = e.clientY || (e.changedTouches ? e.changedTouches[0].clientY : 0);
          if (clientX !== undefined && clientY !== undefined && (Math.abs(clientX - ballStartX) > 5 || Math.abs(clientY - ballStartY) > 5)) {
              return;
          }
          p$(ball).addClass('hidden'); 
          
          lastEditTime = Date.now();

          const screenWidth = window.parent.innerWidth || window.innerWidth;
          const screenHeight = window.parent.innerHeight || window.innerHeight;
          const rect = panel.getBoundingClientRect();
          const currentWidth = parseInt(panel.style.width) || 850;
          const currentHeight = parseInt(panel.style.height) || 600;
          let currentLeft = parseInt(panel.style.left) || rect.left;
          let currentTop = parseInt(panel.style.top) || rect.top;

          if (currentLeft + currentWidth > screenWidth) panel.style.left = Math.max(0, screenWidth - currentWidth - 10) + 'px';
          if (currentTop + currentHeight > screenHeight) panel.style.top = Math.max(0, screenHeight - currentHeight - 10) + 'px';

          blurActiveInput();
          p$(`#${OVERLAY_ID}`).addClass('vce-active');
          syncAllPanelsForThemeSwitch(false);
          if (!hasUserResized) autoFitPanelWidth();
          if (codeEditorInstance && p$('#page-code').hasClass('active')) {
              const pWin = window.parent || window;
              (pWin.requestAnimationFrame || setTimeout)(() => {
                  if (codeEditorInstance) {
                      codeEditorInstance.refresh();
                      if (lastScrollInfo) codeEditorInstance.scrollTo(lastScrollInfo.left, lastScrollInfo.top);
                  }
              });
          }
      });
  }
  
  function setupSearch(parent$, parentDoc) {
      const updateDropdownHeight = ($dropdown) => {
          const $panelContent = parent$('.panel-content');
          if ($panelContent.length) {
              const panelHeight = $panelContent.height();
              $dropdown.css({ 'max-height': Math.max(220, Math.min(panelHeight - 24, (window.parent.innerHeight || window.innerHeight) * 0.60, 620)) + 'px', 'overflow-y': 'auto', 'overflow-x': 'hidden', 'touch-action': 'pan-y' });
          }
      };

      const $vSearchInp = parent$('#visual-search-input'), $vSearchDrop = parent$('#visual-search-dropdown');
      $vSearchInp.on('input focus', function () {
          const q = $(this).val().trim().toLowerCase();
          $vSearchDrop.empty();
          if (!q) { $vSearchDrop.hide(); return; }
          updateDropdownHeight($vSearchDrop);
          const cards = parent$('.vce-card');
          let found = false;
          cards.each(function (idx) {
              const head = $(this).find('.vce-card-title-text').text();
              if (head.toLowerCase().includes(q)) {
                  found = true;
                  const highlight = head.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<span class="vce-highlight-text">$1</span>');
                  $vSearchDrop.append($(`<div class="vce-search-item" data-idx="${idx}">${highlight}</div>`));
              }
          });
          found ? $vSearchDrop.show() : $vSearchDrop.hide();
      });
      $vSearchInp.on('blur', () => setTimeout(() => $vSearchDrop.hide(), 300));

      $vSearchDrop.on('mousedown', '.vce-search-item', function (e) {
          e.preventDefault();
          const idx = $(this).data('idx'), $card = parent$('.vce-card').eq(idx), $area = parent$(`#${PALETTE_CONTAINER_ID}`);
          $vSearchInp.blur();
          if ($card.length && $area.length) {
              setTimeout(() => {
                  const topPos = $card.offset().top - $area.offset().top + $area.scrollTop();
                  $area[0].scrollTop = Math.max(0, topPos - 15);
                  $card.addClass('vce-flash-highlight');
                  setTimeout(() => $card.removeClass('vce-flash-highlight'), 1200);
              }, 10);
          }
          $vSearchDrop.hide();
      });

      const $cSearchInp = parent$('#code-search-input'), $cSearchDrop = parent$('#code-search-dropdown');
      let cSearchTimer = null;
      let cSearchComposing = false;
      const runCodeSearch = () => {
          const qRaw = ($cSearchInp.val() || '').trim();
          const q = qRaw.toLowerCase();
          const inIsoBlock = isEditingCssBlockMode();
          if (!q || (!inIsoBlock && !codeEditorInstance && !isFastTextMode)) { $cSearchDrop.empty().hide(); return; }
          updateDropdownHeight($cSearchDrop);
          const textLines = inIsoBlock
              ? getIsolatedBlockValue().split('\n')
              : (isFastTextMode ? (getFastTextarea()?.value || '').split('\n') : null);
          const totalLines = textLines ? textLines.length : codeEditorInstance.lineCount();
          const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const safeRegex = new RegExp(`(${qRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
          const htmlParts = [];
          let count = 0;
          for (let i = 0; i < totalLines; i++) {
              const rawLine = (textLines ? textLines[i] : codeEditorInstance.getLine(i)) || '';
              if (!rawLine) continue;
              // 超长 Base64 / 内联字体行仅检索前缀（变量名、选择器与 data:image 头），跳过几十 KB 的随机编码噪声
              let searchable = rawLine;
              if (rawLine.length > 500) {
                  const b64Pos = rawLine.indexOf('base64,');
                  searchable = b64Pos !== -1 ? rawLine.slice(0, Math.min(rawLine.length, b64Pos + 24)) : rawLine.slice(0, 500);
              }
              const matchIdx = searchable.toLowerCase().indexOf(q);
              if (matchIdx !== -1) {
                  let snippet = '';
                  if (searchable.length <= 140) {
                      snippet = searchable.trim() + (searchable.length < rawLine.length ? ' ...[Base64已省略]' : '');
                  } else {
                      const start = Math.max(0, matchIdx - 28);
                      const end = Math.min(searchable.length, start + 115);
                      snippet = (start > 0 ? '...' : '') + searchable.slice(start, end).trim() + (end < rawLine.length ? '...' : '');
                  }
                  const highlight = escHtml(snippet).replace(safeRegex, '<span class="vce-highlight-text">$1</span>');
                  htmlParts.push(`<div class="vce-search-item" data-line="${i}"><span class="vce-line-num">${i + 1}</span>${highlight}</div>`);
                  if (++count >= 50) break;
              }
          }
          if (count > 0) {
              $cSearchDrop.html(htmlParts.join('')).show();
          } else {
              $cSearchDrop.empty().hide();
          }
      };
      $cSearchInp.on('compositionstart', () => { cSearchComposing = true; });
      $cSearchInp.on('compositionend', () => {
          cSearchComposing = false;
          clearTimeout(cSearchTimer);
          cSearchTimer = setTimeout(runCodeSearch, 180);
      });
      $cSearchInp.on('input', function () {
          if (cSearchComposing) return;
          clearTimeout(cSearchTimer);
          cSearchTimer = setTimeout(runCodeSearch, 200);
      });
      $cSearchInp.on('focus', function () {
          if (!($cSearchInp.val() || '').trim()) return;
          clearTimeout(cSearchTimer);
          cSearchTimer = setTimeout(runCodeSearch, 220);
      });
      $cSearchInp.on('blur', () => setTimeout(() => { if (!$cSearchDrop.is(':hover') && !$cSearchDrop.data('touching')) $cSearchDrop.hide(); }, 500));
      $cSearchDrop.on('touchstart pointerdown', function() { $(this).data('touching', true); });
      $cSearchDrop.on('touchend touchcancel pointerup', function() { const drop = $(this); setTimeout(() => drop.data('touching', false), 700); });

      let activeCmHighlightLine = null;
      let activeCmHitMark = null;
      let jumpRelockTimers = [];
      let activeTaHlCleanup = null;
      let activeDismissCleanup = null;
      let activeDismissArmTimer = null;

      const clearAllSearchHighlights = () => {
          clearTimeout(activeDismissArmTimer);
          activeDismissArmTimer = null;
          if (typeof activeDismissCleanup === 'function') {
              try { activeDismissCleanup(); } catch (_) {}
              activeDismissCleanup = null;
          }
          if (typeof activeTaHlCleanup === 'function') {
              try { activeTaHlCleanup(); } catch (_) {}
              activeTaHlCleanup = null;
          }
          if (codeEditorInstance && activeCmHighlightLine !== null) {
              try { codeEditorInstance.removeLineClass(activeCmHighlightLine, 'background', 'cm-flash-highlight'); } catch (_) {}
              activeCmHighlightLine = null;
          }
          if (activeCmHitMark) {
              try { activeCmHitMark.clear(); } catch (_) {}
              activeCmHitMark = null;
          }
      };

      const armClickToDismissHighlight = (targetEl) => {
          if (!targetEl) return;
          activeDismissArmTimer = setTimeout(() => {
              const onDismissClick = () => clearAllSearchHighlights();
              targetEl.addEventListener('click', onDismissClick);
              activeDismissCleanup = () => {
                  targetEl.removeEventListener('click', onDismissClick);
              };
          }, 220);
      };

      const cancelJumpRelock = () => {
          jumpRelockTimers.forEach((t) => clearTimeout(t));
          jumpRelockTimers = [];
      };

      // 通用 textarea 精准行+关键词双高亮定位（同时服务于「极速模式」与「独立 CSS 块编辑」，滚动时 GPU 锁死跟随不消失不漂移）
      const jumpAndHighlightTextarea = (ta, line, q, isWrapped) => {
          if (!ta || !ta.parentElement) return;
          const txt = ta.value || '';
          const lineStart = getLineOffsetInText(txt, line);
          const lineEnd = txt.indexOf('\n', lineStart);
          const lineStr = txt.slice(lineStart, lineEnd === -1 ? txt.length : lineEnd);
          const ch = q ? lineStr.toLowerCase().indexOf(q.toLowerCase()) : -1;
          const cs = (window.parent || window).getComputedStyle(ta);
          const lh = parseFloat(cs.lineHeight) || ((appSettings.fontSize || 14) * 1.55);
          const padTop = parseFloat(cs.paddingTop) || 10;

          let rowTop = padTop + line * lh;
          let rowHeight = Math.max(20, Math.round(lh));
          let kwBox = null;

          // 用同字体、同内边距、同宽度的离屏镜像元素精确测量目标行与命中词的真实像素坐标
          try {
              const mirror = parentDoc.createElement('div');
              mirror.style.position = 'fixed';
              mirror.style.visibility = 'hidden';
              mirror.style.pointerEvents = 'none';
              mirror.style.top = '-99999px';
              mirror.style.left = '-99999px';
              mirror.style.boxSizing = 'border-box';
              mirror.style.width = isWrapped ? (ta.clientWidth + 'px') : 'max-content';
              mirror.style.paddingTop = cs.paddingTop;
              mirror.style.paddingRight = cs.paddingRight;
              mirror.style.paddingBottom = cs.paddingBottom;
              mirror.style.paddingLeft = cs.paddingLeft;
              mirror.style.fontFamily = cs.fontFamily;
              mirror.style.fontSize = cs.fontSize;
              mirror.style.fontWeight = cs.fontWeight;
              mirror.style.fontStyle = cs.fontStyle;
              mirror.style.lineHeight = cs.lineHeight;
              mirror.style.letterSpacing = cs.letterSpacing;
              mirror.style.tabSize = cs.tabSize || '2';
              mirror.style.whiteSpace = isWrapped ? 'pre-wrap' : 'pre';
              mirror.style.wordBreak = isWrapped ? 'break-word' : 'normal';
              mirror.style.overflowWrap = isWrapped ? 'break-word' : 'normal';
              mirror.style.border = 'none';

              if (lineStart > 0) {
                  mirror.appendChild(parentDoc.createTextNode(txt.slice(0, lineStart)));
              }
              const rowSpan = parentDoc.createElement('span');
              let kwSpan = null;
              if (ch >= 0 && q.length > 0) {
                  if (ch > 0) rowSpan.appendChild(parentDoc.createTextNode(lineStr.slice(0, ch)));
                  kwSpan = parentDoc.createElement('span');
                  kwSpan.textContent = lineStr.slice(ch, ch + q.length);
                  rowSpan.appendChild(kwSpan);
                  if (ch + q.length < lineStr.length) {
                      rowSpan.appendChild(parentDoc.createTextNode(lineStr.slice(ch + q.length)));
                  }
              } else {
                  rowSpan.textContent = lineStr.length > 0 ? lineStr : ' ';
              }
              mirror.appendChild(rowSpan);
              parentDoc.body.appendChild(mirror);

              const mRect = mirror.getBoundingClientRect();
              const rRect = rowSpan.getBoundingClientRect();
              if (rRect && rRect.height > 0) {
                  rowTop = rRect.top - mRect.top;
                  rowHeight = Math.max(20, Math.round(rRect.height));
              }
              if (kwSpan) {
                  const kRect = kwSpan.getBoundingClientRect();
                  if (kRect && kRect.width > 0 && kRect.height > 0) {
                      kwBox = {
                          left: kRect.left - mRect.left,
                          top: kRect.top - mRect.top,
                          width: kRect.width,
                          height: kRect.height,
                      };
                  }
              }
              mirror.remove();
          } catch (_) {}

          // 创建裁剪遮罩容器（精准覆盖在 textarea 可视区上，GPU translate3d 同步跟随 scrollTop / scrollLeft）
          const clipEl = parentDoc.createElement('div');
          clipEl.className = 'vce-ta-hl-clip';
          const layerEl = parentDoc.createElement('div');
          layerEl.className = 'vce-ta-hl-layer';
          const rowEl = parentDoc.createElement('div');
          rowEl.className = 'vce-ta-hl-row';
          rowEl.style.top = rowTop + 'px';
          rowEl.style.height = rowHeight + 'px';
          rowEl.style.width = Math.max(ta.scrollWidth || ta.clientWidth, ta.clientWidth) + 'px';
          layerEl.appendChild(rowEl);

          if (kwBox) {
              const kwEl = parentDoc.createElement('div');
              kwEl.className = 'vce-ta-hl-kw';
              kwEl.style.left = kwBox.left + 'px';
              kwEl.style.top = kwBox.top + 'px';
              kwEl.style.width = kwBox.width + 'px';
              kwEl.style.height = kwBox.height + 'px';
              layerEl.appendChild(kwEl);
          }

          clipEl.appendChild(layerEl);
          ta.parentElement.appendChild(clipEl);

          const syncClipGeometry = () => {
              clipEl.style.display = 'block';
              clipEl.style.top = ta.offsetTop + 'px';
              clipEl.style.left = ta.offsetLeft + 'px';
              clipEl.style.width = ta.clientWidth + 'px';
              clipEl.style.height = ta.clientHeight + 'px';
              layerEl.style.transform = `translate3d(${-ta.scrollLeft}px, ${-ta.scrollTop}px, 0)`;
          };

          const onTaScroll = () => {
              layerEl.style.transform = `translate3d(${-ta.scrollLeft}px, ${-ta.scrollTop}px, 0)`;
          };
          const onTaInput = () => clearAllSearchHighlights();
          const onUserTouch = () => cancelJumpRelock();

          ta.addEventListener('scroll', onTaScroll, { passive: true });
          ta.addEventListener('input', onTaInput, { once: true });
          ta.addEventListener('touchstart', onUserTouch, { passive: true, once: true });
          ta.addEventListener('wheel', onUserTouch, { passive: true, once: true });

          activeTaHlCleanup = () => {
              ta.removeEventListener('scroll', onTaScroll);
              ta.removeEventListener('input', onTaInput);
              try { clipEl.remove(); } catch (_) {}
          };

          const scrollTaToTarget = () => {
              ta.scrollTop = Math.max(0, rowTop - Math.round(ta.clientHeight * 0.25));
              if (!isWrapped && kwBox && kwBox.left > ta.clientWidth * 0.7) {
                  ta.scrollLeft = Math.max(0, kwBox.left - Math.round(ta.clientWidth * 0.2));
              }
              syncClipGeometry();
          };

          scrollTaToTarget();
          // 防止手机键盘回缩导致视图高度变化：在键盘收起动画期间自动重新对齐容器尺寸与滚动位置
          jumpRelockTimers = [
              setTimeout(scrollTaToTarget, 180),
              setTimeout(scrollTaToTarget, 380),
              setTimeout(scrollTaToTarget, 600),
          ];
          if (!ta.readOnly && !isMobile && ch >= 0) {
              ta.focus();
              try { ta.setSelectionRange(lineStart + ch, lineStart + ch + q.length); } catch (_) {}
          }
          armClickToDismissHighlight(ta);
      };

      $cSearchDrop.on('mousedown', '.vce-search-item', function (e) {
          e.preventDefault();
          const line = parseInt($(this).data('line'), 10) || 0;
          const q = $cSearchInp.val().trim();
          $cSearchInp.blur();
          blurActiveInput();
          $cSearchDrop.hide();
          clearAllSearchHighlights();
          cancelJumpRelock();

          if (isEditingCssBlockMode()) {
              if (blockCodeEditorInstance) {
                  const bLineText = blockCodeEditorInstance.getLine(line) || '';
                  const bCh = Math.max(0, bLineText.toLowerCase().indexOf(q.toLowerCase()));
                  const scrollBlkCm = () => {
                      if (!blockCodeEditorInstance) return;
                      blockCodeEditorInstance.refresh();
                      const coords = blockCodeEditorInstance.charCoords({ line: line, ch: 0 }, 'local');
                      const scrollerH = blockCodeEditorInstance.getScrollInfo().clientHeight || 200;
                      blockCodeEditorInstance.scrollTo(null, Math.max(0, coords.top - Math.round(scrollerH * 0.25)));
                  };
                  const bWrap = blockCodeEditorInstance.getWrapperElement();
                  if (bWrap) {
                      const onUserTouchB = () => cancelJumpRelock();
                      bWrap.addEventListener('touchstart', onUserTouchB, { passive: true, once: true });
                      bWrap.addEventListener('wheel', onUserTouchB, { passive: true, once: true });
                  }
                  blockCodeEditorInstance.setSelection({ line: line, ch: bCh }, { line: line, ch: bCh + q.length }, { scroll: false });
                  scrollBlkCm();
                  jumpRelockTimers = [setTimeout(scrollBlkCm, 180), setTimeout(scrollBlkCm, 380), setTimeout(scrollBlkCm, 600)];
                  blockCodeEditorInstance.addLineClass(line, 'background', 'cm-flash-highlight');
                  let bHitMark = null;
                  if (q.length > 0) {
                      bHitMark = blockCodeEditorInstance.getDoc().markText(
                          { line: line, ch: bCh },
                          { line: line, ch: bCh + q.length },
                          { className: 'cm-search-hit-mark' }
                      );
                  }
                  activeTaHlCleanup = () => {
                      try { blockCodeEditorInstance.removeLineClass(line, 'background', 'cm-flash-highlight'); } catch (_) {}
                      if (bHitMark) { try { bHitMark.clear(); } catch (_) {} }
                  };
                  armClickToDismissHighlight(bWrap);
                  return;
              }
              jumpAndHighlightTextarea(getIsolatedBlockTextarea(), line, q, true);
              return;
          }

          if (isFastTextMode) {
              jumpAndHighlightTextarea(getFastTextarea(), line, q, isCodeLineWrap);
              return;
          }

          if (!codeEditorInstance) return;
          const lineText = codeEditorInstance.getLine(line) || '';
          const ch = Math.max(0, lineText.toLowerCase().indexOf(q.toLowerCase()));
          const scrollCmToTarget = () => {
              if (!codeEditorInstance) return;
              codeEditorInstance.refresh();
              const coords = codeEditorInstance.charCoords({ line: line, ch: 0 }, 'local');
              const scrollerH = codeEditorInstance.getScrollInfo().clientHeight || 200;
              codeEditorInstance.scrollTo(null, Math.max(0, coords.top - Math.round(scrollerH * 0.25)));
          };

          const cmWrapper = codeEditorInstance.getWrapperElement();
          if (cmWrapper) {
              const onUserTouchCm = () => cancelJumpRelock();
              cmWrapper.addEventListener('touchstart', onUserTouchCm, { passive: true, once: true });
              cmWrapper.addEventListener('wheel', onUserTouchCm, { passive: true, once: true });
          }

          codeEditorInstance.setSelection({ line: line, ch: ch }, { line: line, ch: ch + q.length }, { scroll: false });
          scrollCmToTarget();
          // 防止手机键盘回缩导致视图移位：在键盘收起后自动重新锚定到目标行
          jumpRelockTimers = [
              setTimeout(scrollCmToTarget, 180),
              setTimeout(scrollCmToTarget, 380),
              setTimeout(scrollCmToTarget, 600),
          ];

          if (!isMobile && window.innerWidth >= 768) codeEditorInstance.focus();
          activeCmHighlightLine = line;
          codeEditorInstance.addLineClass(line, 'background', 'cm-flash-highlight');
          if (q.length > 0) {
              activeCmHitMark = codeEditorInstance.getDoc().markText(
                  { line: line, ch: ch },
                  { line: line, ch: ch + q.length },
                  { className: 'cm-search-hit-mark' }
              );
          }
          armClickToDismissHighlight(cmWrapper);
      });

      const $mSearchInp = parent$('#memo-search-input'), $mSearchDrop = parent$('#memo-search-dropdown');
      $mSearchInp.on('input focus', function () {
          const q = $(this).val().trim().toLowerCase();
          $mSearchDrop.empty();
          if (!q) { $mSearchDrop.hide(); return; }
          updateDropdownHeight($mSearchDrop);
          let count = 0;
          
          function searchNodes(list, pathInfo) {
              for (let node of list) {
                  let currentPath = { ...pathInfo };
                  if (node.type === 'category') currentPath.catTitle = node.title;
                  if (node.type === 'subcategory') currentPath.subTitle = node.title;
                  
                  if (node.type === 'item') {
                      const title = node.name || '';
                      const content = String(node.content || '');
                      
                      if (title.toLowerCase().includes(q) || content.toLowerCase().includes(q)) {
                          let headerStr = currentPath.catTitle || '';
                          if (currentPath.subTitle) headerStr += ` | ${currentPath.subTitle}`;
                          
                          let safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                          let hlTitle = safeTitle.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<span class="vce-highlight-text">$1</span>');
                          
                          let contentSnippet = content.replace(/\n/g, ' ').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                          let matchIdx = contentSnippet.toLowerCase().indexOf(q);
                          if (matchIdx > -1) {
                              let start = Math.max(0, matchIdx - 15);
                              contentSnippet = (start > 0 ? '...' : '') + contentSnippet.substring(start, start + 40) + (contentSnippet.length > start + 40 ? '...' : '');
                          } else {
                              contentSnippet = contentSnippet.substring(0, 40) + (contentSnippet.length > 40 ? '...' : '');
                          }
                          let hlContent = contentSnippet.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<span class="vce-highlight-text">$1</span>');
                          
                          let topHtml = `<div style="font-size:calc(var(--ui-font-size) - 1px);color:#a1a1aa;margin-bottom:4px;">${headerStr}</div>`;
                          let divider = `<div style="height:1px;background:#333336;margin:4px 0;"></div>`;
                          let botHtml = `<div style="font-size:var(--ui-font-size);color:#ececec;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span style="color:#5c8cff;">[${hlTitle}]</span> <span style="color:#a1a1aa;">${hlContent}</span></div>`;

                          $mSearchDrop.append($(`<div class="vce-search-item" data-id="${node.id}" style="padding:10px;">${topHtml}${divider}${botHtml}</div>`));
                          if (++count >= 100) return;
                      }
                  }

                  if (node.children) {
                      searchNodes(node.children, currentPath);
                  }
                  if (count >= 100) return;
              }
          }
          searchNodes(memoData, {});
          count > 0 ? $mSearchDrop.show() : $mSearchDrop.hide();
      });
      $mSearchInp.on('blur', () => setTimeout(() => $mSearchDrop.hide(), 300));

      $mSearchDrop.on('mousedown', '.vce-search-item', function (e) {
          e.preventDefault();
          const id = $(this).data('id');
          $mSearchInp.blur();
          $mSearchDrop.hide();
          
          let pathNodes = [];
          let found = false;
          function traverse(list) {
              for (let node of list) {
                  pathNodes.push(node);
                  if (node.id === id) { found = true; return; }
                  if (node.children) { traverse(node.children); if (found) return; }
                  pathNodes.pop();
              }
          }
          traverse(memoData);
          if (found) {
              pathNodes.forEach(n => n.collapsed = false);
              saveMemoData();
              renderMemo();
          }
          
          setTimeout(() => {
              const $area = parent$(`#${MEMO_CONTAINER_ID}`);
              const $el = $area.find(`[data-id="${id}"]`);
              if ($el.length && $area.length) {
                  const topPos = $el.offset().top - $area.offset().top + $area.scrollTop();
                  $area[0].scrollTop = Math.max(0, topPos - 15);
                  const targetBlock = $el.hasClass('memo-item-row') ? $el : $el.children('.memo-cat-header, .memo-sub-header');
                  targetBlock.addClass('vce-flash-highlight');
                  setTimeout(() => targetBlock.removeClass('vce-flash-highlight'), 1200);
              }
          }, 10);
      });

      parent$(parentDoc).off('click.quickcss').on('click.quickcss', e => {
          if (!parent$(e.target).closest('#quick-css-panel .vce-search-wrapper, #quick-css-panel #sym-more-btn').length) { 
              $vSearchDrop.hide(); 
              $cSearchDrop.hide(); 
              if ($mSearchDrop) $mSearchDrop.hide();
              parent$('#sym-more-dropdown').hide();
          }
      });
  }


  const fusedInstances = {};
  const fusedModuleDefs = {};
  let fusedApi = null;

  function ensureFusedMounted(key) {
    if (fusedInstances[key]) return;
    const def = fusedModuleDefs[key];
    if (!def || !fusedApi) return;
    const pDoc = fusedApi.doc;
    const slot = pDoc.getElementById(def.slotId);
    if (!slot) return;
    slot.innerHTML = '';
    const inst = def.mod.mount(fusedApi);
    if (inst && inst.pane) {
      slot.appendChild(inst.pane);
      fusedInstances[key] = inst;
      const rBtn = pDoc.getElementById(def.refreshBtnId);
      if (rBtn && typeof inst.onRefresh === 'function') {
        rBtn.onclick = () => inst.onRefresh();
      }
    }
  }

  function mountFusedModules() {
    const pWin = window.parent || window;
    const pDoc = pWin.document || document;

    const api = {
      win: pWin,
      doc: pDoc,
      ctx: () => (pWin.SillyTavern && typeof pWin.SillyTavern.getContext === 'function') ? pWin.SillyTavern.getContext() : null,
      h(tag, cls, text) {
        const el = pDoc.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined && text !== null) el.textContent = String(text);
        return el;
      },
      toast(msg) {
        try {
          const t = pWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
          if (t && typeof t.info === 'function') t.info(msg, '美化工作台');
        } catch (_) {}
      },
      registerStyle(id, css) {
        const sid = 'usb-fused-style-' + id;
        let st = pDoc.getElementById(sid);
        if (!st) {
          st = pDoc.createElement('style');
          st.id = sid;
          (pDoc.head || pDoc.documentElement).appendChild(st);
        }
        st.textContent = css;
      },
      showPopup(opts) {
        if (opts && opts.content) {
          if (confirm(opts.title || '确认执行此操作？')) {
            const okBtn = opts.content.querySelector('.is-primary');
            if (okBtn) okBtn.click();
          }
        }
      },
      closePopup() {},
    };

    api.getModuleInstance = (key) => {
      ensureFusedMounted(key);
      return fusedInstances[key] || null;
    };

    const slotMap = {
      'usb-media-swapper': { slotId: 'usb-slot-media', key: 'media', refreshBtnId: 'usb-media-refresh-btn' },
      'theme-bg-binder': { slotId: 'usb-slot-bg-hidden', key: 'bg', refreshBtnId: null },
      'batch-theme-import': { slotId: 'usb-slot-themes', key: 'themes', refreshBtnId: 'usb-themes-refresh-btn' },
    };

    fusedApi = api;
    const host = {
      registerModule(mod) {
        const cfg = slotMap[mod.id];
        if (!cfg) return;
        fusedModuleDefs[cfg.key] = { ...cfg, mod };
        // 后台挂载需要自动生效的逻辑（背景绑定、图源覆写、角色卡自动换肤），其 UI 渲染均延迟到打开对应标签页时
        if (cfg.key === 'bg' || cfg.key === 'media' || cfg.key === 'themes') {
          ensureFusedMounted(cfg.key);
        }
      }
    };

    // 注册 3 大融合模块到统一工作台面板
    // --- 模块 1：主题 · 角色 · 背景融合管理中心 (batch-theme-import v5.0) ---
    (function () {
      host.registerModule({
    id: 'batch-theme-import',
    tabId: 'mod_batch_theme_import',
    label: '主题中心',
    zhLabel: '主题 · 角色 · 背景中心',
    version: '5.0',

    mount(api) {
      const { h, toast, showPopup, closePopup, registerStyle, ctx, win, doc, getModuleInstance } = api;

      const stWin =
        (win && win.SillyTavern) ? win :
        (window.SillyTavern ? window :
        (window.parent && window.parent.SillyTavern ? window.parent :
        (window.top && window.top.SillyTavern ? window.top : (win || window))));
      const stDoc = stWin.document || doc || document;
      const storage = stWin.localStorage || localStorage;

      if (typeof stWin.__USB_CHAR_BIND_CLEANUP__ === 'function') {
        try { stWin.__USB_CHAR_BIND_CLEANUP__(); } catch (_) {}
      }

      const THEME_META_KEY = 'USB_BTI_ThemeMeta_v1';
      const CHAR_BIND_KEY = 'USB_BTI_CharBindings_v1';
      const BG_CONFIG_KEY = 'ST_Theme_BG_Binder_Config_v1';
      const CSS_LIB_KEY = 'USB_BTI_CSS_Library_v1';
      const SCRIPT_BIND_KEY = 'USB_BTI_ScriptBindings_v1';
      const SELF_SCRIPT_ID = '0ea3dee0-4f52-40d3-87fa-330b4cfec1a9';

      function loadScriptBindStore() {
        const fallback = { enabled: true, autoDisableOnLeave: true, bindings: {} };
        try {
          const raw = storage.getItem(SCRIPT_BIND_KEY);
          if (!raw) return fallback;
          const obj = JSON.parse(raw);
          if (!obj || typeof obj !== 'object') return fallback;
          return {
            enabled: obj.enabled !== false,
            autoDisableOnLeave: obj.autoDisableOnLeave !== false,
            bindings: obj.bindings && typeof obj.bindings === 'object' ? obj.bindings : {},
          };
        } catch {
          return fallback;
        }
      }

      let scriptBindStore = loadScriptBindStore();
      function saveScriptBindStore() {
        try { storage.setItem(SCRIPT_BIND_KEY, JSON.stringify(scriptBindStore)); } catch {}
      }
      function getScriptNameMap(scripts) {
        const m = new Map();
        (scripts || []).forEach((s) => {
          if (s && s.id) m.set(s.id, s.name || s.id);
        });
        return m;
      }
      function pruneStaleScriptBindings(existingIds) {
        if (!(existingIds instanceof Set)) return false;
        const map = scriptBindStore.bindings || {};
        let changed = false;
        Object.keys(map).forEach((tName) => {
          if (!Array.isArray(map[tName])) {
            delete map[tName];
            changed = true;
            return;
          }
          const next = map[tName].filter((sid) => sid && existingIds.has(sid));
          if (next.length !== map[tName].length) {
            changed = true;
            if (next.length) map[tName] = next;
            else delete map[tName];
          }
        });
        if (changed) saveScriptBindStore();
        return changed;
      }

      // 读取酒馆助手（JS-Slash-Runner / TavernHelper）中的全部脚本（自动排除美化工作台自身）
      function discoverTavernScripts() {
        const list = [];
        const seen = new Set();
        const pushScript = (id, name, enabled, refObj, source) => {
          const sid = String(id || '').trim();
          const sname = String(name || sid || '未命名脚本').trim();
          if (!sid || sid === SELF_SCRIPT_ID || sname.includes('美化工作台')) return;
          if (seen.has(sid)) return;
          seen.add(sid);
          list.push({ id: sid, name: sname, enabled: Boolean(enabled), refObj: refObj || null, source: source || 'settings' });
        };

        const st = getSTContext();
        const extSets = (st && st.extensionSettings) || stWin.extension_settings || {};
        const candidates = [
          extSets.js_slash_runner && extSets.js_slash_runner.script && extSets.js_slash_runner.script.scripts,
          extSets.js_slash_runner && extSets.js_slash_runner.scripts,
          extSets.tavern_helper && extSets.tavern_helper.script && extSets.tavern_helper.script.scripts,
          extSets.tavern_helper && extSets.tavern_helper.scripts,
          extSets.TavernHelper && extSets.TavernHelper.scripts,
        ];
        const walkTree = (arr, src) => {
          if (!Array.isArray(arr)) return;
          for (let i = 0; i < arr.length; i++) {
            const node = arr[i];
            if (!node || typeof node !== 'object') continue;
            if (Array.isArray(node.scripts)) {
              walkTree(node.scripts, src);
            } else if (Array.isArray(node.children)) {
              walkTree(node.children, src);
            } else if (node.type === 'script' || node.content !== undefined || node.id) {
              pushScript(node.id || node.name, node.name || node.id, node.enabled, node, src);
            }
          }
        };
        candidates.forEach((c) => walkTree(c, 'ext_settings'));

        // 优先从当前 iframe 与父窗口的 TavernHelper 全局对象读取（覆盖 global / preset / character 全部作用域）
        const thList = [window.TavernHelper, stWin.TavernHelper].filter(Boolean);
        for (let i = 0; i < thList.length; i++) {
          const th = thList[i];
          if (typeof th.getScriptTrees !== 'function') continue;
          const scopes = [undefined, { type: 'global' }, { type: 'preset' }, { type: 'character' }];
          scopes.forEach((opt) => {
            try {
              const trees = opt ? th.getScriptTrees(opt) : th.getScriptTrees();
              walkTree(trees, 'th_api');
            } catch (_) {}
          });
          break;
        }

        const aliveIds = new Set(list.map((s) => s.id));
        if (scriptBindStore && scriptBindStore.bindings && Object.keys(scriptBindStore.bindings).length > 0) {
          pruneStaleScriptBindings(aliveIds);
        }
        return list;
      }

      function clickTavernHelperDomSwitch(scriptId, scriptName, nextState) {
        try {
          const isSwitchOn = (el) => {
            if (!el) return null;
            if (el.tagName === 'INPUT' && el.type === 'checkbox') return Boolean(el.checked);
            const aria = el.getAttribute('aria-checked');
            if (aria === 'true' || aria === 'false') return aria === 'true';
            const ds = el.getAttribute('data-state');
            if (ds === 'checked' || ds === 'unchecked') return ds === 'checked';
            return null;
          };

          const safeId = String(scriptId || '').replace(/"/g, '\"');
          const direct = safeId
            ? stDoc.querySelector(`[data-script-id="${safeId}"] button[role="switch"], [data-script-id="${safeId}"] input[type="checkbox"], [data-id="${safeId}"] button[role="switch"], [data-id="${safeId}"] input[type="checkbox"]`)
            : null;
          if (direct) {
            const cur = isSwitchOn(direct);
            if (cur !== null && cur !== nextState) {
              direct.click();
              return true;
            }
            return false;
          }

          // 按脚本名精确匹配酒馆助手 Vue 列表中的对应行及其开关按钮（兼容全局脚本与预设脚本）
          if (!scriptName) return false;
          const cleanName = String(scriptName).trim();
          const root =
            stDoc.querySelector('#extensions_settings2, #extensions_settings') ||
            stDoc.body;
          if (!root) return false;

          const switches = root.querySelectorAll('button[role="switch"], input[type="checkbox"][role="switch"]');
          for (let i = 0; i < switches.length; i++) {
            const sw = switches[i];
            let row = sw.parentElement;
            for (let depth = 0; depth < 4 && row; depth++) {
              const txt = (row.textContent || '').trim();
              if (txt && txt.includes(cleanName) && txt.length < cleanName.length + 40) {
                const cur = isSwitchOn(sw);
                if (cur !== null && cur !== nextState) {
                  sw.click();
                  return true;
                }
                return false;
              }
              row = row.parentElement;
            }
          }
        } catch (_) {}
        return false;
      }

      function setTavernScriptEnabled(scriptId, enabled) {
        const scripts = discoverTavernScripts();
        const target = scripts.find((s) => s.id === scriptId);
        if (!target) return false;
        const nextState = Boolean(enabled);
        const changed = target.enabled !== nextState;

        const cloneAndUpdate = (arr) => {
          if (!Array.isArray(arr)) return { list: arr, hit: false };
          let hit = false;
          const next = arr.map((n) => {
            if (!n || typeof n !== 'object') return n;
            if (Array.isArray(n.scripts)) {
              const sub = cloneAndUpdate(n.scripts);
              if (sub.hit) { hit = true; return { ...n, scripts: sub.list }; }
              return n;
            }
            if (Array.isArray(n.children)) {
              const sub = cloneAndUpdate(n.children);
              if (sub.hit) { hit = true; return { ...n, children: sub.list }; }
              return n;
            }
            if (String(n.id || n.name || '') === scriptId || (target.name && String(n.name || '') === target.name)) {
              hit = true;
              return { ...n, enabled: nextState };
            }
            return n;
          });
          return { list: next, hit };
        };

        const walkMutate = (arr) => {
          if (!Array.isArray(arr)) return;
          for (let i = 0; i < arr.length; i++) {
            const n = arr[i];
            if (!n || typeof n !== 'object') continue;
            if (Array.isArray(n.scripts)) walkMutate(n.scripts);
            else if (Array.isArray(n.children)) walkMutate(n.children);
            else if (String(n.id || n.name || '') === scriptId) {
              n.enabled = nextState;
            }
          }
        };

        // 1) 直接模拟点击酒馆助手 Vue 界面中的原生开关（最稳：自动同步 Pinia、UI 开关、卸载/挂载脚本与保存）
        const domClicked = clickTavernHelperDomSwitch(scriptId, target.name, nextState);

        // 2) 调用酒馆助手官方响应式 API（遍历 global / preset / character 作用域，返回新数组触发响应）
        if (!domClicked) {
          const th = window.TavernHelper || stWin.TavernHelper || null;
          if (th) {
            const scopes = [{ type: 'global' }, { type: 'preset' }, { type: 'character' }, undefined];
            for (let i = 0; i < scopes.length; i++) {
              const opt = scopes[i];
              try {
                if (typeof th.updateScriptTreesWith === 'function') {
                  let didHit = false;
                  const updater = (trees) => {
                    const res = cloneAndUpdate(trees);
                    didHit = res.hit;
                    return res.hit ? res.list : trees;
                  };
                  if (opt) th.updateScriptTreesWith(updater, opt);
                  else th.updateScriptTreesWith(updater);
                  if (didHit) break;
                } else if (typeof th.getScriptTrees === 'function' && typeof th.replaceScriptTrees === 'function') {
                  const trees = opt ? th.getScriptTrees(opt) : th.getScriptTrees();
                  const res = cloneAndUpdate(trees);
                  if (res.hit) {
                    if (opt) th.replaceScriptTrees(res.list, opt);
                    else th.replaceScriptTrees(res.list);
                    break;
                  }
                }
              } catch (_) {}
            }
          }
        }

        // 3) 同步写入 extensionSettings 中所有可能的脚本树引用
        try {
          const st = getSTContext();
          const extSets = (st && st.extensionSettings) || stWin.extension_settings || {};
          [
            extSets.js_slash_runner && extSets.js_slash_runner.script && extSets.js_slash_runner.script.scripts,
            extSets.js_slash_runner && extSets.js_slash_runner.scripts,
            extSets.tavern_helper && extSets.tavern_helper.script && extSets.tavern_helper.script.scripts,
            extSets.tavern_helper && extSets.tavern_helper.scripts,
            extSets.TavernHelper && extSets.TavernHelper.scripts,
          ].forEach((c) => walkMutate(c));
        } catch (_) {}
        if (target.refObj && typeof target.refObj === 'object') {
          target.refObj.enabled = nextState;
        }

        // 4) 关闭脚本时，主动卸载可能残留的脚本 iframe
        if (!nextState) {
          try {
            const safeId = scriptId.replace(/"/g, '\"');
            stDoc.querySelectorAll(
              `iframe[id*="${safeId}"], iframe[data-script-id="${safeId}"], iframe[name*="${safeId}"]`
            ).forEach((ifr) => {
              try { ifr.remove(); } catch (_) {}
            });
          } catch (_) {}
        }

        try {
          if (typeof stWin.saveSettingsDebounced === 'function') stWin.saveSettingsDebounced();
        } catch (_) {}
        return changed || domClicked;
      }

      let lastScriptSyncTheme = '';
      let scriptThemeSyncTimer = null;
      function syncScriptsForTheme(newThemeName, { showNotice = false } = {}) {
        scriptBindStore = loadScriptBindStore();
        const cleanTheme = extractThemeName(newThemeName);
        if (!scriptBindStore.enabled || !cleanTheme) return;
        lastScriptSyncTheme = cleanTheme;

        const map = scriptBindStore.bindings || {};
        const nextBound = Array.isArray(map[cleanTheme]) ? map[cleanTheme] : [];

        // 收集所有被任意美化绑定过的「受管脚本」：切到未绑定它们的美化时，全部自动关闭
        const allManagedIds = new Set();
        Object.keys(map).forEach((tName) => {
          if (Array.isArray(map[tName])) {
            map[tName].forEach((sid) => { if (sid) allManagedIds.add(sid); });
          }
        });

        let onCnt = 0, offCnt = 0;
        if (scriptBindStore.autoDisableOnLeave) {
          allManagedIds.forEach((sid) => {
            if (!nextBound.includes(sid) && setTavernScriptEnabled(sid, false)) offCnt++;
          });
        }
        nextBound.forEach((sid) => {
          if (setTavernScriptEnabled(sid, true)) onCnt++;
        });
        if (showNotice && (onCnt > 0 || offCnt > 0)) {
          toast(`主题脚本联动：开启 ${onCnt} 个，关闭 ${offCnt} 个`);
        }
      }

      const CAT_ALL = '__ALL__';
      const CAT_UNCATEGORIZED = '__UNCAT__';

      // --- 手动上传超轻量主题缩略图引擎（IndexedDB Blob 存储 + 严格 <= 20KB 压缩 + 面板内居中大图 + 分片备份接口） ---
      const THUMB_DB_NAME = 'USB_ThemeThumbs_DB_v1';
      const THUMB_STORE = 'thumbs';
      const THUMB_MAX_BYTES = 20 * 1024;
      let thumbDbPromise = null;
      const thumbIndexMap = new Map();
      let thumbIndexLoaded = false;
      let activeThumbObjectUrls = [];

      function revokeActiveThumbUrls() {
        for (let i = 0; i < activeThumbObjectUrls.length; i++) {
          try { URL.revokeObjectURL(activeThumbObjectUrls[i]); } catch (_) {}
        }
        activeThumbObjectUrls = [];
      }

      function openThumbDB() {
        if (thumbDbPromise) return thumbDbPromise;
        thumbDbPromise = new Promise((resolve, reject) => {
          try {
            const idb = stWin.indexedDB || window.indexedDB;
            if (!idb) return reject(new Error('No IndexedDB'));
            const req = idb.open(THUMB_DB_NAME, 1);
            req.onupgradeneeded = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains(THUMB_STORE)) {
                db.createObjectStore(THUMB_STORE);
              }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => { thumbDbPromise = null; reject(req.error || new Error('IDB open error')); };
          } catch (e) {
            thumbDbPromise = null;
            reject(e);
          }
        });
        return thumbDbPromise;
      }

      async function loadThumbIndex() {
        try {
          const db = await openThumbDB();
          await new Promise((resolve, reject) => {
            const tx = db.transaction(THUMB_STORE, 'readonly');
            const store = tx.objectStore(THUMB_STORE);
            const req = store.openCursor();
            thumbIndexMap.clear();
            req.onsuccess = (e) => {
              const cursor = e.target.result;
              if (cursor) {
                const v = cursor.value || {};
                const sz = typeof v.size === 'number' ? v.size : (v.blob ? v.blob.size : 0);
                thumbIndexMap.set(String(cursor.key), { size: sz, updatedAt: v.updatedAt || 0 });
                cursor.continue();
              } else {
                thumbIndexLoaded = true;
                resolve();
              }
            };
            req.onerror = () => reject(req.error);
          });
        } catch (_) {
          thumbIndexLoaded = true;
        }
      }

      async function getThumbRecord(themeName) {
        try {
          const db = await openThumbDB();
          return await new Promise((resolve) => {
            const tx = db.transaction(THUMB_STORE, 'readonly');
            const req = tx.objectStore(THUMB_STORE).get(themeName);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          });
        } catch (_) {
          return null;
        }
      }

      async function saveThumbRecord(themeName, blob) {
        const db = await openThumbDB();
        const rec = { blob, size: blob.size, updatedAt: Date.now() };
        await new Promise((resolve, reject) => {
          const tx = db.transaction(THUMB_STORE, 'readwrite');
          tx.objectStore(THUMB_STORE).put(rec, themeName);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        thumbIndexMap.set(themeName, { size: rec.size, updatedAt: rec.updatedAt });
        return rec;
      }

      async function deleteThumbRecord(themeName) {
        const db = await openThumbDB();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(THUMB_STORE, 'readwrite');
          tx.objectStore(THUMB_STORE).delete(themeName);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        thumbIndexMap.delete(themeName);
      }

      async function clearAllThumbRecords() {
        const db = await openThumbDB();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(THUMB_STORE, 'readwrite');
          tx.objectStore(THUMB_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        thumbIndexMap.clear();
        revokeActiveThumbUrls();
      }

      function getThumbStatsSummary() {
        let totalBytes = 0;
        thumbIndexMap.forEach((v) => { totalBytes += (v && v.size) || 0; });
        const cnt = thumbIndexMap.size;
        const sizeStr = totalBytes >= 1024 * 1024
          ? `${(totalBytes / (1024 * 1024)).toFixed(2)} MB`
          : `${(totalBytes / 1024).toFixed(1)} KB`;
        return { count: cnt, totalBytes, sizeStr };
      }

      function canvasToBlobAsync(canvas, mime, quality) {
        return new Promise((resolve) => {
          try { canvas.toBlob((b) => resolve(b || null), mime, quality); } catch (_) { resolve(null); }
        });
      }

      let cachedThumbMime = null;
      async function getBestThumbMime() {
        if (cachedThumbMime) return cachedThumbMime;
        const testC = stDoc.createElement('canvas');
        testC.width = 2; testC.height = 2;
        const webpBlob = await canvasToBlobAsync(testC, 'image/webp', 0.5);
        cachedThumbMime = (webpBlob && webpBlob.type === 'image/webp') ? 'image/webp' : 'image/jpeg';
        return cachedThumbMime;
      }

      async function compressImageUnder20KB(img) {
        const mime = await getBestThumbMime();
        const widths = [360, 280, 220, 176];
        const qualities = [0.72, 0.58, 0.45, 0.34, 0.24, 0.16];
        const natW = Math.max(1, img.naturalWidth || 320);
        const natH = Math.max(1, img.naturalHeight || 240);
        let bestBlob = null;
        for (let wi = 0; wi < widths.length; wi++) {
          const targetW = Math.min(widths[wi], natW);
          const targetH = Math.max(80, Math.min(640, Math.round(targetW * (natH / natW))));
          const off = stDoc.createElement('canvas');
          off.width = targetW;
          off.height = targetH;
          const ctx2d = off.getContext('2d');
          if (ctx2d) {
            ctx2d.imageSmoothingEnabled = true;
            ctx2d.imageSmoothingQuality = 'high';
            ctx2d.drawImage(img, 0, 0, targetW, targetH);
          }
          for (let qi = 0; qi < qualities.length; qi++) {
            const b = await canvasToBlobAsync(off, mime, qualities[qi]);
            if (!b) continue;
            bestBlob = b;
            if (b.size <= THUMB_MAX_BYTES) return b;
          }
        }
        return bestBlob;
      }

      function uploadThumbForTheme(themeName) {
        const inp = stDoc.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.style.display = 'none';
        inp.onchange = async () => {
          const file = inp.files && inp.files[0];
          inp.remove();
          if (!file) return;
          try {
            const url = URL.createObjectURL(file);
            const img = await new Promise((resolve) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = () => resolve(null);
              el.src = url;
            });
            URL.revokeObjectURL(url);
            if (!img) { toast('图片读取失败'); return; }
            const blob = await compressImageUnder20KB(img);
            if (!blob) { toast('图片压缩失败'); return; }
            await saveThumbRecord(themeName, blob);
            toast(`已上传「${themeName}」缩略图（已压至 ${(blob.size / 1024).toFixed(1)} KB）`);
            renderManageListOnly();
          } catch (_) {
            toast('上传缩略图失败');
          }
        };
        stDoc.body.appendChild(inp);
        inp.click();
      }

      function showThumbLightbox(themeName, blob) {
        if (!blob) return;
        const hostPanel = stDoc.getElementById('quick-css-panel') || stDoc.body;
        hostPanel.querySelectorAll('.usb-bti-thumb-lightbox').forEach((el) => { try { el.remove(); } catch (_) {} });
        const url = URL.createObjectURL(blob);
        const lb = h('div', 'usb-bti-thumb-lightbox');
        const card = h('div', 'usb-bti-thumb-lb-card');
        const img = stDoc.createElement('img');
        img.className = 'usb-bti-thumb-lb-img';
        img.src = url;
        const foot = h('div', 'usb-bti-thumb-lb-foot');
        const metaTxt = h('span', '', `${themeName}（${(blob.size / 1024).toFixed(1)} KB）`);
        const btnWrap = h('div', 'usb-bti-actions');
        const closeLb = () => {
          try { URL.revokeObjectURL(url); } catch (_) {}
          try { lb.remove(); } catch (_) {}
        };
        const replaceBtn = h('button', 'usb-bti-mini-btn is-primary', '🖼️ 更换截图');
        replaceBtn.type = 'button';
        replaceBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          closeLb();
          uploadThumbForTheme(themeName);
        });
        const delBtn = h('button', 'usb-bti-mini-btn is-danger', '删除');
        delBtn.type = 'button';
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          closeLb();
          await deleteThumbRecord(themeName);
          toast(`已删除「${themeName}」缩略图`);
          renderManageListOnly();
        });
        const closeBtn = h('button', 'usb-bti-mini-btn', '关闭');
        closeBtn.type = 'button';
        closeBtn.addEventListener('click', closeLb);
        lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
        btnWrap.append(replaceBtn, delBtn, closeBtn);
        foot.append(metaTxt, btnWrap);
        card.append(img, foot);
        lb.append(card);
        hostPanel.appendChild(lb);
      }

      // 供设置页「全量导出 / 全量导入」调用的分片流式接口（防止手机 OOM 刷新）
      const blobToDataUrl = (blob) => new Promise((resolve) => {
        try {
          const r = new FileReader();
          r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
          r.onerror = () => resolve('');
          r.readAsDataURL(blob);
        } catch (_) { resolve(''); }
      });

      const dataUrlToBlob = (dataUrl) => {
        try {
          const parts = String(dataUrl || '').split(',');
          if (parts.length < 2) return null;
          const mimeMatch = parts[0].match(/:(.*?);/);
          const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
          const bin = atob(parts[1]);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return new Blob([u8], { type: mime });
        } catch (_) { return null; }
      };

      stWin.__USB_THUMB_API__ = {
        async exportAllThumbsChunked(onEntry) {
          if (!thumbIndexLoaded) await loadThumbIndex();
          const keys = Array.from(thumbIndexMap.keys());
          for (let i = 0; i < keys.length; i++) {
            const rec = await getThumbRecord(keys[i]);
            if (rec && rec.blob) {
              const durl = await blobToDataUrl(rec.blob);
              if (durl) {
                const keepGoing = await onEntry(keys[i], durl, i, keys.length);
                if (keepGoing === false) break;
              }
            }
            if (i % 6 === 5) await new Promise((r) => setTimeout(r, 16));
          }
        },
        async importSingleThumb(name, dataUrl) {
          if (!name || !dataUrl) return false;
          const b = dataUrlToBlob(dataUrl);
          if (!b) return false;
          await saveThumbRecord(String(name), b);
          return true;
        },
        async importThumbsChunked(thumbsObj, onProgress) {
          const keys = Object.keys(thumbsObj || {});
          let ok = 0;
          for (let i = 0; i < keys.length; i++) {
            if (await this.importSingleThumb(keys[i], thumbsObj[keys[i]])) ok++;
            if (onProgress && i % 8 === 0) onProgress(i + 1, keys.length);
            if (i % 8 === 7) await new Promise((r) => setTimeout(r, 12));
          }
          return ok;
        },
      };

      stWin.__USB_BG_BACKUP_API__ = {
        async exportBoundBgFilesChunked(onBgFile) {
          let bgCfg = null;
          try {
            const raw = storage.getItem(BG_CONFIG_KEY);
            bgCfg = raw ? JSON.parse(raw) : null;
          } catch (_) {}
          const bindings = (bgCfg && bgCfg.bindings && typeof bgCfg.bindings === 'object') ? bgCfg.bindings : {};
          const fileSet = new Set();
          Object.values(bindings).forEach((v) => {
            if (typeof v === 'string' && v.trim()) fileSet.add(v.trim());
            else if (v && typeof v === 'object') {
              const fn = v.file || v.bg || v.name || '';
              if (typeof fn === 'string' && fn.trim()) fileSet.add(fn.trim());
            }
          });
          const files = Array.from(fileSet);
          for (let i = 0; i < files.length; i++) {
            const fileName = files[i];
            try {
              const encodedPath = fileName.split('/').map((seg) => encodeURIComponent(seg)).join('/');
              const res = await stWin.fetch(`/backgrounds/${encodedPath}`, { credentials: 'same-origin' });
              if (!res.ok) continue;
              const blob = await res.blob();
              if (!blob || blob.size === 0) continue;
              const dataUrl = await blobToDataUrl(blob);
              if (dataUrl) {
                const keepGoing = await onBgFile(fileName, dataUrl, i, files.length);
                if (keepGoing === false) break;
              }
            } catch (_) {}
            if (i % 3 === 2) await new Promise((r) => setTimeout(r, 20));
          }
        },
        async importSingleBgFile(fileName, dataUrl) {
          if (!fileName || !dataUrl) return false;
          const blob = dataUrlToBlob(dataUrl);
          if (!blob) return false;
          const cleanName = String(fileName).split('/').pop() || `bg_${Date.now()}.png`;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const hdrs = await getAuthHeaders();
              const uploadHdrs = {};
              Object.keys(hdrs || {}).forEach((k) => {
                if (k.toLowerCase() !== 'content-type') uploadHdrs[k] = hdrs[k];
              });
              const fd = new (stWin.FormData || FormData)();
              fd.append('avatar', blob, cleanName);
              const res = await stWin.fetch('/api/backgrounds/upload', {
                method: 'POST',
                headers: uploadHdrs,
                credentials: 'same-origin',
                body: fd,
              });
              if (res.ok) return true;
              if (attempt === 0 && (res.status === 401 || res.status === 403 || res.status >= 500)) {
                await new Promise((r) => setTimeout(r, 250));
                continue;
              }
              return false;
            } catch (_) {
              if (attempt === 0) await new Promise((r) => setTimeout(r, 250));
            }
          }
          return false;
        },
      };

      stWin.__USB_THEME_BACKUP_API__ = {
        async getHeaders() {
          return await getAuthHeaders();
        },
        async exportThemesChunked(onTheme) {
          const themeMap = new Map();
          const mergeList = (arr) => {
            if (!Array.isArray(arr)) return;
            for (let i = 0; i < arr.length; i++) {
              const t = arr[i];
              if (!t || typeof t !== 'object') continue;
              const name = extractThemeName(t);
              if (!name) continue;
              const prev = themeMap.get(name);
              const prevCssLen = (prev && typeof prev.custom_css === 'string') ? prev.custom_css.length : 0;
              const curCssLen = (typeof t.custom_css === 'string') ? t.custom_css.length : 0;
              if (!prev || curCssLen > prevCssLen) {
                themeMap.set(name, { ...t, name });
              }
            }
          };

          // 1. 优先从后端 /api/settings/get 直读磁盘完整 themes/*.json（确保包含完整 custom_css，不被前端精简）
          try {
            const headers = await getAuthHeaders();
            const res = await stWin.fetch('/api/settings/get', {
              method: 'POST',
              headers,
              credentials: 'same-origin',
              body: '{}',
            });
            if (res.ok) {
              const d = await res.json();
              if (d && Array.isArray(d.themes)) mergeList(d.themes);
            }
          } catch (_) {}

          // 2. 合并前端内存中的 power-user themes 与本地缓存（保留 custom_css 更完整的那一份）
          try {
            const mod = await getPowerUserModule();
            if (mod && Array.isArray(mod.themes)) mergeList(mod.themes);
          } catch (_) {}
          if (Array.isArray(stWin.themes)) mergeList(stWin.themes);
          if (localThemeDataCache.size > 0) mergeList(Array.from(localThemeDataCache.values()));

          const list = Array.from(themeMap.values());
          for (let i = 0; i < list.length; i++) {
            const t = list[i];
            if (t && typeof t === 'object' && t.name) {
              const keepGoing = await onTheme(t, i, list.length);
              if (keepGoing === false) break;
            }
            // 每处理 3 个主题让出主线程 20ms，给浏览器 GC 回收时间，彻底防刷新
            if (i % 3 === 2) await new Promise((r) => setTimeout(r, 20));
          }
        },
        async importSingleTheme(t, headers) {
          if (!t || typeof t !== 'object') return { ok: false, reason: '无效主题对象' };
          const themeName = extractThemeName(t);
          if (!themeName) return { ok: false, reason: '缺少主题名称' };
          const payload = { ...t, name: themeName };
          const bodyStr = JSON.stringify(payload);
          let hdr = headers || await getAuthHeaders();
          let lastReason = '';

          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const res = await stWin.fetch('/api/themes/save', {
                method: 'POST',
                headers: hdr,
                credentials: 'same-origin',
                body: bodyStr,
              });
              if (res.ok) {
                await syncThemeObjectToFrontend(payload);
                const themeSelect = stDoc.querySelector('#themes');
                if (themeSelect && !Array.from(themeSelect.options).some((o) => o.value === themeName)) {
                  const opt = stDoc.createElement('option');
                  opt.value = themeName;
                  opt.textContent = themeName;
                  themeSelect.appendChild(opt);
                }
                return { ok: true, name: themeName, headers: hdr };
              }
              const errTxt = await res.text().catch(() => '');
              lastReason = `HTTP ${res.status}${errTxt ? ' ' + errTxt.slice(0, 30) : ''}`;
              if (attempt === 0 && (res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500)) {
                await new Promise((r) => setTimeout(r, 250));
                hdr = await getAuthHeaders();
                continue;
              }
              break;
            } catch (e) {
              lastReason = (e && e.message) || '网络异常';
              if (attempt === 0) {
                await new Promise((r) => setTimeout(r, 250));
                continue;
              }
            }
          }
          return { ok: false, name: themeName, reason: lastReason || '保存失败' };
        },
        async finishImportThemes() {
          metaStore = loadThemeMetaStore();
          charBindStore = loadCharBindStore();
          scriptBindStore = loadScriptBindStore();
          await loadInstalledThemes();
        },
        async importThemesChunked(themesArr, onProgress) {
          let headers = await getAuthHeaders();
          let ok = 0;
          let failed = 0;
          const failSamples = [];
          for (let i = 0; i < themesArr.length; i++) {
            const r = await this.importSingleTheme(themesArr[i], headers);
            if (r && r.ok) {
              ok++;
              if (r.headers) headers = r.headers;
            } else {
              failed++;
              if (failSamples.length < 3) failSamples.push(`${(r && r.name) || '#' + i}(${(r && r.reason) || '失败'})`);
            }
            if (onProgress && i % 5 === 0) onProgress(i + 1, themesArr.length);
            if (i % 5 === 4) await new Promise((r) => setTimeout(r, 20));
          }
          await loadInstalledThemes();
          return { ok, failed, failSamples };
        },
      };

      registerStyle('batch-theme-import', `
        .usb-bti-wrap { padding: 10px; display: flex; flex-direction: column; gap: 10px; font-size: 13px; box-sizing: border-box; }
        .usb-bti-tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; border-bottom: 1px solid rgba(128,128,128,0.2); padding-bottom: 8px; }
        .usb-bti-tab {
          padding: 6px 4px; border-radius: 8px; border: 1px solid rgba(128,128,128,0.22);
          background: transparent; color: inherit; cursor: pointer; font-size: 11.5px; font-weight: 600;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center;
        }
        .usb-bti-tab.is-active { background: #4f8cff; border-color: #4f8cff; color: #fff; }
        .usb-bti-drop {
          border: 1.5px dashed rgba(128,128,128,0.45); border-radius: 12px; padding: 16px 12px;
          text-align: center; cursor: pointer; user-select: none;
        }
        .usb-bti-drop.is-dragover { border-color: #4f8cff; background: rgba(79,140,255,0.08); }
        .usb-bti-drop-title { font-weight: 600; margin-bottom: 4px; }
        .usb-bti-drop-sub { font-size: 11px; color: rgba(128,128,128,0.85); }
        .usb-bti-opts { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; padding: 2px 0; align-items: center; }
        .usb-bti-toggle {
          padding: 3px 9px; border-radius: 6px; border: 1px solid rgba(128,128,128,0.32);
          background: transparent; color: inherit; cursor: pointer; font-size: 11.5px; font-weight: 600;
          flex-shrink: 0; white-space: nowrap;
        }
        .usb-bti-toggle.is-on { background: #4f8cff; border-color: #4f8cff; color: #fff; }
        .usb-bti-toolbar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .usb-bti-toolbar .dlb-btn { flex: 1; }
        .usb-bti-search {
          flex: 1; min-width: 110px; box-sizing: border-box; padding: 6px 10px; border-radius: 8px;
          border: 1px solid rgba(128,128,128,0.28); background: rgba(128,128,128,0.06);
          color: inherit; font-size: 12px; outline: none;
        }
        .usb-bti-select {
          padding: 5px 8px; border-radius: 8px; border: 1px solid rgba(128,128,128,0.28);
          background: rgba(128,128,128,0.08); color: inherit; font-size: 11.5px; outline: none;
          cursor: pointer; max-width: 100%;
        }

        /* 折叠式分组管理容器 */
        .usb-bti-cat-box {
          display: flex; flex-direction: column; border-radius: 10px;
          background: rgba(128,128,128,0.05); border: 1px solid rgba(128,128,128,0.18);
          overflow: hidden;
        }
        .usb-bti-cat-head {
          display: flex; align-items: center; justify-content: space-between; gap: 6px;
          padding: 7px 9px; cursor: pointer; user-select: none; flex-wrap: wrap;
        }
        .usb-bti-cat-head-left {
          display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; font-size: 12px; font-weight: 600;
        }
        .usb-bti-cat-arrow { font-size: 10px; opacity: 0.75; width: 12px; text-align: center; flex-shrink: 0; }
        .usb-bti-cat-cur-label { white-space: normal; word-break: break-word; line-height: 1.35; }
        .usb-bti-cat-head-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .usb-bti-cat-body {
          border-top: 1px solid rgba(128,128,128,0.15); padding: 8px;
          display: flex; flex-direction: column; gap: 7px;
        }
        .usb-bti-cat-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .usb-bti-cat-list {
          display: flex; flex-direction: column; gap: 4px; max-height: 200px; overflow-y: auto;
          overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
        }
        .usb-bti-cat-row {
          display: flex; align-items: center; justify-content: space-between; gap: 6px;
          padding: 5px 8px; border-radius: 7px; border: 1px solid rgba(128,128,128,0.18);
          background: rgba(128,128,128,0.03); cursor: pointer; font-size: 12px;
        }
        .usb-bti-cat-row.is-active { background: #4f8cff; border-color: #4f8cff; color: #fff; font-weight: 600; }
        .usb-bti-cat-row-name { flex: 1; min-width: 0; white-space: normal; word-break: break-word; line-height: 1.35; }
        .usb-bti-cat-row-ops { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
        .usb-bti-cat-order-btn {
          padding: 1px 6px; border-radius: 5px; border: 1px solid rgba(128,128,128,0.32);
          background: rgba(128,128,128,0.1); color: inherit; font-size: 10.5px; cursor: pointer;
        }
        .usb-bti-cat-row.is-active .usb-bti-cat-order-btn { border-color: rgba(255,255,255,0.45); background: rgba(255,255,255,0.15); color: #fff; }
        .usb-bti-cat-order-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        /* 批量操作栏 + 通用可搜索下拉选择器 */
        .usb-bti-batch-bar {
          display: flex; flex-direction: column; gap: 7px;
          padding: 7px 9px; border-radius: 10px; background: rgba(79,140,255,0.08);
          border: 1px solid rgba(79,140,255,0.35); font-size: 11.5px;
        }
        .usb-bti-batch-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .usb-bti-picker-panel {
          display: flex; flex-direction: column; gap: 6px; padding: 8px; margin-top: 4px;
          border-radius: 8px; border: 1px solid rgba(79,140,255,0.45);
          background: rgba(0,0,0,0.18);
        }
        .usb-bti-picker-list {
          display: flex; flex-direction: column; gap: 4px; max-height: 175px; overflow-y: auto;
          overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
        }
        .usb-bti-picker-opt {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 5px 8px; border-radius: 6px; border: 1px solid rgba(128,128,128,0.22);
          background: rgba(128,128,128,0.06); color: inherit; font-size: 12px; cursor: pointer;
          text-align: left; width: 100%; box-sizing: border-box;
        }
        .usb-bti-picker-opt > span:first-child { flex: 1; min-width: 0; word-break: break-word; line-height: 1.35; }
        .usb-bti-picker-opt > span:last-child { flex-shrink: 0; white-space: nowrap; font-size: 11px; opacity: 0.9; }
        .usb-bti-picker-opt.is-active { background: #4f8cff; border-color: #4f8cff; color: #fff; font-weight: 600; }
        .usb-bti-picker-opt.is-create { border-style: dashed; border-color: #4f8cff; color: #4f8cff; font-weight: 600; }

        .usb-bti-list { display: flex; flex-direction: column; gap: 6px; }
        .usb-bti-sec-title {
          font-size: 11.5px; font-weight: 700; color: rgba(128,128,128,0.92); margin-top: 4px;
          display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;
        }
        .usb-bti-sec-btns { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
        .usb-bti-item-wrap { display: flex; flex-direction: column; }
        .usb-bti-item {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 7px 8px;
          padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(128,128,128,0.18);
          background: rgba(128,128,128,0.03);
        }
        .usb-bti-item.is-selected { border-color: #4f8cff; background: rgba(79,140,255,0.09); }
        .usb-bti-item.is-current { border-color: rgba(34,197,94,0.65); }
        .usb-bti-info { min-width: 180px; flex: 1 1 100%; }
        .usb-bti-name { font-weight: 500; white-space: normal; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35; }
        .usb-bti-meta {
          font-size: 11px; color: rgba(128,128,128,0.85); margin-top: 2px;
          display: flex; gap: 5px; align-items: center; flex-wrap: wrap;
        }
        .usb-bti-badge {
          display: inline-block; padding: 1px 6px; border-radius: 6px; font-size: 10.5px;
          background: rgba(79,140,255,0.16); color: inherit;
        }
        .usb-bti-badge.is-cur { background: rgba(34,197,94,0.2); color: #22c55e; font-weight: 600; }
        .usb-bti-badge.is-bg { background: rgba(16,185,129,0.16); color: #10b981; }
        .usb-bti-badge.is-char { background: rgba(168,85,247,0.18); color: #a855f7; }
        .usb-bti-badge.is-script { background: rgba(245,158,11,0.18); color: #f59e0b; }
        .usb-bti-badge.is-cat { cursor: pointer; }
        .usb-bti-status { font-size: 11px; font-weight: 600; flex-shrink: 0; }
        .usb-bti-status.is-ok { color: #22c55e; }
        .usb-bti-status.is-err { color: #ef4444; }
        .usb-bti-actions { display: flex; gap: 5px; align-items: center; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-start; }

        .usb-bti-script-row {
          flex-direction: column !important; align-items: stretch !important; gap: 7px !important;
        }
        .usb-bti-script-actions {
          display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: flex-start;
        }

        .usb-bti-mini-btn {
          padding: 3px 8px; border-radius: 6px; border: 1px solid rgba(128,128,128,0.28);
          background: transparent; color: inherit; font-size: 11px; cursor: pointer; white-space: nowrap;
        }
        .usb-bti-mini-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .usb-bti-mini-btn.is-danger { border-color: rgba(239,68,68,0.45); color: #ef4444; }
        .usb-bti-mini-btn.is-primary { background: #4f8cff; border-color: #4f8cff; color: #fff; font-weight: 600; }
        .usb-bti-del {
          background: transparent; border: none; cursor: pointer; color: rgba(128,128,128,0.8);
          font-size: 15px; padding: 2px 5px;
        }
        .usb-bti-empty { text-align: center; color: rgba(128,128,128,0.75); padding: 16px 0; font-size: 12px; }
        .usb-bti-pager { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 5px; padding: 5px 0; font-size: 11.5px; }
        .usb-bti-page-jump { display: inline-flex; align-items: center; gap: 4px; margin: 0 2px; }
        .usb-bti-page-input {
          width: 48px !important; height: 24px !important; padding: 0 4px !important; text-align: center !important;
          border-radius: 6px !important; border: 1px solid rgba(128,128,128,0.35) !important;
          background: rgba(128,128,128,0.08) !important; color: inherit !important; font-size: 11.5px !important;
          outline: none !important; box-sizing: border-box !important;
        }
        .usb-bti-page-input:focus { border-color: #4f8cff !important; }

        /* 角色卡绑定美化卡片样式 */
        .usb-bti-char-card {
          padding: 10px; border-radius: 11px; border: 1px solid rgba(128,128,128,0.2);
          background: rgba(128,128,128,0.04); display: flex; flex-direction: column; gap: 8px;
        }
        .usb-bti-char-card.is-highlight { border-color: #4f8cff; }
        .usb-bti-char-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
        .usb-bti-char-title { font-weight: 700; font-size: 12.5px; color: #4f8cff; }
        .usb-bti-avatar {
          width: 34px; height: 34px; border-radius: 8px; object-fit: cover; flex-shrink: 0;
          background: rgba(128,128,128,0.2); border: 1px solid rgba(128,128,128,0.25);
          display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; overflow: hidden;
        }
        .usb-bti-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .usb-bti-char-top { display: flex; align-items: center; gap: 9px; flex: 1 1 100%; min-width: 0; }
        .usb-bti-char-top .usb-bti-info { flex: 1 1 0%; min-width: 0; }
        .usb-bti-bg-host .usb-bgb-wrap { padding: 0 !important; }
        /* 手动上传轻量缩略图样式 */
        .usb-bti-thumb-bar {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;
          padding: 6px 9px; border-radius: 9px; border: 1px solid rgba(128,128,128,0.18);
          background: rgba(128,128,128,0.04); font-size: 11.5px;
        }
        .usb-bti-theme-top { display: flex; align-items: flex-start; gap: 9px; flex: 1 1 100%; min-width: 0; }
        .usb-bti-theme-top .usb-bti-info { flex: 1 1 0%; min-width: 0; }
        .usb-bti-thumb-box {
          width: 68px; height: 48px; border-radius: 7px; overflow: hidden; flex-shrink: 0;
          border: 1px dashed rgba(128,128,128,0.38); background: rgba(128,128,128,0.08);
          display: flex; align-items: center; justify-content: center; cursor: pointer;
          position: relative; font-size: 10.5px; color: rgba(128,128,128,0.85); user-select: none;
        }
        .usb-bti-thumb-box.has-img { border-style: solid; border-color: rgba(128,128,128,0.28); }
        .usb-bti-thumb-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .usb-bti-thumb-kb {
          position: absolute; right: 2px; bottom: 2px; padding: 0 3px; border-radius: 3px;
          background: rgba(0,0,0,0.62); color: #fff; font-size: 9px; line-height: 1.35; pointer-events: none;
        }
        .usb-bti-thumb-lightbox {
          position: absolute !important; inset: 0 !important; top: 0 !important; left: 0 !important;
          right: 0 !important; bottom: 0 !important; width: 100% !important; height: 100% !important;
          z-index: 100050 !important; background: rgba(0,0,0,0.74) !important;
          display: flex !important; align-items: center !important; justify-content: center !important;
          padding: 14px !important; margin: 0 !important; transform: none !important; box-sizing: border-box !important;
        }
        .usb-bti-thumb-lb-card {
          background: #1e1e22 !important; color: #f0f0f4 !important; border: 1px solid rgba(255,255,255,0.16) !important;
          border-radius: 12px !important; padding: 12px !important; max-width: min(92%, 380px) !important;
          max-height: 92% !important; width: 100% !important; margin: 0 !important; transform: none !important;
          display: flex !important; flex-direction: column !important; gap: 8px !important;
          box-shadow: 0 18px 44px rgba(0,0,0,0.55) !important; box-sizing: border-box !important; overflow: hidden !important;
        }
        .usb-bti-thumb-lb-img {
          width: 100% !important; max-height: 54vh !important; object-fit: contain !important; border-radius: 8px !important;
          background: #111 !important; display: block !important; margin: 0 !important;
        }
        .usb-bti-thumb-lb-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; }
      `);

      // --- 主题分类与排序元数据持久化 ---
      function loadThemeMetaStore() {
        const fallback = {
          categories: ['常用收藏', '深色系', '浅色系'],
          themeMeta: {},
          knownThemes: [],
          knownInited: false,
          sortBy: 'imported_desc',
          pinCurrent: true,
          activeCategory: CAT_ALL,
          batchTargetCategory: '',
          catCollapsed: true,
          catSortBy: 'custom',
        };
        try {
          const raw = storage.getItem(THEME_META_KEY);
          if (!raw) return fallback;
          const obj = JSON.parse(raw);
          if (!obj || typeof obj !== 'object') return fallback;
          return {
            categories: Array.isArray(obj.categories) ? obj.categories.filter((c) => typeof c === 'string' && c.trim()) : fallback.categories,
            themeMeta: obj.themeMeta && typeof obj.themeMeta === 'object' ? obj.themeMeta : {},
            knownThemes: Array.isArray(obj.knownThemes) ? obj.knownThemes.filter((t) => typeof t === 'string' && t.trim()) : [],
            knownInited: Boolean(obj.knownInited),
            sortBy: typeof obj.sortBy === 'string' ? obj.sortBy : fallback.sortBy,
            pinCurrent: obj.pinCurrent !== false,
            activeCategory: typeof obj.activeCategory === 'string' ? obj.activeCategory : CAT_ALL,
            batchTargetCategory: typeof obj.batchTargetCategory === 'string' ? obj.batchTargetCategory : '',
            catCollapsed: obj.catCollapsed !== undefined ? Boolean(obj.catCollapsed) : true,
            catSortBy: typeof obj.catSortBy === 'string' ? obj.catSortBy : 'custom',
          };
        } catch {
          return fallback;
        }
      }

      let metaStore = loadThemeMetaStore();
      function saveThemeMetaStore() {
        try { storage.setItem(THEME_META_KEY, JSON.stringify(metaStore)); } catch {}
      }

      // --- 角色卡绑定美化持久化 ---
      function loadCharBindStore() {
        const fallback = {
          enabled: true,
          defaultTheme: '',
          bindings: {},
        };
        try {
          const raw = storage.getItem(CHAR_BIND_KEY);
          if (!raw) return fallback;
          const obj = JSON.parse(raw);
          if (!obj || typeof obj !== 'object') return fallback;
          return {
            enabled: obj.enabled !== false,
            defaultTheme: typeof obj.defaultTheme === 'string' ? obj.defaultTheme.trim() : '',
            bindings: obj.bindings && typeof obj.bindings === 'object' ? obj.bindings : {},
          };
        } catch {
          return fallback;
        }
      }

      let charBindStore = loadCharBindStore();
      function saveCharBindStore() {
        try { storage.setItem(CHAR_BIND_KEY, JSON.stringify(charBindStore)); } catch {}
      }

      function loadBgConfigSnapshot() {
        try {
          const raw = storage.getItem(BG_CONFIG_KEY);
          const obj = raw ? JSON.parse(raw) : {};
          return obj && typeof obj === 'object' && obj.bindings ? obj.bindings : {};
        } catch {
          return {};
        }
      }

      function getThemeCategory(themeName) {
        const rec = metaStore.themeMeta[themeName];
        const cat = rec && typeof rec.category === 'string' ? rec.category.trim() : '';
        if (cat && metaStore.categories.includes(cat)) return cat;
        return '';
      }

      function getThemeImportedAt(themeName) {
        const rec = metaStore.themeMeta[themeName];
        return rec && typeof rec.importedAt === 'number' ? rec.importedAt : 0;
      }

      function setThemeMeta(themeName, patch) {
        if (!themeName) return;
        const prev = metaStore.themeMeta[themeName] || {};
        metaStore.themeMeta[themeName] = { ...prev, ...patch };
        saveThemeMetaStore();
      }

      function getSortedCategories(catCounts) {
        const list = metaStore.categories.slice();
        const mode = metaStore.catSortBy || 'custom';
        const cmpZh = (a, b) => a.localeCompare(b, 'zh-CN', { numeric: true, sensitivity: 'base' });
        if (mode === 'name_asc') list.sort(cmpZh);
        else if (mode === 'name_desc') list.sort((a, b) => cmpZh(b, a));
        else if (mode === 'count_desc') {
          list.sort((a, b) => ((catCounts && catCounts.get(b)) || 0) - ((catCounts && catCounts.get(a)) || 0) || cmpZh(a, b));
        } else if (mode === 'count_asc') {
          list.sort((a, b) => ((catCounts && catCounts.get(a)) || 0) - ((catCounts && catCounts.get(b)) || 0) || cmpZh(a, b));
        }
        return list;
      }

      function formatTime(ts) {
        if (!ts) return '';
        try {
          const d = new Date(ts);
          const p = (n) => String(n).padStart(2, '0');
          return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        } catch {
          return '';
        }
      }

      const safePrompt = (msg, defVal = '') => {
        try {
          return typeof stWin.prompt === 'function' ? stWin.prompt(msg, defVal) : prompt(msg, defVal);
        } catch {
          return prompt(msg, defVal);
        }
      };

      const safeConfirm = (msg) => {
        try {
          return typeof stWin.confirm === 'function' ? stWin.confirm(msg) : confirm(msg);
        } catch {
          return confirm(msg);
        }
      };

      // --- 状态 ---
      const PAGE_SIZE = 15;
      const CHAR_PAGE_SIZE = 10;
      let activeTab = 'manage';
      let hasRenderedUIOnce = false;
      let queue = [];
      let isImporting = false;
      let overwriteExisting = true;
      let autoApplyTheme = false;
      let importTargetCategory = '';
      let manageFilter = '';
      let managePage = 1;
      let cachedThemes = [];
      let batchMode = false;
      let selectedThemes = new Set();
      let batchPickerOpen = false;
      let batchPickerSearch = '';
      let catFilterKeyword = '';
      let openSingleCatTheme = null;
      let singleCatSearch = '';
      let openThemeScriptPickerName = null;
      let themeScriptPickerSearch = '';

      // 角色绑定页状态
      let charSearchKeyword = '';
      let charBindFilterMode = 'all'; // all | bound | unbound
      let charListPage = 1;
      let openCharThemePickerKey = null; // '__DEFAULT__' | '__CURRENT__' | charKey
      let charThemePickerSearch = '';

      function getSTContext() {
        if (typeof ctx === 'function') {
          const c = ctx();
          if (c && (c.getRequestHeaders || c.extensionSettings || c.characters)) return c;
        }
        if (stWin.SillyTavern && typeof stWin.SillyTavern.getContext === 'function') {
          return stWin.SillyTavern.getContext();
        }
        return null;
      }

      function getAllCharactersList() {
        const st = getSTContext();
        const rawChars = (st && Array.isArray(st.characters)) ? st.characters : (Array.isArray(stWin.characters) ? stWin.characters : []);
        const list = [];
        const seen = new Set();
        for (let i = 0; i < rawChars.length; i++) {
          const c = rawChars[i];
          if (!c) continue;
          const avatar = String(c.avatar || '').trim();
          const name = String(c.name || avatar.replace(/\.[^.]+$/, '') || `角色#${i}`).trim();
          const key = avatar || name;
          if (!key || seen.has(key)) continue;
          seen.add(key);
          list.push({
            key,
            name,
            avatar,
            chid: i,
            isGroup: false,
            thumbUrl: avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(avatar)}` : '',
          });
        }
        const rawGroups = (st && Array.isArray(st.groups)) ? st.groups : (Array.isArray(stWin.groups) ? stWin.groups : []);
        for (let i = 0; i < rawGroups.length; i++) {
          const g = rawGroups[i];
          if (!g || !g.id) continue;
          const key = `group:${g.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          list.push({
            key,
            name: `[群聊] ${g.name || g.id}`,
            avatar: '',
            chid: null,
            groupId: g.id,
            isGroup: true,
            thumbUrl: g.avatar_url || '',
          });
        }
        return list;
      }

      function getCurrentCharacterInfo() {
        const st = getSTContext();
        const gid = (st && st.groupId) || stWin.selected_group;
        if (gid) {
          const rawGroups = (st && Array.isArray(st.groups)) ? st.groups : (Array.isArray(stWin.groups) ? stWin.groups : []);
          const g = rawGroups.find((x) => x && String(x.id) === String(gid));
          return {
            key: `group:${gid}`,
            name: `[群聊] ${(g && g.name) || gid}`,
            avatar: '',
            isGroup: true,
            thumbUrl: (g && g.avatar_url) || '',
          };
        }
        const chid = (st && st.characterId !== undefined && st.characterId !== null) ? st.characterId : stWin.this_chid;
        const rawChars = (st && Array.isArray(st.characters)) ? st.characters : (Array.isArray(stWin.characters) ? stWin.characters : []);
        if (chid !== undefined && chid !== null && chid !== '' && rawChars[chid]) {
          const c = rawChars[chid];
          const avatar = String(c.avatar || '').trim();
          const name = String(c.name || avatar.replace(/\.[^.]+$/, '') || `角色#${chid}`).trim();
          return {
            key: avatar || name,
            name,
            avatar,
            isGroup: false,
            thumbUrl: avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(avatar)}` : '',
          };
        }
        return null;
      }

      function createAvatarEl(charInfo) {
        const box = h('div', 'usb-bti-avatar');
        const initial = (charInfo && charInfo.name ? charInfo.name.replace(/^\[群聊\]\s*/, '') : '?').slice(0, 1);
        if (charInfo && charInfo.thumbUrl) {
          const img = stDoc.createElement('img');
          img.src = charInfo.thumbUrl;
          img.alt = '';
          img.loading = 'lazy';
          img.onerror = () => {
            if (charInfo.avatar && !img.dataset.triedFull) {
              img.dataset.triedFull = '1';
              img.src = `/characters/${encodeURIComponent(charInfo.avatar)}`;
            } else {
              box.textContent = initial;
            }
          };
          box.append(img);
        } else {
          box.textContent = initial;
        }
        return box;
      }

      async function getAuthHeaders() {
        let headers = {};
        const st = getSTContext();
        try {
          if (st && typeof st.getRequestHeaders === 'function') headers = { ...(st.getRequestHeaders() || {}) };
          else if (typeof stWin.getRequestHeaders === 'function') headers = { ...(stWin.getRequestHeaders() || {}) };
        } catch (_) {}
        const hasCsrf = Object.keys(headers).some((k) => k.toLowerCase() === 'x-csrf-token' && headers[k]);
        if (!hasCsrf) {
          try {
            const res = await stWin.fetch('/csrf-token', { method: 'GET', credentials: 'same-origin' });
            if (res.ok) {
              const data = await res.json();
              if (data && data.token) headers['X-CSRF-Token'] = data.token;
            }
          } catch (e) {
            console.warn('[batch-theme-import] 获取 CSRF Token 失败:', e);
          }
        }
        if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
          headers['Content-Type'] = 'application/json';
        }
        return headers;
      }

      // 动态访问 SillyTavern 前端 power-user 模块（同步内存 themes 数组，解决“假导入/应用无变化”）
      let cachedPowerUserMod = null;
      const localThemeDataCache = new Map();
      async function getPowerUserModule() {
        if (cachedPowerUserMod) return cachedPowerUserMod;
        const urls = [];
        try {
          if (stWin && stWin.location && stWin.location.origin && stWin.location.origin !== 'null') {
            urls.push(stWin.location.origin + '/scripts/power-user.js');
          }
        } catch (_) {}
        urls.push('/scripts/power-user.js');
        for (let i = 0; i < urls.length; i++) {
          try {
            cachedPowerUserMod = await import(urls[i]);
            if (cachedPowerUserMod) return cachedPowerUserMod;
          } catch (_) {}
        }
        return null;
      }

      async function syncThemeObjectToFrontend(themeData) {
        if (!themeData || typeof themeData !== 'object' || !themeData.name) return;
        localThemeDataCache.set(themeData.name, themeData);
        try {
          const mod = await getPowerUserModule();
          if (mod && Array.isArray(mod.themes)) {
            const idx = mod.themes.findIndex((t) => t && t.name === themeData.name);
            if (idx >= 0) mod.themes[idx] = themeData;
            else mod.themes.push(themeData);
          }
        } catch (_) {}
      }

      async function removeThemeFromFrontendMemory(themeName) {
        localThemeDataCache.delete(themeName);
        try {
          const mod = await getPowerUserModule();
          if (mod && Array.isArray(mod.themes)) {
            const idx = mod.themes.findIndex((t) => t && t.name === themeName);
            if (idx >= 0) mod.themes.splice(idx, 1);
          }
        } catch (_) {}
      }

      async function applyThemeDataDirectly(themeName) {
        let themeObj = localThemeDataCache.get(themeName) || null;
        const mod = await getPowerUserModule();
        const modHasThemesArr = Boolean(mod && Array.isArray(mod.themes));
        if (!themeObj && modHasThemesArr) {
          try {
            themeObj = mod.themes.find((t) => extractThemeName(t) === themeName) || null;
            if (themeObj) localThemeDataCache.set(themeName, themeObj);
          } catch (_) {}
        }
        if (!themeObj || typeof themeObj !== 'object') return false;
        await syncThemeObjectToFrontend(themeObj);

        // 先尝试调用原生 mod.applyTheme（与 v64 保持一致），再补写 stDoc 变量与 custom_css 双保险
        try {
          if (mod && typeof mod.applyTheme === 'function') {
            await mod.applyTheme(themeName);
          }
        } catch (_) {}
        try {
          const stCtx = getSTContext();
          const pu =
            (stCtx && stCtx.powerUserSettings) ||
            stWin.power_user ||
            (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu === 'object') {
            Object.keys(themeObj).forEach((k) => {
              if (k !== 'name') pu[k] = themeObj[k];
            });
            pu.theme = themeName;
          }

          {
            const rootStyle = stDoc.documentElement && stDoc.documentElement.style;
            const colorMap = [
              ['main_text_color', '--SmartThemeBodyColor', '#main-text-color-picker'],
              ['italics_text_color', '--SmartThemeEmColor', '#italics-color-picker'],
              ['underline_text_color', '--SmartThemeUnderlineColor', '#underline-color-picker'],
              ['quote_text_color', '--SmartThemeQuoteColor', '#quote-color-picker'],
              ['shadow_color', '--SmartThemeShadowColor', '#shadow-color-picker'],
              ['blur_tint_color', '--SmartThemeBlurTintColor', '#blur-tint-color-picker'],
              ['chat_tint_color', '--SmartThemeChatTintColor', '#chat-tint-color-picker'],
              ['user_mes_blur_tint_color', '--SmartThemeUserMesBlurTintColor', '#user-mes-blur-tint-color-picker'],
              ['bot_mes_blur_tint_color', '--SmartThemeBotMesBlurTintColor', '#bot-mes-blur-tint-color-picker'],
              ['border_color', '--SmartThemeBorderColor', '#border-color-picker'],
            ];
            colorMap.forEach(([key, cssVar, pickerSel]) => {
              if (typeof themeObj[key] === 'string' && themeObj[key].trim()) {
                if (rootStyle) rootStyle.setProperty(cssVar, themeObj[key]);
                try {
                  const pk = stDoc.querySelector(pickerSel);
                  if (pk) pk.color = themeObj[key];
                } catch (_) {}
              }
            });
            if (rootStyle) {
              if (themeObj.blur_strength !== undefined && themeObj.blur_strength !== null) {
                rootStyle.setProperty('--blurStrength', `${themeObj.blur_strength}px`);
              }
              if (themeObj.shadow_width !== undefined && themeObj.shadow_width !== null) {
                rootStyle.setProperty('--shadowWidth', `${themeObj.shadow_width}px`);
              }
              if (themeObj.font_scale !== undefined && themeObj.font_scale !== null) {
                rootStyle.setProperty('--fontScale', String(themeObj.font_scale));
              }
              if (themeObj.chat_width !== undefined && themeObj.chat_width !== null) {
                rootStyle.setProperty('--sheldWidth', `${themeObj.chat_width}vw`);
              }
            }
            if (stDoc.body) {
              if (themeObj.noShadows !== undefined) stDoc.body.classList.toggle('noShadows', Boolean(themeObj.noShadows));
              if (themeObj.waifuMode !== undefined) stDoc.body.classList.toggle('waifuMode', Boolean(themeObj.waifuMode));
              if (themeObj.fast_ui_mode !== undefined) stDoc.body.classList.toggle('no-blur', Boolean(themeObj.fast_ui_mode));
              if (themeObj.reduced_motion !== undefined) stDoc.body.classList.toggle('reduced-motion', Boolean(themeObj.reduced_motion));
              if (themeObj.compact_input_area !== undefined) stDoc.body.classList.toggle('compact-input-area', Boolean(themeObj.compact_input_area));
            }
            if (mod) {
              ['applyThemeColor', 'applyBlurStrength', 'applyShadowWidth', 'applyFontScale', 'applyChatWidth', 'applyAvatarStyle', 'applyChatDisplay', 'applyNoShadows', 'applyWaifuMode', 'applyFastUIMode'].forEach((fn) => {
                if (typeof mod[fn] === 'function') {
                  try {
                    if (fn === 'applyThemeColor') mod[fn]('main');
                    else mod[fn]();
                  } catch (_) {}
                }
              });
            }
          }

          // 始终同步写入 custom_css（如果新主题不含 custom_css 则传空字符串，避免旧主题残留样式串场）
          syncCustomCssToTavern(typeof themeObj.custom_css === 'string' ? themeObj.custom_css : '');

          if (stCtx && typeof stCtx.saveSettingsDebounced === 'function') {
            stCtx.saveSettingsDebounced();
          } else if (typeof stWin.saveSettingsDebounced === 'function') {
            stWin.saveSettingsDebounced();
          }
          return true;
        } catch (_) {
          return false;
        }
      }

      function extractThemeName(entry) {
        if (!entry) return '';
        if (typeof entry === 'string') return entry.trim();
        if (typeof entry === 'object') {
          const raw = entry.name || entry.title || entry.label || entry.filename || entry.file || '';
          return String(raw).replace(/\.json$/i, '').trim();
        }
        return '';
      }

      function getCurrentThemeName() {
        const themeSelect = stDoc.querySelector('#themes');
        return themeSelect ? String(themeSelect.value || '').trim() : '';
      }

      function settleTavernTopBar() {
        try {
          ['top-bar', 'top-settings-holder'].forEach((id) => {
            const el = stDoc.getElementById(id);
            if (!el) return;
            if (el.style.display === 'none') el.style.display = '';
            if (el.style.visibility === 'hidden') el.style.visibility = '';
            if (el.style.opacity === '0') el.style.opacity = '';
          });
          // 触发一次轻量重排，确保酒馆顶栏与新主题样式完全同步
          stWin.dispatchEvent(new Event('resize'));
        } catch (_) {}
      }

      function applyThemeSilent(themeName, showToastMsg = false, { forceReapply = false } = {}) {
        const name = extractThemeName(themeName);
        if (!name) return false;
        const themeSelect = stDoc.querySelector('#themes');
        if (!themeSelect) {
          if (showToastMsg) toast('未找到主题选择器 #themes');
          return false;
        }
        if (!Array.from(themeSelect.options).some((o) => o.value === name)) {
          const opt = stDoc.createElement('option');
          opt.value = name;
          opt.textContent = name;
          themeSelect.appendChild(opt);
        }
        if (!forceReapply && themeSelect.value === name) {
          if (showToastMsg) toast(`当前已在使用主题：${name}`);
          return true;
        }
        themeSelect.value = name;
        const EvtCtor = stWin.Event || Event;
        if (localThemeDataCache.has(name)) {
          applyThemeDataDirectly(name).then((ok) => {
            if (!ok) themeSelect.dispatchEvent(new EvtCtor('change', { bubbles: true }));
          });
        } else {
          themeSelect.dispatchEvent(new EvtCtor('change', { bubbles: true }));
        }
        stWin.setTimeout(() => syncScriptsForTheme(name, { showNotice: true }), 180);
        if (typeof stWin.__USB_ON_THEME_SWITCHED__ === 'function') stWin.__USB_ON_THEME_SWITCHED__();
        if (showToastMsg) toast(`已应用主题：${name}`);
        return true;
      }

      // --- 角色卡切换自动应用绑定美化（等待角色抽屉收起完成后再切，避免顶栏渲染丢失） ---
      let aliveCharWatch = true;
      let lastWatchedCharKey = '__INIT__';
      let charSwitchTimer = null;
      let topBarSettleTimer = null;
      const PRE_CHAR_THEME_KEY = 'USB_BTI_PreCharBindTheme_v1';
      let preCharBindTheme = '';
      try { preCharBindTheme = (stWin.sessionStorage && stWin.sessionStorage.getItem(PRE_CHAR_THEME_KEY)) || ''; } catch (_) {}
      function setPreCharBindTheme(val) {
        preCharBindTheme = String(val || '').trim();
        try {
          if (stWin.sessionStorage) {
            if (preCharBindTheme) stWin.sessionStorage.setItem(PRE_CHAR_THEME_KEY, preCharBindTheme);
            else stWin.sessionStorage.removeItem(PRE_CHAR_THEME_KEY);
          }
        } catch (_) {}
      }

      function restoreThemeAfterUnbindOrLeave(notifySwitch = false) {
        const defTheme = (charBindStore.defaultTheme || '').trim();
        const fallbackTheme = defTheme || preCharBindTheme;
        if (!fallbackTheme) return false;
        const isRestoringPrev = !defTheme && Boolean(preCharBindTheme);
        setPreCharBindTheme('');
        const curTheme = getCurrentThemeName();
        if (curTheme !== fallbackTheme) {
          const ok = applyThemeSilent(fallbackTheme, false, { forceReapply: false });
          if (ok) {
            clearTimeout(topBarSettleTimer);
            topBarSettleTimer = stWin.setTimeout(settleTavernTopBar, 260);
            if (notifySwitch) {
              toast(isRestoringPrev ? `已恢复切入角色前的美化：${fallbackTheme}` : `已切回默认美化：${fallbackTheme}`);
            }
          }
          return ok;
        }
        clearTimeout(topBarSettleTimer);
        topBarSettleTimer = stWin.setTimeout(settleTavernTopBar, 220);
        return true;
      }

      function applyBoundThemeForCharacter(charInfo, { force = false, notifySwitch = false } = {}) {
        charBindStore = loadCharBindStore();
        if (!force && !charBindStore.enabled) return;

        const boundTheme = charInfo && charInfo.key ? String(charBindStore.bindings[charInfo.key] || '').trim() : '';
        const curTheme = getCurrentThemeName();

        if (boundTheme) {
          // 首次从「未绑定状态」切入「已绑定专属美化的角色卡」时，记住切入前正在使用的美化
          if (!preCharBindTheme && curTheme) {
            setPreCharBindTheme(curTheme);
          }
          if (curTheme !== boundTheme) {
            const ok = applyThemeSilent(boundTheme, false, { forceReapply: false });
            if (ok) {
              clearTimeout(topBarSettleTimer);
              topBarSettleTimer = stWin.setTimeout(settleTavernTopBar, 260);
              if (notifySwitch) {
                toast(`已为「${charInfo.name}」切换专属美化：${boundTheme}`);
              }
            }
          } else {
            clearTimeout(topBarSettleTimer);
            topBarSettleTimer = stWin.setTimeout(settleTavernTopBar, 220);
          }
          return;
        }

        // 切出到未绑定角色或回到首页：有默认美化则切默认，没设置默认则恢复切入角色前使用的美化
        restoreThemeAfterUnbindOrLeave(notifySwitch);
      }

      const handleCharacterChanged = (isInitial = false) => {
        if (!aliveCharWatch) return;
        const curChar = getCurrentCharacterInfo();
        const curKey = curChar ? curChar.key : '';
        if (!isInitial && curKey === lastWatchedCharKey) return;
        const wasInit = lastWatchedCharKey === '__INIT__';
        lastWatchedCharKey = curKey;

        // 首次启动时仅对已绑定专属美化的角色生效；后续切换角色时同时支持回退默认美化
        if (wasInit) {
          if (curChar && charBindStore.enabled && charBindStore.bindings[curChar.key]) {
            applyBoundThemeForCharacter(curChar, { force: false, notifySwitch: false });
          }
        } else {
          applyBoundThemeForCharacter(curChar, { force: false, notifySwitch: true });
          if (hasRenderedUIOnce && activeTab === 'chars' && pane.offsetParent) {
            stWin.setTimeout(() => {
              if (aliveCharWatch && activeTab === 'chars' && pane.offsetParent) renderCharsView();
            }, 220);
          }
        }
      };

      const scheduleCharCheck = (delay = 420) => {
        if (!aliveCharWatch) return;
        clearTimeout(charSwitchTimer);
        charSwitchTimer = stWin.setTimeout(() => handleCharacterChanged(false), delay);
      };

      const onGlobalThemeChangeForScripts = () => {
        if (!aliveCharWatch) return;
        clearTimeout(scriptThemeSyncTimer);
        scriptThemeSyncTimer = stWin.setTimeout(() => {
          const curT = getCurrentThemeName();
          if (curT && curT !== lastScriptSyncTheme) {
            syncScriptsForTheme(curT, { showNotice: true });
          }
        }, 200);
      };
      const globalThemeSel = stDoc.querySelector('#themes');
      if (globalThemeSel) globalThemeSel.addEventListener('change', onGlobalThemeChangeForScripts);

      const stCtxInit = getSTContext();
      let boundChatEventName = null;
      const onStChatChanged = () => scheduleCharCheck(420);
      if (stCtxInit && stCtxInit.eventSource && typeof stCtxInit.eventSource.on === 'function' && stCtxInit.event_types) {
        boundChatEventName = stCtxInit.event_types.CHAT_CHANGED || 'chat_id_changed';
        try { stCtxInit.eventSource.on(boundChatEventName, onStChatChanged); } catch (_) {}
      }

      // 已监听 CHAT_CHANGED 事件；若绑定成功则仅保留 10 秒低频兜底，否则 4 秒轮询，大幅降低手机耗电
      const charWatchInterval = stWin.setInterval(() => {
        if (!aliveCharWatch || stDoc.hidden) return;
        const curChar = getCurrentCharacterInfo();
        const curKey = curChar ? curChar.key : '';
        if (curKey !== lastWatchedCharKey) {
          scheduleCharCheck(360);
        }
      }, boundChatEventName ? 10000 : 4000);

      stWin.setTimeout(() => handleCharacterChanged(true), 700);

      const cleanupCharWatcher = () => {
        aliveCharWatch = false;
        clearInterval(charWatchInterval);
        clearTimeout(charSwitchTimer);
        clearTimeout(topBarSettleTimer);
        clearTimeout(scriptThemeSyncTimer);
        if (globalThemeSel) globalThemeSel.removeEventListener('change', onGlobalThemeChangeForScripts);
        if (boundChatEventName && stCtxInit && stCtxInit.eventSource && typeof stCtxInit.eventSource.removeListener === 'function') {
          try { stCtxInit.eventSource.removeListener(boundChatEventName, onStChatChanged); } catch (_) {}
        }
      };
      stWin.__USB_CHAR_BIND_CLEANUP__ = cleanupCharWatcher;

      // --- 顶层 DOM 结构（4 合 1 子标签页） ---
      const pane = h('div', 'dlb-pane usb-bti-wrap');
      const tabBar = h('div', 'usb-bti-tabs');
      const tabManageBtn = h('button', 'usb-bti-tab is-active', '主题管理');
      tabManageBtn.type = 'button';
      const tabCharsBtn = h('button', 'usb-bti-tab', '角色绑定');
      tabCharsBtn.type = 'button';
      const tabBgBtn = h('button', 'usb-bti-tab', '背景绑定');
      tabBgBtn.type = 'button';
      const tabScriptsBtn = h('button', 'usb-bti-tab', '脚本绑定');
      tabScriptsBtn.type = 'button';
      const tabImportBtn = h('button', 'usb-bti-tab', '批量导入');
      tabImportBtn.type = 'button';
      tabBar.append(tabManageBtn, tabCharsBtn, tabBgBtn, tabScriptsBtn, tabImportBtn);

      const contentBox = h('div', '');
      contentBox.style.display = 'flex';
      contentBox.style.flexDirection = 'column';
      contentBox.style.gap = '10px';
      pane.append(tabBar, contentBox);

      const fileInput = stDoc.createElement('input');
      fileInput.type = 'file';
      fileInput.multiple = true;
      fileInput.accept = '.json,.css';
      fileInput.style.display = 'none';
      pane.append(fileInput);

      function detectFileType(fileName, content) {
        const lower = fileName.toLowerCase();
        if (lower.endsWith('.css')) return { type: 'css', label: 'CSS 样式', parsed: content };
        if (lower.endsWith('.json')) {
          try {
            const data = JSON.parse(content);
            if (data && typeof data === 'object' && !Array.isArray(data)) {
              const themeName = extractThemeName(data) || fileName.replace(/\.json$/i, '');
              return { type: 'theme', label: 'UI 主题', parsed: data, themeName };
            }
            return { type: 'invalid', label: '非主题 JSON', parsed: null };
          } catch {
            return { type: 'invalid', label: 'JSON 格式错误', parsed: null };
          }
        }
        return { type: 'invalid', label: '不支持的格式', parsed: null };
      }

      async function addFiles(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return;
        for (const file of files) {
          const text = await file.text();
          const detected = detectFileType(file.name, text);
          queue.push({
            fileName: file.name,
            rawText: text,
            type: detected.type,
            label: detected.label,
            parsed: detected.parsed,
            themeName: detected.themeName || '',
            status: detected.type === 'invalid' ? 'err' : 'pending',
            message: detected.themeName ? `主题名: ${detected.themeName}` : '',
          });
        }
        renderActiveTab();
        toast(`已添加 ${files.length} 个文件`);
      }

      async function importTheme(item, headers, timestampOffset = 0) {
        if (!item.parsed || typeof item.parsed !== 'object') throw new Error('主题 JSON 无效');
        const themeData = { ...item.parsed };
        const themeName = extractThemeName(themeData) || item.fileName.replace(/\.json$/i, '').trim();
        themeData.name = themeName;

        const res = await stWin.fetch('/api/themes/save', {
          method: 'POST',
          headers,
          credentials: 'same-origin',
          body: JSON.stringify(themeData),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`HTTP ${res.status}${errText ? ': ' + errText.slice(0, 40) : ''}`);
        }

        // 同步写入前端 power-user 内存 themes 数组与本地缓存，确保无需刷新即可真应用
        await syncThemeObjectToFrontend(themeData);

        const themeSelect = stDoc.querySelector('#themes');
        if (themeSelect) {
          const exists = Array.from(themeSelect.options).some((o) => o.value === themeName);
          if (!exists) {
            const opt = stDoc.createElement('option');
            opt.value = themeName;
            opt.textContent = themeName;
            themeSelect.appendChild(opt);
          }
          if (autoApplyTheme) {
            themeSelect.value = themeName;
            await applyThemeDataDirectly(themeName);
          }
        }
        if (!cachedThemes.includes(themeName)) cachedThemes.push(themeName);

        const patch = { importedAt: Date.now() + timestampOffset };
        if (importTargetCategory && metaStore.categories.includes(importTargetCategory)) {
          patch.category = importTargetCategory;
        }
        if (!metaStore.knownThemes.includes(themeName)) {
          metaStore.knownThemes.push(themeName);
          metaStore.knownInited = true;
        }
        setThemeMeta(themeName, patch);

        item.message = importTargetCategory ? `主题: ${themeName}（分类: ${importTargetCategory}）` : `主题: ${themeName}`;
      }

      function getCssTextarea() {
        return stDoc.querySelector('#customCSS') || stDoc.querySelector('#CustomCSS') || stDoc.querySelector('#custom_css');
      }

      function loadCssLibrary() {
        try {
          const raw = storage.getItem(CSS_LIB_KEY);
          const obj = raw ? JSON.parse(raw) : {};
          return obj && typeof obj === 'object' ? obj : {};
        } catch {
          return {};
        }
      }

      function saveCssLibrary(lib) {
        try { storage.setItem(CSS_LIB_KEY, JSON.stringify(lib || {})); } catch {}
      }

      function syncCustomCssToTavern(newCss) {
        const cssBox = getCssTextarea();
        if (cssBox) {
          cssBox.value = newCss;
          cssBox.dispatchEvent(new Event('input', { bubbles: true }));
          cssBox.dispatchEvent(new Event('change', { bubbles: true }));
          if (stWin.$) {
            try { stWin.$(cssBox).val(newCss).trigger('input').trigger('change'); } catch {}
          }
        }
        const stCtxCss = getSTContext();
        try {
          const pu = (stCtxCss && stCtxCss.powerUserSettings) || stWin.power_user || (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu === 'object') pu.custom_css = newCss;
        } catch {}
        let customStyleEl = stDoc.getElementById('custom-style');
        if (!customStyleEl) {
          customStyleEl = stDoc.createElement('style');
          customStyleEl.id = 'custom-style';
          (stDoc.head || stDoc.documentElement).appendChild(customStyleEl);
        }
        customStyleEl.textContent = newCss;
        if (stCtxCss && typeof stCtxCss.saveSettingsDebounced === 'function') {
          try { stCtxCss.saveSettingsDebounced(); } catch {}
        } else if (typeof stWin.saveSettingsDebounced === 'function') {
          try { stWin.saveSettingsDebounced(); } catch {}
        }
      }

      function applyCssBlockToTavern(blockName, cssBody) {
        const cssBox = getCssTextarea();
        const startTag = `/* === [USB美化: ${blockName}] === */`;
        const endTag = `/* === [/USB美化: ${blockName}] === */`;
        const wrappedBlock = `${startTag}\n${cssBody.trim()}\n${endTag}`;
        let currentCss = cssBox ? (cssBox.value || '') : '';
        const escapedName = blockName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const blockRegex = new RegExp(
          `\\/\\* === \\[USB美化: ${escapedName}\\] === \\*\\/[\\s\\S]*?\\/\\* === \\[\\/USB美化: ${escapedName}\\] === \\*\\/`,
          'g'
        );
        if (blockRegex.test(currentCss)) {
          currentCss = currentCss.replace(blockRegex, wrappedBlock);
        } else {
          currentCss = (currentCss.trimEnd() ? currentCss.trimEnd() + '\n\n' : '') + wrappedBlock + '\n';
        }
        syncCustomCssToTavern(currentCss);
      }

      function removeCssBlockFromTavern(blockName) {
        const cssBox = getCssTextarea();
        if (!cssBox) return;
        const escapedName = blockName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(
          `\\n?\\/\\* === \\[USB美化: ${escapedName}\\] === \\*\\/[\\s\\S]*?\\/\\* === \\[\\/USB美化: ${escapedName}\\] === \\*\\/\\n?`,
          'g'
        );
        const nextCss = (cssBox.value || '').replace(re, '\n').trim();
        syncCustomCssToTavern(nextCss);
      }

      async function importCss(item) {
        const cssBox = getCssTextarea();
        if (!cssBox) throw new Error('未找到 #customCSS 输入框');

        const blockName = item.fileName.replace(/\.css$/i, '');
        const cssBody = (typeof item.parsed === 'string' ? item.parsed : item.rawText).trim();
        const lib = loadCssLibrary();
        const existed = Boolean(lib[blockName]);

        lib[blockName] = { css: cssBody, updatedAt: Date.now() };
        saveCssLibrary(lib);

        if (overwriteExisting || !existed) {
          applyCssBlockToTavern(blockName, cssBody);
          item.message = existed ? '已覆盖并实时应用' : '已导入并实时应用';
        } else {
          item.message = '已存入 CSS 库（未覆盖当前）';
        }
      }

      async function runBatchImport() {
        if (isImporting) return;
        const pending = queue.filter((i) => i.status === 'pending');
        if (!pending.length) {
          toast('没有待导入的文件');
          return;
        }

        isImporting = true;
        renderActiveTab();

        const headers = await getAuthHeaders();
        let okCount = 0;
        let errCount = 0;

        for (let i = 0; i < pending.length; i++) {
          const item = pending[i];
          try {
            if (item.type === 'theme') await importTheme(item, headers, i);
            else if (item.type === 'css') await importCss(item);
            else throw new Error('不支持的文件类型');
            item.status = 'ok';
            okCount++;
          } catch (err) {
            item.status = 'err';
            item.message = (err && err.message) || '导入失败';
            errCount++;
          }
          renderActiveTab();
        }

        isImporting = false;
        renderActiveTab();
        toast(`导入完成：成功 ${okCount} 个，失败 ${errCount} 个`);
      }

      function getDomThemeNames() {
        const themeSelect = stDoc.querySelector('#themes');
        if (!themeSelect) return [];
        return Array.from(themeSelect.options)
          .map((o) => (o.value || o.textContent || '').trim())
          .filter(Boolean);
      }

      function extractThemeTimestamp(entry) {
        if (!entry || typeof entry !== 'object') return 0;
        const cand = entry.importedAt || entry.mtimeMs || entry.mtime || entry.updatedAt || entry.createdAt || entry.date_last_modified || entry.lastModified || entry.timestamp || entry.date;
        if (typeof cand === 'number' && cand > 0) return cand < 1e12 ? cand * 1000 : cand;
        if (typeof cand === 'string' && cand.trim()) {
          const t = Date.parse(cand);
          if (!Number.isNaN(t) && t > 0) return t;
        }
        return 0;
      }

      function syncThemeDiscovery(names, apiTimestampMap = null) {
        const cleanNames = (names || []).map(extractThemeName).filter(Boolean);
        if (!cleanNames.length) return;
        let changed = false;

        if (apiTimestampMap && apiTimestampMap.size > 0) {
          apiTimestampMap.forEach((ts, name) => {
            if (ts > 0 && !getThemeImportedAt(name)) {
              const prev = metaStore.themeMeta[name] || {};
              metaStore.themeMeta[name] = { ...prev, importedAt: ts };
              changed = true;
            }
          });
        }

        const knownSet = new Set(metaStore.knownThemes || []);
        if (!metaStore.knownInited) {
          cleanNames.forEach((n) => knownSet.add(n));
          metaStore.knownThemes = Array.from(knownSet);
          metaStore.knownInited = true;
          changed = true;
        } else {
          const nowBase = Date.now();
          let offset = 0;
          cleanNames.forEach((n) => {
            if (!knownSet.has(n)) {
              knownSet.add(n);
              if (!getThemeImportedAt(n)) {
                const prev = metaStore.themeMeta[n] || {};
                metaStore.themeMeta[n] = { ...prev, importedAt: nowBase + (offset++) };
              }
              changed = true;
            }
          });
          if (changed) metaStore.knownThemes = Array.from(knownSet);
        }

        if (changed) saveThemeMetaStore();
      }

      async function loadInstalledThemes() {
        // 兼容 TT酒馆 / iOS WKWebView：严禁请求 /api/settings/get（该接口会一次性拉取全部主题的完整 Base64 CSS，极易导致 iOS/TT 内存爆表闪退）
        // 直接零开销读取酒馆原生 #themes 列表与内存中的 power-user.js themes 数组
        const domNames = getDomThemeNames();
        const memNames = [];
        const tsMap = new Map();
        try {
          const mod = await getPowerUserModule();
          if (mod && Array.isArray(mod.themes)) {
            mod.themes.forEach((entry) => {
              const n = extractThemeName(entry);
              if (!n) return;
              memNames.push(n);
              const ts = extractThemeTimestamp(entry);
              if (ts > 0) tsMap.set(n, ts);
            });
          }
        } catch (_) {}
        cachedThemes = Array.from(new Set([...domNames, ...memNames]));
        syncThemeDiscovery(cachedThemes, tsMap);
        return cachedThemes;
      }

      async function deleteThemesByNames(names) {
        const targets = (names || []).map(extractThemeName).filter(Boolean);
        if (!targets.length) return;
        if (!safeConfirm(`确定永久删除选中的 ${targets.length} 个 UI 主题吗？`)) return;
        const headers = await getAuthHeaders();
        const themeSelect = stDoc.querySelector('#themes');
        let okCount = 0;
        const failedList = [];

        for (const themeName of targets) {
          try {
            const res = await stWin.fetch('/api/themes/delete', {
              method: 'POST',
              headers,
              credentials: 'same-origin',
              body: JSON.stringify({ name: themeName }),
            });
            if (!res.ok) {
              const errText = await res.text().catch(() => '');
              throw new Error(`HTTP ${res.status}${errText ? ' ' + errText.slice(0, 30) : ''}`);
            }
            if (themeSelect) {
              Array.from(themeSelect.options).forEach((o) => {
                if (o.value === themeName) o.remove();
              });
            }
            await removeThemeFromFrontendMemory(themeName);
            cachedThemes = cachedThemes.filter((t) => t !== themeName);
            selectedThemes.delete(themeName);
            if (metaStore.themeMeta[themeName]) {
              delete metaStore.themeMeta[themeName];
            }
            metaStore.knownThemes = (metaStore.knownThemes || []).filter((t) => t !== themeName);
            okCount++;
          } catch (err) {
            failedList.push(`${themeName}(${(err && err.message) || '失败'})`);
            console.warn('[batch-theme-import] 删除主题失败:', themeName, err);
          }
        }
        saveThemeMetaStore();
        // 重新向后端拉取一次列表核验，确保界面与服务器磁盘完全一致
        await loadInstalledThemes();
        if (failedList.length > 0) {
          toast(`成功删除 ${okCount} 个，失败 ${failedList.length} 个（酒馆内置主题无法删除）`);
        } else {
          toast(`已永久删除 ${okCount} 个主题`);
        }
        renderManageListOnly();
      }

      let applyUiTimer = null;
      function applyTheme(themeName) {
        if (applyThemeSilent(themeName, true)) {
          clearTimeout(applyUiTimer);
          applyUiTimer = stWin.setTimeout(() => {
            if (!pane.offsetParent) return;
            if (activeTab === 'manage') renderManageListOnly();
            else if (activeTab === 'chars') renderCharsView();
          }, 220);
        }
      }

      function getCssBlocks() {
        const cssBox = getCssTextarea();
        const rawCss = cssBox ? (cssBox.value || '') : '';
        const activeMap = new Map();
        const re = /\/\* === \[USB美化: ([^\]]+)\] === \*\/([\s\S]*?)\/\* === \[\/USB美化: \1\] === \*\//g;
        let match;
        while ((match = re.exec(rawCss)) !== null) {
          activeMap.set(match[1], match[2].trim());
        }
        const lib = loadCssLibrary();
        const names = Array.from(new Set([...Object.keys(lib), ...activeMap.keys()]));
        return names.map((name) => {
          const isActive = activeMap.has(name);
          const body = isActive ? activeMap.get(name) : (lib[name] && lib[name].css) || '';
          const updatedAt = (lib[name] && lib[name].updatedAt) || 0;
          return { name, length: body.length, active: isActive, css: body, updatedAt };
        });
      }

      function toggleCssBlock(blockName, enable) {
        const lib = loadCssLibrary();
        const blocks = getCssBlocks();
        const target = blocks.find((b) => b.name === blockName);
        if (!target) return;
        if (!lib[blockName] && target.css) {
          lib[blockName] = { css: target.css, updatedAt: Date.now() };
          saveCssLibrary(lib);
        }
        if (enable) {
          applyCssBlockToTavern(blockName, target.css);
          toast(`已应用 CSS：${blockName}`);
        } else {
          removeCssBlockFromTavern(blockName);
          toast(`已停用 CSS：${blockName}`);
        }
        renderManageListOnly();
      }

      function deleteCssBlock(blockName) {
        removeCssBlockFromTavern(blockName);
        const lib = loadCssLibrary();
        if (lib[blockName]) {
          delete lib[blockName];
          saveCssLibrary(lib);
        }
        toast(`已删除 CSS 块：${blockName}`);
        renderManageListOnly();
      }

      function clearAllCustomCss() {
        syncCustomCssToTavern('');
        toast('已清空全部自定义 CSS');
        renderManageListOnly();
      }

      function getFilteredAndSortedThemes(currentTheme) {
        const domNow = getDomThemeNames();
        const mergedSource = cachedThemes.length ? Array.from(new Set([...cachedThemes, ...domNow])) : domNow;
        const sourceThemes = mergedSource
          .map(extractThemeName)
          .filter(Boolean);
        syncThemeDiscovery(sourceThemes);
        const origIndex = new Map(sourceThemes.map((n, idx) => [n, idx]));
        const kw = manageFilter;

        let list = sourceThemes.filter((name) => {
          if (kw && !name.toLowerCase().includes(kw)) return false;
          const cat = getThemeCategory(name);
          if (metaStore.activeCategory === CAT_UNCATEGORIZED) return !cat;
          if (metaStore.activeCategory !== CAT_ALL && metaStore.categories.includes(metaStore.activeCategory)) {
            return cat === metaStore.activeCategory;
          }
          return true;
        });

        const sortBy = metaStore.sortBy || 'default';
        const cmpName = (a, b) => a.localeCompare(b, 'zh-CN', { numeric: true, sensitivity: 'base' });

        list.sort((a, b) => {
          if (metaStore.pinCurrent) {
            const aCur = a === currentTheme ? 1 : 0;
            const bCur = b === currentTheme ? 1 : 0;
            if (aCur !== bCur) return bCur - aCur;
          }
          if (sortBy === 'imported_desc') {
            const ta = getThemeImportedAt(a);
            const tb = getThemeImportedAt(b);
            if (ta !== tb) return tb - ta;
            return (origIndex.get(b) || 0) - (origIndex.get(a) || 0);
          }
          if (sortBy === 'imported_asc') {
            const ta = getThemeImportedAt(a);
            const tb = getThemeImportedAt(b);
            if (ta !== tb) return ta - tb;
            return (origIndex.get(a) || 0) - (origIndex.get(b) || 0);
          }
          if (sortBy === 'name_asc') return cmpName(a, b);
          if (sortBy === 'name_desc') return cmpName(b, a);
          if (sortBy === 'category') {
            const ca = getThemeCategory(a) || '\uffff';
            const cb = getThemeCategory(b) || '\uffff';
            const c = cmpName(ca, cb);
            return c !== 0 ? c : cmpName(a, b);
          }
          return (origIndex.get(a) || 0) - (origIndex.get(b) || 0);
        });

        return { allThemes: sourceThemes, filtered: list };
      }

      // 通用分页条（首页 / 上一页 / 页码输入+跳转 / 下一页 / 尾页）
      function buildCommonPager(curPage, totalPages, onJump) {
        const pager = h('div', 'usb-bti-pager');

        const firstBtn = h('button', 'usb-bti-mini-btn', '首页');
        firstBtn.type = 'button';
        firstBtn.disabled = curPage <= 1;
        firstBtn.addEventListener('click', () => onJump(1));

        const prevBtn = h('button', 'usb-bti-mini-btn', '上一页');
        prevBtn.type = 'button';
        prevBtn.disabled = curPage <= 1;
        prevBtn.addEventListener('click', () => onJump(curPage - 1));

        const jumpBox = h('div', 'usb-bti-page-jump');
        const pageInput = stDoc.createElement('input');
        pageInput.type = 'number';
        pageInput.min = '1';
        pageInput.max = String(totalPages);
        pageInput.value = String(curPage);
        pageInput.className = 'usb-bti-page-input';
        pageInput.title = `输入页码 (1-${totalPages})`;
        pageInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            onJump(pageInput.value);
          }
        });

        const totalSpan = h('span', 'usb-bti-meta', `/ ${totalPages}页`);
        totalSpan.style.marginTop = '0';

        const goBtn = h('button', 'usb-bti-mini-btn', '跳转');
        goBtn.type = 'button';
        goBtn.addEventListener('click', () => onJump(pageInput.value));

        jumpBox.append(pageInput, totalSpan, goBtn);

        const nextBtn = h('button', 'usb-bti-mini-btn', '下一页');
        nextBtn.type = 'button';
        nextBtn.disabled = curPage >= totalPages;
        nextBtn.addEventListener('click', () => onJump(curPage + 1));

        const lastBtn = h('button', 'usb-bti-mini-btn', '尾页');
        lastBtn.type = 'button';
        lastBtn.disabled = curPage >= totalPages;
        lastBtn.addEventListener('click', () => onJump(totalPages));

        pager.append(firstBtn, prevBtn, jumpBox, nextBtn, lastBtn);
        return pager;
      }

      // 通用可搜索分类下拉面板（供「批量归类」与「单个主题分类」共用，均支持搜索内直接新建分组）
      function buildCategoryPickerPanel({ currentSelected, catCounts, uncatCount, searchState, onSearchChange, onSelect, onCreateAndSelect, onClose, createPrefix = '+ 新建并选中分组' }) {
        const pickerPanel = h('div', 'usb-bti-picker-panel');
        const pickerTop = h('div', 'usb-bti-batch-row');

        const pickerInput = stDoc.createElement('input');
        pickerInput.type = 'text';
        pickerInput.className = 'usb-bti-search';
        pickerInput.placeholder = '搜索分类，或直接输入新分类名回车创建...';
        pickerInput.value = searchState || '';

        const pickerCloseBtn = h('button', 'usb-bti-mini-btn', '收起');
        pickerCloseBtn.type = 'button';
        pickerCloseBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onClose();
        });

        pickerTop.append(pickerInput, pickerCloseBtn);
        const pickerListEl = h('div', 'usb-bti-picker-list');

        const renderOptions = () => {
          pickerListEl.innerHTML = '';
          const rawQ = (pickerInput.value || '').trim();
          const q = rawQ.toLowerCase();
          const sortedCats = getSortedCategories(catCounts);
          const exactExists =
            rawQ === '未分类' ||
            rawQ === '全部' ||
            metaStore.categories.some((c) => c.toLowerCase() === q);

          if (rawQ && !exactExists) {
            const createBtn = h('button', 'usb-bti-picker-opt is-create', `${createPrefix}「${rawQ}」`);
            createBtn.type = 'button';
            createBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              onCreateAndSelect(rawQ);
            });
            pickerListEl.append(createBtn);
          }

          if (!q || '未分类'.includes(q)) {
            const unBtn = h('button', `usb-bti-picker-opt${currentSelected === '' ? ' is-active' : ''}`);
            unBtn.type = 'button';
            unBtn.append(
              h('span', '', `未分类 (${uncatCount})`),
              h('span', '', currentSelected === '' ? '✓ 当前' : '')
            );
            unBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              onSelect('');
            });
            pickerListEl.append(unBtn);
          }

          sortedCats.forEach((cat) => {
            if (q && !cat.toLowerCase().includes(q)) return;
            const optBtn = h('button', `usb-bti-picker-opt${currentSelected === cat ? ' is-active' : ''}`);
            optBtn.type = 'button';
            optBtn.append(
              h('span', '', `${cat} (${catCounts.get(cat) || 0})`),
              h('span', '', currentSelected === cat ? '✓ 当前' : '')
            );
            optBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              onSelect(cat);
            });
            pickerListEl.append(optBtn);
          });
        };

        let inputTimer = null;
        let isComp = false;
        pickerInput.addEventListener('click', (e) => e.stopPropagation());
        pickerInput.addEventListener('compositionstart', () => { isComp = true; });
        pickerInput.addEventListener('compositionend', () => {
          isComp = false;
          clearTimeout(inputTimer);
          inputTimer = stWin.setTimeout(() => {
            if (onSearchChange) onSearchChange(pickerInput.value || '');
            renderOptions();
          }, 80);
        });
        pickerInput.addEventListener('input', () => {
          if (isComp) return;
          clearTimeout(inputTimer);
          inputTimer = stWin.setTimeout(() => {
            if (onSearchChange) onSearchChange(pickerInput.value || '');
            renderOptions();
          }, 80);
        });
        pickerInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            const rawQ = (pickerInput.value || '').trim();
            if (!rawQ) return;
            if (rawQ === '未分类') {
              onSelect('');
              return;
            }
            const matched = metaStore.categories.find((c) => c.toLowerCase() === rawQ.toLowerCase());
            if (matched) onSelect(matched);
            else onCreateAndSelect(rawQ);
          }
        });

        renderOptions();
        pickerPanel.append(pickerTop, pickerListEl);
        return pickerPanel;
      }

      // 通用可搜索主题下拉面板（供「角色绑定」选择主题用）
      function buildThemePickerPanel({ currentThemeVal, allowEmptyLabel, onSelect, onClose }) {
        const pickerPanel = h('div', 'usb-bti-picker-panel');
        const pickerTop = h('div', 'usb-bti-batch-row');

        const inp = stDoc.createElement('input');
        inp.type = 'text';
        inp.className = 'usb-bti-search';
        inp.placeholder = '搜索主题名或分类...';
        inp.value = charThemePickerSearch || '';

        const closeBtn = h('button', 'usb-bti-mini-btn', '收起');
        closeBtn.type = 'button';
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onClose();
        });

        pickerTop.append(inp, closeBtn);
        const listEl = h('div', 'usb-bti-picker-list');

        const domNow = getDomThemeNames();
        const allThemes = Array.from(new Set([...(cachedThemes || []), ...domNow])).map(extractThemeName).filter(Boolean);
        const curActiveTheme = getCurrentThemeName();
        let displayLimit = 60;

        const renderOpts = (resetLimit = false) => {
          if (resetLimit) displayLimit = 60;
          listEl.innerHTML = '';
          const q = (inp.value || '').trim().toLowerCase();

          if (allowEmptyLabel && (!q || allowEmptyLabel.toLowerCase().includes(q))) {
            const clearOpt = h('button', `usb-bti-picker-opt${!currentThemeVal ? ' is-active' : ''}`);
            clearOpt.type = 'button';
            clearOpt.append(
              h('span', '', allowEmptyLabel),
              h('span', '', !currentThemeVal ? '✓ 当前' : '')
            );
            clearOpt.addEventListener('click', (e) => {
              e.stopPropagation();
              onSelect('');
            });
            listEl.append(clearOpt);
          }

          const matched = [];
          for (let i = 0; i < allThemes.length; i++) {
            const tName = allThemes[i];
            const tCat = getThemeCategory(tName);
            if (q && !tName.toLowerCase().includes(q) && !tCat.toLowerCase().includes(q)) continue;
            matched.push({ tName, tCat });
          }

          matched.sort((a, b) => {
            const ab = a.tName === currentThemeVal ? 1 : 0;
            const bb = b.tName === currentThemeVal ? 1 : 0;
            if (ab !== bb) return bb - ab;
            const ac = a.tName === curActiveTheme ? 1 : 0;
            const bc = b.tName === curActiveTheme ? 1 : 0;
            if (ac !== bc) return bc - ac;
            return a.tName.localeCompare(b.tName, 'zh-CN', { numeric: true });
          });

          const sliceEnd = Math.min(matched.length, displayLimit);
          for (let i = 0; i < sliceEnd; i++) {
            const { tName, tCat } = matched[i];
            const optBtn = h('button', `usb-bti-picker-opt${currentThemeVal === tName ? ' is-active' : ''}`);
            optBtn.type = 'button';
            const label = tCat ? `${tName} [${tCat}]` : tName;
            const tag = currentThemeVal === tName ? '✓ 已绑' : (tName === curActiveTheme ? '使用中' : '');
            optBtn.append(h('span', '', label), h('span', '', tag));
            optBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              onSelect(tName);
            });
            listEl.append(optBtn);
          }

          if (matched.length > sliceEnd) {
            const remain = matched.length - sliceEnd;
            const moreRow = h('div', 'usb-bti-batch-row');
            moreRow.style.justifyContent = 'center';
            moreRow.style.padding = '4px 0';
            const loadMoreBtn = h('button', 'usb-bti-mini-btn', `加载更多 (剩余 ${remain} / 共 ${matched.length} 个)`);
            loadMoreBtn.type = 'button';
            loadMoreBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              displayLimit += 80;
              renderOpts(false);
            });
            const showAllBtn = h('button', 'usb-bti-mini-btn is-primary', '显示全部');
            showAllBtn.type = 'button';
            showAllBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              displayLimit = matched.length;
              renderOpts(false);
            });
            moreRow.append(loadMoreBtn, showAllBtn);
            listEl.append(moreRow);
          }

          if (matched.length === 0 && !allowEmptyLabel) {
            listEl.append(h('div', 'usb-bti-empty', '未找到匹配的主题'));
          }
        };

        let timer = null;
        let isComp = false;
        inp.addEventListener('click', (e) => e.stopPropagation());
        inp.addEventListener('compositionstart', () => { isComp = true; });
        inp.addEventListener('compositionend', () => {
          isComp = false;
          clearTimeout(timer);
          timer = stWin.setTimeout(() => {
            charThemePickerSearch = inp.value || '';
            renderOpts(true);
          }, 80);
        });
        inp.addEventListener('input', () => {
          if (isComp) return;
          clearTimeout(timer);
          timer = stWin.setTimeout(() => {
            charThemePickerSearch = inp.value || '';
            renderOpts(true);
          }, 80);
        });

        renderOpts();
        pickerPanel.append(pickerTop, listEl);
        return pickerPanel;
      }

      // --- 视图 1：主题管理页 ---
      let manageListContainer = null;
      let searchDebounceTimer = null;

      function renderManageView() {
        contentBox.innerHTML = '';

        const topRow = h('div', 'usb-bti-toolbar');
        const searchInput = stDoc.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'usb-bti-search';
        searchInput.placeholder = '搜索已安装的 UI 主题 / CSS...';
        searchInput.value = manageFilter;
        let isComposingSearch = false;
        searchInput.addEventListener('compositionstart', () => { isComposingSearch = true; });
        searchInput.addEventListener('compositionend', () => {
          isComposingSearch = false;
          clearTimeout(searchDebounceTimer);
          searchDebounceTimer = stWin.setTimeout(() => {
            manageFilter = searchInput.value.trim().toLowerCase();
            managePage = 1;
            renderManageListOnly();
          }, 120);
        });
        searchInput.addEventListener('input', () => {
          if (isComposingSearch) return;
          clearTimeout(searchDebounceTimer);
          searchDebounceTimer = stWin.setTimeout(() => {
            manageFilter = searchInput.value.trim().toLowerCase();
            managePage = 1;
            renderManageListOnly();
          }, 140);
        });

        const sortSelect = stDoc.createElement('select');
        sortSelect.className = 'usb-bti-select';
        sortSelect.title = '主题排序方式';
        [
          ['imported_desc', '按导入时间：最新'],
          ['imported_asc', '按导入时间：最早'],
          ['name_asc', '按名称：A → Z'],
          ['name_desc', '按名称：Z → A'],
          ['category', '按分类排序'],
          ['default', '酒馆默认顺序'],
        ].forEach(([val, text]) => {
          const opt = stDoc.createElement('option');
          opt.value = val;
          opt.textContent = text;
          sortSelect.appendChild(opt);
        });
        sortSelect.value = metaStore.sortBy || 'imported_desc';
        sortSelect.addEventListener('change', () => {
          metaStore.sortBy = sortSelect.value;
          saveThemeMetaStore();
          managePage = 1;
          renderManageListOnly();
        });

        const pinBtn = h('button', `usb-bti-toggle${metaStore.pinCurrent ? ' is-on' : ''}`, '当前置顶');
        pinBtn.type = 'button';
        pinBtn.title = '将正在使用的主题置顶显示';
        pinBtn.addEventListener('click', () => {
          metaStore.pinCurrent = !metaStore.pinCurrent;
          saveThemeMetaStore();
          pinBtn.classList.toggle('is-on', metaStore.pinCurrent);
          renderManageListOnly();
        });

        const batchToggleBtn = h('button', `usb-bti-toggle${batchMode ? ' is-on' : ''}`, batchMode ? '退出批量' : '批量管理');
        batchToggleBtn.type = 'button';
        batchToggleBtn.addEventListener('click', () => {
          batchMode = !batchMode;
          if (!batchMode) {
            selectedThemes.clear();
            batchPickerOpen = false;
            batchPickerSearch = '';
          }
          batchToggleBtn.classList.toggle('is-on', batchMode);
          batchToggleBtn.textContent = batchMode ? '退出批量' : '批量管理';
          renderManageListOnly();
        });

        topRow.append(searchInput, sortSelect, pinBtn, batchToggleBtn);

        manageListContainer = h('div', 'usb-bti-list');
        contentBox.append(topRow, manageListContainer);
        renderManageListOnly();
      }

      function renderManageListOnly() {
        if (!manageListContainer) return;
        revokeActiveThumbUrls();
        if (!thumbIndexLoaded) {
          loadThumbIndex().then(() => {
            if (activeTab === 'manage' && manageListContainer) renderManageListOnly();
          });
        }
        manageListContainer.innerHTML = '';
        const kw = manageFilter;

        const currentTheme = getCurrentThemeName();
        const { allThemes, filtered: themes } = getFilteredAndSortedThemes(currentTheme);

        // 统计背景绑定与角色绑定情况（三合一联动展示）
        const bgBindings = loadBgConfigSnapshot();
        charBindStore = loadCharBindStore();
        const themeCharCountMap = new Map();
        Object.keys(charBindStore.bindings || {}).forEach((cKey) => {
          const tName = charBindStore.bindings[cKey];
          if (tName) themeCharCountMap.set(tName, (themeCharCountMap.get(tName) || 0) + 1);
        });

        // 0. 折叠式主题分组栏
        const catCounts = new Map();
        let uncatCount = 0;
        allThemes.forEach((n) => {
          const c = getThemeCategory(n);
          if (!c) uncatCount++;
          else catCounts.set(c, (catCounts.get(c) || 0) + 1);
        });

        if (
          metaStore.activeCategory !== CAT_ALL &&
          metaStore.activeCategory !== CAT_UNCATEGORIZED &&
          !metaStore.categories.includes(metaStore.activeCategory)
        ) {
          metaStore.activeCategory = CAT_ALL;
        }

        const activeCatLabel =
          metaStore.activeCategory === CAT_ALL
            ? `全部 (${allThemes.length})`
            : metaStore.activeCategory === CAT_UNCATEGORIZED
            ? `未分类 (${uncatCount})`
            : `${metaStore.activeCategory} (${catCounts.get(metaStore.activeCategory) || 0})`;

        const catBox = h('div', 'usb-bti-cat-box');
        const catHead = h('div', 'usb-bti-cat-head');
        const catHeadLeft = h('div', 'usb-bti-cat-head-left');
        const catArrow = h('span', 'usb-bti-cat-arrow', metaStore.catCollapsed ? '▶' : '▼');
        const catCurLabel = h('span', 'usb-bti-cat-cur-label', `分组：${activeCatLabel} · 共 ${metaStore.categories.length} 个自定义分组`);
        catHeadLeft.append(catArrow, catCurLabel);

        const catHeadActs = h('div', 'usb-bti-cat-head-acts');
        const newCatBtn = h('button', 'usb-bti-mini-btn', '+ 新建分组');
        newCatBtn.type = 'button';
        newCatBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const name = (safePrompt('请输入新主题分组名称：') || '').trim();
          if (!name) return;
          if (name === '未分类' || name === '全部') {
            toast('不能使用保留分组名');
            return;
          }
          if (metaStore.categories.includes(name)) {
            toast('该分组已存在');
            return;
          }
          metaStore.categories.push(name);
          saveThemeMetaStore();
          renderManageListOnly();
          toast(`已创建分组「${name}」（当前视图保持不变）`);
        });
        catHeadActs.append(newCatBtn);

        if (metaStore.activeCategory !== CAT_ALL && metaStore.activeCategory !== CAT_UNCATEGORIZED) {
          const curCat = metaStore.activeCategory;
          const renameCatBtn = h('button', 'usb-bti-mini-btn', '重命名');
          renameCatBtn.type = 'button';
          renameCatBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextName = (safePrompt(`重命名分组「${curCat}」：`, curCat) || '').trim();
            if (!nextName || nextName === curCat) return;
            if (metaStore.categories.includes(nextName)) {
              toast('目标分组名已存在');
              return;
            }
            const idx = metaStore.categories.indexOf(curCat);
            if (idx !== -1) metaStore.categories[idx] = nextName;
            Object.keys(metaStore.themeMeta).forEach((tName) => {
              if (metaStore.themeMeta[tName] && metaStore.themeMeta[tName].category === curCat) {
                metaStore.themeMeta[tName].category = nextName;
              }
            });
            metaStore.activeCategory = nextName;
            if (metaStore.batchTargetCategory === curCat) metaStore.batchTargetCategory = nextName;
            saveThemeMetaStore();
            renderManageListOnly();
            toast(`已重命名为「${nextName}」`);
          });

          const delCatBtn = h('button', 'usb-bti-mini-btn is-danger', '删除');
          delCatBtn.type = 'button';
          delCatBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!safeConfirm(`确定删除分组「${curCat}」吗？\n（该分组下的主题不会删除，会自动移回「未分类」）`)) return;
            metaStore.categories = metaStore.categories.filter((c) => c !== curCat);
            Object.keys(metaStore.themeMeta).forEach((tName) => {
              if (metaStore.themeMeta[tName] && metaStore.themeMeta[tName].category === curCat) {
                delete metaStore.themeMeta[tName].category;
              }
            });
            metaStore.activeCategory = CAT_ALL;
            if (metaStore.batchTargetCategory === curCat) metaStore.batchTargetCategory = '';
            saveThemeMetaStore();
            managePage = 1;
            renderManageListOnly();
            toast(`已删除分组「${curCat}」`);
          });
          catHeadActs.append(renameCatBtn, delCatBtn);
        }

        catHead.append(catHeadLeft, catHeadActs);
        catHead.addEventListener('click', () => {
          metaStore.catCollapsed = !metaStore.catCollapsed;
          saveThemeMetaStore();
          renderManageListOnly();
        });
        catBox.append(catHead);

        if (!metaStore.catCollapsed) {
          const catBody = h('div', 'usb-bti-cat-body');
          const catCtrl = h('div', 'usb-bti-cat-controls');

          const catSearch = stDoc.createElement('input');
          catSearch.type = 'text';
          catSearch.className = 'usb-bti-search';
          catSearch.placeholder = '筛选分组...';
          catSearch.value = catFilterKeyword;

          const catSortSel = stDoc.createElement('select');
          catSortSel.className = 'usb-bti-select';
          catSortSel.title = '分组排序方式';
          [
            ['custom', '分组排序：手动顺序'],
            ['count_desc', '分组排序：主题数多→少'],
            ['count_asc', '分组排序：主题数少→多'],
            ['name_asc', '分组排序：名称 A→Z'],
            ['name_desc', '分组排序：名称 Z→A'],
          ].forEach(([val, text]) => {
            const opt = stDoc.createElement('option');
            opt.value = val;
            opt.textContent = text;
            catSortSel.appendChild(opt);
          });
          catSortSel.value = metaStore.catSortBy || 'custom';
          catSortSel.addEventListener('change', () => {
            metaStore.catSortBy = catSortSel.value;
            saveThemeMetaStore();
            renderCatRows();
          });

          catCtrl.append(catSearch, catSortSel);
          const catListEl = h('div', 'usb-bti-cat-list');

          const renderCatRows = () => {
            catListEl.innerHTML = '';
            const ckw = catFilterKeyword.trim().toLowerCase();

            const appendFixedRow = (key, title, count) => {
              if (ckw && !title.toLowerCase().includes(ckw)) return;
              const row = h('div', `usb-bti-cat-row${metaStore.activeCategory === key ? ' is-active' : ''}`);
              row.append(h('span', 'usb-bti-cat-row-name', `${title} (${count})`));
              row.addEventListener('click', () => {
                metaStore.activeCategory = key;
                saveThemeMetaStore();
                managePage = 1;
                renderManageListOnly();
              });
              catListEl.append(row);
            };

            appendFixedRow(CAT_ALL, '全部主题', allThemes.length);
            appendFixedRow(CAT_UNCATEGORIZED, '未分类', uncatCount);

            const sortedCats = getSortedCategories(catCounts);
            const isManualSort = (metaStore.catSortBy || 'custom') === 'custom' && !ckw;

            sortedCats.forEach((cat) => {
              if (ckw && !cat.toLowerCase().includes(ckw)) return;
              const row = h('div', `usb-bti-cat-row${metaStore.activeCategory === cat ? ' is-active' : ''}`);
              row.append(h('span', 'usb-bti-cat-row-name', `${cat} (${catCounts.get(cat) || 0})`));

              if (isManualSort) {
                const ops = h('div', 'usb-bti-cat-row-ops');
                const realIdx = metaStore.categories.indexOf(cat);

                const upBtn = h('button', 'usb-bti-cat-order-btn', '↑');
                upBtn.type = 'button';
                upBtn.title = '上移分组';
                upBtn.disabled = realIdx <= 0;
                upBtn.addEventListener('click', (e) => {
                  e.stopPropagation();
                  if (realIdx > 0) {
                    const tmp = metaStore.categories[realIdx - 1];
                    metaStore.categories[realIdx - 1] = metaStore.categories[realIdx];
                    metaStore.categories[realIdx] = tmp;
                    saveThemeMetaStore();
                    renderCatRows();
                  }
                });

                const downBtn = h('button', 'usb-bti-cat-order-btn', '↓');
                downBtn.type = 'button';
                downBtn.title = '下移分组';
                downBtn.disabled = realIdx < 0 || realIdx >= metaStore.categories.length - 1;
                downBtn.addEventListener('click', (e) => {
                  e.stopPropagation();
                  if (realIdx >= 0 && realIdx < metaStore.categories.length - 1) {
                    const tmp = metaStore.categories[realIdx + 1];
                    metaStore.categories[realIdx + 1] = metaStore.categories[realIdx];
                    metaStore.categories[realIdx] = tmp;
                    saveThemeMetaStore();
                    renderCatRows();
                  }
                });

                ops.append(upBtn, downBtn);
                row.append(ops);
              }

              row.addEventListener('click', () => {
                metaStore.activeCategory = cat;
                saveThemeMetaStore();
                managePage = 1;
                renderManageListOnly();
              });
              catListEl.append(row);
            });
          };

          let catSearchTimer = null;
          catSearch.addEventListener('input', () => {
            clearTimeout(catSearchTimer);
            catSearchTimer = stWin.setTimeout(() => {
              catFilterKeyword = catSearch.value || '';
              renderCatRows();
            }, 100);
          });

          renderCatRows();
          catBody.append(catCtrl, catListEl);
          catBox.append(catBody);
        }

        manageListContainer.append(catBox);

        const totalPages = Math.max(1, Math.ceil(themes.length / PAGE_SIZE));
        if (managePage > totalPages) managePage = totalPages;
        if (managePage < 1) managePage = 1;
        const startIdx = (managePage - 1) * PAGE_SIZE;
        const pageThemes = themes.slice(startIdx, startIdx + PAGE_SIZE);

        // 0.5 批量多选操作栏
        if (batchMode || selectedThemes.size > 0) {
          const savedBatchCat =
            metaStore.batchTargetCategory && metaStore.categories.includes(metaStore.batchTargetCategory)
              ? metaStore.batchTargetCategory
              : '';
          if (savedBatchCat !== metaStore.batchTargetCategory) {
            metaStore.batchTargetCategory = savedBatchCat;
            saveThemeMetaStore();
          }

          const batchBar = h('div', 'usb-bti-batch-bar');
          const batchTopRow = h('div', 'usb-bti-batch-row');
          const selCountSpan = h('strong', '', `已选 ${selectedThemes.size} 项`);

          const selPageBtn = h('button', 'usb-bti-mini-btn', '全选本页');
          selPageBtn.type = 'button';
          selPageBtn.addEventListener('click', () => {
            pageThemes.forEach((n) => selectedThemes.add(n));
            renderManageListOnly();
          });

          const selAllBtn = h('button', 'usb-bti-mini-btn', `全选筛选(${themes.length})`);
          selAllBtn.type = 'button';
          selAllBtn.addEventListener('click', () => {
            themes.forEach((n) => selectedThemes.add(n));
            renderManageListOnly();
          });

          const invertBtn = h('button', 'usb-bti-mini-btn', '反选本页');
          invertBtn.type = 'button';
          invertBtn.addEventListener('click', () => {
            pageThemes.forEach((n) => {
              if (selectedThemes.has(n)) selectedThemes.delete(n);
              else selectedThemes.add(n);
            });
            renderManageListOnly();
          });

          const clearSelBtn = h('button', 'usb-bti-mini-btn', '清空选择');
          clearSelBtn.type = 'button';
          clearSelBtn.addEventListener('click', () => {
            selectedThemes.clear();
            renderManageListOnly();
          });

          const pickerTriggerBtn = h(
            'button',
            `usb-bti-mini-btn${batchPickerOpen ? ' is-primary' : ''}`,
            `移至：${savedBatchCat || '未分类'} ${batchPickerOpen ? '▲' : '▾'}`
          );
          pickerTriggerBtn.type = 'button';
          pickerTriggerBtn.title = '选择或搜索/新建目标分组';
          pickerTriggerBtn.addEventListener('click', () => {
            batchPickerOpen = !batchPickerOpen;
            if (!batchPickerOpen) batchPickerSearch = '';
            renderManageListOnly();
          });

          const moveBtn = h('button', 'usb-bti-mini-btn is-primary', '批量归类');
          moveBtn.type = 'button';
          moveBtn.disabled = selectedThemes.size === 0;
          moveBtn.addEventListener('click', () => {
            if (!selectedThemes.size) return;
            const targetCat =
              metaStore.batchTargetCategory && metaStore.categories.includes(metaStore.batchTargetCategory)
                ? metaStore.batchTargetCategory
                : '';
            const scrollArea = pane.closest('.vce-scroll-area');
            const prevScrollTop = scrollArea ? scrollArea.scrollTop : 0;
            selectedThemes.forEach((tName) => {
              const prev = metaStore.themeMeta[tName] || {};
              metaStore.themeMeta[tName] = { ...prev, category: targetCat };
            });
            saveThemeMetaStore();
            const movedCount = selectedThemes.size;
            selectedThemes.clear();
            batchPickerOpen = false;
            batchPickerSearch = '';
            renderManageListOnly();
            if (scrollArea) scrollArea.scrollTop = prevScrollTop;
            toast(`已将 ${movedCount} 个主题移至「${targetCat || '未分类'}」`);
          });

          const batchDelBtn = h('button', 'usb-bti-mini-btn is-danger', `批量删除(${selectedThemes.size})`);
          batchDelBtn.type = 'button';
          batchDelBtn.disabled = selectedThemes.size === 0;
          batchDelBtn.addEventListener('click', () => {
            deleteThemesByNames(Array.from(selectedThemes));
          });

          batchTopRow.append(selCountSpan, selPageBtn, selAllBtn, invertBtn, clearSelBtn, pickerTriggerBtn, moveBtn, batchDelBtn);
          batchBar.append(batchTopRow);

          if (batchPickerOpen) {
            const batchPicker = buildCategoryPickerPanel({
              currentSelected: metaStore.batchTargetCategory || '',
              catCounts,
              uncatCount,
              searchState: batchPickerSearch,
              createPrefix: '+ 添加并选中新分组',
              onSearchChange: (v) => { batchPickerSearch = v; },
              onSelect: (cat) => {
                metaStore.batchTargetCategory = cat;
                saveThemeMetaStore();
                batchPickerOpen = false;
                batchPickerSearch = '';
                renderManageListOnly();
              },
              onCreateAndSelect: (rawName) => {
                const newName = String(rawName || '').trim();
                if (!newName) return;
                if (newName === '未分类' || newName === '全部') {
                  toast('不能使用保留分组名');
                  return;
                }
                if (!metaStore.categories.includes(newName)) metaStore.categories.push(newName);
                metaStore.batchTargetCategory = newName;
                saveThemeMetaStore();
                batchPickerOpen = false;
                batchPickerSearch = '';
                renderManageListOnly();
                toast(`已添加并选中目标分组「${newName}」`);
              },
              onClose: () => {
                batchPickerOpen = false;
                batchPickerSearch = '';
                renderManageListOnly();
              },
            });
            batchBar.append(batchPicker);
          }

          manageListContainer.append(batchBar);
        }

        // 1. UI 主题区块 + 缩略图统计条
        const thumbStats = getThumbStatsSummary();
        const thumbBar = h('div', 'usb-bti-thumb-bar');
        thumbBar.append(h('span', '', `🖼️ 主题缩略图（≤20KB/张）：已上传 ${thumbStats.count} 张 · ${thumbStats.sizeStr}`));
        const clearThumbBtn = h('button', 'usb-bti-mini-btn is-danger', '清空缩略图');
        clearThumbBtn.type = 'button';
        clearThumbBtn.disabled = thumbStats.count === 0;
        clearThumbBtn.addEventListener('click', async () => {
          if (!safeConfirm(`确定清空已上传的 ${thumbStats.count} 张主题缩略图吗？（不会影响任何主题本身）`)) return;
          await clearAllThumbRecords();
          renderManageListOnly();
          toast('已清空全部主题缩略图');
        });
        thumbBar.append(clearThumbBtn);
        manageListContainer.append(thumbBar);

        const themeSec = h('div', 'usb-bti-sec-title');
        const catTitleText =
          metaStore.activeCategory === CAT_ALL
            ? '全部 UI 主题'
            : metaStore.activeCategory === CAT_UNCATEGORIZED
            ? '未分类 UI 主题'
            : `分类「${metaStore.activeCategory}」`;
        themeSec.append(h('span', '', `${catTitleText} (${themes.length})`));
        manageListContainer.append(themeSec);

        if (!themes.length) {
          manageListContainer.append(h('div', 'usb-bti-empty', '当前分类或搜索条件下暂无匹配的 UI 主题'));
        } else {
          const jumpToPage = (targetPage) => {
            const p = Math.max(1, Math.min(totalPages, parseInt(targetPage, 10) || 1));
            if (p !== managePage) {
              managePage = p;
              openSingleCatTheme = null;
              renderManageListOnly();
              const scrollArea = pane.closest('.vce-scroll-area');
              if (scrollArea) scrollArea.scrollTop = 0;
            }
          };

          if (totalPages > 1) manageListContainer.append(buildCommonPager(managePage, totalPages, jumpToPage));

          const toggleSingleCatDropdown = (themeName) => {
            const scrollArea = pane.closest('.vce-scroll-area');
            const prevScrollTop = scrollArea ? scrollArea.scrollTop : 0;
            if (openSingleCatTheme === themeName) {
              openSingleCatTheme = null;
              singleCatSearch = '';
            } else {
              openSingleCatTheme = themeName;
              singleCatSearch = '';
            }
            renderManageListOnly();
            if (scrollArea) scrollArea.scrollTop = prevScrollTop;
          };

          const assignSingleThemeCategory = (themeName, targetCat, createdNew = false) => {
            const scrollArea = pane.closest('.vce-scroll-area');
            const prevScrollTop = scrollArea ? scrollArea.scrollTop : 0;
            const clean = String(targetCat || '').trim();
            if (clean && !metaStore.categories.includes(clean)) {
              metaStore.categories.push(clean);
            }
            setThemeMeta(themeName, { category: clean });
            openSingleCatTheme = null;
            singleCatSearch = '';
            renderManageListOnly();
            if (scrollArea) scrollArea.scrollTop = prevScrollTop;
            toast(
              createdNew
                ? `已新建分类「${clean}」并将「${themeName}」归入其中`
                : clean
                ? `已将「${themeName}」归类到「${clean}」`
                : `已将「${themeName}」移回「未分类」`
            );
          };

          const liveScriptsForManage = discoverTavernScripts();
          const aliveScriptIdSet = new Set(liveScriptsForManage.map((s) => s.id));

          pageThemes.forEach((name) => {
            const isSelected = selectedThemes.has(name);
            const isCurrent = name === currentTheme;
            const cat = getThemeCategory(name);
            const importedAt = getThemeImportedAt(name);
            const isCatPickerOpen = openSingleCatTheme === name;
            const hasBgBound = Boolean(bgBindings[name] && bgBindings[name].type !== 'none');
            const boundCharCnt = themeCharCountMap.get(name) || 0;

            const itemWrap = h('div', 'usb-bti-item-wrap');
            const row = h('div', `usb-bti-item${isSelected ? ' is-selected' : ''}${isCurrent ? ' is-current' : ''}`);
            if (batchMode) {
              row.style.cursor = 'pointer';
              row.addEventListener('click', (e) => {
                if (e.target.closest('button, select, input')) return;
                if (selectedThemes.has(name)) selectedThemes.delete(name);
                else selectedThemes.add(name);
                renderManageListOnly();
              });
            }

            let selBtn = null;
            if (batchMode || selectedThemes.size > 0) {
              selBtn = h('button', `usb-bti-mini-btn${isSelected ? ' is-primary' : ''}`, isSelected ? '✓ 已选' : '选择');
              selBtn.type = 'button';
              selBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (selectedThemes.has(name)) selectedThemes.delete(name);
                else selectedThemes.add(name);
                renderManageListOnly();
              });
            }

            const topBox = h('div', 'usb-bti-theme-top');
            const thumbBox = h('div', 'usb-bti-thumb-box');
            const thumbMeta = thumbIndexMap.get(name);
            if (thumbMeta) {
              thumbBox.classList.add('has-img');
              thumbBox.textContent = '...';
              thumbBox.title = `点击查看大图（${(thumbMeta.size / 1024).toFixed(1)} KB）`;
              getThumbRecord(name).then((rec) => {
                if (!rec || !rec.blob || !thumbBox.isConnected) return;
                const objUrl = URL.createObjectURL(rec.blob);
                activeThumbObjectUrls.push(objUrl);
                thumbBox.innerHTML = '';
                const img = stDoc.createElement('img');
                img.src = objUrl;
                img.alt = '';
                img.loading = 'lazy';
                const kbTag = h('span', 'usb-bti-thumb-kb', `${Math.max(1, Math.round(rec.blob.size / 1024))}K`);
                thumbBox.append(img, kbTag);
                thumbBox.onclick = (e) => {
                  e.stopPropagation();
                  showThumbLightbox(name, rec.blob);
                };
              });
            } else {
              thumbBox.textContent = '🖼️ 上传';
              thumbBox.title = '点击从相册上传此美化的截图（自动压至 ≤20KB）';
              thumbBox.addEventListener('click', (e) => {
                e.stopPropagation();
                uploadThumbForTheme(name);
              });
            }

            const info = h('div', 'usb-bti-info');
            const nameEl = h('div', 'usb-bti-name', name);
            nameEl.title = name;
            info.append(nameEl);

            const metaRow = h('div', 'usb-bti-meta');
            if (isCurrent) metaRow.append(h('span', 'usb-bti-badge is-cur', '当前使用'));
            const catBadge = h('span', 'usb-bti-badge is-cat', `${cat || '未分类'} ▾`);
            catBadge.title = '点击展开分类下拉框';
            catBadge.addEventListener('click', (e) => {
              e.stopPropagation();
              toggleSingleCatDropdown(name);
            });
            metaRow.append(catBadge);
            if (hasBgBound) metaRow.append(h('span', 'usb-bti-badge is-bg', '已绑背景'));
            if (boundCharCnt > 0) metaRow.append(h('span', 'usb-bti-badge is-char', `角色×${boundCharCnt}`));
            const rawBoundScr = Array.isArray(scriptBindStore.bindings[name]) ? scriptBindStore.bindings[name] : [];
            const validBoundScr = rawBoundScr.filter((sid) => aliveScriptIdSet.has(sid));
            if (validBoundScr.length !== rawBoundScr.length) {
              if (validBoundScr.length) scriptBindStore.bindings[name] = validBoundScr;
              else delete scriptBindStore.bindings[name];
              saveScriptBindStore();
            }
            const boundScrCnt = validBoundScr.length;
            const isScrPickerOpen = openThemeScriptPickerName === name;
            if (boundScrCnt > 0) metaRow.append(h('span', 'usb-bti-badge is-script', `脚本×${boundScrCnt}`));
            if (importedAt) {
              metaRow.append(h('span', '', `导入: ${formatTime(importedAt)}`));
            }
            info.append(metaRow);

            const acts = h('div', 'usb-bti-actions');
            const applyBtn = h('button', `usb-bti-mini-btn${isCurrent ? ' is-primary' : ''}`, isCurrent ? '使用中' : '应用');
            applyBtn.type = 'button';
            applyBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              applyTheme(name);
            });

            const catBtn = h('button', `usb-bti-mini-btn${isCatPickerOpen ? ' is-primary' : ''}`, isCatPickerOpen ? '收起' : '分类 ▾');
            catBtn.type = 'button';
            catBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              toggleSingleCatDropdown(name);
            });

            const scrBtn = h(
              'button',
              `usb-bti-mini-btn${isScrPickerOpen || boundScrCnt > 0 ? ' is-primary' : ''}`,
              isScrPickerOpen ? '收起脚本 ▲' : (boundScrCnt > 0 ? `脚本(${boundScrCnt}) ▾` : '绑定脚本 ▾')
            );
            scrBtn.type = 'button';
            scrBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              const scrollArea = pane.closest('.vce-scroll-area');
              const prevScrollTop = scrollArea ? scrollArea.scrollTop : 0;
              if (openThemeScriptPickerName === name) {
                openThemeScriptPickerName = null;
                themeScriptPickerSearch = '';
              } else {
                openThemeScriptPickerName = name;
                openSingleCatTheme = null;
                themeScriptPickerSearch = '';
              }
              renderManageListOnly();
              if (scrollArea) scrollArea.scrollTop = prevScrollTop;
            });

            const delBtn = h('button', 'usb-bti-mini-btn is-danger', '删除');
            delBtn.type = 'button';
            delBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              deleteThemesByNames([name]);
            });

            topBox.append(thumbBox, info);
            if (selBtn) acts.append(selBtn);
            acts.append(applyBtn, catBtn, scrBtn, delBtn);
            row.append(topBox, acts);
            itemWrap.append(row);

            // 单个美化内联可搜索分类下拉框（含直接新建分类）
            if (isCatPickerOpen) {
              const singlePicker = buildCategoryPickerPanel({
                currentSelected: cat,
                catCounts,
                uncatCount,
                searchState: singleCatSearch,
                createPrefix: '+ 新建并归入',
                onSearchChange: (v) => { singleCatSearch = v; },
                onSelect: (targetCat) => assignSingleThemeCategory(name, targetCat, false),
                onCreateAndSelect: (rawName) => {
                  const newName = String(rawName || '').trim();
                  if (!newName) return;
                  if (newName === '未分类' || newName === '全部') {
                    toast('不能使用保留分组名');
                    return;
                  }
                  assignSingleThemeCategory(name, newName, true);
                },
                onClose: () => toggleSingleCatDropdown(name),
              });
              itemWrap.append(singlePicker);
            }

            // 主题侧内联「绑定/解绑脚本」面板（仅展示当前仍存在的脚本，删除脚本后自动消失）
            if (isScrPickerOpen) {
              const scrPanel = h('div', 'usb-bti-picker-panel');
              const scrTop = h('div', 'usb-bti-batch-row');

              const sInp = stDoc.createElement('input');
              sInp.type = 'text';
              sInp.className = 'usb-bti-search';
              sInp.placeholder = '搜索酒馆助手脚本（点击绑定/解绑）...';
              sInp.value = themeScriptPickerSearch;

              const clearScrBtn = h('button', 'usb-bti-mini-btn is-danger', '全部解绑');
              clearScrBtn.type = 'button';
              clearScrBtn.disabled = validBoundScr.length === 0;

              const doneScrBtn = h('button', 'usb-bti-mini-btn', '完成');
              doneScrBtn.type = 'button';
              doneScrBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openThemeScriptPickerName = null;
                themeScriptPickerSearch = '';
                renderManageListOnly();
              });

              scrTop.append(sInp, clearScrBtn, doneScrBtn);
              const scrOptList = h('div', 'usb-bti-picker-list');

              const renderScrOpts = () => {
                scrOptList.innerHTML = '';
                const latestLive = discoverTavernScripts();
                const liveMap = new Map(latestLive.map((sc) => [sc.id, sc]));
                const curList = (Array.isArray(scriptBindStore.bindings[name]) ? scriptBindStore.bindings[name] : [])
                  .filter((sid) => liveMap.has(sid));
                if (curList.length) scriptBindStore.bindings[name] = curList;
                else delete scriptBindStore.bindings[name];
                saveScriptBindStore();
                clearScrBtn.disabled = curList.length === 0;

                const q = (sInp.value || '').trim().toLowerCase();
                const ordered = latestLive.slice().sort((a, b) => {
                  const ab = curList.includes(a.id) ? 1 : 0;
                  const bb = curList.includes(b.id) ? 1 : 0;
                  if (ab !== bb) return bb - ab;
                  return a.name.localeCompare(b.name, 'zh-CN', { numeric: true });
                });

                if (!ordered.length) {
                  scrOptList.append(h('div', 'usb-bti-empty', '未检测到酒馆助手脚本'));
                  return;
                }

                let shown = 0;
                ordered.forEach((sc) => {
                  if (q && !sc.name.toLowerCase().includes(q) && !sc.id.toLowerCase().includes(q)) return;
                  const isBound = curList.includes(sc.id);
                  const opt = h('button', `usb-bti-picker-opt${isBound ? ' is-active' : ''}`);
                  opt.type = 'button';
                  opt.append(
                    h('span', '', sc.name),
                    h('span', '', isBound ? '✓ 已绑（点击解绑）' : '点击绑定')
                  );
                  opt.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const nowBound = toggleScriptThemeBinding(sc.id, name);
                    renderScrOpts();
                    toast(nowBound ? `已为「${name}」绑定脚本「${sc.name}」` : `已解绑脚本「${sc.name}」`);
                  });
                  scrOptList.append(opt);
                  shown++;
                });
                if (!shown) {
                  scrOptList.append(h('div', 'usb-bti-empty', '无匹配脚本'));
                }
              };

              clearScrBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                delete scriptBindStore.bindings[name];
                saveScriptBindStore();
                renderScrOpts();
                toast(`已清空「${name}」绑定的全部脚本`);
              });

              let sTimer = null;
              sInp.addEventListener('click', (e) => e.stopPropagation());
              sInp.addEventListener('input', () => {
                clearTimeout(sTimer);
                sTimer = stWin.setTimeout(() => {
                  themeScriptPickerSearch = sInp.value || '';
                  renderScrOpts();
                }, 80);
              });

              renderScrOpts();
              scrPanel.append(scrTop, scrOptList);
              itemWrap.append(scrPanel);
            }

            manageListContainer.append(itemWrap);
          });

          if (totalPages > 1) manageListContainer.append(buildCommonPager(managePage, totalPages, jumpToPage));
        }

        // 1.5 主题多方案（单个方案 & 复合叠加方案）区块
        const SCHEME_STORE_KEY = 'USB_BTI_ThemeSchemes_v1';
        const ACTIVE_SCHEME_KEY = 'USB_BTI_ActiveScheme_v1';
        const loadSchemesLocal = () => {
          try {
            const raw = storage.getItem(SCHEME_STORE_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
          } catch { return []; }
        };
        const saveSchemesLocal = (arr) => {
          try { storage.setItem(SCHEME_STORE_KEY, JSON.stringify(Array.isArray(arr) ? arr : [])); } catch {}
        };
        const loadActiveSchemeState = () => {
          try {
            const raw = storage.getItem(ACTIVE_SCHEME_KEY);
            const obj = raw ? JSON.parse(raw) : null;
            return obj && typeof obj === 'object' && obj.schemeId ? obj : null;
          } catch { return null; }
        };
        const saveActiveSchemeState = (obj) => {
          try {
            if (obj && obj.schemeId) storage.setItem(ACTIVE_SCHEME_KEY, JSON.stringify(obj));
            else storage.removeItem(ACTIVE_SCHEME_KEY);
          } catch {}
        };
        const stripBlocksLocal = (txt) => String(txt || '')
          .replace(/\n?\/\* === \[USB美化: [^\]]+\] === \*\/[\s\S]*?\/\* === \[\/USB美化: [^\]]+\] === \*\/\n?/g, '\n')
          .trim();

        const cancelActiveSchemeLocal = (sch) => {
          const curActive = loadActiveSchemeState();
          if (!curActive) return;
          const origTheme = curActive.prevThemeName || '';
          const origCss = typeof curActive.prevCss === 'string' ? curActive.prevCss : '';
          saveActiveSchemeState(null);

          const doRestore = () => {
            syncCustomCssToTavern(origCss);
            if (typeof stWin.__USB_SYNC_EDITOR_FROM_NATIVE__ === 'function') {
              try { stWin.__USB_SYNC_EDITOR_FROM_NATIVE__(true); } catch (_) {}
            }
            renderManageListOnly();
            toast(`已取消方案「${(sch && sch.name) || curActive.schemeName || ''}」，已恢复到原本状态`);
          };

          if (origTheme && getCurrentThemeName() !== origTheme) {
            applyThemeSilent(origTheme, false);
            stWin.setTimeout(doRestore, 360);
          } else {
            doRestore();
          }
        };

        const applySchemeLocal = (sch) => {
          if (!sch) return;
          const prevActive = loadActiveSchemeState();
          // 若当前已应用的就是该方案，再次点击即取消并恢复到应用前的原始状态
          if (prevActive && prevActive.schemeId === sch.id) {
            cancelActiveSchemeLocal(sch);
            return;
          }
          // 仅在尚未应用任何方案时记录原始主题与原始 CSS，连续切换不同方案时保留最初的原状
          const cssBoxBefore = getCssTextarea();
          const snapshotTheme = prevActive ? prevActive.prevThemeName : getCurrentThemeName();
          const snapshotCss = prevActive ? prevActive.prevCss : (cssBoxBefore ? (cssBoxBefore.value || '') : '');

          const doWriteCss = () => {
            const lib = loadCssLibrary();
            let finalCss = stripBlocksLocal(sch.baseCss || '');
            const blocksToAdd = sch.type === 'composite' && Array.isArray(sch.cssBlocks) ? sch.cssBlocks : [];
            let appliedBlkCnt = 0;
            blocksToAdd.forEach((bName) => {
              const entry = lib[bName];
              const body = entry && typeof entry.css === 'string' ? entry.css.trim() : '';
              if (!body) return;
              const wrapped = `/* === [USB美化: ${bName}] === */\n${body}\n/* === [/USB美化: ${bName}] === */`;
              finalCss = (finalCss ? finalCss + '\n\n' : '') + wrapped;
              appliedBlkCnt++;
            });
            syncCustomCssToTavern(finalCss);
            saveActiveSchemeState({
              schemeId: sch.id,
              schemeName: sch.name,
              prevThemeName: snapshotTheme,
              prevCss: snapshotCss,
            });
            if (typeof stWin.__USB_SYNC_EDITOR_FROM_NATIVE__ === 'function') {
              try { stWin.__USB_SYNC_EDITOR_FROM_NATIVE__(true); } catch (_) {}
            }
            renderManageListOnly();
            toast(
              sch.type === 'composite'
                ? `已应用复合方案「${sch.name}」（再次点击可取消恢复原状）`
                : `已应用单个方案「${sch.name}」（再次点击可取消恢复原状）`
            );
          };

          if (sch.themeName && getCurrentThemeName() !== sch.themeName) {
            applyThemeSilent(sch.themeName, false);
            stWin.setTimeout(doWriteCss, 360);
          } else {
            doWriteCss();
          }
        };

        const allSchemes = loadSchemesLocal();
        const filteredSchemes = allSchemes.filter((s) => {
          if (!s || !s.name) return false;
          if (kw && !s.name.toLowerCase().includes(kw) && !String(s.themeName || '').toLowerCase().includes(kw)) return false;
          return true;
        });

        const schemeSec = h('div', 'usb-bti-sec-title');
        schemeSec.append(h('span', '', `主题方案（单个 / 复合）(${filteredSchemes.length})`));
        const schemeSecBtns = h('div', 'usb-bti-sec-btns');
        const newSchemeHereBtn = h('button', 'usb-bti-mini-btn is-primary', '+ 存当前为方案');
        newSchemeHereBtn.type = 'button';
        newSchemeHereBtn.addEventListener('click', () => {
          const parent$ = stWin.$;
          if (parent$) {
            parent$('.sidebar-btn').removeClass('active');
            parent$('.sidebar-btn[data-tab="code"]').addClass('active');
            parent$('.tab-page').removeClass('active');
            parent$('#page-code').addClass('active');
            const btn = stDoc.getElementById('code-target-save-scheme-btn');
            if (btn) btn.click();
          }
        });
        schemeSecBtns.append(newSchemeHereBtn);
        schemeSec.append(schemeSecBtns);
        manageListContainer.append(schemeSec);

        if (!filteredSchemes.length) {
          manageListContainer.append(h('div', 'usb-bti-empty', '暂无已保存的主题方案（可在 CSS 编辑页点「存方案」保存单个或复合方案）'));
        } else {
          const activeSchState = loadActiveSchemeState();
          filteredSchemes.forEach((sch) => {
            const isComp = sch.type === 'composite';
            const isApplied = Boolean(activeSchState && activeSchState.schemeId === sch.id);
            const blkList = isComp && Array.isArray(sch.cssBlocks) ? sch.cssBlocks : [];
            const row = h('div', `usb-bti-item${isApplied ? ' is-selected' : (sch.themeName === currentTheme ? ' is-current' : '')}`);
            const info = h('div', 'usb-bti-info');
            const nameEl = h('div', 'usb-bti-name', sch.name);
            const meta = h('div', 'usb-bti-meta');
            if (isApplied) meta.append(h('span', 'usb-bti-badge is-cur', '已应用'));
            meta.append(
              h('span', `usb-bti-badge${isComp ? ' is-script' : ' is-cur'}`, isComp ? '复合方案' : '单个方案'),
              h('span', 'usb-bti-badge', `主题：${sch.themeName || '未指定'}`)
            );
            if (blkList.length > 0) {
              blkList.slice(0, 4).forEach((bn) => meta.append(h('span', 'usb-bti-badge is-char', `+${bn}`)));
              if (blkList.length > 4) meta.append(h('span', 'usb-bti-badge', `+${blkList.length - 4}块`));
            }
            if (sch.updatedAt) meta.append(h('span', '', formatTime(sch.updatedAt)));
            info.append(nameEl, meta);

            const acts = h('div', 'usb-bti-actions');
            const applySchBtn = h('button', `usb-bti-mini-btn${isApplied ? '' : ' is-primary'}`, isApplied ? '取消应用' : '应用');
            applySchBtn.type = 'button';
            applySchBtn.title = isApplied ? '点击取消此方案并恢复到应用前的原始主题与 CSS' : '应用此方案（再次点击可取消恢复原状）';
            applySchBtn.addEventListener('click', () => applySchemeLocal(sch));

            const updateSchBtn = h('button', 'usb-bti-mini-btn', '用当前CSS更新');
            updateSchBtn.type = 'button';
            updateSchBtn.title = '用当前主题正在使用的 CSS 覆盖更新此方案的底稿 CSS';
            updateSchBtn.addEventListener('click', () => {
              const cssBoxNow = getCssTextarea();
              const cleanBase = stripBlocksLocal(cssBoxNow ? cssBoxNow.value : '');
              const list = loadSchemesLocal();
              const idx = list.findIndex((x) => x && x.id === sch.id);
              if (idx >= 0) {
                list[idx].baseCss = cleanBase;
                list[idx].updatedAt = Date.now();
                saveSchemesLocal(list);
                renderManageListOnly();
                toast(`已更新方案「${sch.name}」的底稿 CSS`);
              }
            });

            const delSchBtn = h('button', 'usb-bti-mini-btn is-danger', '删除');
            delSchBtn.type = 'button';
            delSchBtn.addEventListener('click', () => {
              if (!safeConfirm(`确定删除方案「${sch.name}」吗？`)) return;
              const next = loadSchemesLocal().filter((x) => x && x.id !== sch.id);
              saveSchemesLocal(next);
              const actNow = loadActiveSchemeState();
              if (actNow && actNow.schemeId === sch.id) saveActiveSchemeState(null);
              renderManageListOnly();
              toast(`已删除方案「${sch.name}」`);
            });

            acts.append(applySchBtn, updateSchBtn, delSchBtn);
            row.append(info, acts);
            manageListContainer.append(row);
          });
        }

        // 2. 自定义 CSS 美化区块
        const cssBlocks = getCssBlocks().filter((b) => !kw || b.name.toLowerCase().includes(kw));
        if (metaStore.sortBy === 'imported_desc') cssBlocks.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        else if (metaStore.sortBy === 'imported_asc') cssBlocks.sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));
        else if (metaStore.sortBy === 'name_asc') cssBlocks.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
        else if (metaStore.sortBy === 'name_desc') cssBlocks.sort((a, b) => b.name.localeCompare(a.name, 'zh-CN', { numeric: true }));

        const cssBox = stDoc.querySelector('#customCSS');
        const totalCssLen = cssBox && cssBox.value ? cssBox.value.length : 0;

        const cssSec = h('div', 'usb-bti-sec-title');
        cssSec.append(h('span', '', `自定义 CSS 美化块 (${cssBlocks.length})`));
        if (totalCssLen > 0) {
          const wipeCssBtn = h('button', 'usb-bti-mini-btn is-danger', '清空全部 CSS');
          wipeCssBtn.type = 'button';
          wipeCssBtn.addEventListener('click', () => {
            if (typeof showPopup === 'function') {
              const box = h('div', '', '');
              box.style.padding = '12px';
              box.append(h('p', '', `确定清空当前全部自定义 CSS（共 ${totalCssLen} 字符）吗？`));
              const okBtn = h('button', 'dlb-btn is-primary', '确认清空');
              okBtn.type = 'button';
              okBtn.addEventListener('click', () => {
                clearAllCustomCss();
                if (typeof closePopup === 'function') closePopup();
              });
              box.append(okBtn);
              showPopup({ title: '确认清空自定义 CSS', content: box });
            } else if (safeConfirm(`确定清空当前全部自定义 CSS（共 ${totalCssLen} 字符）吗？`)) {
              clearAllCustomCss();
            }
          });
          cssSec.append(wipeCssBtn);
        }
        manageListContainer.append(cssSec);

        if (!cssBlocks.length) {
          manageListContainer.append(
            h('div', 'usb-bti-empty', totalCssLen > 0 ? `当前有 ${totalCssLen} 字符原始 CSS（无分组标记）` : '暂无自定义 CSS')
          );
        } else {
          cssBlocks.forEach((b) => {
            const row = h('div', 'usb-bti-item');
            const info = h('div', 'usb-bti-info');
            const nameEl = h('div', 'usb-bti-name', b.active ? `${b.name}（已应用）` : b.name);
            nameEl.title = b.name;
            const timeDesc = b.updatedAt ? ` · ${formatTime(b.updatedAt)}` : '';
            info.append(nameEl, h('div', 'usb-bti-meta', `${b.length} 字符 · ${b.active ? '生效中' : '未启用'}${timeDesc}`));

            const acts = h('div', 'usb-bti-actions');
            const editBtn = h('button', 'usb-bti-mini-btn', '编辑');
            editBtn.type = 'button';
            editBtn.title = '在 CSS 编辑器中单独编辑此 CSS 块';
            editBtn.addEventListener('click', () => {
              if (typeof stWin.__USB_EDIT_CSS_BLOCK__ === 'function') {
                stWin.__USB_EDIT_CSS_BLOCK__(b.name);
              }
            });

            const toggleBtn = h('button', `usb-bti-toggle${b.active ? ' is-on' : ''}`, b.active ? '停用' : '应用');
            toggleBtn.type = 'button';
            toggleBtn.addEventListener('click', () => toggleCssBlock(b.name, !b.active));

            const delBtn = h('button', 'usb-bti-mini-btn is-danger', '删除');
            delBtn.type = 'button';
            delBtn.addEventListener('click', () => deleteCssBlock(b.name));

            acts.append(editBtn, toggleBtn, delBtn);
            row.append(info, acts);
            manageListContainer.append(row);
          });
        }
      }

      // --- 视图 2：角色卡绑定美化页 ---
      let charListContainer = null;
      let charSearchTimer = null;

      function renderCharsView() {
        contentBox.innerHTML = '';
        charBindStore = loadCharBindStore();
        const currentTheme = getCurrentThemeName();
        const curChar = getCurrentCharacterInfo();
        const bgBindings = loadBgConfigSnapshot();

        // 顶部总开关 + 默认兜底美化卡片
        const topCard = h('div', 'usb-bti-char-card is-highlight');
        const topHead = h('div', 'usb-bti-char-head');
        topHead.append(h('div', 'usb-bti-char-title', '角色卡自动换肤 & 默认兜底美化'));

        const enableToggle = h(
          'button',
          `usb-bti-toggle${charBindStore.enabled ? ' is-on' : ''}`,
          charBindStore.enabled ? '切角色自动换肤: 开' : '切角色自动换肤: 关'
        );
        enableToggle.type = 'button';
        enableToggle.addEventListener('click', () => {
          charBindStore.enabled = !charBindStore.enabled;
          saveCharBindStore();
          enableToggle.classList.toggle('is-on', charBindStore.enabled);
          enableToggle.textContent = charBindStore.enabled ? '切角色自动换肤: 开' : '切角色自动换肤: 关';
          toast(charBindStore.enabled ? '已开启切换角色卡自动应用绑定美化' : '已暂停自动切换美化');
        });
        topHead.append(enableToggle);
        topCard.append(topHead);

        const defRow = h('div', 'usb-bti-item');
        const defInfo = h('div', 'usb-bti-info');
        defInfo.append(
          h('div', 'usb-bti-name', charBindStore.defaultTheme ? `默认兜底：${charBindStore.defaultTheme}` : '默认兜底：未设置（切出角色卡时自动恢复切入前的美化）'),
          h('div', 'usb-bti-meta', '切换到未绑定专属美化的角色卡时，将自动切回此默认美化；同时自动联动该美化的绑定背景')
        );
        const defActs = h('div', 'usb-bti-actions');
        const defPickBtn = h(
          'button',
          `usb-bti-mini-btn${openCharThemePickerKey === '__DEFAULT__' ? ' is-primary' : ''}`,
          openCharThemePickerKey === '__DEFAULT__' ? '收起' : '选默认美化 ▾'
        );
        defPickBtn.type = 'button';
        defPickBtn.addEventListener('click', () => {
          openCharThemePickerKey = openCharThemePickerKey === '__DEFAULT__' ? null : '__DEFAULT__';
          charThemePickerSearch = '';
          renderCharsView();
        });
        const defUseCurBtn = h('button', 'usb-bti-mini-btn', '用当前');
        defUseCurBtn.type = 'button';
        defUseCurBtn.title = '将当前正在使用的主题设为默认兜底美化';
        defUseCurBtn.addEventListener('click', () => {
          if (!currentTheme) return toast('未检测到当前主题');
          charBindStore.defaultTheme = currentTheme;
          saveCharBindStore();
          openCharThemePickerKey = null;
          renderCharsView();
          toast(`已将「${currentTheme}」设为默认兜底美化`);
        });
        defActs.append(defPickBtn, defUseCurBtn);
        if (charBindStore.defaultTheme) {
          const defClearBtn = h('button', 'usb-bti-mini-btn is-danger', '清除');
          defClearBtn.type = 'button';
          defClearBtn.addEventListener('click', () => {
            charBindStore.defaultTheme = '';
            saveCharBindStore();
            renderCharsView();
            toast('已清除默认兜底美化');
          });
          defActs.append(defClearBtn);
        }
        defRow.append(defInfo, defActs);
        topCard.append(defRow);

        if (openCharThemePickerKey === '__DEFAULT__') {
          topCard.append(
            buildThemePickerPanel({
              currentThemeVal: charBindStore.defaultTheme,
              allowEmptyLabel: '不设置默认美化（切出时恢复切入前的美化）',
              onSelect: (tName) => {
                charBindStore.defaultTheme = tName;
                saveCharBindStore();
                openCharThemePickerKey = null;
                charThemePickerSearch = '';
                renderCharsView();
                toast(tName ? `已将「${tName}」设为默认兜底美化` : '已清除默认兜底美化');
              },
              onClose: () => {
                openCharThemePickerKey = null;
                charThemePickerSearch = '';
                renderCharsView();
              },
            })
          );
        }
        contentBox.append(topCard);

        // 当前角色卡快捷绑定卡片
        const curCard = h('div', 'usb-bti-char-card');
        curCard.append(h('div', 'usb-bti-char-title', '当前对话角色卡'));
        if (!curChar) {
          curCard.append(h('div', 'usb-bti-meta', '当前未打开具体角色卡（可在下方列表中为任意角色卡预先绑定美化）'));
        } else {
          const curBound = String(charBindStore.bindings[curChar.key] || '').trim();
          const curHasBg = Boolean(curBound && bgBindings[curBound] && bgBindings[curBound].type !== 'none');
          const curRow = h('div', `usb-bti-item${curBound ? ' is-current' : ''}`);
          const curTop = h('div', 'usb-bti-char-top');
          curTop.append(createAvatarEl(curChar));

          const curInfo = h('div', 'usb-bti-info');
          curInfo.append(h('div', 'usb-bti-name', curChar.name));
          const curMeta = h('div', 'usb-bti-meta');
          if (curBound) {
            curMeta.append(h('span', 'usb-bti-badge is-char', `已绑：${curBound}`));
            if (curHasBg) curMeta.append(h('span', 'usb-bti-badge is-bg', '含绑定背景'));
          } else {
            curMeta.append(h('span', '', charBindStore.defaultTheme ? `未单独绑定 → 使用默认「${charBindStore.defaultTheme}」` : '未绑定专属美化'));
          }
          curInfo.append(curMeta);

          const curActs = h('div', 'usb-bti-actions');
          const bindCurThemeBtn = h('button', 'usb-bti-mini-btn is-primary', '绑当前主题');
          bindCurThemeBtn.type = 'button';
          bindCurThemeBtn.title = `将「${currentTheme}」绑定给「${curChar.name}」`;
          bindCurThemeBtn.addEventListener('click', () => {
            if (!currentTheme) return toast('未检测到当前主题');
            charBindStore.bindings[curChar.key] = currentTheme;
            saveCharBindStore();
            openCharThemePickerKey = null;
            renderCharsView();
            toast(`已为「${curChar.name}」绑定美化：${currentTheme}`);
          });

          const curPickBtn = h(
            'button',
            `usb-bti-mini-btn${openCharThemePickerKey === '__CURRENT__' ? ' is-primary' : ''}`,
            openCharThemePickerKey === '__CURRENT__' ? '收起' : '选主题 ▾'
          );
          curPickBtn.type = 'button';
          curPickBtn.addEventListener('click', () => {
            openCharThemePickerKey = openCharThemePickerKey === '__CURRENT__' ? null : '__CURRENT__';
            charThemePickerSearch = '';
            renderCharsView();
          });

          const toBgBtn = h('button', 'usb-bti-mini-btn', '配背景');
          toBgBtn.type = 'button';
          toBgBtn.title = '前往「背景绑定」页为当前主题配置专属背景图';
          toBgBtn.addEventListener('click', () => {
            if (curBound && curBound !== currentTheme) applyThemeSilent(curBound, false);
            activeTab = 'bg';
            renderActiveTab();
          });

          curActs.append(bindCurThemeBtn, curPickBtn, toBgBtn);
          if (curBound) {
            const unbindCurBtn = h('button', 'usb-bti-mini-btn is-danger', '解绑');
            unbindCurBtn.type = 'button';
            unbindCurBtn.addEventListener('click', () => {
              delete charBindStore.bindings[curChar.key];
              saveCharBindStore();
              restoreThemeAfterUnbindOrLeave(false);
              renderCharsView();
              toast(`已解绑「${curChar.name}」的美化`);
            });
            curActs.append(unbindCurBtn);
          }

          curTop.append(curInfo);
          curRow.append(curTop, curActs);
          curCard.append(curRow);

          if (openCharThemePickerKey === '__CURRENT__') {
            curCard.append(
              buildThemePickerPanel({
                currentThemeVal: curBound,
                allowEmptyLabel: '取消绑定（使用默认美化）',
                onSelect: (tName) => {
                  if (tName) {
                    charBindStore.bindings[curChar.key] = tName;
                    applyThemeSilent(tName, false);
                    toast(`已为「${curChar.name}」绑定并应用：${tName}`);
                  } else {
                    delete charBindStore.bindings[curChar.key];
                    restoreThemeAfterUnbindOrLeave(false);
                    toast(`已解绑「${curChar.name}」的美化`);
                  }
                  saveCharBindStore();
                  openCharThemePickerKey = null;
                  charThemePickerSearch = '';
                  renderCharsView();
                },
                onClose: () => {
                  openCharThemePickerKey = null;
                  charThemePickerSearch = '';
                  renderCharsView();
                },
              })
            );
          }
        }
        contentBox.append(curCard);

        // 全部角色卡搜索 + 筛选 + 列表
        const filterRow = h('div', 'usb-bti-toolbar');
        const cSearch = stDoc.createElement('input');
        cSearch.type = 'text';
        cSearch.className = 'usb-bti-search';
        cSearch.placeholder = '搜索角色名或已绑主题...';
        cSearch.value = charSearchKeyword;
        let isCompChar = false;
        cSearch.addEventListener('compositionstart', () => { isCompChar = true; });
        cSearch.addEventListener('compositionend', () => {
          isCompChar = false;
          clearTimeout(charSearchTimer);
          charSearchTimer = stWin.setTimeout(() => {
            charSearchKeyword = cSearch.value.trim().toLowerCase();
            charListPage = 1;
            renderCharsListOnly();
          }, 120);
        });
        cSearch.addEventListener('input', () => {
          if (isCompChar) return;
          clearTimeout(charSearchTimer);
          charSearchTimer = stWin.setTimeout(() => {
            charSearchKeyword = cSearch.value.trim().toLowerCase();
            charListPage = 1;
            renderCharsListOnly();
          }, 140);
        });

        const modeSel = stDoc.createElement('select');
        modeSel.className = 'usb-bti-select';
        [
          ['all', '全部角色'],
          ['bound', '仅看已绑定'],
          ['unbound', '仅看未绑定'],
        ].forEach(([v, t]) => {
          const o = stDoc.createElement('option');
          o.value = v;
          o.textContent = t;
          modeSel.appendChild(o);
        });
        modeSel.value = charBindFilterMode;
        modeSel.addEventListener('change', () => {
          charBindFilterMode = modeSel.value;
          charListPage = 1;
          renderCharsListOnly();
        });

        const clearAllBtn = h('button', 'usb-bti-mini-btn is-danger', '清空全部绑定');
        clearAllBtn.type = 'button';
        clearAllBtn.addEventListener('click', () => {
          if (!safeConfirm('确定清空所有角色卡的美化绑定吗？（不会删除任何角色或主题）')) return;
          charBindStore.bindings = {};
          saveCharBindStore();
          openCharThemePickerKey = null;
          renderCharsView();
          toast('已清空全部角色卡美化绑定');
        });

        filterRow.append(cSearch, modeSel, clearAllBtn);
        contentBox.append(filterRow);

        charListContainer = h('div', 'usb-bti-list');
        contentBox.append(charListContainer);
        renderCharsListOnly();
      }

      function renderCharsListOnly() {
        if (!charListContainer) return;
        charListContainer.innerHTML = '';
        charBindStore = loadCharBindStore();
        const curChar = getCurrentCharacterInfo();
        const curKey = curChar ? curChar.key : '';
        const currentTheme = getCurrentThemeName();
        const bgBindings = loadBgConfigSnapshot();
        const allChars = getAllCharactersList();
        const kw = charSearchKeyword;

        let filtered = allChars.filter((c) => {
          const bound = String(charBindStore.bindings[c.key] || '').trim();
          if (charBindFilterMode === 'bound' && !bound) return false;
          if (charBindFilterMode === 'unbound' && bound) return false;
          if (kw && !c.name.toLowerCase().includes(kw) && !bound.toLowerCase().includes(kw)) return false;
          return true;
        });

        // 当前对话角色优先，其次已绑定角色优先
        filtered.sort((a, b) => {
          const aCur = a.key === curKey ? 1 : 0;
          const bCur = b.key === curKey ? 1 : 0;
          if (aCur !== bCur) return bCur - aCur;
          const aBound = charBindStore.bindings[a.key] ? 1 : 0;
          const bBound = charBindStore.bindings[b.key] ? 1 : 0;
          if (aBound !== bBound) return bBound - aBound;
          return a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' });
        });

        const boundTotal = Object.keys(charBindStore.bindings || {}).filter((k) => charBindStore.bindings[k]).length;
        const sec = h('div', 'usb-bti-sec-title');
        sec.append(h('span', '', `角色卡列表 (${filtered.length} / 已绑定 ${boundTotal})`));
        charListContainer.append(sec);

        if (!filtered.length) {
          charListContainer.append(h('div', 'usb-bti-empty', allChars.length ? '没有匹配的角色卡' : '未读取到角色卡列表，请点击右上角刷新'));
          return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / CHAR_PAGE_SIZE));
        if (charListPage > totalPages) charListPage = totalPages;
        if (charListPage < 1) charListPage = 1;
        const pageChars = filtered.slice((charListPage - 1) * CHAR_PAGE_SIZE, charListPage * CHAR_PAGE_SIZE);

        const jumpCharPage = (targetPage) => {
          const p = Math.max(1, Math.min(totalPages, parseInt(targetPage, 10) || 1));
          if (p !== charListPage) {
            charListPage = p;
            openCharThemePickerKey = null;
            renderCharsListOnly();
            const scrollArea = pane.closest('.vce-scroll-area');
            if (scrollArea) scrollArea.scrollTop = 0;
          }
        };

        if (totalPages > 1) charListContainer.append(buildCommonPager(charListPage, totalPages, jumpCharPage));

        pageChars.forEach((c) => {
          const bound = String(charBindStore.bindings[c.key] || '').trim();
          const isCur = c.key === curKey;
          const isPickerOpen = openCharThemePickerKey === c.key;
          const hasBg = Boolean(bound && bgBindings[bound] && bgBindings[bound].type !== 'none');

          const wrap = h('div', 'usb-bti-item-wrap');
          const row = h('div', `usb-bti-item${isCur ? ' is-current' : ''}`);
          const charTop = h('div', 'usb-bti-char-top');
          charTop.append(createAvatarEl(c));

          const info = h('div', 'usb-bti-info');
          info.append(h('div', 'usb-bti-name', c.name));
          const meta = h('div', 'usb-bti-meta');
          if (isCur) meta.append(h('span', 'usb-bti-badge is-cur', '当前对话'));
          if (bound) {
            meta.append(h('span', 'usb-bti-badge is-char', bound));
            if (hasBg) meta.append(h('span', 'usb-bti-badge is-bg', '含背景'));
          } else {
            meta.append(h('span', '', '使用默认美化'));
          }
          info.append(meta);

          const acts = h('div', 'usb-bti-actions');
          const pickBtn = h('button', `usb-bti-mini-btn${isPickerOpen ? ' is-primary' : ''}`, isPickerOpen ? '收起' : '选主题 ▾');
          pickBtn.type = 'button';
          pickBtn.addEventListener('click', () => {
            openCharThemePickerKey = isPickerOpen ? null : c.key;
            charThemePickerSearch = '';
            renderCharsListOnly();
          });

          const bindCurBtn = h('button', 'usb-bti-mini-btn', '绑当前');
          bindCurBtn.type = 'button';
          bindCurBtn.title = `绑定当前主题「${currentTheme}」`;
          bindCurBtn.addEventListener('click', () => {
            if (!currentTheme) return toast('未检测到当前主题');
            charBindStore.bindings[c.key] = currentTheme;
            saveCharBindStore();
            openCharThemePickerKey = null;
            renderCharsView();
            toast(`已为「${c.name}」绑定：${currentTheme}`);
          });

          acts.append(pickBtn, bindCurBtn);
          if (bound) {
            const applyBtn = h('button', 'usb-bti-mini-btn', '应用');
            applyBtn.type = 'button';
            applyBtn.addEventListener('click', () => applyTheme(bound));

            const unbindBtn = h('button', 'usb-bti-mini-btn is-danger', '解绑');
            unbindBtn.type = 'button';
            unbindBtn.addEventListener('click', () => {
              delete charBindStore.bindings[c.key];
              saveCharBindStore();
              if (isCur) restoreThemeAfterUnbindOrLeave(false);
              renderCharsView();
              toast(`已解绑「${c.name}」`);
            });
            acts.append(applyBtn, unbindBtn);
          }

          charTop.append(info);
          row.append(charTop, acts);
          wrap.append(row);

          if (isPickerOpen) {
            wrap.append(
              buildThemePickerPanel({
                currentThemeVal: bound,
                allowEmptyLabel: '取消绑定（使用默认美化）',
                onSelect: (tName) => {
                  const scrollArea = pane.closest('.vce-scroll-area');
                  const prevScrollTop = scrollArea ? scrollArea.scrollTop : 0;
                  if (tName) {
                    charBindStore.bindings[c.key] = tName;
                    if (isCur) applyThemeSilent(tName, false);
                    toast(`已为「${c.name}」绑定：${tName}`);
                  } else {
                    delete charBindStore.bindings[c.key];
                    if (isCur) restoreThemeAfterUnbindOrLeave(false);
                    toast(`已解绑「${c.name}」`);
                  }
                  saveCharBindStore();
                  openCharThemePickerKey = null;
                  charThemePickerSearch = '';
                  renderCharsView();
                  if (scrollArea) scrollArea.scrollTop = prevScrollTop;
                },
                onClose: () => {
                  openCharThemePickerKey = null;
                  charThemePickerSearch = '';
                  renderCharsListOnly();
                },
              })
            );
          }

          charListContainer.append(wrap);
        });

        if (totalPages > 1) charListContainer.append(buildCommonPager(charListPage, totalPages, jumpCharPage));
      }

      // --- 视图 3：内嵌背景绑定页 ---
      function renderBgView() {
        contentBox.innerHTML = '';
        const bgHost = h('div', 'usb-bti-bg-host');
        const bgInst = typeof getModuleInstance === 'function' ? getModuleInstance('bg') : null;
        if (bgInst && bgInst.pane) {
          bgHost.append(bgInst.pane);
          contentBox.append(bgHost);
          if (typeof bgInst.onActivate === 'function') bgInst.onActivate();
        } else {
          contentBox.append(h('div', 'usb-bti-empty', '背景绑定模块加载中...'));
        }
      }

      // --- 视图 3.5：美化绑定特定脚本 & 一键开关页（支持单脚本多美化自由多选绑定） ---
      let scriptSearchKeyword = '';
      let scriptFilterMode = 'all'; // all | bound_any | bound_current | unbound
      let openScriptThemePickerId = null;
      let scriptThemePickerSearch = '';

      function getThemesBoundToScript(scriptId) {
        const res = [];
        const map = scriptBindStore.bindings || {};
        Object.keys(map).forEach((tName) => {
          if (Array.isArray(map[tName]) && map[tName].includes(scriptId)) {
            res.push(tName);
          }
        });
        return res;
      }

      function toggleScriptThemeBinding(scriptId, themeName) {
        if (!scriptId || !themeName) return false;
        const arr = Array.isArray(scriptBindStore.bindings[themeName]) ? scriptBindStore.bindings[themeName].slice() : [];
        const idx = arr.indexOf(scriptId);
        let boundNow = false;
        if (idx >= 0) {
          arr.splice(idx, 1);
          boundNow = false;
        } else {
          arr.push(scriptId);
          boundNow = true;
        }
        if (arr.length) scriptBindStore.bindings[themeName] = arr;
        else delete scriptBindStore.bindings[themeName];
        saveScriptBindStore();
        return boundNow;
      }

      function clearAllThemesForScript(scriptId) {
        const map = scriptBindStore.bindings || {};
        Object.keys(map).forEach((tName) => {
          if (Array.isArray(map[tName])) {
            const next = map[tName].filter((id) => id !== scriptId);
            if (next.length) map[tName] = next;
            else delete map[tName];
          }
        });
        saveScriptBindStore();
      }

      function renderScriptsView() {
        contentBox.innerHTML = '';
        scriptBindStore = loadScriptBindStore();
        const currentTheme = getCurrentThemeName();
        const allScripts = discoverTavernScripts();
        const liveIdSet = new Set(allScripts.map((s) => s.id));
        pruneStaleScriptBindings(liveIdSet);
        const curThemeBoundIds = Array.isArray(scriptBindStore.bindings[currentTheme]) ? scriptBindStore.bindings[currentTheme] : [];

        // 顶部总控卡片
        const topCard = h('div', 'usb-bti-char-card is-highlight');
        const topHead = h('div', 'usb-bti-char-head');
        topHead.append(h('div', 'usb-bti-char-title', '美化绑定脚本 & 一键开关'));

        const optsRow = h('div', 'usb-bti-opts');
        const autoToggle = h('button', `usb-bti-toggle${scriptBindStore.enabled ? ' is-on' : ''}`, scriptBindStore.enabled ? '切主题自动开关: 开' : '切主题自动开关: 关');
        autoToggle.type = 'button';
        autoToggle.addEventListener('click', () => {
          scriptBindStore.enabled = !scriptBindStore.enabled;
          saveScriptBindStore();
          renderScriptsView();
        });

        const leaveToggle = h('button', `usb-bti-toggle${scriptBindStore.autoDisableOnLeave ? ' is-on' : ''}`, scriptBindStore.autoDisableOnLeave ? '切离自动关闭: 开' : '切离自动关闭: 关');
        leaveToggle.type = 'button';
        leaveToggle.title = '切换到其他主题时，自动关闭原主题专属脚本';
        leaveToggle.addEventListener('click', () => {
          scriptBindStore.autoDisableOnLeave = !scriptBindStore.autoDisableOnLeave;
          saveScriptBindStore();
          renderScriptsView();
        });
        optsRow.append(autoToggle, leaveToggle);
        topCard.append(topHead, optsRow);

        // 当前主题一键操作栏
        const curBar = h('div', 'usb-bti-item');
        const curInfo = h('div', 'usb-bti-info');
        curInfo.append(
          h('div', 'usb-bti-name', `当前美化：${currentTheme || '未检测到'}`),
          h('div', 'usb-bti-meta', `当前美化已绑 ${curThemeBoundIds.length} 个脚本 · 下方可为任意脚本多选绑定多个美化（无需先切换美化）`)
        );
        const curActs = h('div', 'usb-bti-actions');
        const allOnBtn = h('button', 'usb-bti-mini-btn is-primary', '全开当前绑定');
        allOnBtn.type = 'button';
        allOnBtn.disabled = curThemeBoundIds.length === 0;
        allOnBtn.addEventListener('click', () => {
          let cnt = 0;
          curThemeBoundIds.forEach((sid) => { if (setTavernScriptEnabled(sid, true)) cnt++; });
          renderScriptsView();
          toast(`已一键开启当前美化绑定的 ${cnt} 个脚本`);
        });
        const allOffBtn = h('button', 'usb-bti-mini-btn is-danger', '全关当前绑定');
        allOffBtn.type = 'button';
        allOffBtn.disabled = curThemeBoundIds.length === 0;
        allOffBtn.addEventListener('click', () => {
          let cnt = 0;
          curThemeBoundIds.forEach((sid) => { if (setTavernScriptEnabled(sid, false)) cnt++; });
          renderScriptsView();
          toast(`已一键关闭当前美化绑定的 ${cnt} 个脚本`);
        });
        curActs.append(allOnBtn, allOffBtn);
        curBar.append(curInfo, curActs);
        topCard.append(curBar);
        contentBox.append(topCard);

        // 搜索框 + 筛选下拉
        const sRow = h('div', 'usb-bti-toolbar');
        const sInp = stDoc.createElement('input');
        sInp.type = 'text';
        sInp.className = 'usb-bti-search';
        sInp.placeholder = `搜索酒馆助手脚本或已绑美化 (共 ${allScripts.length} 个)...`;
        sInp.value = scriptSearchKeyword;

        const fSel = stDoc.createElement('select');
        fSel.className = 'usb-bti-select';
        [
          ['all', '全部脚本'],
          ['bound_any', '已绑定美化'],
          ['bound_current', '仅看当前美化'],
          ['unbound', '未绑定脚本'],
        ].forEach(([v, t]) => {
          const o = stDoc.createElement('option');
          o.value = v;
          o.textContent = t;
          fSel.appendChild(o);
        });
        fSel.value = scriptFilterMode;

        sRow.append(sInp, fSel);
        contentBox.append(sRow);

        const listEl = h('div', 'usb-bti-list');
        contentBox.append(listEl);

        const renderScriptItems = () => {
          listEl.innerHTML = '';
          const kw = scriptSearchKeyword;
          const freshScripts = discoverTavernScripts();
          const allThemes = Array.from(new Set([...(cachedThemes || []), ...getDomThemeNames()])).map(extractThemeName).filter(Boolean);

          const filtered = freshScripts.filter((s) => {
            const boundThemes = getThemesBoundToScript(s.id);
            if (scriptFilterMode === 'bound_any' && boundThemes.length === 0) return false;
            if (scriptFilterMode === 'bound_current' && !boundThemes.includes(currentTheme)) return false;
            if (scriptFilterMode === 'unbound' && boundThemes.length > 0) return false;
            if (kw) {
              const hitName = s.name.toLowerCase().includes(kw) || s.id.toLowerCase().includes(kw);
              const hitTheme = boundThemes.some((t) => t.toLowerCase().includes(kw));
              if (!hitName && !hitTheme) return false;
            }
            return true;
          });

          // 已绑定美化的排在前面，其次按名称排序
          filtered.sort((a, b) => {
            const ab = getThemesBoundToScript(a.id).length > 0 ? 1 : 0;
            const bb = getThemesBoundToScript(b.id).length > 0 ? 1 : 0;
            if (ab !== bb) return bb - ab;
            return a.name.localeCompare(b.name, 'zh-CN', { numeric: true });
          });

          if (!filtered.length) {
            listEl.append(h('div', 'usb-bti-empty', freshScripts.length ? '未找到匹配的脚本' : '未读取到酒馆助手脚本（请确认已安装并启用酒馆助手扩展）'));
            return;
          }

          filtered.forEach((s) => {
            const boundThemes = getThemesBoundToScript(s.id);
            const isPickerOpen = openScriptThemePickerId === s.id;
            const wrap = h('div', 'usb-bti-item-wrap');
            const row = h('div', `usb-bti-item usb-bti-script-row${boundThemes.length > 0 ? ' is-current' : ''}`);

            const info = h('div', 'usb-bti-info');
            const nameEl = h('div', 'usb-bti-name', s.name);
            nameEl.title = s.name;
            nameEl.style.whiteSpace = 'normal';
            nameEl.style.wordBreak = 'break-word';
            const meta = h('div', 'usb-bti-meta');
            meta.append(h('span', `usb-bti-badge${s.enabled ? ' is-cur' : ''}`, s.enabled ? '运行中' : '已关闭'));
            if (boundThemes.length > 0) {
              const maxShow = 3;
              boundThemes.slice(0, maxShow).forEach((tName) => {
                const tb = h('span', 'usb-bti-badge is-script', tName === currentTheme ? `${tName} (当前)` : tName);
                tb.title = `已绑定美化：${tName}`;
                meta.append(tb);
              });
              if (boundThemes.length > maxShow) {
                meta.append(h('span', 'usb-bti-badge', `+${boundThemes.length - maxShow}个美化`));
              }
            } else {
              meta.append(h('span', '', '未绑定美化'));
            }
            info.append(nameEl, meta);

            const acts = h('div', 'usb-bti-script-actions');
            const pickBtn = h(
              'button',
              `usb-bti-mini-btn${isPickerOpen || boundThemes.length > 0 ? ' is-primary' : ''}`,
              isPickerOpen ? '收起 ▲' : (boundThemes.length > 0 ? `绑定美化(${boundThemes.length}) ▾` : '绑定美化 ▾')
            );
            pickBtn.type = 'button';
            pickBtn.title = '展开多选列表，无需切换美化即可绑定一个或多个美化';
            pickBtn.addEventListener('click', () => {
              const scrollArea = pane.closest('.vce-scroll-area');
              const prevTop = scrollArea ? scrollArea.scrollTop : 0;
              if (openScriptThemePickerId === s.id) {
                openScriptThemePickerId = null;
                scriptThemePickerSearch = '';
              } else {
                openScriptThemePickerId = s.id;
                scriptThemePickerSearch = '';
              }
              renderScriptItems();
              if (scrollArea) scrollArea.scrollTop = prevTop;
            });

            const swBtn = h('button', `usb-bti-toggle${s.enabled ? ' is-on' : ''}`, s.enabled ? '开' : '关');
            swBtn.type = 'button';
            swBtn.title = '一键开关此脚本';
            swBtn.addEventListener('click', () => {
              setTavernScriptEnabled(s.id, !s.enabled);
              renderScriptItems();
              toast(`${!s.enabled ? '已开启' : '已关闭'}脚本「${s.name}」`);
            });

            acts.append(pickBtn, swBtn);
            row.append(info, acts);
            wrap.append(row);

            // 内联可搜索「多选美化」面板（支持单脚本同时绑定多个美化，无需切换当前美化）
            if (isPickerOpen) {
              const pickerPanel = h('div', 'usb-bti-picker-panel');
              const pickerTop = h('div', 'usb-bti-batch-row');

              const pInp = stDoc.createElement('input');
              pInp.type = 'text';
              pInp.className = 'usb-bti-search';
              pInp.placeholder = '搜索要绑定的美化名称或分类（可多选）...';
              pInp.value = scriptThemePickerSearch;

              const bindCurQuickBtn = h('button', 'usb-bti-mini-btn', boundThemes.includes(currentTheme) ? '解绑当前' : '+ 绑当前');
              bindCurQuickBtn.type = 'button';
              bindCurQuickBtn.disabled = !currentTheme;
              bindCurQuickBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!currentTheme) return;
                const nowBound = toggleScriptThemeBinding(s.id, currentTheme);
                renderScriptItems();
                toast(nowBound ? `已将「${s.name}」绑定到「${currentTheme}」` : `已解绑「${currentTheme}」`);
              });

              const clearOneBtn = h('button', 'usb-bti-mini-btn is-danger', '清空');
              clearOneBtn.type = 'button';
              clearOneBtn.disabled = boundThemes.length === 0;
              clearOneBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                clearAllThemesForScript(s.id);
                renderScriptItems();
                toast(`已清空「${s.name}」的所有美化绑定`);
              });

              const closeBtn = h('button', 'usb-bti-mini-btn', '完成');
              closeBtn.type = 'button';
              closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openScriptThemePickerId = null;
                scriptThemePickerSearch = '';
                renderScriptsView();
              });

              pickerTop.append(pInp, bindCurQuickBtn, clearOneBtn, closeBtn);
              const optListEl = h('div', 'usb-bti-picker-list');

              let scriptThemeLimit = 60;
              const renderThemeOpts = (resetLimit = false) => {
                if (resetLimit) scriptThemeLimit = 60;
                optListEl.innerHTML = '';
                const q = (pInp.value || '').trim().toLowerCase();
                const latestBound = getThemesBoundToScript(s.id);

                // 已绑定的美化置顶，其次当前美化，其余按名称排序
                const ordered = allThemes.slice().sort((a, b) => {
                  const ab = latestBound.includes(a) ? 1 : 0;
                  const bb = latestBound.includes(b) ? 1 : 0;
                  if (ab !== bb) return bb - ab;
                  const ac = a === currentTheme ? 1 : 0;
                  const bc = b === currentTheme ? 1 : 0;
                  if (ac !== bc) return bc - ac;
                  return a.localeCompare(b, 'zh-CN', { numeric: true });
                });

                const matched = [];
                for (let i = 0; i < ordered.length; i++) {
                  const tName = ordered[i];
                  const tCat = getThemeCategory(tName);
                  if (q && !tName.toLowerCase().includes(q) && !tCat.toLowerCase().includes(q)) continue;
                  matched.push({ tName, tCat });
                }

                const sliceEnd = Math.min(matched.length, scriptThemeLimit);
                for (let i = 0; i < sliceEnd; i++) {
                  const { tName, tCat } = matched[i];
                  const isB = latestBound.includes(tName);
                  const optBtn = h('button', `usb-bti-picker-opt${isB ? ' is-active' : ''}`);
                  optBtn.type = 'button';
                  const label = tCat ? `${tName} [${tCat}]` : tName;
                  const tag = isB ? '✓ 已绑定' : (tName === currentTheme ? '当前 · 绑定' : '点击绑定');
                  optBtn.append(h('span', '', label), h('span', '', tag));
                  optBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleScriptThemeBinding(s.id, tName);
                    renderThemeOpts(false);
                    const freshB = getThemesBoundToScript(s.id);
                    pickBtn.textContent = `收起 ▲`;
                    clearOneBtn.disabled = freshB.length === 0;
                    bindCurQuickBtn.textContent = freshB.includes(currentTheme) ? '解绑当前' : '+ 绑当前';
                  });
                  optListEl.append(optBtn);
                }

                if (matched.length > sliceEnd) {
                  const remain = matched.length - sliceEnd;
                  const moreRow = h('div', 'usb-bti-batch-row');
                  moreRow.style.justifyContent = 'center';
                  moreRow.style.padding = '4px 0';
                  const loadMoreBtn = h('button', 'usb-bti-mini-btn', `加载更多 (剩余 ${remain} / 共 ${matched.length} 个)`);
                  loadMoreBtn.type = 'button';
                  loadMoreBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    scriptThemeLimit += 80;
                    renderThemeOpts(false);
                  });
                  const showAllBtn = h('button', 'usb-bti-mini-btn is-primary', '显示全部');
                  showAllBtn.type = 'button';
                  showAllBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    scriptThemeLimit = matched.length;
                    renderThemeOpts(false);
                  });
                  moreRow.append(loadMoreBtn, showAllBtn);
                  optListEl.append(moreRow);
                }

                if (matched.length === 0) {
                  optListEl.append(h('div', 'usb-bti-empty', '未找到匹配的美化主题'));
                }
              };

              let pTimer = null;
              let pComp = false;
              pInp.addEventListener('click', (e) => e.stopPropagation());
              pInp.addEventListener('compositionstart', () => { pComp = true; });
              pInp.addEventListener('compositionend', () => {
                pComp = false;
                clearTimeout(pTimer);
                pTimer = stWin.setTimeout(() => {
                  scriptThemePickerSearch = pInp.value || '';
                  renderThemeOpts(true);
                }, 80);
              });
              pInp.addEventListener('input', () => {
                if (pComp) return;
                clearTimeout(pTimer);
                pTimer = stWin.setTimeout(() => {
                  scriptThemePickerSearch = pInp.value || '';
                  renderThemeOpts(true);
                }, 80);
              });

              renderThemeOpts();
              pickerPanel.append(pickerTop, optListEl);
              wrap.append(pickerPanel);
            }

            listEl.append(wrap);
          });
        };

        let sTimer = null;
        sInp.addEventListener('input', () => {
          clearTimeout(sTimer);
          sTimer = stWin.setTimeout(() => {
            scriptSearchKeyword = (sInp.value || '').trim().toLowerCase();
            renderScriptItems();
          }, 120);
        });
        fSel.addEventListener('change', () => {
          scriptFilterMode = fSel.value;
          renderScriptItems();
        });

        renderScriptItems();
      }

      // --- 视图 4：批量导入页 ---
      function renderImportView() {
        contentBox.innerHTML = '';

        const dropZone = h('div', 'usb-bti-drop');
        dropZone.append(
          h('div', 'usb-bti-drop-title', '点击选择或拖拽美化文件到此处'),
          h('div', 'usb-bti-drop-sub', '支持多选：UI 主题 (.json) / 自定义样式 (.css)，导入自动记录时间')
        );
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => {
          e.preventDefault();
          dropZone.classList.add('is-dragover');
        });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('is-dragover');
          addFiles(e.dataTransfer && e.dataTransfer.files);
        });

        const optsBar = h('div', 'usb-bti-opts');
        const overwriteBtn = h('button', `usb-bti-toggle${overwriteExisting ? ' is-on' : ''}`, overwriteExisting ? '覆盖同名CSS: 开' : '覆盖同名CSS: 关');
        overwriteBtn.type = 'button';
        overwriteBtn.addEventListener('click', () => {
          overwriteExisting = !overwriteExisting;
          overwriteBtn.classList.toggle('is-on', overwriteExisting);
          overwriteBtn.textContent = overwriteExisting ? '覆盖同名CSS: 开' : '覆盖同名CSS: 关';
        });

        const applyBtn = h('button', `usb-bti-toggle${autoApplyTheme ? ' is-on' : ''}`, autoApplyTheme ? '导入后应用: 开' : '导入后应用: 关');
        applyBtn.type = 'button';
        applyBtn.addEventListener('click', () => {
          autoApplyTheme = !autoApplyTheme;
          applyBtn.classList.toggle('is-on', autoApplyTheme);
          applyBtn.textContent = autoApplyTheme ? '导入后应用: 开' : '导入后应用: 关';
        });

        const catLabel = h('span', '', '导入到分类:');
        catLabel.style.fontSize = '11.5px';
        catLabel.style.opacity = '0.85';
        const catSel = stDoc.createElement('select');
        catSel.className = 'usb-bti-select';
        const emptyOpt = stDoc.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = '未分类';
        catSel.appendChild(emptyOpt);
        metaStore.categories.forEach((cat) => {
          const opt = stDoc.createElement('option');
          opt.value = cat;
          opt.textContent = cat;
          catSel.appendChild(opt);
        });
        catSel.value = metaStore.categories.includes(importTargetCategory) ? importTargetCategory : '';
        catSel.addEventListener('change', () => {
          importTargetCategory = catSel.value;
        });

        optsBar.append(overwriteBtn, applyBtn, catLabel, catSel);

        const toolbar = h('div', 'usb-bti-toolbar');
        const importBtn = h('button', 'dlb-btn is-primary', isImporting ? '正在导入...' : '开始批量导入');
        importBtn.type = 'button';
        importBtn.disabled = isImporting;
        importBtn.addEventListener('click', runBatchImport);

        const clearBtn = h('button', 'dlb-btn', '清空列表');
        clearBtn.type = 'button';
        clearBtn.disabled = isImporting;
        clearBtn.addEventListener('click', () => {
          queue = [];
          renderActiveTab();
        });
        toolbar.append(importBtn, clearBtn);

        const listEl = h('div', 'usb-bti-list');
        if (!queue.length) {
          listEl.append(h('div', 'usb-bti-empty', '暂无待导入文件'));
        } else {
          queue.forEach((item, index) => {
            const row = h('div', 'usb-bti-item');
            const info = h('div', 'usb-bti-info');
            const nameEl = h('div', 'usb-bti-name', item.fileName);
            nameEl.title = item.fileName;

            const meta = h('div', 'usb-bti-meta');
            meta.append(h('span', 'usb-bti-badge', item.label));
            if (item.message) meta.append(h('span', '', item.message));
            info.append(nameEl, meta);

            const statusEl = h(
              'span',
              `usb-bti-status ${item.status === 'ok' ? 'is-ok' : item.status === 'err' ? 'is-err' : ''}`,
              item.status === 'ok' ? '已导入' : item.status === 'err' ? '失败' : '待导入'
            );

            const delBtn = h('button', 'usb-bti-del', '×');
            delBtn.type = 'button';
            delBtn.title = '移除';
            delBtn.addEventListener('click', () => {
              if (isImporting) return;
              queue.splice(index, 1);
              renderActiveTab();
            });

            row.append(info, statusEl, delBtn);
            listEl.append(row);
          });
        }

        contentBox.append(dropZone, optsBar, toolbar, listEl);
      }

      function parkBgPaneIfNeeded() {
        const bgInst = typeof getModuleInstance === 'function' ? getModuleInstance('bg') : null;
        const hiddenSlot = stDoc.getElementById('usb-slot-bg-hidden');
        if (bgInst && bgInst.pane && hiddenSlot && bgInst.pane.parentNode && bgInst.pane.parentNode !== hiddenSlot) {
          hiddenSlot.appendChild(bgInst.pane);
        }
      }

      function renderActiveTab() {
        hasRenderedUIOnce = true;
        tabManageBtn.classList.toggle('is-active', activeTab === 'manage');
        tabCharsBtn.classList.toggle('is-active', activeTab === 'chars');
        tabBgBtn.classList.toggle('is-active', activeTab === 'bg');
        tabScriptsBtn.classList.toggle('is-active', activeTab === 'scripts');
        tabImportBtn.classList.toggle('is-active', activeTab === 'import');

        if (activeTab !== 'bg') parkBgPaneIfNeeded();

        if (activeTab === 'import') renderImportView();
        else if (activeTab === 'chars') renderCharsView();
        else if (activeTab === 'bg') renderBgView();
        else if (activeTab === 'scripts') renderScriptsView();
        else renderManageView();
      }

      const onTabManage = async () => {
        activeTab = 'manage';
        metaStore = loadThemeMetaStore();
        if (!cachedThemes.length) await loadInstalledThemes();
        renderActiveTab();
      };
      const onTabChars = async () => {
        activeTab = 'chars';
        charBindStore = loadCharBindStore();
        if (!cachedThemes.length) await loadInstalledThemes();
        renderActiveTab();
      };
      const onTabBg = () => {
        activeTab = 'bg';
        renderActiveTab();
      };
      const onTabScripts = async () => {
        activeTab = 'scripts';
        scriptBindStore = loadScriptBindStore();
        if (!cachedThemes.length) await loadInstalledThemes();
        renderActiveTab();
      };
      const onTabImport = () => {
        activeTab = 'import';
        renderActiveTab();
      };
      const onFileChange = (e) => {
        addFiles(e.target.files);
        fileInput.value = '';
      };

      tabManageBtn.addEventListener('click', onTabManage);
      tabCharsBtn.addEventListener('click', onTabChars);
      tabBgBtn.addEventListener('click', onTabBg);
      tabScriptsBtn.addEventListener('click', onTabScripts);
      tabImportBtn.addEventListener('click', onTabImport);
      fileInput.addEventListener('change', onFileChange);

      return {
        pane,
        async onActivate() {
          metaStore = loadThemeMetaStore();
          charBindStore = loadCharBindStore();
          if (!cachedThemes.length) await loadInstalledThemes();
          renderActiveTab();
        },
        async onRefresh() {
          metaStore = loadThemeMetaStore();
          charBindStore = loadCharBindStore();
          scriptBindStore = loadScriptBindStore();
          if (activeTab === 'bg') {
            const bgInst = typeof getModuleInstance === 'function' ? getModuleInstance('bg') : null;
            if (bgInst && typeof bgInst.onRefresh === 'function') await bgInst.onRefresh();
            return;
          }
          await loadInstalledThemes();
          renderActiveTab();
          toast(activeTab === 'chars' ? '已刷新角色卡与主题绑定' : '已刷新主题列表与分类');
        },
        destroy() {
          cleanupCharWatcher();
          clearTimeout(searchDebounceTimer);
          clearTimeout(charSearchTimer);
          tabManageBtn.removeEventListener('click', onTabManage);
          tabCharsBtn.removeEventListener('click', onTabChars);
          tabBgBtn.removeEventListener('click', onTabBg);
          tabScriptsBtn.removeEventListener('click', onTabScripts);
          tabImportBtn.removeEventListener('click', onTabImport);
          fileInput.removeEventListener('change', onFileChange);
          queue = [];
          selectedThemes.clear();
        },
      };
    },
  });
    })();

    // --- 模块 2：主题背景绑定 (theme-bg-binder v2.1) ---
    (function () {
      const DB_NAME = 'ST_Theme_BG_Binder_DB';
  const STORE_IMAGES = 'bg_images';
  const CONFIG_KEY = 'ST_Theme_BG_Binder_Config_v1';
  const RECENT_UPLOADS_KEY = 'ST_Theme_BG_Binder_Recent_v1';
  const DEFAULT_KEY = '__DEFAULT_GLOBAL_BG__';
  const ACTIVE_BG_STYLE_ID = 'st-theme-bg-binder-active-css';

  const blobUrlCache = new Map();

  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  host.registerModule({
    id: 'theme-bg-binder',
    tabId: 'mod_theme_bg_binder',
    label: '背景',
    zhLabel: '主题背景绑定',
    version: '2.1',

    mount(api) {
      const { h, toast, registerStyle, ctx, win, doc } = api;
      const targetWin = win || (window.parent && window.parent.document ? window.parent : window);
      const targetDoc = doc || targetWin.document || document;
      const fetchFn = (targetWin.fetch || fetch).bind(targetWin);

      if (typeof targetWin.__USB_BGB_CLEANUP__ === 'function') {
        try { targetWin.__USB_BGB_CLEANUP__(); } catch (_) {}
      }

      const storage = targetWin.localStorage || localStorage;
      const idb = targetWin.indexedDB || indexedDB;
      const urlApi = targetWin.URL && typeof targetWin.URL.createObjectURL === 'function' ? targetWin.URL : URL;

      const notify = (msg) => {
        if (typeof toast === 'function') {
          toast(msg);
          return;
        }
        try {
          const t = targetWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
          if (t && typeof t.info === 'function') t.info(msg);
        } catch (_) {}
      };

      const safeConfirm = (msg) => {
        try {
          return typeof targetWin.confirm === 'function' ? targetWin.confirm(msg) : confirm(msg);
        } catch (_) {
          return confirm(msg);
        }
      };

      function loadRecentUploads() {
        try {
          const raw = storage.getItem(RECENT_UPLOADS_KEY);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (_) { return []; }
      }

      function recordRecentUpload(url) {
        if (!url) return;
        const list = loadRecentUploads().filter((u) => u !== url);
        list.unshift(url);
        try { storage.setItem(RECENT_UPLOADS_KEY, JSON.stringify(list.slice(0, 30))); } catch (_) {}
      }

      // 1. 注入侧边栏专属样式
      registerStyle(
        'theme-bg-binder',
        `
        .usb-bgb-wrap { padding: 10px; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        .usb-bgb-status { padding: 8px 10px; border-radius: 10px; background: rgba(127, 127, 127, 0.08); border: 1px solid rgba(127, 127, 127, 0.15); font-size: 12px; line-height: 1.45; }
        .usb-bgb-card { padding: 11px; border-radius: 12px; border: 1px solid rgba(127, 127, 127, 0.2); background: rgba(127, 127, 127, 0.04); display: flex; flex-direction: column; gap: 8px; }
        .usb-bgb-card.is-default { border-color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-bgb-card-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
        .usb-bgb-card-title { font-weight: 700; font-size: 12.5px; color: var(--SmartThemeQuoteColor, #2563eb); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
        .usb-bgb-badge { padding: 2px 6px; border-radius: 5px; font-size: 10.5px; font-weight: 600; background: rgba(127, 127, 127, 0.2); white-space: nowrap; flex-shrink: 0; }
        .usb-bgb-badge.is-bound { background: var(--SmartThemeQuoteColor, #3b82f6); color: #ffffff; }
        .usb-bgb-badge.is-fallback { background: #0f766e; color: #ffffff; }
        .usb-bgb-desc { font-size: 11px; color: rgba(127, 127, 127, 0.85); line-height: 1.35; }
        .usb-bgb-preview-row { display: flex; gap: 9px; align-items: center; }
        .usb-bgb-thumb { width: 82px; height: 52px; border-radius: 8px; overflow: hidden; flex-shrink: 0; background: rgba(0, 0, 0, 0.12); border: 1px solid rgba(127, 127, 127, 0.2); display: flex; align-items: center; justify-content: center; }
        .usb-bgb-thumb img { width: 82px; height: 52px; object-fit: cover; display: block; }
        .usb-bgb-thumb-empty { font-size: 11px; color: rgba(127, 127, 127, 0.8); }
        .usb-bgb-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; }
        .usb-bgb-url-text { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: rgba(127, 127, 127, 0.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: all; }
        .usb-bgb-input-row { display: flex; align-items: center; gap: 5px; width: 100%; }
        .usb-bgb-wrap input[type="text"].usb-bgb-input { flex: 1; min-width: 0; height: 30px !important; padding: 0 8px !important; border-radius: 7px !important; border: 1px solid rgba(127, 127, 127, 0.28) !important; background: rgba(255, 255, 255, 0.14) !important; color: inherit !important; font-size: 11.5px !important; font-family: ui-monospace, monospace !important; outline: none !important; box-sizing: border-box !important; }
        .usb-bgb-wrap input[type="text"].usb-bgb-input:focus { border-color: var(--SmartThemeQuoteColor, #3b82f6) !important; }
        .usb-bgb-btn-row { display: flex; flex-wrap: wrap; gap: 5px; width: 100%; }
        .usb-bgb-btn-row .dlb-btn { flex: 1 1 auto; padding: 5px 7px; font-size: 11.5px; justify-content: center; white-space: nowrap; }
        .usb-bgb-mini-btn { height: 30px; padding: 0 8px; border-radius: 7px; border: 1px solid rgba(127, 127, 127, 0.28); background: rgba(255, 255, 255, 0.12); color: inherit; cursor: pointer; font-size: 11.5px; display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; flex-shrink: 0; }
        .usb-bgb-mini-btn.is-apply { background: var(--SmartThemeQuoteColor, #3b82f6); border-color: transparent; color: #ffffff; font-weight: 600; }

        .usb-bgb-accordion { display: none; flex-direction: column; gap: 8px; margin-top: 2px; padding: 9px; border-radius: 10px; border: 1px solid var(--SmartThemeQuoteColor, #3b82f6); background: rgba(127, 127, 127, 0.06); box-sizing: border-box; }
        .usb-bgb-accordion.is-open { display: flex; }
        .usb-bgb-acc-bar { display: flex; align-items: center; gap: 5px; width: 100%; }
        .usb-bgb-acc-list { display: flex; flex-direction: column; gap: 10px; }
        .usb-bgb-gal-card { display: flex; flex-direction: column; border-radius: 10px; overflow: hidden; border: 1px solid rgba(127, 127, 127, 0.28); background: rgba(127, 127, 127, 0.05); flex-shrink: 0; box-sizing: border-box; }
        .usb-bgb-gal-img-box { width: 100%; height: 112px; background: rgba(0, 0, 0, 0.16); overflow: hidden; flex-shrink: 0; }
        .usb-bgb-gal-img-box img { width: 100%; height: 112px; object-fit: cover; display: block; }
        .usb-bgb-gal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 9px; box-sizing: border-box; }
        .usb-bgb-gal-name { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .usb-bgb-gal-ops { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .usb-bgb-gal-use { flex-shrink: 0; padding: 4px 9px; border-radius: 6px; border: none; background: var(--SmartThemeQuoteColor, #3b82f6); color: #ffffff; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
        .usb-bgb-gal-del { flex-shrink: 0; padding: 3px 8px; border-radius: 6px; border: 1px solid rgba(239, 68, 68, 0.55); background: transparent; color: #ef4444; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
        .usb-bgb-gal-del:hover { background: rgba(239, 68, 68, 0.14); }

        .usb-bgb-theme-list { display: flex; flex-direction: column; gap: 7px; }
        .usb-bgb-theme-row-wrap { display: flex; flex-direction: column; gap: 6px; padding: 7px 8px; border-radius: 9px; border: 1px solid rgba(127, 127, 127, 0.18); background: rgba(127, 127, 127, 0.04); }
        .usb-bgb-theme-row-wrap.is-current { border-color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-bgb-theme-item { display: flex; align-items: center; justify-content: space-between; gap: 5px; }
        .usb-bgb-theme-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
        .usb-bgb-theme-name { font-weight: 600; font-size: 12px; white-space: normal; word-break: break-word; overflow-wrap: anywhere; line-height: 1.35; }
        .usb-bgb-theme-desc { font-size: 10.5px; color: rgba(127, 127, 127, 0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .usb-bgb-item-op { padding: 3px 6px; border-radius: 6px; border: 1px solid rgba(127, 127, 127, 0.28); background: rgba(255, 255, 255, 0.12); color: inherit; font-size: 10.5px; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
        .usb-bgb-item-op.is-active { background: var(--SmartThemeQuoteColor, #3b82f6); border-color: transparent; color: #ffffff; }
        .usb-bgb-item-op.is-danger { color: #dc2626; border-color: rgba(220, 38, 38, 0.4); }
        .usb-bgb-pager { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 5px; padding: 4px 0; font-size: 11.5px; }
        .usb-bgb-pager .usb-bgb-item-op:disabled { opacity: 0.45; pointer-events: none; }
        .usb-bgb-page-jump { display: inline-flex; align-items: center; gap: 4px; margin: 0 2px; }
        .usb-bgb-page-input {
          width: 46px !important; height: 24px !important; padding: 0 4px !important; text-align: center !important;
          border-radius: 6px !important; border: 1px solid rgba(128, 128, 128, 0.35) !important;
          background: rgba(128, 128, 128, 0.08) !important; color: inherit !important; font-size: 11.5px !important;
          outline: none !important; box-sizing: border-box !important;
        }
        .usb-bgb-page-input:focus { border-color: var(--SmartThemeQuoteColor, #3b82f6) !important; }
      `
      );

      // 2. IndexedDB（仅用于兼容读取/清理旧版本保存的本地图）
      const BgImageDB = {
        _db: null,
        _init() {
          return new Promise((resolve, reject) => {
            if (this._db) return resolve(this._db);
            const req = idb.open(DB_NAME, 1);
            req.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains(STORE_IMAGES)) db.createObjectStore(STORE_IMAGES);
            };
            req.onsuccess = (e) => { this._db = e.target.result; resolve(this._db); };
            req.onerror = () => reject('DB_ERROR');
          });
        },
        async get(key) {
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_IMAGES, 'readonly');
              const req = tx.objectStore(STORE_IMAGES).get(key);
              req.onsuccess = () => resolve(req.result || null);
              req.onerror = () => resolve(null);
            });
          } catch (_) { return null; }
        },
        async del(key) {
          if (blobUrlCache.has(key)) {
            try { urlApi.revokeObjectURL(blobUrlCache.get(key)); } catch (_) {}
            blobUrlCache.delete(key);
          }
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_IMAGES, 'readwrite');
              tx.objectStore(STORE_IMAGES).delete(key);
              tx.oncomplete = () => resolve();
              tx.onerror = () => resolve();
            });
          } catch (_) {}
        },
        async getObjectUrl(key, blob) {
          if (!blob) return '';
          if (blobUrlCache.has(key)) return blobUrlCache.get(key);
          const u = urlApi.createObjectURL(blob);
          blobUrlCache.set(key, u);
          return u;
        },
        async clearAll() {
          blobUrlCache.forEach((u) => { try { urlApi.revokeObjectURL(u); } catch (_) {} });
          blobUrlCache.clear();
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_IMAGES, 'readwrite');
              tx.objectStore(STORE_IMAGES).clear();
              tx.oncomplete = () => resolve();
              tx.onerror = () => resolve();
            });
          } catch (_) {}
        },
      };

      // 3. 完整获取酒馆请求头与 CSRF Token
      async function getTavernAuthHeaders(omitContentType = false) {
        let headers = {};

        const stCtx =
          (typeof ctx === 'function' ? ctx() : null) ||
          (targetWin.SillyTavern && typeof targetWin.SillyTavern.getContext === 'function'
            ? targetWin.SillyTavern.getContext()
            : null);

        const headerGetter =
          (stCtx && typeof stCtx.getRequestHeaders === 'function' && stCtx.getRequestHeaders) ||
          (typeof targetWin.getRequestHeaders === 'function' && targetWin.getRequestHeaders) ||
          null;

        if (headerGetter) {
          try {
            headers = { ...(headerGetter({ omitContentType }) || {}) };
          } catch (_) {
            try { headers = { ...(headerGetter() || {}) }; } catch (_) {}
          }
        }

        const hasCsrf = Object.keys(headers).some((k) => k.toLowerCase() === 'x-csrf-token' && headers[k]);
        if (!hasCsrf) {
          try {
            const tokenResp = await fetchFn('/csrf-token', {
              method: 'GET',
              credentials: 'same-origin',
            });
            if (tokenResp.ok) {
              const tokenData = await tokenResp.json();
              if (tokenData && tokenData.token) {
                headers['X-CSRF-Token'] = tokenData.token;
              }
            }
          } catch (_) {}
        }

        if (omitContentType) {
          Object.keys(headers).forEach((k) => {
            if (k.toLowerCase() === 'content-type') delete headers[k];
          });
        } else {
          const hasCt = Object.keys(headers).some((k) => k.toLowerCase() === 'content-type');
          if (!hasCt) headers['Content-Type'] = 'application/json';
        }

        return headers;
      }

      // 4A. 优先通过酒馆原生上传控件 (#add_bg_button) 上传：酒馆会自动无刷新更新原生背景图库
      function uploadViaNativeTavernInput(file) {
        return new Promise((resolve, reject) => {
          const nativeInput = targetDoc.getElementById('add_bg_button');
          const bgContainer = targetDoc.getElementById('bg_menu_content');
          const DataTransferCtor = targetWin.DataTransfer || (typeof DataTransfer !== 'undefined' ? DataTransfer : null);

          if (!nativeInput || !bgContainer || !DataTransferCtor) {
            return reject(new Error('NATIVE_UNAVAILABLE'));
          }

          const getDomBgFiles = () => {
            const list = [];
            bgContainer.querySelectorAll('.bg_example').forEach((el) => {
              const f = el.getAttribute('bgfile') || el.dataset.bgfile || '';
              if (f) list.push(f);
            });
            return list;
          };

          const beforeSet = new Set(getDomBgFiles());
          let settled = false;
          let settleTimer = null;

          const finish = (fileName) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutTimer);
            clearTimeout(settleTimer);
            observer.disconnect();
            const encodedPath = fileName.split('/').map((seg) => encodeURIComponent(seg)).join('/');
            resolve({ name: fileName, url: `/backgrounds/${encodedPath}` });
          };

          const checkNewBg = () => {
            const nowFiles = getDomBgFiles();
            const added = nowFiles.find((f) => !beforeSet.has(f));
            if (added) {
              finish(added);
              return;
            }
            const lowerName = (file.name || '').toLowerCase();
            const stem = lowerName.replace(/\.[^.]+$/, '');
            const matched = nowFiles.find((f) => {
              const fl = f.toLowerCase();
              return fl === lowerName || (stem && fl.startsWith(stem));
            });
            if (matched && nowFiles.length > 0) {
              finish(matched);
            }
          };

          const MutationObserverCtor = targetWin.MutationObserver || MutationObserver;
          const observer = new MutationObserverCtor(() => {
            clearTimeout(settleTimer);
            settleTimer = targetWin.setTimeout(checkNewBg, 350);
          });
          observer.observe(bgContainer, { childList: true, subtree: true });

          const timeoutTimer = targetWin.setTimeout(() => {
            if (!settled) {
              settled = true;
              clearTimeout(settleTimer);
              observer.disconnect();
              reject(new Error('NATIVE_TIMEOUT'));
            }
          }, 8000);

          try {
            const dt = new DataTransferCtor();
            dt.items.add(file);
            nativeInput.files = dt.files;
            const EvtCtor = targetWin.Event || Event;
            nativeInput.dispatchEvent(new EvtCtor('change', { bubbles: true }));
          } catch (e) {
            settled = true;
            clearTimeout(timeoutTimer);
            observer.disconnect();
            reject(e);
          }
        });
      }

      // 4B. 兜底方案：直连 /api/backgrounds/upload，并手动把新卡片插进酒馆原生面板 DOM
      async function uploadBackgroundDirect(file) {
        const formData = new (targetWin.FormData || FormData)();
        formData.append('avatar', file, file.name || `bg_${Date.now()}.png`);

        const headers = await getTavernAuthHeaders(true);

        const resp = await fetchFn('/api/backgrounds/upload', {
          method: 'POST',
          headers,
          credentials: 'same-origin',
          body: formData,
        });

        if (!resp.ok) {
          let errText = '';
          try { errText = (await resp.text()).slice(0, 120); } catch (_) {}
          throw new Error(`HTTP ${resp.status}${errText ? ` - ${errText}` : ''}`);
        }

        const rawText = (await resp.text()).trim();
        let fileName = rawText;

        if (rawText.startsWith('{')) {
          try {
            const parsed = JSON.parse(rawText);
            fileName = parsed.file || parsed.name || parsed.path || parsed.filename || file.name;
          } catch (_) {}
        } else if (rawText.startsWith('"') && rawText.endsWith('"')) {
          try { fileName = JSON.parse(rawText); } catch (_) {}
        }

        fileName = String(fileName || file.name || '').trim();
        if (!fileName) throw new Error('酒馆未返回文件名');

        const encodedPath = fileName.split('/').map((seg) => encodeURIComponent(seg)).join('/');
        const fullUrl = `/backgrounds/${encodedPath}`;

        // 如果酒馆原生面板已渲染，直接克隆一张卡片插进去，免刷新可见
        try {
          const bgContainer = targetDoc.getElementById('bg_menu_content');
          if (bgContainer && !bgContainer.querySelector(`.bg_example[bgfile="${fileName.replace(/"/g, '\\"')}"]`)) {
            const sample = bgContainer.querySelector('.bg_example');
            if (sample) {
              const clone = sample.cloneNode(true);
              clone.setAttribute('bgfile', fileName);
              clone.setAttribute('title', fileName);
              clone.style.backgroundImage = `url("${fullUrl}")`;
              const titleEl = clone.querySelector('.BGSampleTitle, .bg_example_name');
              if (titleEl) titleEl.textContent = fileName.replace(/\.[^.]+$/, '');
              bgContainer.prepend(clone);
            }
          }
        } catch (_) {}

        return { name: fileName, url: fullUrl };
      }

      async function uploadBackgroundToTavern(file) {
        let result;
        try {
          result = await uploadViaNativeTavernInput(file);
        } catch (_) {
          result = await uploadBackgroundDirect(file);
        }
        recordRecentUpload(result.url);
        cachedTavernBgs = null;
        return result;
      }

      // 5. 读取酒馆背景图库（最近上传的图自动置顶在第 1 页）
      let cachedTavernBgs = null;
      async function fetchTavernBuiltinBackgrounds(forceRefresh = false) {
        if (!forceRefresh && Array.isArray(cachedTavernBgs) && cachedTavernBgs.length > 0) return cachedTavernBgs;

        const items = [];
        const seenUrls = new Set();
        const extractBgFileFromUrl = (u) => {
          const m = String(u || '').match(/\/backgrounds\/([^?#]+)/i);
          if (!m || !m[1]) return '';
          try {
            return m[1].split('/').map((seg) => decodeURIComponent(seg)).join('/');
          } catch (_) {
            return m[1];
          }
        };
        const addBgItem = (name, url, thumbUrl, bgFile = '') => {
          const cleanUrl = String(url || '').trim();
          if (!cleanUrl || seenUrls.has(cleanUrl)) return;
          seenUrls.add(cleanUrl);
          const resolvedBgFile = String(bgFile || '').trim() || extractBgFileFromUrl(cleanUrl);
          const displayName = name || resolvedBgFile || decodeURIComponent(cleanUrl.split('/').pop().split('?')[0]) || '背景图';
          items.push({ name: displayName, url: cleanUrl, thumbUrl: thumbUrl || cleanUrl, bgFile: resolvedBgFile });
        };

        try {
          const headers = await getTavernAuthHeaders(false);
          const resp = await fetchFn('/api/backgrounds/all', {
            method: 'POST',
            headers,
            credentials: 'same-origin',
            body: JSON.stringify({}),
          });
          if (resp.ok) {
            const data = await resp.json();
            const fileList = Array.isArray(data) ? data : Array.isArray(data.images) ? data.images : [];
            fileList.forEach((f) => {
              const fileName = typeof f === 'string' ? f : f && (f.name || f.file || f.path);
              if (!fileName) return;
              const encodedPath = String(fileName).split('/').map((seg) => encodeURIComponent(seg)).join('/');
              const fullUrl = `/backgrounds/${encodedPath}`;
              addBgItem(String(fileName), fullUrl, fullUrl, String(fileName));
            });
          }
        } catch (_) {}

        targetDoc.querySelectorAll('#bg_menu_content .bg_example').forEach((el) => {
          const bgfile = el.getAttribute('bgfile') || el.dataset.bgfile || '';
          const title = el.getAttribute('title') || bgfile;
          const styleAttr = el.getAttribute('style') || '';
          const styleMatch = styleAttr.match(/url\(\s*['"]?(.*?)['"]?\s*\)/i);
          const thumb = styleMatch && styleMatch[1] ? styleMatch[1] : '';

          if (bgfile) {
            const encodedPath = bgfile.split('/').map((seg) => encodeURIComponent(seg)).join('/');
            const fullUrl = `/backgrounds/${encodedPath}`;
            addBgItem(title, fullUrl, thumb || fullUrl, bgfile);
          } else if (thumb) {
            addBgItem(title, thumb, thumb);
          }
        });

        ['bg1', 'bg_custom'].forEach((id) => {
          const el = targetDoc.getElementById(id);
          if (!el) return;
          const bgStr = el.style.backgroundImage || (targetWin.getComputedStyle ? targetWin.getComputedStyle(el).backgroundImage : '');
          const m = bgStr && bgStr.match(/url\(\s*['"]?(.*?)['"]?\s*\)/i);
          if (m && m[1] && !m[1].startsWith('blob:')) addBgItem('当前酒馆背景', m[1], m[1]);
        });

        const recentUrls = loadRecentUploads();
        if (recentUrls.length > 0) {
          const rankMap = new Map(recentUrls.map((u, idx) => [u, idx]));
          items.sort((a, b) => {
            const ra = rankMap.has(a.url) ? rankMap.get(a.url) : 999999;
            const rb = rankMap.has(b.url) ? rankMap.get(b.url) : 999999;
            return ra - rb;
          });
        }

        cachedTavernBgs = items;
        return items;
      }

      // 5B. 真正删除酒馆磁盘上存储的背景图，并同步清理酒馆原生列表与绑定配置
      async function deleteBackgroundFromTavern(bgFile, bgUrl) {
        const cleanBgFile = String(bgFile || '').trim();
        if (!cleanBgFile) {
          throw new Error('缺少酒馆背景文件名，无法删除');
        }
        const headers = await getTavernAuthHeaders(false);
        const resp = await fetchFn('/api/backgrounds/delete', {
          method: 'POST',
          headers,
          credentials: 'same-origin',
          body: JSON.stringify({ bg: cleanBgFile }),
        });
        if (!resp.ok) {
          const errText = await resp.text().catch(() => '');
          throw new Error(`删除失败 (HTTP ${resp.status})${errText ? ': ' + errText.slice(0, 40) : ''}`);
        }

        // 1) 从酒馆原生背景面板 DOM 中移除对应卡片
        try {
          targetDoc.querySelectorAll('#bg_menu_content .bg_example').forEach((el) => {
            const f = el.getAttribute('bgfile') || el.dataset.bgfile || '';
            if (f === cleanBgFile) el.remove();
          });
        } catch (_) {}

        // 2) 从最近上传记录中移除
        try {
          const recent = loadRecentUploads().filter((u) => u !== bgUrl);
          storage.setItem(RECENT_UPLOADS_KEY, JSON.stringify(recent));
        } catch (_) {}

        // 3) 清理引用了该背景图的默认背景与主题绑定
        const cfg = loadConfig();
        let cfgChanged = false;
        const isSameBg = (entry) => {
          if (!entry || entry.type !== 'tavern') return false;
          return (bgUrl && entry.url === bgUrl) || entry.name === cleanBgFile;
        };
        if (isSameBg(cfg.defaultBg)) {
          cfg.defaultBg = { type: 'none', url: '', name: '' };
          cfgChanged = true;
        }
        Object.keys(cfg.bindings || {}).forEach((tName) => {
          if (isSameBg(cfg.bindings[tName])) {
            delete cfg.bindings[tName];
            cfgChanged = true;
          }
        });
        if (cfgChanged) saveConfig(cfg);

        if (lastAppliedBgUrl && bgUrl && lastAppliedBgUrl === bgUrl) {
          lastAppliedBgUrl = null;
          setTavernBackgroundDom('');
        }
        cachedTavernBgs = null;
        await fetchTavernBuiltinBackgrounds(true);
      }

      function loadConfig() {
        try {
          const raw = storage.getItem(CONFIG_KEY);
          const obj = raw ? JSON.parse(raw) : {};
          return {
            enabled: obj.enabled !== false,
            defaultBg: obj.defaultBg && typeof obj.defaultBg === 'object' ? obj.defaultBg : { type: 'none', url: '', name: '' },
            bindings: obj.bindings && typeof obj.bindings === 'object' ? obj.bindings : {},
          };
        } catch (_) {
          return { enabled: true, defaultBg: { type: 'none', url: '', name: '' }, bindings: {} };
        }
      }

      function saveConfig(cfg) {
        try { storage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch (_) {}
      }

      function getCurrentThemeName() {
        const el = targetDoc.getElementById('themes') || targetDoc.getElementById('theme');
        if (el && el.value) return el.value.replace(/\.(css|less)$/i, '').trim();
        const linkEl = targetDoc.querySelector('link[href*="/themes/"]');
        if (linkEl) {
          const href = linkEl.getAttribute('href') || '';
          const match = href.match(/\/themes\/([^./?#]+)/);
          if (match && match[1]) return decodeURIComponent(match[1]).trim();
        }
        const st = typeof ctx === 'function' ? ctx() : null;
        if (st && st.powerUserSettings && st.powerUserSettings.theme) return String(st.powerUserSettings.theme).replace(/\.(css|less)$/i, '').trim();
        const stSettings = targetWin.settings || (typeof settings !== 'undefined' ? settings : null);
        if (stSettings && stSettings.visual_theme) return String(stSettings.visual_theme).replace(/\.(css|less)$/i, '').trim();
        return 'Default_Theme';
      }

      function getAllInstalledThemes() {
        const list = [];
        const seen = new Set();
        targetDoc.querySelectorAll('#themes option, #theme option').forEach((opt) => {
          const val = (opt.value || '').replace(/\.(css|less)$/i, '').trim();
          if (val && !seen.has(val)) { seen.add(val); list.push(val); }
        });
        const cur = getCurrentThemeName();
        if (cur && !seen.has(cur)) list.unshift(cur);
        return list;
      }

      // 6. 应用背景图到酒馆主界面
      let lastAppliedBgUrl = null;
      let lastAppliedTheme = null;
      let lastAppliedSource = null;
      let lastWrittenCssText = '';

      function setTavernBackgroundDom(finalUrl) {
        let overrideStyle = targetDoc.getElementById(ACTIVE_BG_STYLE_ID);

        if (!finalUrl) {
          if (overrideStyle) overrideStyle.remove();
          lastWrittenCssText = '';
          return;
        }

        const safeCssUrl = `url("${finalUrl.replace(/"/g, '\\"')}")`;
        const nextCssText = `
          #bg1, #bg_custom {
            background-image: ${safeCssUrl} !important;
            background-size: cover !important;
            background-position: center center !important;
            background-repeat: no-repeat !important;
            transition: none !important;
            animation: none !important;
          }
        `;

        if (nextCssText === lastWrittenCssText && overrideStyle) return;

        if (!overrideStyle) {
          overrideStyle = targetDoc.createElement('style');
          overrideStyle.id = ACTIVE_BG_STYLE_ID;
          overrideStyle.setAttribute('data-usb-ignore', '1');
          (targetDoc.head || targetDoc.documentElement).appendChild(overrideStyle);
        }
        overrideStyle.textContent = nextCssText;
        lastWrittenCssText = nextCssText;
      }

      async function resolveBgUrlForEntry(dbKey, entry) {
        if (!entry || entry.type === 'none') return '';
        if (entry.type === 'url' || entry.type === 'tavern') return (entry.url || '').trim();
        if (entry.type === 'local') {
          const blob = await BgImageDB.get(dbKey);
          if (blob) return await BgImageDB.getObjectUrl(dbKey, blob);
        }
        return '';
      }

      async function applyBoundBackground(force = false) {
        const cfg = loadConfig();
        const themeName = getCurrentThemeName();

        const themeEntry = cfg.bindings[themeName];
        let targetUrl = '';
        let source = 'none';

        if (themeEntry && themeEntry.type !== 'none') {
          targetUrl = await resolveBgUrlForEntry(themeName, themeEntry);
          if (targetUrl) source = 'theme';
        }

        if (!targetUrl && cfg.defaultBg && cfg.defaultBg.type !== 'none') {
          targetUrl = await resolveBgUrlForEntry(DEFAULT_KEY, cfg.defaultBg);
          if (targetUrl) source = 'default';
        }

        if (!force && targetUrl === lastAppliedBgUrl && themeName === lastAppliedTheme && source === lastAppliedSource) {
          return { source, url: targetUrl, themeName };
        }

        lastAppliedBgUrl = targetUrl;
        lastAppliedTheme = themeName;
        lastAppliedSource = source;
        setTavernBackgroundDom(targetUrl);
        return { source, url: targetUrl, themeName };
      }

      async function copyToClipboard(text) {
        const val = String(text || '').trim();
        if (!val) return false;
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && targetWin.navigator.clipboard.writeText) {
            await targetWin.navigator.clipboard.writeText(val);
            return true;
          }
        } catch (_) {}
        try {
          const ta = targetDoc.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;opacity:0;pointer-events:none;font-size:16px;';
          targetDoc.body.appendChild(ta);
          ta.focus({ preventScroll: true });
          ta.select();
          ta.setSelectionRange(0, val.length);
          const ok = targetDoc.execCommand('copy');
          ta.remove();
          return ok;
        } catch (_) { return false; }
      }

      async function readFromClipboard() {
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && targetWin.navigator.clipboard.readText) {
            const t = await targetWin.navigator.clipboard.readText();
            return typeof t === 'string' ? t.trim() : null;
          }
        } catch (_) {}
        return null;
      }

      const pane = h('div', 'dlb-pane usb-bgb-wrap');
      const contentBox = h('div', '');
      contentBox.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
      const filePicker = targetDoc.createElement('input');
      filePicker.type = 'file';
      filePicker.accept = 'image/*';
      filePicker.style.display = 'none';
      pane.append(contentBox, filePicker);

      let alive = true;
      let pendingTarget = null;
      let openAccordionKey = null;
      let gallerySearchKeyword = '';
      let galleryPage = 1;
      let themeListPage = 1;
      const GALLERY_PAGE_SIZE = 6;
      const THEME_PAGE_SIZE = 8;

      function formatEntryLabel(entry, fallbackWhenNone) {
        if (!entry || entry.type === 'none') return fallbackWhenNone;
        if (entry.type === 'local') return `旧本地缓存: ${escapeHtml(entry.name || '已缓存')}`;
        if (entry.type === 'tavern') return `酒馆内置图: ${escapeHtml(entry.name || entry.url)}`;
        return escapeHtml(entry.url);
      }

      function buildBgbPagerHTML(prefix, curPage, totalPages) {
        if (totalPages <= 1) return '';
        return `
          <div class="usb-bgb-pager" data-pager-prefix="${escapeHtml(prefix)}" data-total-pages="${totalPages}">
            <button type="button" class="usb-bgb-item-op" data-action="${prefix}-first" ${curPage <= 1 ? 'disabled' : ''}>首页</button>
            <button type="button" class="usb-bgb-item-op" data-action="${prefix}-prev" ${curPage <= 1 ? 'disabled' : ''}>上一页</button>
            <span class="usb-bgb-page-jump">
              <input type="number" class="usb-bgb-page-input" data-pager-input="${escapeHtml(prefix)}" min="1" max="${totalPages}" value="${curPage}" title="输入页码 (1-${totalPages})">
              <span class="usb-bgb-desc">/ ${totalPages}页</span>
              <button type="button" class="usb-bgb-item-op" data-action="${prefix}-jump">跳转</button>
            </span>
            <button type="button" class="usb-bgb-item-op" data-action="${prefix}-next" ${curPage >= totalPages ? 'disabled' : ''}>下一页</button>
            <button type="button" class="usb-bgb-item-op" data-action="${prefix}-last" data-total="${totalPages}" ${curPage >= totalPages ? 'disabled' : ''}>尾页</button>
          </div>
        `;
      }

      function buildGalleryCardHTML(bg, mode, targetThemeName) {
        const delBtnHtml = bg.bgFile
          ? `<button type="button" class="usb-bgb-gal-del" data-action="delete-tavern-bg" data-bgfile="${escapeHtml(bg.bgFile)}" data-url="${escapeHtml(bg.url)}" data-name="${escapeHtml(bg.name)}" title="永久删除酒馆里的这张背景图">删除</button>`
          : '';
        return `
          <div class="usb-bgb-gal-card">
            <div class="usb-bgb-gal-img-box">
              <img src="${escapeHtml(bg.thumbUrl)}" height="112">
            </div>
            <div class="usb-bgb-gal-foot">
              <span class="usb-bgb-gal-name" title="${escapeHtml(bg.name)}">${escapeHtml(bg.name)}</span>
              <div class="usb-bgb-gal-ops">
                <button type="button" class="usb-bgb-gal-use" data-action="apply-tavern-bg" data-mode="${escapeHtml(mode)}" data-theme="${escapeHtml(targetThemeName || '')}" data-url="${escapeHtml(bg.url)}" data-name="${escapeHtml(bg.name)}">使用此图</button>
                ${delBtnHtml}
              </div>
            </div>
          </div>
        `;
      }

      function buildAccordionDrawerHTML(accKey, mode, targetThemeName, tavernBgs) {
        if (openAccordionKey !== accKey) {
          return `<div class="usb-bgb-accordion" data-acc-key="${escapeHtml(accKey)}"></div>`;
        }

        const kw = gallerySearchKeyword.trim().toLowerCase();
        const filtered = kw ? tavernBgs.filter((b) => b.name.toLowerCase().includes(kw)) : tavernBgs;
        const totalPages = Math.max(1, Math.ceil(filtered.length / GALLERY_PAGE_SIZE));
        if (galleryPage > totalPages) galleryPage = totalPages;
        if (galleryPage < 1) galleryPage = 1;
        const startIdx = (galleryPage - 1) * GALLERY_PAGE_SIZE;
        const pageItems = filtered.slice(startIdx, startIdx + GALLERY_PAGE_SIZE);

        let cardsHtml = '';
        if (pageItems.length === 0) {
          cardsHtml = `<div class="usb-bgb-desc" style="text-align:center;padding:16px 6px;">${
            tavernBgs.length === 0
              ? '未读取到酒馆内置背景，请点「刷新」重试'
              : '没有匹配该关键词的背景图'
          }</div>`;
        } else {
          pageItems.forEach((bg) => {
            cardsHtml += buildGalleryCardHTML(bg, mode, targetThemeName);
          });
        }

        const pagerHtml = buildBgbPagerHTML('gal', galleryPage, totalPages);

        return `
          <div class="usb-bgb-accordion is-open" data-acc-key="${escapeHtml(accKey)}">
            <div class="usb-bgb-acc-bar">
              <input type="text" class="usb-bgb-input usb-bgb-acc-search" placeholder="筛选酒馆图库 (${tavernBgs.length}张)..." value="${escapeHtml(gallerySearchKeyword)}">
              <button type="button" class="usb-bgb-mini-btn" data-action="refresh-tavern-bgs">刷新</button>
              <button type="button" class="usb-bgb-mini-btn" data-action="close-accordion">收起</button>
            </div>
            ${pagerHtml}
            <div class="usb-bgb-acc-list">${cardsHtml}</div>
            ${pagerHtml}
          </div>
        `;
      }

      let isRenderingPane = false;
      let pendingForceApply = false;
      async function renderPane(forceApply = false) {
        if (!alive) return;
        if (isRenderingPane) { pendingForceApply = pendingForceApply || forceApply; return; }
        isRenderingPane = true;
        try {
        const cfg = loadConfig();
        const currentTheme = getCurrentThemeName();
        lastRenderedBgTheme = currentTheme;
        const installedThemes = getAllInstalledThemes();
        const applied = await applyBoundBackground(forceApply);

        const tavernBgs = openAccordionKey ? await fetchTavernBuiltinBackgrounds(false) : [];
        const defUrl = await resolveBgUrlForEntry(DEFAULT_KEY, cfg.defaultBg);
        const defIsSet = Boolean(defUrl);
        const defLabel = formatEntryLabel(cfg.defaultBg, '未设置（设置后，所有未绑定的美化都显示此图）');

        const curBinding = cfg.bindings[currentTheme] || { type: 'none', url: '', name: '' };
        const curBoundUrl = await resolveBgUrlForEntry(currentTheme, curBinding);
        const curIsBound = Boolean(curBoundUrl);
        const curLabel = formatEntryLabel(
          curBinding,
          defIsSet ? '未单独绑定 → 自动显示默认背景' : '未绑定（也未设置默认背景）'
        );

        const statusHtml =
          applied.source === 'theme'
            ? `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（已启用专属绑定背景）`
            : applied.source === 'default'
            ? `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（未单独绑定，正在显示默认背景）`
            : `当前美化：<strong>${escapeHtml(currentTheme)}</strong>（暂无默认背景与绑定背景）`;

        const totalThemePages = Math.max(1, Math.ceil(installedThemes.length / THEME_PAGE_SIZE));
        if (themeListPage > totalThemePages) themeListPage = totalThemePages;
        if (themeListPage < 1) themeListPage = 1;
        const pageThemes = installedThemes.slice((themeListPage - 1) * THEME_PAGE_SIZE, themeListPage * THEME_PAGE_SIZE);

        let allThemesHtml = '';
        for (const tName of pageThemes) {
          const b = cfg.bindings[tName];
          const isCur = tName === currentTheme;
          const hasCustom = Boolean(b && b.type !== 'none');
          const badgeText = hasCustom ? (b.type === 'local' ? '旧本地' : b.type === 'tavern' ? '酒馆图库' : '专属外链') : '默认背景';
          const badgeCls = hasCustom ? 'is-bound' : '';
          const rowAccKey = `list:${tName}`;
          const rowAccOpen = openAccordionKey === rowAccKey;

          allThemesHtml += `
            <div class="usb-bgb-theme-row-wrap ${isCur ? 'is-current' : ''}">
              <div class="usb-bgb-theme-item">
                <div class="usb-bgb-theme-meta">
                  <div class="usb-bgb-theme-name">${isCur ? '当前 · ' : ''}${escapeHtml(tName)}</div>
                  <div class="usb-bgb-theme-desc">${formatEntryLabel(b, '未绑定，自动回退默认背景')}</div>
                </div>
                <span class="usb-bgb-badge ${badgeCls}">${badgeText}</span>
                <button type="button" class="usb-bgb-item-op ${rowAccOpen ? 'is-active' : ''}" data-action="toggle-accordion" data-acc="${escapeHtml(rowAccKey)}">${rowAccOpen ? '收起' : '图库'}</button>
                <button type="button" class="usb-bgb-item-op" data-action="pick-local-for" data-theme="${escapeHtml(tName)}">上传</button>
                ${hasCustom ? `<button type="button" class="usb-bgb-item-op is-danger" data-action="unbind-for" data-theme="${escapeHtml(tName)}">解绑</button>` : ''}
              </div>
              ${buildAccordionDrawerHTML(rowAccKey, 'theme', tName, tavernBgs)}
            </div>
          `;
        }

        const themePagerHtml = buildBgbPagerHTML('theme', themeListPage, totalThemePages);

        const defAccOpen = openAccordionKey === 'default';
        const curAccOpen = openAccordionKey === 'current';

        contentBox.innerHTML = `
          <div class="usb-bgb-status">${statusHtml}</div>

          <div class="usb-bgb-card is-default">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">默认背景（兜底背景）</div>
              <span class="usb-bgb-badge ${defIsSet ? 'is-fallback' : ''}">${defIsSet ? '已设置默认' : '未设置'}</span>
            </div>
            <div class="usb-bgb-desc">在美化没有绑定专属背景图时，一律自动使用此默认背景。</div>
            <div class="usb-bgb-preview-row">
              <div class="usb-bgb-thumb">
                ${defUrl ? `<img src="${escapeHtml(defUrl)}" width="82" height="52">` : `<span class="usb-bgb-thumb-empty">无默认图</span>`}
              </div>
              <div class="usb-bgb-info">
                <div style="font-weight:600;">默认背景来源：</div>
                <div class="usb-bgb-url-text" title="${defLabel}">${defLabel}</div>
              </div>
            </div>
            <div class="usb-bgb-input-row">
              <input type="text" class="usb-bgb-input" id="usb-bgb-def-input" placeholder="粘贴默认背景图链接 https://..." value="${cfg.defaultBg.type === 'url' ? escapeHtml(cfg.defaultBg.url) : ''}">
              <button type="button" class="usb-bgb-mini-btn" data-action="paste-input" data-input="usb-bgb-def-input">粘贴</button>
              <button type="button" class="usb-bgb-mini-btn is-apply" data-action="save-default-url">设为默认</button>
            </div>
            <div class="usb-bgb-btn-row">
              <button type="button" class="dlb-btn ${defAccOpen ? '' : 'is-primary'}" data-action="toggle-accordion" data-acc="default">${defAccOpen ? '收起酒馆图库 ▲' : '选酒馆已有背景 ▼'}</button>
              <button type="button" class="dlb-btn" data-action="pick-default-local">上传到酒馆</button>
              ${defUrl ? `<button type="button" class="dlb-btn" data-action="copy-url" data-copy="${escapeHtml(cfg.defaultBg.url || defUrl)}">复制</button>` : ''}
              ${defIsSet ? `<button type="button" class="dlb-btn" data-action="clear-default">清除</button>` : ''}
            </div>
            ${buildAccordionDrawerHTML('default', 'default', '', tavernBgs)}
          </div>

          <div class="usb-bgb-card">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">当前美化：${escapeHtml(currentTheme)}</div>
              <span class="usb-bgb-badge ${curIsBound ? 'is-bound' : 'is-fallback'}">${curIsBound ? '已绑定专属' : '使用默认背景'}</span>
            </div>
            <div class="usb-bgb-preview-row">
              <div class="usb-bgb-thumb">
                ${
                  curBoundUrl
                    ? `<img src="${escapeHtml(curBoundUrl)}" width="82" height="52">`
                    : defUrl
                    ? `<img src="${escapeHtml(defUrl)}" width="82" height="52">`
                    : `<span class="usb-bgb-thumb-empty">无背景</span>`
                }
              </div>
              <div class="usb-bgb-info">
                <div style="font-weight:600;">${curIsBound ? '已绑定背景：' : '当前显示：'}</div>
                <div class="usb-bgb-url-text" title="${curLabel}">${curLabel}</div>
              </div>
            </div>
            <div class="usb-bgb-input-row">
              <input type="text" class="usb-bgb-input" id="usb-bgb-cur-input" placeholder="粘贴专属背景链接 https://..." value="${curBinding.type === 'url' ? escapeHtml(curBinding.url) : ''}">
              <button type="button" class="usb-bgb-mini-btn" data-action="paste-input" data-input="usb-bgb-cur-input">粘贴</button>
              <button type="button" class="usb-bgb-mini-btn is-apply" data-action="save-theme-url">绑定</button>
            </div>
            <div class="usb-bgb-btn-row">
              <button type="button" class="dlb-btn ${curAccOpen ? '' : 'is-primary'}" data-action="toggle-accordion" data-acc="current">${curAccOpen ? '收起酒馆图库 ▲' : '选酒馆已有背景 ▼'}</button>
              <button type="button" class="dlb-btn" data-action="pick-theme-local">上传到酒馆</button>
              ${curIsBound ? `<button type="button" class="dlb-btn" data-action="copy-url" data-copy="${escapeHtml(curBinding.url || curBoundUrl)}">复制</button>` : ''}
              ${curIsBound ? `<button type="button" class="dlb-btn" data-action="unbind-current">解绑</button>` : ''}
            </div>
            ${buildAccordionDrawerHTML('current', 'theme', currentTheme, tavernBgs)}
          </div>

          <div class="usb-bgb-card">
            <div class="usb-bgb-card-head">
              <div class="usb-bgb-card-title">全部美化绑定列表 (${installedThemes.length})</div>
              <button type="button" class="usb-bgb-item-op is-danger" data-action="clear-all">清空全部</button>
            </div>
            ${themePagerHtml}
            <div class="usb-bgb-theme-list">
              ${allThemesHtml || '<div class="usb-bgb-desc">未检测到已安装美化</div>'}
            </div>
            ${themePagerHtml}
          </div>
        `;
        } finally {
          isRenderingPane = false;
          if (pendingForceApply && alive) { const pf = pendingForceApply; pendingForceApply = false; targetWin.setTimeout(() => renderPane(pf), 60); }
        }
      }

      pane.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const cfg = loadConfig();
        const currentTheme = getCurrentThemeName();

        if (action === 'theme-first') {
          if (themeListPage !== 1) { themeListPage = 1; await renderPane(false); }
          return;
        }
        if (action === 'theme-prev') {
          if (themeListPage > 1) { themeListPage--; await renderPane(false); }
          return;
        }
        if (action === 'theme-next') {
          themeListPage++;
          await renderPane(false);
          return;
        }
        if (action === 'theme-last') {
          const tTotal = parseInt(btn.getAttribute('data-total') || '1', 10) || 1;
          if (themeListPage !== tTotal) { themeListPage = tTotal; await renderPane(false); }
          return;
        }
        if (action === 'theme-jump') {
          const pagerEl = btn.closest('.usb-bgb-pager');
          const inp = pagerEl ? pagerEl.querySelector('.usb-bgb-page-input') : null;
          const total = parseInt((pagerEl && pagerEl.getAttribute('data-total-pages')) || '1', 10) || 1;
          const nextP = Math.max(1, Math.min(total, parseInt((inp && inp.value) || '1', 10) || 1));
          themeListPage = nextP;
          await renderPane(false);
          return;
        }
        if (action === 'gal-first') {
          if (galleryPage !== 1) { galleryPage = 1; await renderPane(false); }
          return;
        }
        if (action === 'gal-prev') {
          if (galleryPage > 1) { galleryPage--; await renderPane(false); }
          return;
        }
        if (action === 'gal-next') {
          galleryPage++;
          await renderPane(false);
          return;
        }
        if (action === 'gal-last') {
          const gTotal = parseInt(btn.getAttribute('data-total') || '1', 10) || 1;
          if (galleryPage !== gTotal) { galleryPage = gTotal; await renderPane(false); }
          return;
        }
        if (action === 'gal-jump') {
          const pagerEl = btn.closest('.usb-bgb-pager');
          const inp = pagerEl ? pagerEl.querySelector('.usb-bgb-page-input') : null;
          const total = parseInt((pagerEl && pagerEl.getAttribute('data-total-pages')) || '1', 10) || 1;
          const nextP = Math.max(1, Math.min(total, parseInt((inp && inp.value) || '1', 10) || 1));
          galleryPage = nextP;
          await renderPane(false);
          return;
        }
        if (action === 'delete-tavern-bg') {
          const bgFile = btn.getAttribute('data-bgfile') || '';
          const bgUrl = btn.getAttribute('data-url') || '';
          const bgName = btn.getAttribute('data-name') || bgFile;
          if (!bgFile) { notify('该背景图无法定位酒馆源文件，无法删除'); return; }
          if (!safeConfirm(`确定永久删除酒馆中存储的背景图「${bgName}」吗？\n（删除后会从酒馆磁盘永久移除，且清除绑定了此图的配置）`)) return;
          btn.disabled = true;
          btn.textContent = '删除中...';
          try {
            await deleteBackgroundFromTavern(bgFile, bgUrl);
            notify(`已从酒馆永久删除背景图：「${bgName}」`);
            await renderPane(true);
          } catch (err) {
            notify((err && err.message) || '删除背景图失败');
            await renderPane(false);
          }
          return;
        }

        if (action === 'toggle-accordion') {
          const accKey = btn.getAttribute('data-acc') || '';
          if (openAccordionKey === accKey) openAccordionKey = null;
          else { openAccordionKey = accKey; gallerySearchKeyword = ''; galleryPage = 1; }
          await renderPane(false);
          return;
        }

        if (action === 'close-accordion') {
          openAccordionKey = null;
          await renderPane(false);
          return;
        }

        if (action === 'refresh-tavern-bgs') {
          cachedTavernBgs = null;
          galleryPage = 1;
          const list = await fetchTavernBuiltinBackgrounds(true);
          await renderPane(false);
          notify(`已刷新酒馆图库，共 ${list.length} 张`);
          return;
        }

        if (action === 'apply-tavern-bg') {
          const mode = btn.getAttribute('data-mode') || '';
          const tName = btn.getAttribute('data-theme') || currentTheme;
          const url = btn.getAttribute('data-url') || '';
          const name = btn.getAttribute('data-name') || '';

          if (mode === 'default') {
            await BgImageDB.del(DEFAULT_KEY);
            cfg.defaultBg = { type: 'tavern', url, name };
            saveConfig(cfg);
            notify(`已将「${name}」设为默认背景`);
          } else if (mode === 'theme' && tName) {
            await BgImageDB.del(tName);
            cfg.bindings[tName] = { type: 'tavern', url, name };
            saveConfig(cfg);
            notify(`已为「${tName}」绑定「${name}」`);
          }
          openAccordionKey = null;
          await renderPane(true);
          return;
        }

        if (action === 'paste-input') {
          const inputId = btn.getAttribute('data-input');
          const inp = pane.querySelector(`#${inputId}`);
          if (!inp) return;
          const txt = await readFromClipboard();
          if (txt) { inp.value = txt; notify('已粘贴链接'); }
          else { inp.focus(); inp.select(); notify('浏览器限制自动读取剪贴板，请直接长按粘贴'); }
          return;
        }

        if (action === 'copy-url') {
          const u = btn.getAttribute('data-copy') || '';
          if (await copyToClipboard(u)) notify('已复制链接');
          else notify('复制失败');
          return;
        }

        if (action === 'save-default-url') {
          const val = (pane.querySelector('#usb-bgb-def-input').value || '').trim();
          if (!val) { notify('请先输入或粘贴图片链接'); return; }
          await BgImageDB.del(DEFAULT_KEY);
          cfg.defaultBg = { type: 'url', url: val, name: '' };
          saveConfig(cfg);
          notify('默认背景已设置');
          await renderPane(true);
          return;
        }

        if (action === 'pick-default-local') {
          pendingTarget = { mode: 'default' };
          filePicker.click();
          return;
        }

        if (action === 'clear-default') {
          await BgImageDB.del(DEFAULT_KEY);
          cfg.defaultBg = { type: 'none', url: '', name: '' };
          saveConfig(cfg);
          notify('已清除默认背景');
          await renderPane(true);
          return;
        }

        if (action === 'save-theme-url') {
          const val = (pane.querySelector('#usb-bgb-cur-input').value || '').trim();
          if (!val) { notify('请先输入或粘贴图片链接'); return; }
          await BgImageDB.del(currentTheme);
          cfg.bindings[currentTheme] = { type: 'url', url: val, name: '' };
          saveConfig(cfg);
          notify(`已为「${currentTheme}」绑定背景图`);
          await renderPane(true);
          return;
        }

        if (action === 'pick-theme-local') {
          pendingTarget = { mode: 'theme', themeName: currentTheme };
          filePicker.click();
          return;
        }

        if (action === 'unbind-current') {
          await BgImageDB.del(currentTheme);
          delete cfg.bindings[currentTheme];
          saveConfig(cfg);
          notify(`已解绑「${currentTheme}」，已切回默认背景`);
          await renderPane(true);
          return;
        }

        if (action === 'pick-local-for') {
          const tName = btn.getAttribute('data-theme');
          pendingTarget = { mode: 'theme', themeName: tName };
          filePicker.click();
          return;
        }

        if (action === 'unbind-for') {
          const tName = btn.getAttribute('data-theme');
          await BgImageDB.del(tName);
          delete cfg.bindings[tName];
          saveConfig(cfg);
          notify(`已解绑「${tName}」`);
          await renderPane(true);
          return;
        }

        if (action === 'clear-all') {
          if (!safeConfirm('确定清空所有美化的背景绑定与默认背景设置吗？')) return;
          await BgImageDB.clearAll();
          saveConfig({ enabled: true, defaultBg: { type: 'none', url: '', name: '' }, bindings: {} });
          setTavernBackgroundDom('');
          lastAppliedBgUrl = null;
          openAccordionKey = null;
          notify('已清空全部背景绑定');
          await renderPane(true);
        }
      });

      pane.addEventListener('input', async (e) => {
        const searchEl = e.target.closest('.usb-bgb-acc-search');
        if (!searchEl) return;
        gallerySearchKeyword = searchEl.value || '';
        galleryPage = 1;
        const listEl = pane.querySelector('.usb-bgb-acc-list');
        if (!listEl) return;

        const tavernBgs = await fetchTavernBuiltinBackgrounds(false);
        const kw = gallerySearchKeyword.trim().toLowerCase();
        const filtered = kw ? tavernBgs.filter((b) => b.name.toLowerCase().includes(kw)) : tavernBgs;
        const pageItems = filtered.slice(0, GALLERY_PAGE_SIZE);

        let mode = 'default';
        let targetThemeName = '';
        if (openAccordionKey === 'current') {
          mode = 'theme';
          targetThemeName = getCurrentThemeName();
        } else if (openAccordionKey && openAccordionKey.startsWith('list:')) {
          mode = 'theme';
          targetThemeName = openAccordionKey.slice(5);
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / GALLERY_PAGE_SIZE));
        const accEl = pane.querySelector('.usb-bgb-accordion.is-open');
        if (accEl) {
          accEl.querySelectorAll('.usb-bgb-pager').forEach((p) => p.remove());
          const newPagerHtml = buildBgbPagerHTML('gal', 1, totalPages);
          if (newPagerHtml) {
            listEl.insertAdjacentHTML('beforebegin', newPagerHtml);
            listEl.insertAdjacentHTML('afterend', newPagerHtml);
          }
        }

        if (pageItems.length === 0) {
          listEl.innerHTML = `<div class="usb-bgb-desc" style="text-align:center;padding:16px 6px;">没有匹配该关键词的背景图</div>`;
          return;
        }

        listEl.innerHTML = pageItems.map((bg) => buildGalleryCardHTML(bg, mode, targetThemeName)).join('');
      });

      pane.addEventListener('keydown', async (e) => {
        if (e.key !== 'Enter') return;
        const pageInp = e.target.closest('.usb-bgb-page-input');
        if (!pageInp) return;
        e.preventDefault();
        e.stopPropagation();
        const prefix = pageInp.getAttribute('data-pager-input') || '';
        const pagerEl = pageInp.closest('.usb-bgb-pager');
        const total = parseInt((pagerEl && pagerEl.getAttribute('data-total-pages')) || '1', 10) || 1;
        const nextP = Math.max(1, Math.min(total, parseInt(pageInp.value || '1', 10) || 1));
        if (prefix === 'gal') {
          galleryPage = nextP;
          await renderPane(false);
        } else if (prefix === 'theme') {
          themeListPage = nextP;
          await renderPane(false);
        }
      });

      // 7. 选图后通过酒馆原生流程上传，免刷新同步到原生背景面板 + 脚本图库第 1 页
      filePicker.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !pendingTarget) return;

        const targetInfo = { ...pendingTarget };
        filePicker.value = '';
        pendingTarget = null;

        notify('正在上传背景图到酒馆...');
        const cfg = loadConfig();

        try {
          const uploaded = await uploadBackgroundToTavern(file);
          if (targetInfo.mode === 'default') {
            await BgImageDB.del(DEFAULT_KEY);
            cfg.defaultBg = { type: 'tavern', url: uploaded.url, name: uploaded.name };
            saveConfig(cfg);
            notify(`已上传到酒馆并设为默认背景：「${uploaded.name}」`);
          } else if (targetInfo.mode === 'theme' && targetInfo.themeName) {
            const tName = targetInfo.themeName;
            await BgImageDB.del(tName);
            cfg.bindings[tName] = { type: 'tavern', url: uploaded.url, name: uploaded.name };
            saveConfig(cfg);
            notify(`已上传到酒馆并为「${tName}」绑定：「${uploaded.name}」`);
          }
          galleryPage = 1;
          await fetchTavernBuiltinBackgrounds(true);
        } catch (err) {
          notify(`上传到酒馆失败：${err && err.message ? err.message : '未知错误'}`);
        }

        await renderPane(true);
      });

      // 8. 兼容 jQuery/Studio 切换主题的轻量监听
      let lastWatchedTheme = getCurrentThemeName();
      let themeDebounceTimer = null;

      const scheduleThemeSync = (delayMs = 200) => {
        if (!alive) return;
        clearTimeout(themeDebounceTimer);
        themeDebounceTimer = targetWin.setTimeout(() => {
          if (!alive) return;
          lastWatchedTheme = getCurrentThemeName();
          if (pane.offsetParent) renderPane(true); else applyBoundBackground(true);
        }, delayMs);
      };

      const onThemeChange = () => scheduleThemeSync(280);
      const themeSelects = targetDoc.querySelectorAll('#themes, #theme');
      themeSelects.forEach((sel) => sel.addEventListener('change', onThemeChange));
      if (targetWin.$) {
        try { targetWin.$('#themes, #theme').on('change.usbBgb', onThemeChange); } catch (_) {}
      }

      const themeWatchTimer = targetWin.setInterval(() => {
        if (!alive || targetDoc.hidden) return;
        const nowTheme = getCurrentThemeName();
        if (nowTheme !== lastWatchedTheme) {
          lastWatchedTheme = nowTheme;
          scheduleThemeSync(180);
        }
      }, 1500);

      const cleanupInstance = () => {
        alive = false;
        clearInterval(themeWatchTimer);
        clearTimeout(themeDebounceTimer);
        themeSelects.forEach((sel) => sel.removeEventListener('change', onThemeChange));
        if (targetWin.$) {
          try { targetWin.$('#themes, #theme').off('change.usbBgb', onThemeChange); } catch (_) {}
        }
      };
      targetWin.__USB_BGB_CLEANUP__ = cleanupInstance;

      let lastRenderedBgTheme = null;
      applyBoundBackground(true);

      return {
        pane,
        async onActivate() {
          const curT = getCurrentThemeName();
          if (curT !== lastRenderedBgTheme || !contentBox.childElementCount) {
            lastRenderedBgTheme = curT;
            await renderPane(false);
          }
        },
        async onRefresh() {
          cachedTavernBgs = null;
          await renderPane(true);
          notify('已刷新美化背景与酒馆图库');
        },
        destroy() {
          cleanupInstance();
        },
      };
    },
  });
    })();

    // --- 模块 3：CSS 图源替换 (usb-media-swapper v2.3) ---
    (function () {
      const DB_NAME = 'USB_MediaSwapper_Store_v1';
  const STORE_OVERRIDES = 'media_swap_overrides';
  const STORE_PRESETS = 'media_swap_presets';
  const INJECT_STYLE_ID = 'usb-media-swapper-style-v1';
  const ORIGIN_MAP_KEY = 'USB_MediaSwapper_OriginMap_v1';
  const WEBP_DEFAULT_KEY = 'USB_MediaSwapper_WebpDefault_v1';
  const MAX_HISTORY_STEPS = 30;

  let isNukingDB = false;
  const blobCache = new Map();
  const thumbCache = new WeakMap();
  const thumbUrlsToRevoke = new Set();
  const overridesCache = new Map();
  const historyByScope = new Map();

  let lastInjectedCss = '';
  let cachedCssSource = null;
  let cachedParsedUrls = [];

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function escapeHtml(unsafe) {
    if (typeof unsafe !== 'string') return unsafe;
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function bytesToMB(bytes) {
    return ((Number(bytes) || 0) / 1024 / 1024).toFixed(2);
  }

  function isBlobOrFile(val) {
    if (!val || typeof val !== 'object') return false;
    if (typeof Blob !== 'undefined' && val instanceof Blob) return true;
    const tag = Object.prototype.toString.call(val);
    if (tag === '[object Blob]' || tag === '[object File]') return true;
    return typeof val.size === 'number' && typeof val.slice === 'function';
  }

  function unwrapOverrideEntry(entry) {
    if (!entry) return { raw: null, compressed: false, origSize: 0 };
    if (isBlobOrFile(entry)) {
      return { raw: entry, compressed: false, origSize: entry.size || 0 };
    }
    if (typeof entry === 'string') {
      return { raw: entry, compressed: false, origSize: 0 };
    }
    if (typeof entry === 'object' && (entry.__msEntry || entry.blob || entry.data)) {
      const raw = entry.blob || entry.data || null;
      return {
        raw,
        compressed: Boolean(entry.compressed),
        origSize: Number(entry.origSize || (isBlobOrFile(raw) ? raw.size : 0)) || 0,
      };
    }
    return { raw: null, compressed: false, origSize: 0 };
  }

  function getSizeMB(entry) {
    const { raw } = unwrapOverrideEntry(entry);
    if (!raw) return '0.00';
    if (isBlobOrFile(raw)) return bytesToMB(raw.size);
    if (typeof raw === 'string') return ((raw.length * 0.75) / 1024 / 1024).toFixed(2);
    return '0.00';
  }

  host.registerModule({
    id: 'usb-media-swapper',
    tabId: 'mod_usb_media_swapper',
    label: '图源替换',
    zhLabel: 'CSS图源替换',
    version: '2.3',

    mount(api) {
      const { h, toast, registerStyle, ctx, win, doc } = api;
      const targetWin = win || (window.parent && window.parent.document ? window.parent : window);
      const targetDoc = doc || targetWin.document || document;

      if (typeof targetWin.__USB_MS_CLEANUP__ === 'function') {
        try { targetWin.__USB_MS_CLEANUP__(); } catch (_) {}
      }

      const storage = targetWin.localStorage || localStorage;
      const idb = targetWin.indexedDB || indexedDB;
      const urlApi = targetWin.URL && typeof targetWin.URL.createObjectURL === 'function' ? targetWin.URL : URL;
      const IO = targetWin.IntersectionObserver || (typeof IntersectionObserver !== 'undefined' ? IntersectionObserver : null);
      const MO = targetWin.MutationObserver || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);

      const safeConfirm = (msg) => {
        try {
          return typeof targetWin.confirm === 'function' ? targetWin.confirm(msg) : confirm(msg);
        } catch (_) {
          return confirm(msg);
        }
      };

      const safePrompt = (msg, defVal) => {
        try {
          return typeof targetWin.prompt === 'function' ? targetWin.prompt(msg, defVal) : prompt(msg, defVal);
        } catch (_) {
          return prompt(msg, defVal);
        }
      };

      const notify = (type, msg) => {
        if (typeof toast === 'function') {
          toast(msg);
          return;
        }
        try {
          const t = targetWin.toastr || (typeof toastr !== 'undefined' ? toastr : null);
          if (t && typeof t[type] === 'function') t[type](msg);
        } catch (_) {}
      };

      function isWebpDefaultEnabled() {
        try {
          return storage.getItem(WEBP_DEFAULT_KEY) !== 'false';
        } catch (_) {
          return true;
        }
      }

      function setWebpDefaultEnabled(val) {
        try {
          storage.setItem(WEBP_DEFAULT_KEY, val ? 'true' : 'false');
        } catch (_) {}
      }

      function getScopeHistory(scopeName) {
        if (!historyByScope.has(scopeName)) {
          historyByScope.set(scopeName, { undo: [], redo: [] });
        }
        return historyByScope.get(scopeName);
      }

      function loadAllOriginMaps() {
        try {
          const raw = storage.getItem(ORIGIN_MAP_KEY);
          const parsed = raw ? JSON.parse(raw) : {};
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
          return {};
        }
      }

      function saveAllOriginMaps(allMaps) {
        try {
          storage.setItem(ORIGIN_MAP_KEY, JSON.stringify(allMaps || {}));
        } catch (_) {}
      }

      function getScopeOriginMap(scopeName) {
        const all = loadAllOriginMaps();
        const m = all[scopeName];
        return m && typeof m === 'object' ? { ...m } : {};
      }

      function setScopeOriginMap(scopeName, mapObj) {
        const all = loadAllOriginMaps();
        if (!mapObj || Object.keys(mapObj).length === 0) {
          delete all[scopeName];
        } else {
          all[scopeName] = { ...mapObj };
        }
        saveAllOriginMaps(all);
      }

      function getFullBlobUrl(blob) {
        if (blobCache.has(blob)) return blobCache.get(blob);
        const u = urlApi.createObjectURL(blob);
        blobCache.set(blob, u);
        return u;
      }

      function compressToWebpBlob(file, maxDim = 2048, quality = 0.86) {
        return new Promise((resolve) => {
          let settled = false;
          let tempUrl = '';
          let safetyTimer = null;

          const finish = (res) => {
            if (settled) return;
            settled = true;
            if (safetyTimer) clearTimeout(safetyTimer);
            if (tempUrl) {
              try { urlApi.revokeObjectURL(tempUrl); } catch (_) {}
            }
            resolve(res);
          };

          try {
            if (!isBlobOrFile(file)) return finish({ blob: file, compressed: false });
            if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) {
              return finish({ blob: file, compressed: false, isGif: true });
            }

            safetyTimer = targetWin.setTimeout(() => {
              finish({ blob: file, compressed: false });
            }, 8000);

            tempUrl = urlApi.createObjectURL(file);
            const ImgCtor = targetWin.Image || Image;
            const img = new ImgCtor();
            img.decoding = 'async';

            img.onerror = () => finish({ blob: file, compressed: false });
            img.onload = () => {
              try {
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;
                if (!w || !h) return finish({ blob: file, compressed: false });
                if (w > maxDim || h > maxDim) {
                  if (w > h) {
                    h = Math.max(1, Math.round((h * maxDim) / w));
                    w = maxDim;
                  } else {
                    w = Math.max(1, Math.round((w * maxDim) / h));
                    h = maxDim;
                  }
                }
                const canvas = targetDoc.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx2d = canvas.getContext('2d');
                if (!ctx2d) {
                  canvas.width = 0;
                  canvas.height = 0;
                  return finish({ blob: file, compressed: false });
                }
                ctx2d.clearRect(0, 0, w, h);
                ctx2d.imageSmoothingEnabled = true;
                ctx2d.imageSmoothingQuality = 'high';
                ctx2d.drawImage(img, 0, 0, w, h);

                if (typeof canvas.toBlob === 'function') {
                  canvas.toBlob((wb) => {
                    canvas.width = 0;
                    canvas.height = 0;
                    if (!wb || wb.type !== 'image/webp') return finish({ blob: file, compressed: false });
                    if (file.size > 0 && wb.size >= file.size) return finish({ blob: file, compressed: false, keptSmaller: true });
                    finish({ blob: wb, compressed: true });
                  }, 'image/webp', quality);
                } else {
                  canvas.width = 0;
                  canvas.height = 0;
                  finish({ blob: file, compressed: false });
                }
              } catch (_) {
                finish({ blob: file, compressed: false });
              }
            };
            img.src = tempUrl;
          } catch (_) {
            finish({ blob: file, compressed: false });
          }
        });
      }

      function getOrCreateBlobThumbUrl(blob) {
        if (!isBlobOrFile(blob)) return Promise.resolve(String(blob || ''));
        if (thumbCache.has(blob)) return Promise.resolve(thumbCache.get(blob));
        if (blob.type === 'image/gif' || (typeof blob.size === 'number' && blob.size < 120 * 1024)) {
          const direct = getFullBlobUrl(blob);
          thumbCache.set(blob, direct);
          return Promise.resolve(direct);
        }
        return new Promise((resolve) => {
          const fullUrl = getFullBlobUrl(blob);
          let settled = false;
          const finish = (url) => {
            if (settled) return;
            settled = true;
            resolve(url);
          };
          const timer = targetWin.setTimeout(() => {
            thumbCache.set(blob, fullUrl);
            finish(fullUrl);
          }, 6000);

          const ImgCtor = targetWin.Image || Image;
          const img = new ImgCtor();
          img.decoding = 'async';
          img.onload = () => {
            clearTimeout(timer);
            try {
              const maxSide = 180;
              let w = img.naturalWidth || img.width || maxSide;
              let h = img.naturalHeight || img.height || maxSide;
              if (w <= maxSide && h <= maxSide) {
                thumbCache.set(blob, fullUrl);
                return finish(fullUrl);
              }
              const scale = Math.min(maxSide / w, maxSide / h);
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
              const canvas = targetDoc.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx2d = canvas.getContext('2d');
              if (!ctx2d) {
                thumbCache.set(blob, fullUrl);
                return finish(fullUrl);
              }
              ctx2d.drawImage(img, 0, 0, w, h);
              if (typeof canvas.toBlob === 'function') {
                canvas.toBlob((tb) => {
                  canvas.width = 0;
                  canvas.height = 0;
                  if (!tb) {
                    thumbCache.set(blob, fullUrl);
                    return finish(fullUrl);
                  }
                  const tUrl = urlApi.createObjectURL(tb);
                  thumbCache.set(blob, tUrl);
                  thumbUrlsToRevoke.add(tUrl);
                  finish(tUrl);
                }, 'image/webp', 0.72);
              } else {
                const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
                canvas.width = 0;
                canvas.height = 0;
                thumbCache.set(blob, dataUrl);
                finish(dataUrl);
              }
            } catch (_) {
              thumbCache.set(blob, fullUrl);
              finish(fullUrl);
            }
          };
          img.onerror = () => {
            clearTimeout(timer);
            thumbCache.set(blob, fullUrl);
            finish(fullUrl);
          };
          img.src = fullUrl;
        });
      }

      async function copyToClipboard(text) {
        const val = String(text || '').trim();
        if (!val) return false;
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && typeof targetWin.navigator.clipboard.writeText === 'function') {
            await targetWin.navigator.clipboard.writeText(val);
            return true;
          }
        } catch (_) {}
        try {
          const ta = targetDoc.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', 'readonly');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;outline:0;opacity:0;pointer-events:none;font-size:16px;';
          targetDoc.body.appendChild(ta);
          try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
          ta.select();
          ta.setSelectionRange(0, val.length);
          const ok = targetDoc.execCommand('copy');
          ta.remove();
          if (ok) return true;
        } catch (_) {}
        return false;
      }

      async function readFromClipboard() {
        try {
          if (targetWin.navigator && targetWin.navigator.clipboard && typeof targetWin.navigator.clipboard.readText === 'function') {
            const txt = await targetWin.navigator.clipboard.readText();
            return typeof txt === 'string' ? txt.trim() : null;
          }
        } catch (_) {}
        return null;
      }

      const MediaSwapStore = {
        _db: null,
        _init() {
          return new Promise((resolve, reject) => {
            if (isNukingDB) return reject('Nuking');
            if (this._db) return resolve(this._db);
            const req = idb.open(DB_NAME, 1);
            req.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains(STORE_OVERRIDES)) db.createObjectStore(STORE_OVERRIDES);
              if (!db.objectStoreNames.contains(STORE_PRESETS)) db.createObjectStore(STORE_PRESETS);
            };
            req.onsuccess = (e) => { this._db = e.target.result; resolve(this._db); };
            req.onerror = () => reject('DB Init Fail');
          });
        },
        async loadForScope(scopeName) {
          if (isNukingDB) return {};
          if (overridesCache.has(scopeName)) return { ...overridesCache.get(scopeName) };
          try {
            const db = await this._init();
            const res = await new Promise((resolve) => {
              const tx = db.transaction(STORE_OVERRIDES, 'readonly');
              const req = tx.objectStore(STORE_OVERRIDES).get(scopeName);
              req.onsuccess = () => resolve(req.result || {});
              req.onerror = () => resolve({});
            });
            overridesCache.set(scopeName, { ...res });
            return res;
          } catch (_) { return {}; }
        },
        async saveForScope(scopeName, data) {
          if (isNukingDB) return;
          const copy = { ...(data || {}) };
          overridesCache.set(scopeName, copy);
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_OVERRIDES, 'readwrite');
            tx.objectStore(STORE_OVERRIDES).put(copy, scopeName);
            tx.oncomplete = () => resolve();
          });
        },
        async loadPresets(scopeName) {
          if (isNukingDB) return [];
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction(STORE_PRESETS, 'readonly');
              const req = tx.objectStore(STORE_PRESETS).get(scopeName);
              req.onsuccess = () => resolve(req.result || []);
              req.onerror = () => resolve([]);
            });
          } catch (_) { return []; }
        },
        async savePresets(scopeName, presetsArray) {
          if (isNukingDB) return;
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction(STORE_PRESETS, 'readwrite');
            tx.objectStore(STORE_PRESETS).put(presetsArray, scopeName);
            tx.oncomplete = () => resolve();
          });
        },
        async clearAllDatabase() {
          isNukingDB = true;
          overridesCache.clear();
          if (this._db) { this._db.close(); this._db = null; }
          return new Promise((resolve, reject) => {
            const req = idb.deleteDatabase(DB_NAME);
            req.onsuccess = () => resolve();
            req.onerror = () => reject();
            req.onblocked = () => resolve();
          });
        },
        async getAllScopeStats() {
          if (isNukingDB) return [];
          try {
            const db = await this._init();
            return new Promise((resolve) => {
              const tx = db.transaction([STORE_OVERRIDES, STORE_PRESETS], 'readonly');
              const oStore = tx.objectStore(STORE_OVERRIDES);
              const pStore = tx.objectStore(STORE_PRESETS);
              const oKeys = oStore.getAllKeys();
              const oVals = oStore.getAll();
              const pKeys = pStore.getAllKeys();
              tx.oncomplete = () => {
                const statsMap = new Map();
                const keys1 = oKeys.result || [];
                const vals1 = oVals.result || [];
                for (let i = 0; i < keys1.length; i++) {
                  let size = 0;
                  const data = vals1[i];
                  if (data) Object.keys(data).forEach((k) => { size += parseFloat(getSizeMB(data[k])); });
                  statsMap.set(keys1[i], size);
                }
                const keys2 = pKeys.result || [];
                for (let i = 0; i < keys2.length; i++) {
                  if (!statsMap.has(keys2[i])) statsMap.set(keys2[i], 0);
                }
                const result = [];
                statsMap.forEach((size, scopeKey) => result.push({ scopeKey, sizeMB: size.toFixed(2) }));
                resolve(result);
              };
            });
          } catch (_) { return []; }
        },
        async deleteScopeData(scopeName) {
          if (isNukingDB) return;
          overridesCache.delete(scopeName);
          const db = await this._init();
          return new Promise((resolve) => {
            const tx = db.transaction([STORE_OVERRIDES, STORE_PRESETS], 'readwrite');
            tx.objectStore(STORE_OVERRIDES).delete(scopeName);
            tx.objectStore(STORE_PRESETS).delete(scopeName);
            tx.oncomplete = () => resolve();
          });
        },
      };

      function getCurrentScopeName() {
        const el = targetDoc.getElementById('themes') || targetDoc.getElementById('theme');
        if (el && el.value) return el.value.replace(/\.(css|less)$/i, '');
        const linkEl = targetDoc.querySelector('link[href*="/themes/"]');
        if (linkEl) {
          const href = linkEl.getAttribute('href') || '';
          const match = href.match(/\/themes\/([^./?#]+)/);
          if (match && match[1]) return decodeURIComponent(match[1]);
        }
        const st = typeof ctx === 'function' ? ctx() : null;
        if (st && st.powerUserSettings && st.powerUserSettings.theme) {
          return String(st.powerUserSettings.theme).replace(/\.(css|less)$/i, '');
        }
        const stSettings = (targetWin && targetWin.settings) || (typeof settings !== 'undefined' ? settings : null);
        if (stSettings && stSettings.visual_theme) {
          return String(stSettings.visual_theme).replace(/\.(css|less)$/i, '');
        }
        return 'Default_Scope';
      }

      function getPrimaryWritableCssEl() {
        return (
          targetDoc.getElementById('CustomCSS') ||
          targetDoc.getElementById('custom_css') ||
          targetDoc.querySelector('#CustomCSS-textAreaBlock textarea') ||
          targetDoc.querySelector('textarea[data-for="CustomCSS"]') ||
          null
        );
      }

      // 核心修复：同时收集 #CustomCSS、power_user.custom_css 与页面里其他带有 url(...) 的 CSS/美化样式，确保全部二十几项都扫出
      function readCssText() {
        const parts = [];
        const seen = new Set();
        const addPart = (txt) => {
          if (typeof txt === 'string' && txt.trim()) {
            if (!seen.has(txt)) { seen.add(txt); parts.push(txt); }
          }
        };
        const taEl = getPrimaryWritableCssEl();
        if (taEl && typeof taEl.value === 'string' && taEl.value.trim()) addPart(taEl.value);
        try {
          const pu = (targetWin && targetWin.power_user) || (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu.custom_css === 'string' && pu.custom_css.trim()) addPart(pu.custom_css);
        } catch (_) {}
        const customStyleEl = targetDoc.getElementById('custom-style');
        if (customStyleEl && customStyleEl.textContent) addPart(customStyleEl.textContent);
        // 仅当 #customCSS / power_user.custom_css / #custom-style 全部为空时，才兜底扫描其它 style 标签，
        // 避免误扫 CodeMirror (.cm-highlightTab) 或其它第三方扩展 (data-pt-word) 注入的系统 SVG
        if (parts.length === 0) {
          targetDoc.querySelectorAll('style').forEach((stEl) => {
            if (!stEl) return;
            const sid = (stEl.id || '').toLowerCase();
            const scls = (typeof stEl.className === 'string' ? stEl.className : '').toLowerCase();
            if (
              sid === INJECT_STYLE_ID ||
              sid === 'quick-css-styles' ||
              sid === 'st-theme-bg-binder-active-css' ||
              sid.startsWith('usb-fused-style-') ||
              stEl.getAttribute('data-usb-ignore') === '1' ||
              sid.includes('font') || scls.includes('font') ||
              sid.includes('codemirror') || sid.includes('tavern-helper') || sid.includes('slash-runner')
            ) return;
            const t = stEl.textContent || '';
            if (!t || t.length > 350000) return;
            if (t.includes('.cm-highlightTab') || t.includes('data-pt-word') || t.includes('.CodeMirror')) return;
            if (t.indexOf('@font-face') !== -1 && t.indexOf('data:image') === -1 && t.indexOf('--my-') === -1) return;
            if (t.indexOf('url(') !== -1 && (t.indexOf('--my-') !== -1 || t.indexOf('seven720') !== -1 || t.indexOf('data:image') !== -1)) {
              addPart(t);
            }
          });
        }
        return parts.join('\n\n');
      }

      function stripFontFaceBlocks(cssText) {
        if (!cssText || (cssText.indexOf('@font-face') === -1 && cssText.indexOf('@import') === -1)) return cssText;
        return cssText
          .replace(/@font-face\s*\{[\s\S]*?\}/gi, '')
          .replace(/@import\s+[^;]+;/gi, '');
      }

      let applyTimer = null;
      function scheduleApplyOverrides() {
        if (isNukingDB) return;
        clearTimeout(applyTimer);
        applyTimer = targetWin.setTimeout(applyInjectedOverrides, 280);
      }

      function writeCssText(newCss) {
        const taEl = getPrimaryWritableCssEl();
        cachedCssSource = null;
        let wrote = false;
        if (taEl) {
          taEl.value = newCss;
          if (targetWin.$) {
            try { targetWin.$(taEl).val(newCss).trigger('input').trigger('change'); } catch (_) {}
          } else {
            taEl.dispatchEvent(new Event('input', { bubbles: true }));
            taEl.dispatchEvent(new Event('change', { bubbles: true }));
          }
          wrote = true;
        }
        try {
          const pu = (targetWin && targetWin.power_user) || (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu === 'object') {
            pu.custom_css = newCss;
            wrote = true;
          }
        } catch (_) {}
        try {
          const customStyleEl = targetDoc.getElementById('custom-style');
          if (customStyleEl) customStyleEl.textContent = newCss;
        } catch (_) {}
        try {
          if (typeof targetWin.__USB_SYNC_EDITOR_FROM_NATIVE__ === 'function') {
            targetWin.__USB_SYNC_EDITOR_FROM_NATIVE__(true);
          }
        } catch (_) {}
        try {
          if (typeof targetWin.saveSettingsDebounced === 'function') targetWin.saveSettingsDebounced();
        } catch (_) {}
        return wrote;
      }

      // 强鲁棒 url(...) 提取：逐个扫描 url( ... )，无论单双引号、无引号、SVG、Base64 还是换行，遇到闭合 ) 或分号/花括号都准确提取
      function extractRawUrlMatches(cleanCssText) {
        const out = [];
        const len = cleanCssText.length;
        const lower = cleanCssText.toLowerCase();
        let pos = 0;

        while (pos < len) {
          const uIdx = lower.indexOf('url(', pos);
          if (uIdx === -1) break;

          const prevCh = uIdx > 0 ? cleanCssText[uIdx - 1] : '';
          if (/[a-zA-Z0-9_-]/.test(prevCh)) {
            pos = uIdx + 4;
            continue;
          }

          let i = uIdx + 4;
          while (i < len && /\s/.test(cleanCssText[i])) i++;

          let extracted = '';
          let nextPos = i;

          if (cleanCssText[i] === '"' || cleanCssText[i] === "'") {
            const quote = cleanCssText[i];
            const start = i + 1;
            let end = start;
            while (end < len) {
              if (cleanCssText[end] === '\\') { end += 2; continue; }
              if (cleanCssText[end] === quote) break;
              end++;
            }
            extracted = cleanCssText.slice(start, end);
            nextPos = end < len ? end + 1 : end;
          } else {
            const start = i;
            let depth = 1;
            let cur = i;
            let foundCloseParen = -1;
            while (cur < len) {
              const ch = cleanCssText[cur];
              if (ch === '\\') { cur += 2; continue; }
              if (ch === '(') depth++;
              else if (ch === ')') {
                depth--;
                if (depth === 0) { foundCloseParen = cur; break; }
              } else if (depth > 0 && (ch === ';' || ch === '}')) {
                break;
              }
              cur++;
            }
            if (foundCloseParen !== -1) {
              extracted = cleanCssText.slice(start, foundCloseParen);
              nextPos = foundCloseParen + 1;
            } else {
              let fallbackEnd = start;
              while (fallbackEnd < len && cleanCssText[fallbackEnd] !== ';' && cleanCssText[fallbackEnd] !== '}') {
                fallbackEnd++;
              }
              extracted = cleanCssText.slice(start, fallbackEnd).replace(/\)+$/, '');
              nextPos = fallbackEnd;
            }
          }

          extracted = extracted.trim();
          if (extracted) out.push({ url: extracted, index: uIdx });
          pos = Math.max(nextPos, uIdx + 4);
        }
        return out;
      }

      function extractCSSUrls() {
        const cssText = readCssText();
        if (!cssText) return [];
        if (cssText === cachedCssSource) return cachedParsedUrls.slice();

        const cleanCssText = stripFontFaceBlocks(cssText).replace(/\/\*[\s\S]*?\*\//g, '');
        const resultsMap = new Map();

        const rawMatches = extractRawUrlMatches(cleanCssText);
        const fontExtensions = /\.(woff|woff2|ttf|otf|eot|css)(\?|$)/i;
        const fontKeywords = ['font', 'googleapis', 'gstatic'];

        for (let idx = 0; idx < rawMatches.length; idx++) {
          const item = rawMatches[idx];
          const urlMatch = item.url;
          if (!urlMatch || urlMatch === 'none') continue;
          if (/^['"]+$/.test(urlMatch)) continue;
          if (fontExtensions.test(urlMatch)) continue;
          if (fontKeywords.some((kw) => urlMatch.toLowerCase().includes(kw))) continue;

          const textBefore = cleanCssText.substring(0, item.index);
          if (textBefore.trim().endsWith('@import')) continue;

          const lineStart = Math.max(textBefore.lastIndexOf('\n'), textBefore.lastIndexOf(';'), textBefore.lastIndexOf('{'));
          const declPrefix = textBefore.slice(lineStart + 1).trim();
          const varMatch = declPrefix.match(/^(--[^\s:;{}()]+)\s*:/);
          const cssVar = varMatch ? varMatch[1] : '';

          const lastOpenBrace = textBefore.lastIndexOf('{');
          let selector = '未知区域';
          let commentHint = '';

          if (lastOpenBrace !== -1) {
            const selectorSearchArea = textBefore.substring(0, lastOpenBrace);
            const prevCloseBrace = selectorSearchArea.lastIndexOf('}');
            const prevOpenBrace = selectorSearchArea.lastIndexOf('{');
            const boundary = Math.max(prevCloseBrace, prevOpenBrace);
            const selectorText = selectorSearchArea.substring(boundary + 1).replace(/\s+/g, ' ').trim();
            if (selectorText) selector = selectorText;

            const approxPos = urlMatch.length > 500 ? -1 : cssText.indexOf(urlMatch);
            if (approxPos > 0) {
              const rawBefore = cssText.slice(0, approxPos);
              const rawOpenBrace = rawBefore.lastIndexOf('{');
              if (rawOpenBrace !== -1) {
                const rawSelectorBlock = rawBefore.slice(0, rawOpenBrace);
                const rawBoundary = Math.max(rawSelectorBlock.lastIndexOf('}'), rawSelectorBlock.lastIndexOf('{'));
                const rawHeader = rawSelectorBlock.slice(rawBoundary + 1);
                const commentMatch = rawHeader.match(/\/\*\s*([\s\S]*?)\s*\*\//);
                if (commentMatch && commentMatch[1]) {
                  const hint = commentMatch[1].replace(/^[=\-\s*]+|[=\-\s*]+$/g, '').replace(/\s+/g, ' ').trim();
                  if (hint && hint.length <= 24 && !hint.includes('====')) commentHint = hint;
                }
              }
            }
          }

          if (!resultsMap.has(urlMatch)) {
            resultsMap.set(urlMatch, { currentUrl: urlMatch, selectors: [], cssVars: [], hints: [] });
          }
          const entry = resultsMap.get(urlMatch);
          if (cssVar && !entry.cssVars.includes(cssVar)) entry.cssVars.push(cssVar);
          if (selector && !entry.selectors.includes(selector)) entry.selectors.push(selector);
          if (commentHint && !entry.hints.includes(commentHint)) entry.hints.push(commentHint);
        }

        cachedCssSource = cssText;
        cachedParsedUrls = Array.from(resultsMap.values());
        return cachedParsedUrls.slice();
      }

      function replaceExactCssUrl(cssText, targetUrl, newUrl) {
        const escapedUrl = escapeRegExp(targetUrl);
        const safeQuote = newUrl.includes("'") ? '"' : "'";
        const regex = new RegExp(`url\\(\\s*['"]?${escapedUrl}['"]?\\s*\\)`, 'g');
        return cssText.replace(regex, `url(${safeQuote}${newUrl}${safeQuote})`);
      }

      async function captureSnapshot(scopeName, label) {
        const cssText = readCssText();
        const originMap = getScopeOriginMap(scopeName);
        const overrides = await MediaSwapStore.loadForScope(scopeName);
        return { cssText, originMap, overrides: { ...overrides }, label: label || '操作' };
      }

      async function pushUndoState(scopeName, label) {
        const hist = getScopeHistory(scopeName);
        const snap = await captureSnapshot(scopeName, label);
        hist.undo.push(snap);
        if (hist.undo.length > MAX_HISTORY_STEPS) hist.undo.shift();
        hist.redo = [];
      }

      async function restoreSnapshot(scopeName, snap) {
        if (!snap) return;
        if (readCssText() !== snap.cssText) writeCssText(snap.cssText);
        setScopeOriginMap(scopeName, snap.originMap || {});
        await MediaSwapStore.saveForScope(scopeName, { ...(snap.overrides || {}) });
        await applyInjectedOverrides();
      }

      function ensureOverrideStyleAtHeadEnd(styleEl) {
        if (!styleEl || !targetDoc.head) return;
        if (targetDoc.head.lastElementChild !== styleEl) targetDoc.head.appendChild(styleEl);
      }

      async function applyInjectedOverrides() {
        if (isNukingDB) return;
        const currentScope = getCurrentScopeName();
        const overrides = await MediaSwapStore.loadForScope(currentScope);
        const overrideKeys = Object.keys(overrides);

        if (overrideKeys.length === 0) {
          const existing = targetDoc.getElementById(INJECT_STYLE_ID);
          if (existing) existing.remove();
          lastInjectedCss = '';
          return;
        }

        const originalCss = readCssText();
        if (!originalCss) return;

        let clonedCss = stripFontFaceBlocks(originalCss);
        let rootVars = ':root {\n';
        let varIndex = 0;
        let hasChanges = false;

        overrideKeys.forEach((oldUrl) => {
          if (originalCss.includes(oldUrl)) {
            const { raw } = unwrapOverrideEntry(overrides[oldUrl]);
            if (!raw) return;
            hasChanges = true;
            const varName = `--ms-swap-img-${varIndex++}`;
            const injectUrl = isBlobOrFile(raw) ? getFullBlobUrl(raw) : raw;
            rootVars += `    ${varName}: url('${injectUrl}') !important;\n`;
            const escapedUrl = escapeRegExp(oldUrl);
            const regex = new RegExp(`url\\(\\s*['"]?${escapedUrl}['"]?\\s*\\)`, 'g');
            clonedCss = clonedCss.replace(regex, `var(${varName})`);
          }
        });
        rootVars += '}\n\n';

        if (!hasChanges || isNukingDB) {
          const existing = targetDoc.getElementById(INJECT_STYLE_ID);
          if (existing) existing.remove();
          lastInjectedCss = '';
          return;
        }

        const finalCss = `/* USB Media Swapper Injection */\n${rootVars}${clonedCss}`;
        let styleEl = targetDoc.getElementById(INJECT_STYLE_ID);
        if (finalCss === lastInjectedCss && styleEl) {
          ensureOverrideStyleAtHeadEnd(styleEl);
          return;
        }

        if (!styleEl) {
          styleEl = targetDoc.createElement('style');
          styleEl.id = INJECT_STYLE_ID;
        }
        styleEl.textContent = finalCss;
        (targetDoc.head || targetDoc.documentElement).appendChild(styleEl);
        lastInjectedCss = finalCss;
      }

      registerStyle(
        'usb-media-swapper',
        `
        .usb-ms-wrap { padding: 10px; display: flex; flex-direction: column; gap: 9px; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        .usb-ms-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(127, 127, 127, 0.08); }
        .usb-ms-scope { font-size: 12px; font-weight: 600; opacity: 0.88; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
        .usb-ms-head-btns { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .usb-ms-toolbar { display: flex; gap: 5px; flex-wrap: nowrap; }
        .usb-ms-toolbar .dlb-btn { flex: 1; min-width: 0; padding: 6px 4px; font-size: 11.5px; justify-content: center; white-space: nowrap; }
        .usb-ms-toolbar .dlb-btn.is-active { background: var(--SmartThemeQuoteColor, #3b82f6); color: #ffffff; border-color: transparent; }
        .usb-ms-toolbar .dlb-btn.is-disabled { opacity: 0.4; pointer-events: none; }
        .usb-ms-webp-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: 9px; background: rgba(127, 127, 127, 0.06); border: 1px solid rgba(127, 127, 127, 0.14); font-size: 11.5px; }
        .usb-ms-webp-bar.is-hidden { display: none; }
        .usb-ms-webp-info { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
        .usb-ms-webp-title { font-weight: 600; white-space: nowrap; }
        .usb-ms-webp-hint { font-size: 11px; opacity: 0.65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch { width: 34px !important; height: 18px !important; min-width: 34px !important; max-width: 34px !important; appearance: none !important; -webkit-appearance: none !important; background: #9ca3af !important; border-radius: 999px !important; position: relative !important; cursor: pointer !important; flex-shrink: 0 !important; border: none !important; outline: none !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; transition: background-color 0.15s ease; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch::before { content: none !important; display: none !important; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch::after { content: "" !important; position: absolute !important; top: 2px !important; left: 2px !important; width: 14px !important; height: 14px !important; border-radius: 50% !important; background: #ffffff !important; transition: transform 0.15s ease; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch:checked { background: var(--SmartThemeQuoteColor, #3b82f6) !important; }
        .usb-ms-wrap input[type="checkbox"].usb-ms-switch:checked::after { transform: translateX(16px) !important; }
        .usb-ms-list { display: flex; flex-direction: column; gap: 10px; }
        .usb-ms-item { display: flex; flex-wrap: wrap; padding: 10px; border-radius: 12px; border: 1px solid rgba(127, 127, 127, 0.2); background: rgba(127, 127, 127, 0.04); gap: 9px; align-items: flex-start; }
        .usb-ms-item.is-overridden { border-color: var(--SmartThemeQuoteColor, #3b82f6); background: rgba(127, 127, 127, 0.07); }
        .usb-ms-item.is-just-updated { border-color: #3b82f6; }
        .usb-ms-preview { width: 64px; height: 64px; flex-shrink: 0; border-radius: 8px; background: rgba(0, 0, 0, 0.08); overflow: hidden; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(127, 127, 127, 0.18); }
        .usb-ms-preview img { width: 64px; height: 64px; object-fit: cover; display: block; }
        .usb-ms-fallback { font-size: 18px; opacity: 0.4; display: none; }
        .usb-ms-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
        .usb-ms-head-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }
        .usb-ms-selector { font-weight: 700; font-size: 12.5px; color: var(--SmartThemeQuoteColor, #2563eb); word-wrap: break-word; line-height: 1.3; flex: 1; min-width: 0; }
        .usb-ms-hint-pill { display: inline-block; padding: 1px 5px; margin-right: 4px; border-radius: 4px; background: rgba(59, 130, 246, 0.15); color: var(--SmartThemeQuoteColor, #2563eb); font-size: 11px; font-weight: 700; }
        .usb-ms-svg-pill { display: inline-block; padding: 1px 5px; margin-right: 4px; border-radius: 4px; background: rgba(16, 185, 129, 0.18); color: #059669; font-size: 10.5px; font-weight: 700; }
        .usb-ms-card-webp { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; padding: 2px 7px; border-radius: 5px; font-size: 11px; font-weight: 600; border: 1px solid rgba(127, 127, 127, 0.28); background: transparent; color: inherit; cursor: pointer; user-select: none; white-space: nowrap; }
        .usb-ms-card-webp.is-on { background: var(--SmartThemeQuoteColor, #3b82f6); color: #ffffff; border-color: transparent; }
        .usb-ms-meta-row { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
        .usb-ms-badge { display: inline-flex; align-items: center; gap: 3px; padding: 1px 6px; background: var(--SmartThemeQuoteColor, #3b82f6); color: #ffffff; border-radius: 5px; font-size: 10.5px; white-space: nowrap; flex-shrink: 0; }
        .usb-ms-badge.is-css { background: #2563eb; }
        .usb-ms-badge.is-webp { background: #0f766e; }
        .usb-ms-sub { font-size: 11px; opacity: 0.68; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: monospace; flex: 1; min-width: 0; }
        .usb-ms-local-actions { display: flex; gap: 6px; width: 100%; margin-top: 1px; }
        .usb-ms-local-actions .dlb-btn { flex: 1; padding: 5px 6px; font-size: 11.5px; justify-content: center; }
        .usb-ms-link-box { flex-basis: 100%; width: 100%; display: flex; flex-direction: column; gap: 6px; }
        .usb-ms-orig-link-row { display: flex; align-items: center; gap: 5px; padding: 5px 7px; border-radius: 7px; background: rgba(127, 127, 127, 0.08); border: 1px solid rgba(127, 127, 127, 0.16); box-sizing: border-box; }
        .usb-ms-link-tag { font-size: 10.5px; font-weight: 600; padding: 1px 5px; border-radius: 4px; background: rgba(127, 127, 127, 0.22); flex-shrink: 0; white-space: nowrap; }
        .usb-ms-link-tag.is-new { background: rgba(37, 99, 235, 0.2); color: var(--SmartThemeQuoteColor, #2563eb); }
        .usb-ms-orig-link-text { flex: 1; min-width: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; opacity: 0.85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: all; }
        .usb-ms-mini-btn { flex-shrink: 0; padding: 3px 7px; border-radius: 5px; border: 1px solid rgba(127, 127, 127, 0.28); background: rgba(255, 255, 255, 0.12); color: inherit; cursor: pointer; font-size: 11px; font-weight: 500; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
        .usb-ms-mini-btn:hover { border-color: var(--SmartThemeQuoteColor, #3b82f6); color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-ms-mini-btn.is-restore:hover { border-color: #dc2626; color: #dc2626; }
        .usb-ms-url-replace-row { display: flex; align-items: center; gap: 5px; width: 100%; }
        .usb-ms-wrap input[type="text"].usb-ms-url-input { flex: 1; min-width: 0; height: 30px !important; padding: 0 8px !important; border-radius: 7px !important; box-sizing: border-box !important; border: 1px solid rgba(127, 127, 127, 0.28) !important; background: rgba(255, 255, 255, 0.14) !important; color: inherit !important; font-size: 11.5px !important; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important; outline: none !important; box-shadow: none !important; }
        .usb-ms-wrap input[type="text"].usb-ms-url-input:focus { border-color: var(--SmartThemeQuoteColor, #3b82f6) !important; }
        .usb-ms-url-btn { height: 30px; padding: 0 9px; border-radius: 7px; border: 1px solid rgba(127, 127, 127, 0.28); background: rgba(255, 255, 255, 0.12); color: inherit; cursor: pointer; font-size: 11.5px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 3px; flex-shrink: 0; white-space: nowrap; box-sizing: border-box; }
        .usb-ms-url-btn:hover { border-color: var(--SmartThemeQuoteColor, #3b82f6); color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-ms-url-btn.is-apply { background: var(--SmartThemeQuoteColor, #3b82f6); border-color: transparent; color: #ffffff; }
        .usb-ms-sub-panel { display: none; flex-direction: column; gap: 9px; }
        .usb-ms-sub-panel.is-active { display: flex; }
        .usb-ms-card { padding: 11px; border-radius: 10px; border: 1px solid rgba(127, 127, 127, 0.2); background: rgba(127, 127, 127, 0.04); display: flex; flex-direction: column; gap: 8px; font-size: 12px; }
        .usb-ms-card-title { font-weight: 700; color: var(--SmartThemeQuoteColor, #3b82f6); }
        .usb-ms-stats { display: flex; justify-content: space-between; font-family: monospace; font-size: 11.5px; padding: 6px 8px; border-radius: 6px; background: rgba(127, 127, 127, 0.08); }
        .usb-ms-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 8px; border: 1px solid rgba(127, 127, 127, 0.18); }
        .usb-ms-pager { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 5px; padding: 5px 2px; font-size: 11.5px; }
        .usb-ms-pager .dlb-btn { padding: 3px 8px; font-size: 11px; }
        .usb-ms-pager .dlb-btn.is-disabled { opacity: 0.4; pointer-events: none; }
        .usb-ms-page-jump { display: inline-flex; align-items: center; gap: 4px; margin: 0 2px; }
        .usb-ms-page-input {
          width: 48px !important; height: 24px !important; padding: 0 4px !important; text-align: center !important;
          border-radius: 6px !important; border: 1px solid rgba(128,128,128,0.35) !important;
          background: rgba(128,128,128,0.08) !important; color: inherit !important; font-size: 11.5px !important;
          outline: none !important; box-sizing: border-box !important;
        }
        .usb-ms-page-input:focus { border-color: #4f8cff !important; }
        .usb-ms-empty { text-align: center; padding: 36px 10px; opacity: 0.58; font-size: 12.5px; }
        `
      );

      const webpDefault = isWebpDefaultEnabled();
      let currentScope = getCurrentScopeName();

      const slotWebpMap = new Map();
      const isSlotWebpChecked = (url) => {
        if (slotWebpMap.has(url)) return Boolean(slotWebpMap.get(url));
        return isWebpDefaultEnabled();
      };

      const pane = h('div', 'dlb-pane usb-ms-wrap');
      pane.innerHTML = `
        <div class="usb-ms-head">
          <div class="usb-ms-scope">当前方案: <strong>${escapeHtml(currentScope)}</strong> (<span id="usb-ms-count">0</span>项)</div>
        </div>
        <div class="usb-ms-toolbar">
          <button type="button" class="dlb-btn is-disabled" id="usb-ms-btn-undo"><span>撤回</span></button>
          <button type="button" class="dlb-btn is-disabled" id="usb-ms-btn-redo"><span>重做</span></button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-presets">预设</button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-storage">清理</button>
          <button type="button" class="dlb-btn" id="usb-ms-btn-reset-all">重置</button>
        </div>
        <div class="usb-ms-webp-bar" id="usb-ms-webp-bar">
          <div class="usb-ms-webp-info">
            <span class="usb-ms-webp-title">WebP 压缩</span>
            <span class="usb-ms-webp-hint">本地换图自动压缩（GIF 保留原图）</span>
          </div>
          <button type="button" class="usb-ms-card-webp ${webpDefault ? 'is-on' : ''}" id="usb-ms-webp-toggle">${webpDefault ? '已开启' : '已关闭'}</button>
        </div>
        <div class="usb-ms-sub-panel" id="usb-ms-panel-presets"></div>
        <div class="usb-ms-sub-panel" id="usb-ms-panel-storage"></div>
        <div class="usb-ms-list" id="usb-ms-panel-main"></div>
        <input type="file" id="usb-ms-file-input" accept="image/*" style="display:none;">
      `;

      let alive = true;
      let renderToken = 0;
      let blobSeq = 0;
      const PAGE_SIZE = 5;
      let currentPage = 1;
      const activeBlobLookup = new Map();

      const getScrollHost = () => {
        let el = pane.parentElement;
        while (el && el !== doc.body) {
          const st = (win || window).getComputedStyle(el);
          if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight) return el;
          el = el.parentElement;
        }
        return pane;
      };

      const lockScrollTop = (scrollTop) => {
        const scroller = getScrollHost();
        if (!scroller || typeof scrollTop !== 'number' || scrollTop < 0) return;
        scroller.scrollTop = scrollTop;
      };

      const loadCardPreviewImage = (imgEl) => {
        if (!imgEl || !alive) return;
        const blobKey = imgEl.getAttribute('data-blob-key');
        if (blobKey) {
          imgEl.removeAttribute('data-blob-key');
          const blobObj = activeBlobLookup.get(blobKey);
          if (blobObj) {
            getOrCreateBlobThumbUrl(blobObj).then((thumbUrl) => {
              if (!alive || !imgEl.isConnected) return;
              imgEl.setAttribute('data-default-src', thumbUrl);
              imgEl.src = thumbUrl;
              imgEl.style.display = '';
            });
          }
          return;
        }
        const lazySrc = imgEl.getAttribute('data-lazy-src');
        if (lazySrc) {
          imgEl.removeAttribute('data-lazy-src');
          imgEl.src = lazySrc;
        }
      };

      let lazyObserver = null;
      if (IO) {
        lazyObserver = new IO((entries) => {
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              const imgEl = entries[i].target;
              lazyObserver.unobserve(imgEl);
              loadCardPreviewImage(imgEl);
            }
          }
        }, { rootMargin: '180px 0px', threshold: 0.01 });
      }

      const observeLazyImages = (containerEl) => {
        if (!containerEl) return;
        const imgs = containerEl.querySelectorAll('img[data-lazy-src], img[data-blob-key]');
        for (let i = 0; i < imgs.length; i++) {
          if (lazyObserver) lazyObserver.observe(imgs[i]);
          else loadCardPreviewImage(imgs[i]);
        }
      };

      const updateUndoRedoButtons = () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        const undoBtn = pane.querySelector('#usb-ms-btn-undo');
        const redoBtn = pane.querySelector('#usb-ms-btn-redo');
        if (undoBtn) {
          undoBtn.classList.toggle('is-disabled', hist.undo.length === 0);
          undoBtn.querySelector('span').textContent = hist.undo.length > 0 ? `撤回(${hist.undo.length})` : '撤回';
        }
        if (redoBtn) {
          redoBtn.classList.toggle('is-disabled', hist.redo.length === 0);
          redoBtn.querySelector('span').textContent = hist.redo.length > 0 ? `重做(${hist.redo.length})` : '重做';
        }
      };

      const buildCardHTML = (item, overrides, originMap, flash = false, eagerImg = false) => {
        const currentUrl = item.currentUrl;
        const trackedOrigin = originMap[currentUrl];
        const isCssReplaced = Boolean(trackedOrigin && trackedOrigin !== currentUrl);
        const originalUrl = isCssReplaced ? trackedOrigin : currentUrl;

        const rawEntry = overrides[currentUrl];
        const unwrapped = unwrapOverrideEntry(rawEntry);
        const isLocalOverridden = unwrapped.raw !== null;
        const activeDisplay = isLocalOverridden ? unwrapped.raw : currentUrl;

        const isSvgData = !isBlobOrFile(activeDisplay) && (/^data:image\/svg/i.test(String(activeDisplay)) || /\.svg(?:$|[?#])/i.test(String(activeDisplay)));

        let imgAttrHTML = '';
        let isLikelyImage = false;

        if (isBlobOrFile(activeDisplay)) {
          isLikelyImage = true;
          const bKey = `b_${++blobSeq}`;
          activeBlobLookup.set(bKey, activeDisplay);
          if (thumbCache.has(activeDisplay)) {
            const cachedThumb = escapeHtml(thumbCache.get(activeDisplay));
            imgAttrHTML = eagerImg
              ? `src="${cachedThumb}" data-default-src="${cachedThumb}" data-orig-blob-key="${bKey}"`
              : `data-lazy-src="${cachedThumb}" data-default-src="${cachedThumb}" data-orig-blob-key="${bKey}"`;
          } else {
            imgAttrHTML = `data-blob-key="${bKey}" data-orig-blob-key="${bKey}"`;
          }
        } else {
          const strSrc = String(activeDisplay || '');
          isLikelyImage = strSrc.length > 0;
          if (isLikelyImage) {
            const safeSrc = escapeHtml(strSrc);
            imgAttrHTML = eagerImg ? `src="${safeSrc}" data-default-src="${safeSrc}"` : `data-lazy-src="${safeSrc}" data-default-src="${safeSrc}"`;
          }
        }

        const imgStyle = isLikelyImage ? '' : 'display:none;';
        const iconStyle = isLikelyImage ? 'display:none;' : 'display:block;';

        const badges = [];
        if (isCssReplaced) badges.push(`<span class="usb-ms-badge is-css">新链已写入 CSS</span>`);
        if (isLocalOverridden) {
          badges.push(unwrapped.compressed ? `<span class="usb-ms-badge is-webp">本地 · WebP</span>` : `<span class="usb-ms-badge">本地 · 原图</span>`);
        }
        const badgeHTML = badges.join('');

        let subMeta = item.cssVars.length ? item.cssVars.join(', ') : '';
        if (isLocalOverridden) {
          let szDesc = 'Base64';
          if (isBlobOrFile(activeDisplay)) {
            const curMB = bytesToMB(activeDisplay.size);
            const origMB = unwrapped.origSize > 0 ? bytesToMB(unwrapped.origSize) : curMB;
            szDesc = unwrapped.compressed && origMB !== curMB ? `WebP ${curMB}MB (原 ${origMB}MB)` : `${curMB}MB`;
          }
          subMeta = subMeta ? `${subMeta} · ${szDesc}` : szDesc;
        }

        const uniqueSelectors = [...new Set(item.selectors)].join(', ');
        const displaySelector = item.cssVars.length ? `${item.cssVars[0]} (${uniqueSelectors})` : uniqueSelectors;
        const hintTagHTML = item.hints && item.hints.length > 0 ? `<span class="usb-ms-hint-pill">${escapeHtml(item.hints[0])}</span>` : '';
        const svgTagHTML = isSvgData ? `<span class="usb-ms-svg-pill">SVG</span>` : '';

        const safeCurrentUrl = escapeHtml(currentUrl);
        const safeOriginUrl = escapeHtml(originalUrl);
        const origDisplayText = originalUrl.length > 36 && originalUrl.startsWith('data:image') ? 'Base64/SVG 数据隐藏' : escapeHtml(originalUrl);
        const newDisplayText = currentUrl.length > 36 && currentUrl.startsWith('data:image') ? 'Base64/SVG 数据隐藏' : escapeHtml(currentUrl);
        const wantWebp = isSlotWebpChecked(currentUrl);

        const actionsHTML = isLocalOverridden
          ? `<button type="button" class="dlb-btn usb-ms-btn-reset" data-target="${safeCurrentUrl}">清除本地图</button><button type="button" class="dlb-btn is-primary usb-ms-btn-replace" data-target="${safeCurrentUrl}">换本地图</button><button type="button" class="dlb-btn usb-ms-btn-dev-download" data-target="${safeCurrentUrl}" style="flex:0 0 auto;padding:5px 9px;">下载</button>`
          : `<button type="button" class="dlb-btn is-primary usb-ms-btn-replace" data-target="${safeCurrentUrl}">选择本地图片</button><button type="button" class="dlb-btn usb-ms-btn-dev-download" data-target="${safeOriginUrl}" style="flex:0 0 auto;padding:5px 9px;">下载</button>`;

        const newLinkBarHTML = isCssReplaced
          ? `<div class="usb-ms-orig-link-row"><span class="usb-ms-link-tag is-new">当前 CSS</span><div class="usb-ms-orig-link-text" title="${safeCurrentUrl}">${newDisplayText}</div><button type="button" class="usb-ms-mini-btn usb-ms-btn-copy-link" data-copy="${safeCurrentUrl}">复制新链</button><button type="button" class="usb-ms-mini-btn is-restore usb-ms-btn-restore-origin" data-current="${safeCurrentUrl}" data-origin="${safeOriginUrl}">恢复原链</button></div>`
          : '';

        return `<div class="usb-ms-item ${isLocalOverridden || isCssReplaced ? 'is-overridden' : ''} ${flash ? 'is-just-updated' : ''}" data-current-url="${safeCurrentUrl}" data-origin-url="${safeOriginUrl}"><div class="usb-ms-preview"><img ${imgAttrHTML} width="64" height="64" referrerpolicy="no-referrer" style="${imgStyle}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='block';"><span class="usb-ms-fallback" style="${iconStyle}">🖼</span></div><div class="usb-ms-info"><div class="usb-ms-head-row"><div class="usb-ms-selector">${hintTagHTML}${svgTagHTML}${escapeHtml(displaySelector)}</div><button type="button" class="usb-ms-card-webp usb-ms-card-webp-btn ${wantWebp ? 'is-on' : ''}" data-target="${safeCurrentUrl}">WebP</button></div>${badgeHTML || subMeta ? `<div class="usb-ms-meta-row">${badgeHTML}${subMeta ? `<div class="usb-ms-sub" title="${escapeHtml(subMeta)}">${escapeHtml(subMeta)}</div>` : ''}</div>` : ''}<div class="usb-ms-local-actions">${actionsHTML}</div></div><div class="usb-ms-link-box"><div class="usb-ms-orig-link-row"><span class="usb-ms-link-tag">原链</span><div class="usb-ms-orig-link-text" title="${safeOriginUrl}">${origDisplayText}</div><button type="button" class="usb-ms-mini-btn usb-ms-btn-copy-link" data-copy="${safeOriginUrl}">复制原链</button></div>${newLinkBarHTML}<div class="usb-ms-url-replace-row"><input type="text" class="usb-ms-url-input" placeholder="粘贴新图床链接或 data:image/svg+xml..." value="${isCssReplaced ? safeCurrentUrl : ''}"><button type="button" class="usb-ms-url-btn usb-ms-btn-paste-url">粘贴</button><button type="button" class="usb-ms-url-btn is-apply usb-ms-btn-apply-url" data-current="${safeCurrentUrl}">一键替换</button></div></div></div>`;
      };

      const updateSingleCardInPlace = async (cardEl, targetUrl, savedScrollTop) => {
        currentScope = getCurrentScopeName();
        const scroller = getScrollHost();
        const scrollToKeep = typeof savedScrollTop === 'number' ? savedScrollTop : scroller ? scroller.scrollTop : 0;
        const overrides = await MediaSwapStore.loadForScope(currentScope);
        const originMap = getScopeOriginMap(currentScope);
        const parsedUrls = extractCSSUrls();
        const matchedItem = parsedUrls.find((it) => it.currentUrl === targetUrl);
        if (!cardEl || !matchedItem) {
          await renderMainList(true, scrollToKeep);
          return;
        }
        const temp = doc.createElement('div');
        temp.innerHTML = buildCardHTML(matchedItem, overrides, originMap, true, true).trim();
        const newCard = temp.firstElementChild;
        if (newCard && cardEl.parentNode) {
          cardEl.parentNode.replaceChild(newCard, cardEl);
          observeLazyImages(newCard);
          const pendingBlobImg = newCard.querySelector('img[data-blob-key]');
          if (pendingBlobImg) loadCardPreviewImage(pendingBlobImg);
          (win || window).setTimeout(() => { if (alive) newCard.classList.remove('is-just-updated'); }, 600);
        }
        updateUndoRedoButtons();
        lockScrollTop(scrollToKeep);
      };

      const renderMainList = async (preserveScroll = true, forcedScrollTop = null) => {
        const myToken = ++renderToken;
        currentScope = getCurrentScopeName();
        const scopeStrong = pane.querySelector('.usb-ms-scope strong');
        if (scopeStrong) scopeStrong.textContent = currentScope;
        const scroller = getScrollHost();
        const prevScrollTop = typeof forcedScrollTop === 'number' ? forcedScrollTop : preserveScroll && scroller ? scroller.scrollTop : 0;
        const overrides = await MediaSwapStore.loadForScope(currentScope);
        if (!alive || myToken !== renderToken) return;
        const originMap = getScopeOriginMap(currentScope);
        const parsedUrls = extractCSSUrls();
        const countEl = pane.querySelector('#usb-ms-count');
        if (countEl) countEl.textContent = String(parsedUrls.length);
        const mainEl = pane.querySelector('#usb-ms-panel-main');
        if (!mainEl) return;
        activeBlobLookup.clear();
        if (parsedUrls.length === 0) {
          mainEl.innerHTML = `<div class="usb-ms-empty">当前 CSS 中未检测到任何图片 / SVG 链接</div>`;
          updateUndoRedoButtons();
          return;
        }
        const totalPages = Math.max(1, Math.ceil(parsedUrls.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;
        const startIdx = (currentPage - 1) * PAGE_SIZE;
        const pageItems = parsedUrls.slice(startIdx, startIdx + PAGE_SIZE);

        const pagerHTML = totalPages > 1
          ? `<div class="usb-ms-pager">`
            + `<button type="button" tabindex="-1" class="dlb-btn usb-ms-page-first ${currentPage <= 1 ? 'is-disabled' : ''}">首页</button>`
            + `<button type="button" tabindex="-1" class="dlb-btn usb-ms-page-prev ${currentPage <= 1 ? 'is-disabled' : ''}">上一页</button>`
            + `<span class="usb-ms-page-jump"><input type="number" min="1" max="${totalPages}" value="${currentPage}" class="usb-ms-page-input" title="输入页码 (1-${totalPages})"><span>/ ${totalPages}页</span><button type="button" tabindex="-1" class="dlb-btn usb-ms-page-go">跳转</button></span>`
            + `<button type="button" tabindex="-1" class="dlb-btn usb-ms-page-next ${currentPage >= totalPages ? 'is-disabled' : ''}">下一页</button>`
            + `<button type="button" tabindex="-1" class="dlb-btn usb-ms-page-last ${currentPage >= totalPages ? 'is-disabled' : ''}">尾页</button>`
            + `</div>`
          : '';

        let pageHTML = pagerHTML;
        for (let i = 0; i < pageItems.length; i++) pageHTML += buildCardHTML(pageItems[i], overrides, originMap, false, true);
        pageHTML += pagerHTML;
        mainEl.innerHTML = pageHTML;
        observeLazyImages(mainEl);
        updateUndoRedoButtons();
        if (preserveScroll && prevScrollTop > 0) lockScrollTop(prevScrollTop);
      };

      const replaceCssUrlWithTracking = async (currentUrl, rawNewUrl, actionLabel = '替换链接', cardEl = null) => {
        const newUrl = String(rawNewUrl || '').trim();
        if (!newUrl) { notify('warning', '请输入有效的新图片链接'); return false; }
        if (newUrl === currentUrl) { notify('info', '新链接与当前链接相同，无需替换'); return false; }
        const oldCss = readCssText();
        if (!oldCss && !getPrimaryWritableCssEl()) { notify('error', '未找到自定义 CSS 输入框'); return false; }
        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        currentScope = getCurrentScopeName();
        await pushUndoState(currentScope, actionLabel);
        const originMap = getScopeOriginMap(currentScope);
        const trueOrigin = originMap[currentUrl] || currentUrl;
        const nextCss = replaceExactCssUrl(oldCss, currentUrl, newUrl);
        writeCssText(nextCss);
        delete originMap[currentUrl];
        if (newUrl !== trueOrigin) originMap[newUrl] = trueOrigin;
        else delete originMap[newUrl];
        setScopeOriginMap(currentScope, originMap);
        const overrides = await MediaSwapStore.loadForScope(currentScope);
        if (overrides[currentUrl] !== undefined) {
          delete overrides[currentUrl];
          await MediaSwapStore.saveForScope(currentScope, overrides);
          await applyInjectedOverrides();
        }
        notify('success', actionLabel === '恢复原链' ? '已恢复原链接并写入 CSS' : '新链接已写入 CSS（已保留原链可见）');
        await updateSingleCardInPlace(cardEl, newUrl, prevScroll);
        return true;
      };

      const doUndo = async () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        if (!hist.undo.length) return;
        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        const prevSnap = hist.undo.pop();
        const curSnap = await captureSnapshot(currentScope, prevSnap.label);
        hist.redo.push(curSnap);
        if (hist.redo.length > MAX_HISTORY_STEPS) hist.redo.shift();
        await restoreSnapshot(currentScope, prevSnap);
        notify('info', `已撤回：${prevSnap.label}`);
        await renderMainList(true, prevScroll);
      };

      const doRedo = async () => {
        currentScope = getCurrentScopeName();
        const hist = getScopeHistory(currentScope);
        if (!hist.redo.length) return;
        const scroller = getScrollHost();
        const prevScroll = scroller ? scroller.scrollTop : 0;
        const nextSnap = hist.redo.pop();
        const curSnap = await captureSnapshot(currentScope, nextSnap.label);
        hist.undo.push(curSnap);
        if (hist.undo.length > MAX_HISTORY_STEPS) hist.undo.shift();
        await restoreSnapshot(currentScope, nextSnap);
        notify('info', `已重做：${nextSnap.label}`);
        await renderMainList(true, prevScroll);
      };

      let savedMainScroll = 0;
      const switchPanel = (targetId, btnId) => {
        const targetEl = pane.querySelector(targetId);
        const isClosing = targetEl && targetEl.classList.contains('is-active');
        pane.querySelectorAll('.usb-ms-sub-panel').forEach((el) => el.classList.remove('is-active'));
        pane.querySelectorAll('#usb-ms-btn-presets, #usb-ms-btn-storage').forEach((el) => el.classList.remove('is-active'));
        const mainEl = pane.querySelector('#usb-ms-panel-main');
        const webpBar = pane.querySelector('#usb-ms-webp-bar');
        const scroller = getScrollHost();
        if (isClosing) {
          if (mainEl) mainEl.style.display = 'flex';
          if (webpBar) webpBar.classList.remove('is-hidden');
          lockScrollTop(savedMainScroll);
        } else {
          if (mainEl && mainEl.style.display !== 'none' && scroller) savedMainScroll = scroller.scrollTop;
          if (mainEl) mainEl.style.display = 'none';
          if (webpBar) webpBar.classList.add('is-hidden');
          if (targetEl) targetEl.classList.add('is-active');
          const btnEl = pane.querySelector(btnId);
          if (btnEl) btnEl.classList.add('is-active');
          if (scroller) scroller.scrollTop = 0;
        }
      };

      const renderPresets = async () => {
        currentScope = getCurrentScopeName();
        const presets = await MediaSwapStore.loadPresets(currentScope);
        const panel = pane.querySelector('#usb-ms-panel-presets');
        if (!panel) return;
        let html = `<button type="button" class="dlb-btn is-primary" id="usb-ms-preset-add">+ 将当前本地替换配置保存为新预设</button>`;
        if (presets.length > 0) {
          presets.forEach((p, index) => {
            html += `<div class="usb-ms-row"><span class="usb-ms-preset-apply" data-index="${index}" style="flex:1;cursor:pointer;">${escapeHtml(p.name)}</span><button type="button" class="usb-ms-mini-btn usb-ms-preset-rename" data-index="${index}">重命名</button><button type="button" class="usb-ms-mini-btn is-restore usb-ms-preset-del" data-index="${index}">删除</button></div>`;
          });
        } else { html += `<div class="usb-ms-empty">暂无预设</div>`; }
        panel.innerHTML = html;
      };

      const renderStorage = async () => {
        currentScope = getCurrentScopeName();
        const parsedUrls = extractCSSUrls();
        const currentData = await MediaSwapStore.loadForScope(currentScope);
        const activeUrls = parsedUrls.map((item) => item.currentUrl);
        const zombieKeys = Object.keys(currentData).filter((key) => !activeUrls.includes(key));
        let zombieSizeMB = 0;
        zombieKeys.forEach((k) => { zombieSizeMB += parseFloat(getSizeMB(currentData[k])); });
        const allStats = await MediaSwapStore.getAllScopeStats();
        const availableScopes = [currentScope];
        targetDoc.querySelectorAll('#themes option, #theme option').forEach((opt) => {
          if (opt.value) availableScopes.push(opt.value.replace(/\.(css|less)$/i, ''));
        });
        const stSettings = (targetWin && targetWin.settings) || (typeof settings !== 'undefined' ? settings : null);
        if (stSettings && stSettings.visual_theme) availableScopes.push(String(stSettings.visual_theme).replace(/\.(css|less)$/i, ''));
        const ghostStats = allStats.filter((stat) => !availableScopes.includes(stat.scopeKey));
        let ghostHtml = `<div class="usb-ms-card"><div class="usb-ms-card-title">失效方案残留清理</div>`;
        if (ghostStats.length === 0) ghostHtml += `<div style="opacity:0.6;">没有任何残留数据</div>`;
        else ghostStats.forEach((stat) => {
          ghostHtml += `<div class="usb-ms-row"><span>${escapeHtml(stat.scopeKey)} (${stat.sizeMB} MB)</span><button type="button" class="usb-ms-mini-btn is-restore usb-ms-btn-del-scope" data-scope="${escapeHtml(stat.scopeKey)}">删除</button></div>`;
        });
        ghostHtml += `</div>`;
        const panel = pane.querySelector('#usb-ms-panel-storage');
        if (!panel) return;
        panel.innerHTML = `<div class="usb-ms-card"><div class="usb-ms-card-title">当前方案失效缓存清理</div><div class="usb-ms-stats"><span>失效缓存: <strong>${zombieKeys.length}</strong> 个</span><span>占用: <strong>${zombieSizeMB.toFixed(2)} MB</strong></span></div><button type="button" class="dlb-btn is-primary" id="usb-ms-action-clean-zombies" ${zombieKeys.length === 0 ? 'disabled' : ''}>${zombieKeys.length > 0 ? '一键清理冗余数据' : '目前很干净，无需清理'}</button></div>${ghostHtml}<div class="usb-ms-card"><div class="usb-ms-card-title" style="color:#dc2626;">终极重置数据库</div><button type="button" class="dlb-btn" id="usb-ms-action-nuke-db">清空全部插件数据库</button></div>`;
      };

      let previewTimer = null;
      let currentTargetUrl = '';
      let currentTargetCard = null;
      let scrollBeforeFilePick = 0;

      pane.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) e.preventDefault();
      });

      pane.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('usb-ms-page-input')) {
          e.preventDefault();
          e.stopPropagation();
          const totalP = Math.max(1, Math.ceil(extractCSSUrls().length / PAGE_SIZE));
          const p = Math.max(1, Math.min(totalP, parseInt(e.target.value, 10) || 1));
          if (p !== currentPage) {
            currentPage = p;
            await renderMainList(false, 0);
            lockScrollTop(0);
          }
        }
      });

      pane.addEventListener('click', async (e) => {
        const target = e.target;
        const globalWebpBtn = target.closest('#usb-ms-webp-toggle');
        if (globalWebpBtn) {
          const enabled = !globalWebpBtn.classList.contains('is-on');
          globalWebpBtn.classList.toggle('is-on', enabled);
          globalWebpBtn.textContent = enabled ? '已开启' : '已关闭';
          setWebpDefaultEnabled(enabled);
          slotWebpMap.clear();
          pane.querySelectorAll('.usb-ms-card-webp-btn').forEach((b) => { b.classList.toggle('is-on', enabled); });
          notify('info', enabled ? '已开启默认 WebP 压缩（GIF 保留原图）' : '已关闭默认 WebP 压缩');
          return;
        }
        const cardWebpBtn = target.closest('.usb-ms-card-webp-btn');
        if (cardWebpBtn) {
          e.stopPropagation();
          const targetUrl = cardWebpBtn.getAttribute('data-target') || '';
          const nextOn = !cardWebpBtn.classList.contains('is-on');
          cardWebpBtn.classList.toggle('is-on', nextOn);
          if (targetUrl) slotWebpMap.set(targetUrl, nextOn);
          return;
        }
        const jumpMediaPageTo = async (targetP) => {
          const totalP = Math.max(1, Math.ceil(extractCSSUrls().length / PAGE_SIZE));
          const p = Math.max(1, Math.min(totalP, parseInt(targetP, 10) || 1));
          if (p !== currentPage) {
            currentPage = p;
            await renderMainList(false, 0);
            lockScrollTop(0);
          }
        };
        if (target.closest('.usb-ms-page-first')) {
          e.preventDefault();
          e.stopPropagation();
          await jumpMediaPageTo(1);
          return;
        }
        if (target.closest('.usb-ms-page-prev')) {
          e.preventDefault();
          e.stopPropagation();
          await jumpMediaPageTo(currentPage - 1);
          return;
        }
        if (target.closest('.usb-ms-page-go')) {
          e.preventDefault();
          e.stopPropagation();
          const pagerEl = target.closest('.usb-ms-pager');
          const inp = pagerEl ? pagerEl.querySelector('.usb-ms-page-input') : null;
          if (inp) await jumpMediaPageTo(inp.value);
          return;
        }
        if (target.closest('.usb-ms-page-next')) {
          e.preventDefault();
          e.stopPropagation();
          await jumpMediaPageTo(currentPage + 1);
          return;
        }
        if (target.closest('.usb-ms-page-last')) {
          e.preventDefault();
          e.stopPropagation();
          const totalP = Math.max(1, Math.ceil(extractCSSUrls().length / PAGE_SIZE));
          await jumpMediaPageTo(totalP);
          return;
        }
        if (target.closest('#usb-ms-btn-undo')) { await doUndo(); return; }
        if (target.closest('#usb-ms-btn-redo')) { await doRedo(); return; }
        if (target.closest('#usb-ms-btn-presets')) { await renderPresets(); switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets'); return; }
        if (target.closest('#usb-ms-btn-storage')) { await renderStorage(); switchPanel('#usb-ms-panel-storage', '#usb-ms-btn-storage'); return; }
        if (target.closest('#usb-ms-btn-reset-all')) {
          currentScope = getCurrentScopeName();
          const scroller = getScrollHost();
          const prevScroll = scroller ? scroller.scrollTop : 0;
          if (safeConfirm(`确定要重置当前方案 (${currentScope}) 的所有图片替换吗？`)) {
            await pushUndoState(currentScope, '一键重置');
            const originMap = getScopeOriginMap(currentScope);
            let css = readCssText();
            if (css && Object.keys(originMap).length > 0) {
              Object.keys(originMap).forEach((curUrl) => {
                const origUrl = originMap[curUrl];
                if (origUrl && css.includes(curUrl)) css = replaceExactCssUrl(css, curUrl, origUrl);
              });
              writeCssText(css);
            }
            setScopeOriginMap(currentScope, {});
            await MediaSwapStore.saveForScope(currentScope, {});
            await applyInjectedOverrides();
            notify('success', '已重置当前方案配置（可点击撤回恢复）');
            await renderMainList(true, prevScroll);
          }
          return;
        }
        const copyBtn = target.closest('.usb-ms-btn-copy-link');
        if (copyBtn) {
          e.stopPropagation();
          const url = copyBtn.getAttribute('data-copy') || '';
          const ok = await copyToClipboard(url);
          if (ok) {
            const origText = copyBtn.textContent;
            copyBtn.textContent = '已复制';
            notify('success', '链接 / SVG 数据已复制到剪贴板');
            (win || window).setTimeout(() => { if (alive && copyBtn.isConnected) copyBtn.textContent = origText; }, 1200);
          } else notify('error', '复制失败');
          return;
        }
        const pasteBtn = target.closest('.usb-ms-btn-paste-url');
        if (pasteBtn) {
          e.stopPropagation();
          const row = pasteBtn.closest('.usb-ms-url-replace-row');
          const inputEl = row ? row.querySelector('.usb-ms-url-input') : null;
          if (!inputEl) return;
          const clipText = await readFromClipboard();
          if (clipText !== null && clipText !== '') {
            inputEl.value = clipText;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            notify('success', '已粘贴链接');
          } else { inputEl.focus(); inputEl.select(); notify('info', '请直接按 Ctrl+V / 长按粘贴'); }
          return;
        }
        const applyBtn = target.closest('.usb-ms-btn-apply-url');
        if (applyBtn) {
          e.stopPropagation();
          const cardEl = applyBtn.closest('.usb-ms-item');
          const row = applyBtn.closest('.usb-ms-url-replace-row');
          const currentUrl = applyBtn.getAttribute('data-current') || '';
          const newUrl = row ? (row.querySelector('.usb-ms-url-input').value || '').trim() : '';
          await replaceCssUrlWithTracking(currentUrl, newUrl, '替换链接', cardEl);
          return;
        }
        const restoreBtn = target.closest('.usb-ms-btn-restore-origin');
        if (restoreBtn) {
          e.stopPropagation();
          const cardEl = restoreBtn.closest('.usb-ms-item');
          const currentUrl = restoreBtn.getAttribute('data-current') || '';
          const originUrl = restoreBtn.getAttribute('data-origin') || '';
          await replaceCssUrlWithTracking(currentUrl, originUrl, '恢复原链', cardEl);
          return;
        }
        const replaceLocalBtn = target.closest('.usb-ms-btn-replace');
        if (replaceLocalBtn) {
          currentTargetUrl = replaceLocalBtn.getAttribute('data-target') || '';
          currentTargetCard = replaceLocalBtn.closest('.usb-ms-item');
          const scroller = getScrollHost();
          scrollBeforeFilePick = scroller ? scroller.scrollTop : 0;
          const fileEl = pane.querySelector('#usb-ms-file-input');
          if (fileEl) fileEl.click();
          return;
        }
        const resetLocalBtn = target.closest('.usb-ms-btn-reset');
        if (resetLocalBtn) {
          const cardEl = resetLocalBtn.closest('.usb-ms-item');
          const targetUrl = resetLocalBtn.getAttribute('data-target') || '';
          const scroller = getScrollHost();
          const prevScroll = scroller ? scroller.scrollTop : 0;
          const scopeName = getCurrentScopeName();
          const data = await MediaSwapStore.loadForScope(scopeName);
          if (data[targetUrl]) {
            await pushUndoState(scopeName, '清除本地图片');
            delete data[targetUrl];
            await MediaSwapStore.saveForScope(scopeName, data);
            await applyInjectedOverrides();
            notify('success', '已清除本地图覆写');
            await updateSingleCardInPlace(cardEl, targetUrl, prevScroll);
          }
          return;
        }
        const dlBtn = target.closest('.usb-ms-btn-dev-download');
        if (dlBtn) {
          const url = dlBtn.getAttribute('data-target') || '';
          if (!url) return;
          if (url.startsWith('data:')) {
            try {
              const link = targetDoc.createElement('a');
              link.href = url;
              link.download = /^data:image\/svg/i.test(url) ? 'icon_asset.svg' : 'image_asset.png';
              targetDoc.body.appendChild(link);
              link.click();
              targetDoc.body.removeChild(link);
            } catch (_) { notify('warning', '该内嵌数据无法直接触发下载'); }
            return;
          }
          try {
            const response = await (targetWin.fetch || fetch)(url);
            if (!response.ok) throw new Error('Fetch failed');
            const blob = await response.blob();
            const link = targetDoc.createElement('a');
            link.href = urlApi.createObjectURL(blob);
            link.download = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'image_asset.png';
            targetDoc.body.appendChild(link);
            link.click();
            targetDoc.body.removeChild(link);
            urlApi.revokeObjectURL(link.href);
          } catch (_) {
            const link = targetDoc.createElement('a');
            link.href = url;
            link.download = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'image_asset.png';
            link.target = '_blank';
            targetDoc.body.appendChild(link);
            link.click();
            targetDoc.body.removeChild(link);
          }
          return;
        }
        if (target.closest('#usb-ms-preset-add')) {
          const name = safePrompt('请输入预设名称:');
          if (name && name.trim()) {
            currentScope = getCurrentScopeName();
            const data = await MediaSwapStore.loadForScope(currentScope);
            const presets = await MediaSwapStore.loadPresets(currentScope);
            presets.push({ name: name.trim(), data });
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
            notify('success', '预设保存成功');
          }
          return;
        }
        const presetApply = target.closest('.usb-ms-preset-apply');
        if (presetApply) {
          const index = Number(presetApply.getAttribute('data-index'));
          currentScope = getCurrentScopeName();
          const presets = await MediaSwapStore.loadPresets(currentScope);
          if (presets[index] && safeConfirm(`应用预设 "${presets[index].name}"？`)) {
            await pushUndoState(currentScope, `应用预设 ${presets[index].name}`);
            await MediaSwapStore.saveForScope(currentScope, presets[index].data);
            await applyInjectedOverrides();
            notify('success', '预设应用成功');
            switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets');
            await renderMainList(true, savedMainScroll);
          }
          return;
        }
        const presetRename = target.closest('.usb-ms-preset-rename');
        if (presetRename) {
          const index = Number(presetRename.getAttribute('data-index'));
          currentScope = getCurrentScopeName();
          const presets = await MediaSwapStore.loadPresets(currentScope);
          const newName = safePrompt('重命名预设:', presets[index].name);
          if (newName && newName.trim()) {
            presets[index].name = newName.trim();
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
          }
          return;
        }
        const presetDel = target.closest('.usb-ms-preset-del');
        if (presetDel) {
          const index = Number(presetDel.getAttribute('data-index'));
          if (safeConfirm('删除预设？')) {
            currentScope = getCurrentScopeName();
            const presets = await MediaSwapStore.loadPresets(currentScope);
            presets.splice(index, 1);
            await MediaSwapStore.savePresets(currentScope, presets);
            await renderPresets();
          }
          return;
        }
        if (target.closest('#usb-ms-action-clean-zombies')) {
          currentScope = getCurrentScopeName();
          const parsedUrls = extractCSSUrls();
          const currentData = await MediaSwapStore.loadForScope(currentScope);
          const activeUrls = parsedUrls.map((item) => item.currentUrl);
          const zombieKeys = Object.keys(currentData).filter((key) => !activeUrls.includes(key));
          let zombieSizeMB = 0;
          zombieKeys.forEach((k) => { zombieSizeMB += parseFloat(getSizeMB(currentData[k])); delete currentData[k]; });
          await MediaSwapStore.saveForScope(currentScope, currentData);
          blobCache.forEach((url) => urlApi.revokeObjectURL(url));
          blobCache.clear();
          thumbUrlsToRevoke.forEach((url) => urlApi.revokeObjectURL(url));
          thumbUrlsToRevoke.clear();
          lastInjectedCss = '';
          await applyInjectedOverrides();
          notify('success', `成功释放 ${zombieSizeMB.toFixed(2)} MB 空间！`);
          await renderStorage();
          return;
        }
        const delScopeBtn = target.closest('.usb-ms-btn-del-scope');
        if (delScopeBtn) {
          const scopeToDel = delScopeBtn.getAttribute('data-scope');
          if (safeConfirm(`确定要彻底删除残留方案 "${scopeToDel}" 的所有替换数据和预设吗？`)) {
            await MediaSwapStore.deleteScopeData(scopeToDel);
            setScopeOriginMap(scopeToDel, {});
            notify('success', `已清理 ${scopeToDel} 的残留数据`);
            await renderStorage();
          }
          return;
        }
        if (target.closest('#usb-ms-action-nuke-db')) {
          if (safeConfirm('确定清空整个插件数据库吗？')) {
            if (safePrompt('请输入大写字母 YES 确认执行:') === 'YES') {
              await MediaSwapStore.clearAllDatabase();
              saveAllOriginMaps({});
              historyByScope.clear();
              blobCache.forEach((url) => urlApi.revokeObjectURL(url));
              blobCache.clear();
              thumbUrlsToRevoke.forEach((url) => urlApi.revokeObjectURL(url));
              thumbUrlsToRevoke.clear();
              isNukingDB = false;
              lastInjectedCss = '';
              notify('success', '数据库已清空');
              const st = targetDoc.getElementById(INJECT_STYLE_ID);
              if (st) st.remove();
              switchPanel('#usb-ms-panel-storage', '#usb-ms-btn-storage');
              await renderMainList(false);
            }
          }
        }
      });

      pane.addEventListener('input', (e) => {
        const inputEl = e.target.closest('.usb-ms-url-input');
        if (!inputEl) return;
        const itemEl = inputEl.closest('.usb-ms-item');
        const imgEl = itemEl ? itemEl.querySelector('.usb-ms-preview img') : null;
        const iconEl = itemEl ? itemEl.querySelector('.usb-ms-fallback') : null;
        const val = (inputEl.value || '').trim();
        clearTimeout(previewTimer);
        previewTimer = (win || window).setTimeout(() => {
          if (!alive || !imgEl) return;
          if (/^(https?:\/\/|data:image\/|\/|\.\/)/i.test(val)) {
            imgEl.removeAttribute('data-lazy-src');
            imgEl.removeAttribute('data-blob-key');
            imgEl.src = val;
            imgEl.style.display = '';
            if (iconEl) iconEl.style.display = 'none';
          } else if (!val) {
            const defSrc = imgEl.getAttribute('data-default-src') || '';
            const origBlobKey = imgEl.getAttribute('data-orig-blob-key') || '';
            if (defSrc) { imgEl.src = defSrc; imgEl.style.display = ''; if (iconEl) iconEl.style.display = 'none'; }
            else if (origBlobKey) { imgEl.setAttribute('data-blob-key', origBlobKey); loadCardPreviewImage(imgEl); }
          }
        }, 300);
      });

      pane.addEventListener('keydown', (e) => {
        const inputEl = e.target.closest('.usb-ms-url-input');
        if (inputEl && e.key === 'Enter') {
          e.stopPropagation();
          const applyBtn = inputEl.closest('.usb-ms-url-replace-row').querySelector('.usb-ms-btn-apply-url');
          if (applyBtn) applyBtn.click();
        }
      });

      pane.addEventListener('change', async (e) => {
        const target = e.target;
        if (target.id === 'usb-ms-webp-toggle') {
          const enabled = Boolean(target.checked);
          setWebpDefaultEnabled(enabled);
          slotWebpMap.clear();
          pane.querySelectorAll('.usb-ms-card-webp-ck').forEach((ck) => { ck.checked = enabled; });
          notify('info', enabled ? '已开启默认 WebP 压缩（GIF 保留原图）' : '已关闭默认 WebP 压缩');
          return;
        }
        if (target.classList.contains('usb-ms-card-webp-ck')) {
          const targetUrl = target.getAttribute('data-target') || '';
          if (targetUrl) slotWebpMap.set(targetUrl, Boolean(target.checked));
          return;
        }
        if (target.id === 'usb-ms-file-input') {
          const file = target.files && target.files[0];
          if (!file) return;
          const scopeName = getCurrentScopeName();
          const wantWebp = isSlotWebpChecked(currentTargetUrl);
          const origSize = file.size || 0;
          let finalBlob = file;
          let wasCompressed = false;
          let isGif = false;
          if (wantWebp) {
            const res = await compressToWebpBlob(file, 2048, 0.86);
            finalBlob = res.blob || file;
            wasCompressed = Boolean(res.compressed);
            isGif = Boolean(res.isGif);
          }
          await pushUndoState(scopeName, wasCompressed ? '替换本地图片(WebP)' : '替换本地图片');
          const data = await MediaSwapStore.loadForScope(scopeName);
          data[currentTargetUrl] = { __msEntry: true, blob: finalBlob, compressed: wasCompressed, origSize };
          await MediaSwapStore.saveForScope(scopeName, data);
          await applyInjectedOverrides();
          if (wasCompressed) notify('success', `已 WebP 压缩保存（${bytesToMB(origSize)} MB → ${bytesToMB(finalBlob.size)} MB）`);
          else if (isGif) notify('success', `GIF 动图已保留原图保存（${bytesToMB(origSize)} MB）`);
          else notify('success', `本地图片已保存（${bytesToMB(finalBlob.size)} MB）`);
          await updateSingleCardInPlace(currentTargetCard, currentTargetUrl, scrollBeforeFilePick);
          target.value = '';
        }
      });

      let headObserver = null;

      const taInit = getPrimaryWritableCssEl();
      if (taInit) taInit.addEventListener('input', scheduleApplyOverrides);

      const getFastCssLen = () => {
        const ta = getPrimaryWritableCssEl();
        if (ta && typeof ta.value === 'string') return ta.value.length;
        try {
          const pu = (targetWin && targetWin.power_user) || (typeof power_user !== 'undefined' ? power_user : null);
          if (pu && typeof pu.custom_css === 'string') return pu.custom_css.length;
        } catch (_) {}
        return 0;
      };
      let lastScopeName = getCurrentScopeName();
      let lastCssLen = getFastCssLen();
      let themeRefreshTimer = null;

      let hasRenderedMainOnce = false;
      const performThemeSync = async (forceRenderIfVisible = false) => {
        if (!alive || isNukingDB) return;
        const nowScope = getCurrentScopeName();
        const isVisible = Boolean(pane.offsetParent);

        // 图源页未显示时：绝对不扫描/渲染整个 CSS 图源卡片列表，仅轻量应用该主题已有的本地覆盖（无覆盖则 0ms 跳过）
        if (!isVisible) {
          if (nowScope !== lastScopeName) {
            lastScopeName = nowScope;
            cachedCssSource = null;
            hasRenderedMainOnce = false;
            await applyInjectedOverrides();
          }
          return;
        }

        const fastLen = getFastCssLen();
        if (!forceRenderIfVisible && hasRenderedMainOnce && nowScope === lastScopeName && fastLen === lastCssLen) return;
        const nowCss = readCssText();
        if (!forceRenderIfVisible && hasRenderedMainOnce && nowScope === lastScopeName && nowCss === cachedCssSource) return;
        lastScopeName = nowScope;
        lastCssLen = fastLen;
        cachedCssSource = null;
        currentPage = 1;
        hasRenderedMainOnce = true;
        await applyInjectedOverrides();
        await renderMainList(false);
      };

      const triggerThemeRefresh = (delayMs = 340) => {
        if (!alive || isNukingDB) return;
        clearTimeout(themeRefreshTimer);
        themeRefreshTimer = targetWin.setTimeout(() => performThemeSync(false), delayMs);
      };

      // 1) 监听主题下拉框原生 + jQuery change（已防抖，且隐藏时零 DOM 解析）
      const onThemeSelectChange = () => triggerThemeRefresh(340);
      const themeSelectEls = targetDoc.querySelectorAll('#themes, #theme');
      themeSelectEls.forEach((el) => el.addEventListener('change', onThemeSelectChange));
      if (targetWin.$) {
        try { targetWin.$('#themes, #theme').on('change.usbMs', onThemeSelectChange); } catch (_) {}
      }

      const onGlobalThemeClick = () => {};

      // 3) 轻量状态监测（防卡死优化）：仅在面板可见时按 1.5s 间隔检查主题名与主文本框长度，避免高频拼接全页 <style>

      const scopeWatchTimer = targetWin.setInterval(() => {
        if (!alive || isNukingDB || targetDoc.hidden) return;
        if (!pane.offsetParent) return;
        const nowScope = getCurrentScopeName();
        const nowLen = getFastCssLen();
        if (nowScope !== lastScopeName || nowLen !== lastCssLen) {
          lastScopeName = nowScope;
          lastCssLen = nowLen;
          triggerThemeRefresh(260);
        }
      }, 1500);

      const cleanupInstance = () => {
        alive = false;
        renderToken++;
        clearInterval(scopeWatchTimer);
        clearTimeout(themeRefreshTimer);
        targetDoc.removeEventListener('click', onGlobalThemeClick, true);
        themeSelectEls.forEach((el) => el.removeEventListener('change', onThemeSelectChange));
        if (targetWin.$) {
          try { targetWin.$('#themes, #theme').off('change.usbMs', onThemeSelectChange); } catch (_) {}
        }
        clearTimeout(applyTimer);
        clearTimeout(previewTimer);
        if (lazyObserver) { try { lazyObserver.disconnect(); } catch (_) {} lazyObserver = null; }
        const taEl = getPrimaryWritableCssEl();
        if (taEl) taEl.removeEventListener('input', scheduleApplyOverrides);
      };
      targetWin.__USB_MS_CLEANUP__ = cleanupInstance;

      applyInjectedOverrides();

      return {
        pane,
        async onActivate() {
          await performThemeSync();
        },
        async onRefresh(silent = false) {
          cachedCssSource = null;
          const mainEl = pane.querySelector('#usb-ms-panel-main');
          if (mainEl && mainEl.style.display === 'none') switchPanel('#usb-ms-panel-presets', '#usb-ms-btn-presets');
          await applyInjectedOverrides();
          await renderMainList(false);
          if (!silent) notify('info', '已重新扫描当前 CSS 素材（含 SVG 与 URL）');
        },
        destroy() {
          cleanupInstance();
        },
      };
    },
  });
    })();
  }

  async function init() {
    injectBaseStyles();
    loadSettings();
    loadMemoData();
    
    // 记录本次运行脚本时的初始CSS状态，用于一键重置
    initialSessionCss = window.parent.$(`#${NATIVE_CSS_TEXTAREA_ID}`).val() || '';
    
    createAndInjectUI();
    bindEvents();
    mountFusedModules();
    window.parent.$(`#${OVERLAY_ID}`).removeClass('vce-active');
    log('CSS编辑器已就绪');

    window.parent.__USB_OPEN_CSS_EDITOR__ = () => {
        const btn = window.parent.document.getElementById(BUTTON_ID);
        if (btn) btn.click();
    };

    if (window.parent.__USB_QCE_SYNC_TIMER__) {
        clearInterval(window.parent.__USB_QCE_SYNC_TIMER__);
    }
    window.parent.__USB_QCE_SYNC_TIMER__ = setInterval(() => {
        const parent$ = window.parent.$;
        const pDoc = window.parent.document;
        if (!parent$ || !pDoc || pDoc.hidden) return;
        const overlayEl = pDoc.getElementById(OVERLAY_ID);
        if (!overlayEl || !overlayEl.classList.contains('vce-active')) return;

        if (Date.now() - lastEditTime < 3000) return;
        if (!codeEditorInstance || codeEditorInstance.hasFocus()) return;

        const currentVal = getNativeCssText();
        if (currentVal.length === lastSyncedCss.length && currentVal === lastSyncedCss) return;

        const normalize = s => s.replace(/\r\n/g, '\n');
        if (normalize(currentVal) !== normalize(lastSyncedCss)) {
            lastSyncedCss = currentVal;
            const edVal = codeEditorInstance.getValue();
            if (normalize(edVal) !== normalize(currentVal)) {
                const scrollInfo = codeEditorInstance.getScrollInfo();
                codeEditorInstance.setValue(currentVal);
                codeEditorInstance.scrollTo(scrollInfo.left, scrollInfo.top);
                updateCodeStatusBar();
                setTimeout(() => checkBraces(codeEditorInstance), 120);
                if (parent$('#page-visual').hasClass('active')) {
                    readAndRenderCSS();
                }
            }
        }
    }, 3000);
  }
  setTimeout(init, 500);
})();
})();
