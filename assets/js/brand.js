// Brand details used by the site, the app and every email. Social accounts are listed here once they exist:
// set `live: true` (and check the URL) after creating each account, and it appears in footers and emails.
export const BRAND = { name: 'KitePrep', tagline: '11+ ready. SATs ready. Secondary school ready.', slogan: '11+ ready. SATs ready. Secondary school ready.', support: 'hello@kiteprep.co.uk' };
export const SOCIAL = [
  { key: 'instagram', name: 'Instagram', handle: '@kiteprep', url: 'https://www.instagram.com/kiteprep', live: false },
  { key: 'facebook', name: 'Facebook', handle: 'KitePrep 11+', url: 'https://www.facebook.com/kiteprep', live: false },
  { key: 'tiktok', name: 'TikTok', handle: '@kiteprep', url: 'https://www.tiktok.com/@kiteprep', live: false },
  { key: 'youtube', name: 'YouTube', handle: '@kiteprep', url: 'https://www.youtube.com/@kiteprep', live: false },
  { key: 'x', name: 'X', handle: '@kiteprep', url: 'https://x.com/kiteprep', live: false },
  { key: 'linkedin', name: 'LinkedIn', handle: 'KitePrep', url: 'https://www.linkedin.com/company/kiteprep', live: false },
  { key: 'pinterest', name: 'Pinterest', handle: '@kiteprep', url: 'https://www.pinterest.co.uk/kiteprep', live: false },
  { key: 'threads', name: 'Threads', handle: '@kiteprep', url: 'https://www.threads.net/@kiteprep', live: false }
];
// Shown in every site footer and on the guides: we name exam bodies only to describe which tests we prepare for.
export const INDEPENDENCE = 'KitePrep is independent. We are not affiliated with, endorsed by or connected to CSSE (the Consortium of Selective Schools in Essex), GL Assessment, CEM, ISEB, FSCE, the bodies that run the Kent, Buckinghamshire and Sutton tests, or any school, consortium or local authority. We use these names only to say which tests our practice is designed for. All our questions and practice papers are written by KitePrep and are not past papers.';
export const liveSocial = () => SOCIAL.filter(s => s.live);
// Legal identity, shown in the privacy policy and terms. Fill these in before launch (see docs/LAUNCH_PLAN.md, week 1):
// while any is empty, both pages show a "draft" notice.
export const LEGAL = {
  company: 'ABC Study Prep Ltd', // the registered company that trades as KitePrep (register it at Companies House exactly like this)
  companyNumber: '',  // Companies House number
  address: '',        // registered office address
  ico: '',            // ICO data protection registration number (ico.org.uk/registration)
  host: ''            // where the server and database run, e.g. "DigitalOcean (London data centre)"
};
