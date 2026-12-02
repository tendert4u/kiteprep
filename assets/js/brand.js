// Brand details used by the site, the app and every email. Social accounts are listed here once they exist:
// set `live: true` (and check the URL) after creating each account, and it appears in footers and emails.
export const BRAND = { name: 'WisePip', tagline: 'The online 11+ school', support: 'hello@wisepip.co.uk' };
export const SOCIAL = [
  { key: 'instagram', name: 'Instagram', handle: '@wisepip', url: 'https://www.instagram.com/wisepip', live: false },
  { key: 'facebook', name: 'Facebook', handle: 'WisePip 11+', url: 'https://www.facebook.com/wisepip', live: false },
  { key: 'tiktok', name: 'TikTok', handle: '@wisepip', url: 'https://www.tiktok.com/@wisepip', live: false },
  { key: 'youtube', name: 'YouTube', handle: '@wisepip', url: 'https://www.youtube.com/@wisepip', live: false },
  { key: 'x', name: 'X', handle: '@wisepip', url: 'https://x.com/wisepip', live: false },
  { key: 'linkedin', name: 'LinkedIn', handle: 'WisePip', url: 'https://www.linkedin.com/company/wisepip', live: false },
  { key: 'pinterest', name: 'Pinterest', handle: '@wisepip', url: 'https://www.pinterest.co.uk/wisepip', live: false },
  { key: 'threads', name: 'Threads', handle: '@wisepip', url: 'https://www.threads.net/@wisepip', live: false }
];
export const liveSocial = () => SOCIAL.filter(s => s.live);
// Legal identity, shown in the privacy policy and terms. Fill these in before launch (see docs/LAUNCH_PLAN.md, week 1):
// while any is empty, both pages show a "draft" notice.
export const LEGAL = {
  company: 'ABC Study Prep Ltd', // the registered company that trades as WisePip (register it at Companies House exactly like this)
  companyNumber: '',  // Companies House number
  address: '',        // registered office address
  ico: '',            // ICO data protection registration number (ico.org.uk/registration)
  host: ''            // where the server and database run, e.g. "DigitalOcean (London data centre)"
};
