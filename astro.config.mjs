import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://joyner.fyi',
  output: 'static',
  trailingSlash: 'always',
  redirects: {
    '/projects': '/professional/',
    '/photography/high-country': '/photography/',
    '/photography/waterline': '/photography/',
  },
});
