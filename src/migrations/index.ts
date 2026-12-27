import * as migration_20260706_134851_initial from './20260706_134851_initial';
import * as migration_20260708_231706_lms_initial from './20260708_231706_lms_initial';
import * as migration_20260726_150000_portfolio_trust from './20260726_150000_portfolio_trust';
import * as migration_20260730_140000_edusuite_saas from './20260730_140000_edusuite_saas';
import * as migration_20260808_170000_show_demo_accounts from './20260808_170000_show_demo_accounts';
import * as migration_20260810_213000_portfolio_brand_assets from './20260810_213000_portfolio_brand_assets';
import * as migration_20260822_093000_icms_home_section_order from './20260822_093000_icms_home_section_order';
import * as migration_20260827_221300_icms_tenant_social_urls from './20260827_221300_icms_tenant_social_urls';
import * as migration_20260906_230000_icms_tenant_navigation from './20260906_230000_icms_tenant_navigation';
import * as migration_20260919_193500_icms_show_public_login from './20260919_193500_icms_show_public_login';
import * as migration_20261103_170000_careers_pipeline from './20261103_170000_careers_pipeline';
import * as migration_20261103_211000_hr_module from './20261103_211000_hr_module';
import * as migration_20261107_093000_hr_payroll_attendance_reviews from './20261107_093000_hr_payroll_attendance_reviews';

export const migrations = [
  {
    up: migration_20260706_134851_initial.up,
    down: migration_20260706_134851_initial.down,
    name: '20260706_134851_initial',
  },
  {
    up: migration_20260708_231706_lms_initial.up,
    down: migration_20260708_231706_lms_initial.down,
    name: '20260708_231706_lms_initial',
  },
  {
    up: migration_20260726_150000_portfolio_trust.up,
    down: migration_20260726_150000_portfolio_trust.down,
    name: '20260726_150000_portfolio_trust',
  },
  {
    up: migration_20260730_140000_edusuite_saas.up,
    down: migration_20260730_140000_edusuite_saas.down,
    name: '20260730_140000_edusuite_saas',
  },
  {
    up: migration_20260808_170000_show_demo_accounts.up,
    down: migration_20260808_170000_show_demo_accounts.down,
    name: '20260808_170000_show_demo_accounts',
  },
  {
    up: migration_20260810_213000_portfolio_brand_assets.up,
    down: migration_20260810_213000_portfolio_brand_assets.down,
    name: '20260810_213000_portfolio_brand_assets',
  },
  {
    up: migration_20260822_093000_icms_home_section_order.up,
    down: migration_20260822_093000_icms_home_section_order.down,
    name: '20260822_093000_icms_home_section_order',
  },
  {
    up: migration_20260827_221300_icms_tenant_social_urls.up,
    down: migration_20260827_221300_icms_tenant_social_urls.down,
    name: '20260827_221300_icms_tenant_social_urls',
  },
  {
    up: migration_20260906_230000_icms_tenant_navigation.up,
    down: migration_20260906_230000_icms_tenant_navigation.down,
    name: '20260906_230000_icms_tenant_navigation',
  },
  {
    up: migration_20260919_193500_icms_show_public_login.up,
    down: migration_20260919_193500_icms_show_public_login.down,
    name: '20260919_193500_icms_show_public_login',
  },
  {
    up: migration_20261103_170000_careers_pipeline.up,
    down: migration_20261103_170000_careers_pipeline.down,
    name: '20261103_170000_careers_pipeline',
  },
  {
    up: migration_20261103_211000_hr_module.up,
    down: migration_20261103_211000_hr_module.down,
    name: '20261103_211000_hr_module',
  },
  {
    up: migration_20261107_093000_hr_payroll_attendance_reviews.up,
    down: migration_20261107_093000_hr_payroll_attendance_reviews.down,
    name: '20261107_093000_hr_payroll_attendance_reviews',
  },
];
