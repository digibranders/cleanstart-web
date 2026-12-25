// Tailwind v4 only transforms stylesheets that use its directives. The only
// such file is src/hr/styles/hr.css, imported by the hiring portal's root layout.
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
