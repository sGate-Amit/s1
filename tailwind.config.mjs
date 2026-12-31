/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,md,mdx}'],
  theme: {
    extend: {
      colors: {
        // Bridged to the original design tokens defined in src/styles/global.css.
        ink: 'var(--ink)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        rule: 'var(--rule)',
        'rule-soft': 'var(--rule-soft)',
        surface: 'var(--surface)',
        bg: 'var(--bg)',
        action: 'var(--action)',
        'action-hover': 'var(--action-hover)',
        'action-tint': 'var(--action-tint)',
        band: 'var(--band)',
        'band-text': 'var(--band-text)',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
