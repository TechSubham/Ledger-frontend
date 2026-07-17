/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        carbon: 'var(--carbon)',
        graphite: 'var(--graphite)',
        chalk: 'var(--chalk)',
        accent: 'var(--accent)',
        debit: 'var(--debit)',
        credit: 'var(--credit)',
        amber: 'var(--amber)',
        line: 'var(--line)',
      },
      fontFamily: {
        mono: ['var(--font-mono)', 'monospace'],
        sans: ['var(--font-sans)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
