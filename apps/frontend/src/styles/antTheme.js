/**
 * Ant Design theme configuration — Poulina Design System.
 *
 * Mirrors the visual values defined in styles/tokens.css.
 * When a token value changes, update BOTH files to stay in sync.
 *
 * Docs: https://ant.design/docs/react/customize-theme
 */

export const antTheme = {
  token: {
    // ── Brand ──────────────────────────────────────────────────────────────
    colorPrimary:    '#014c73',
    colorInfo:       '#014c73',
    colorSuccess:    '#22c55e',
    colorWarning:    '#f59e0b',
    colorError:      '#ef4444',

    // ── Surfaces ───────────────────────────────────────────────────────────
    colorBgContainer: '#ffffff',
    colorBgLayout:    '#f5f7f9',
    colorBgElevated:  '#ffffff',

    // ── Text ───────────────────────────────────────────────────────────────
    colorTextBase:      '#0d1b2a',
    colorTextSecondary: '#33596c',

    // ── Border ─────────────────────────────────────────────────────────────
    colorBorder:          '#dce4ec',
    colorBorderSecondary: '#eef2f6',

    // ── Shape ──────────────────────────────────────────────────────────────
    borderRadius:   8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,

    // ── Typography ─────────────────────────────────────────────────────────
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize:   14,

    // ── Motion ─────────────────────────────────────────────────────────────
    motionDurationMid:  '0.25s',
    motionDurationSlow: '0.4s',

    // ── Shadows ────────────────────────────────────────────────────────────
    boxShadow:          '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    boxShadowSecondary: '0 4px 12px rgba(0,0,0,0.08)',
  },

  components: {
    Button: {
      primaryShadow: '0 2px 8px rgba(1,76,115,0.25)',
      fontWeight:    500,
    },
    Input: {
      activeBorderColor: '#015f8e',
      hoverBorderColor:  '#33596c',
      activeShadow:      '0 0 0 2px rgba(1,76,115,0.12)',
    },
    Select: {
      optionSelectedBg: '#e8f4fb',
    },
    Table: {
      headerBg:    '#f5f7f9',
      rowHoverBg:  '#f5f7f9',
      borderColor: '#dce4ec',
    },
    Menu: {
      itemSelectedBg:    '#e8f4fb',
      itemSelectedColor: '#014c73',
      itemHoverBg:       '#f5f7f9',
      itemActiveBg:      '#e8f4fb',
    },
    Layout: {
      siderBg:  '#ffffff',
      headerBg: '#ffffff',
      bodyBg:   '#f5f7f9',
    },
    Card: {
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    },
    Modal: {
      borderRadiusLG: 12,
    },
  },
};
