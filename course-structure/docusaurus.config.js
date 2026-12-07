// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Cellular Architectures Laboratory',
  tagline: 'Computational Architecture · Texas A&M University',
  favicon: 'img/favicon.ico',
  url: 'https://calab.net/',
  baseUrl: '/structure/',
  organizationName: 'SharvaParalkar',
  projectName: 'comp-arch-course',
  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          routeBasePath: 'docs',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/og-card.png',
      navbar: {
        title: 'CAL · Texas A&M',
        logo: {
          alt: 'Cellular Architectures Laboratory',
          src: 'img/logo.svg',
        },
        items: [
          {
            to: '/docs/welcome',
            label: 'Welcome',
            position: 'left',
            activeBaseRegex: '/docs/welcome',
          },
          {
            to: '/docs/lectures',
            label: 'Lectures',
            position: 'left',
            activeBaseRegex: '/docs/lectures',
          },
          {
            to: '/docs/assignments',
            label: 'Assignments',
            position: 'left',
            activeBaseRegex: '/docs/assignments',
          },
          {
            to: '/docs/course-notes',
            label: 'Course Notes',
            position: 'left',
            activeBaseRegex: '/docs/course-notes',
          },
          {
            href: 'https://www.arch.tamu.edu/staff/mostafa-akbari/',
            label: 'Dr. Akbari',
            position: 'right',
          },
          {
            href: 'https://github.com/SharvaParalkar/comp-arch-course',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'light',
        links: [
          {
            title: 'Course',
            items: [
              { label: 'Welcome', to: '/docs/welcome' },
              { label: 'Lectures', to: '/docs/lectures' },
              { label: 'Assignments', to: '/docs/assignments' },
              { label: 'Course Notes', to: '/docs/course-notes' },
            ],
          },
          {
            title: 'Lab',
            items: [
              {
                label: 'Cellular Architectures Laboratory',
                href: 'https://www.arch.tamu.edu/staff/mostafa-akbari/',
              },
              {
                label: 'Texas A&M College of Architecture',
                href: 'https://www.arch.tamu.edu/',
              },
            ],
          },
          {
            title: 'Tools',
            items: [
              { label: 'Rhino', href: 'https://www.rhino3d.com/' },
              { label: 'Grasshopper', href: 'https://www.grasshopper3d.com/' },
              { label: 'Polyframe 2', href: 'https://www.food4rhino.com/en/app/polyframe-2' },
            ],
          },
        ],
        copyright: `Computational Structural Design & Analysis © ${new Date().getFullYear()} by Mostafa Akbari and Sharva Paralkar, Cellular Architectures Lab (CAL), Texas A&M University, is licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, except where otherwise noted.`,
      },
      prism: {
        theme: prismThemes.oneLight,
        additionalLanguages: ['python', 'csharp', 'bash'],
      },
      colorMode: {
        defaultMode: 'light',
        disableSwitch: true,
        respectPrefersColorScheme: false,
      },
    }),
};

export default config;