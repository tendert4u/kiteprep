// Brand details used by the site, the app and every email. Social accounts are listed here once they exist:
// set `live: true` (and check the URL) after creating each account, and it appears in footers and emails.
export const BRAND = { name: 'Studywise', tagline: 'The online 11+ school', support: 'hello@studywise.app' };
export const SOCIAL = [
  { key: 'instagram', name: 'Instagram', handle: '@studywise11plus', url: 'https://www.instagram.com/studywise11plus', live: false },
  { key: 'facebook', name: 'Facebook', handle: 'Studywise 11+', url: 'https://www.facebook.com/studywise11plus', live: false },
  { key: 'tiktok', name: 'TikTok', handle: '@studywise11plus', url: 'https://www.tiktok.com/@studywise11plus', live: false },
  { key: 'youtube', name: 'YouTube', handle: '@studywise11plus', url: 'https://www.youtube.com/@studywise11plus', live: false },
  { key: 'x', name: 'X', handle: '@studywise11plus', url: 'https://x.com/studywise11plus', live: false },
  { key: 'linkedin', name: 'LinkedIn', handle: 'Studywise', url: 'https://www.linkedin.com/company/studywise11plus', live: false },
  { key: 'pinterest', name: 'Pinterest', handle: '@studywise11plus', url: 'https://www.pinterest.co.uk/studywise11plus', live: false },
  { key: 'threads', name: 'Threads', handle: '@studywise11plus', url: 'https://www.threads.net/@studywise11plus', live: false }
];
export const liveSocial = () => SOCIAL.filter(s => s.live);
// Legal identity, shown in the privacy policy and terms. Fill these in before launch (see docs/LAUNCH_PLAN.md, week 1):
// while any is empty, both pages show a "draft" notice.
export const LEGAL = {
  company: '',        // e.g. "Studywise Learning Ltd"
  companyNumber: '',  // Companies House number
  address: '',        // registered office address
  ico: '',            // ICO data protection registration number (ico.org.uk/registration)
  host: ''            // where the server and database run, e.g. "DigitalOcean (London data centre)"
};
