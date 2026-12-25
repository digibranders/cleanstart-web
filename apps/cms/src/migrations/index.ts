import * as migration_20260602_050520_initial_baseline from './20260602_050520_initial_baseline';
import * as migration_20260602_095540_remove_brevo from './20260602_095540_remove_brevo';
import * as migration_20260602_115320_add_hubspot_form_guid from './20260602_115320_add_hubspot_form_guid';
import * as migration_20260603_081714_add_careers_collections from './20260603_081714_add_careers_collections';
import * as migration_20260603_092035_add_job_location_snapshot from './20260603_092035_add_job_location_snapshot';
import * as migration_20260603_095034_add_case_studies from './20260603_095034_add_case_studies';
import * as migration_20260603_100302_consent_log from './20260603_100302_consent_log';
import * as migration_20260603_120148_add_partner_applications from './20260603_120148_add_partner_applications';
import * as migration_20260604_045219_add_guide_journey_nav from './20260604_045219_add_guide_journey_nav';
import * as migration_20260604_052913_add_job_experience_range from './20260604_052913_add_job_experience_range';
import * as migration_20260604_063039_add_application_extra_fields from './20260604_063039_add_application_extra_fields';
import * as migration_20260605_094837_add_legal_documents from './20260605_094837_add_legal_documents';
import * as migration_20260608_114736_add_news_featured from './20260608_114736_add_news_featured';
import * as migration_20260608_121245_add_event_country from './20260608_121245_add_event_country';
import * as migration_20260608_140513_add_news_region from './20260608_140513_add_news_region';
import * as migration_20260608_144837_add_kb_category_display_order from './20260608_144837_add_kb_category_display_order';
import * as migration_20260608_153417_add_kb_video_url from './20260608_153417_add_kb_video_url';
import * as migration_20260610_085422_add_users_api_key from './20260610_085422_add_users_api_key';
import * as migration_20260611_061406_add_seo_keywords from './20260611_061406_add_seo_keywords';
import * as migration_20260619_120000_fix_kb_internal_links from './20260619_120000_fix_kb_internal_links';
import * as migration_20260619_130000_unlink_broken_blog_guide_links from './20260619_130000_unlink_broken_blog_guide_links';
import * as migration_20260619_140000_unlink_broken_kb_links from './20260619_140000_unlink_broken_kb_links';
import * as migration_20260619_150000_add_impact_stats_global from './20260619_150000_add_impact_stats_global';
import * as migration_20260622_065936_add_page_registry from './20260622_065936_add_page_registry';
import * as migration_20260622_071500_add_seo_role from './20260622_071500_add_seo_role';
import * as migration_20260622_130000_change_news_region_values from './20260622_130000_change_news_region_values';
import * as migration_20260622_170000_add_page_registry_order from './20260622_170000_add_page_registry_order';
import * as migration_20260622_180000_add_page_registry_schema_history from './20260622_180000_add_page_registry_schema_history';
import * as migration_20260622_190000_add_page_registry_web_page_type from './20260622_190000_add_page_registry_web_page_type';
import * as migration_20260622_200000_add_seo_schema_history from './20260622_200000_add_seo_schema_history';
import * as migration_20260622_210000_add_seo_defaults_additional_schema from './20260622_210000_add_seo_defaults_additional_schema';
import * as migration_20260622_220000_remove_podcast_page_global from './20260622_220000_remove_podcast_page_global';

import * as migration_20260622_230000_add_seo_defaults_organization_fields from './20260622_230000_add_seo_defaults_organization_fields';

import * as migration_20260622_240000_retire_dead_globals_and_fields from './20260622_240000_retire_dead_globals_and_fields';

import * as migration_20260622_250000_merge_spotlights from './20260622_250000_merge_spotlights';

import * as migration_20260622_260000_drop_seo_defaults_brand_icons from './20260622_260000_drop_seo_defaults_brand_icons';

import * as migration_20260622_270000_drop_site_settings_timezone from './20260622_270000_drop_site_settings_timezone';
import * as migration_20260623_120000_add_deal_registrations from './20260623_120000_add_deal_registrations';
import * as migration_20260623_140000_add_forms_hubspot_subscription_type_id from './20260623_140000_add_forms_hubspot_subscription_type_id';
import * as migration_20260623_160000_add_taxonomy_collections from './20260623_160000_add_taxonomy_collections';
import * as migration_20260623_170000_reapply_taxonomy_collections from './20260623_170000_reapply_taxonomy_collections';
import * as migration_20260624_120000_add_resources_hero_image from './20260624_120000_add_resources_hero_image';
import * as migration_20260625_120000_add_broken_links_details from './20260625_120000_add_broken_links_details';
import * as migration_20260629_120000_drop_guides_legacy_sections_keywords_howto from './20260629_120000_drop_guides_legacy_sections_keywords_howto';
import * as migration_20260629_130000_guides_cover_title from './20260629_130000_guides_cover_title';
import * as migration_20260709_120000_add_media_folder_case_study from './20260709_120000_add_media_folder_case_study';
import * as migration_20260715_120000_add_leads_attribution from './20260715_120000_add_leads_attribution';
import * as migration_20260715_130000_add_hr_events_roles from './20260715_130000_add_hr_events_roles';
import * as migration_20260728_120000_add_email_signatures from './20260728_120000_add_email_signatures';
import * as migration_20260728_180000_add_email_signature_groups from './20260728_180000_add_email_signature_groups';
import * as migration_20260731_120000_add_legal_role from './20260731_120000_add_legal_role';
import * as migration_20260821_120000_faq_answer_richtext from './20260821_120000_faq_answer_richtext';
import * as migration_20260909_120000_add_form_tel_and_business_email from './20260909_120000_add_form_tel_and_business_email';
import * as migration_20260909_180000_add_submission_attribution from './20260909_180000_add_submission_attribution';
import * as migration_20260910_060000_add_missing_job_task_slugs from './20260910_060000_add_missing_job_task_slugs';
import * as migration_20260921_100000_add_case_study_detail_fields from './20260921_100000_add_case_study_detail_fields';
import * as migration_20260921_140000_add_content_updated_at from './20260921_140000_add_content_updated_at';
import * as migration_20260922_090000_add_form_send_download_email from './20260922_090000_add_form_send_download_email';
import * as migration_20261005_090000_add_blog_cta_picks from './20261005_090000_add_blog_cta_picks';
import * as migration_20261023_120000_add_advisories from './20261023_120000_add_advisories';
import * as migration_20261027_120000_advisories_structured_fields from './20261027_120000_advisories_structured_fields';
import * as migration_20261028_120000_advisories_cover_title from './20261028_120000_advisories_cover_title';
import * as migration_20261026_120000_add_missing_job_log_task_slugs from './20261026_120000_add_missing_job_log_task_slugs';
import * as migration_20261031_100000_add_videos from './20261031_100000_add_videos';
import * as migration_20261102_120000_advisories_cta_picks from './20261102_120000_advisories_cta_picks';
import * as migration_20261123_100000_departments_editable from './20261123_100000_departments_editable';
import * as migration_20261125_100000_add_event_pages from './20261125_100000_add_event_pages';
import * as migration_20261125_130000_event_pages_drafts from './20261125_130000_event_pages_drafts';
import * as migration_20261127_100000_guides_blogs_video_url from './20261127_100000_guides_blogs_video_url';
import * as migration_20261224_170000_add_retry_hr_email_task_slug from './20261224_170000_add_retry_hr_email_task_slug';
import * as migration_20261225_100000_career_applications_resume_nullable from './20261225_100000_career_applications_resume_nullable';
import * as migration_20261225_110000_career_applications_screening from './20261225_110000_career_applications_screening';

export const migrations = [
  {
    up: migration_20260602_050520_initial_baseline.up,
    down: migration_20260602_050520_initial_baseline.down,
    name: '20260602_050520_initial_baseline',
  },
  {
    up: migration_20260602_095540_remove_brevo.up,
    down: migration_20260602_095540_remove_brevo.down,
    name: '20260602_095540_remove_brevo',
  },
  {
    up: migration_20260602_115320_add_hubspot_form_guid.up,
    down: migration_20260602_115320_add_hubspot_form_guid.down,
    name: '20260602_115320_add_hubspot_form_guid',
  },
  {
    up: migration_20260603_081714_add_careers_collections.up,
    down: migration_20260603_081714_add_careers_collections.down,
    name: '20260603_081714_add_careers_collections',
  },
  {
    up: migration_20260603_092035_add_job_location_snapshot.up,
    down: migration_20260603_092035_add_job_location_snapshot.down,
    name: '20260603_092035_add_job_location_snapshot',
  },
  {
    up: migration_20260603_095034_add_case_studies.up,
    down: migration_20260603_095034_add_case_studies.down,
    name: '20260603_095034_add_case_studies',
  },
  {
    up: migration_20260603_100302_consent_log.up,
    down: migration_20260603_100302_consent_log.down,
    name: '20260603_100302_consent_log',
  },
  {
    up: migration_20260603_120148_add_partner_applications.up,
    down: migration_20260603_120148_add_partner_applications.down,
    name: '20260603_120148_add_partner_applications',
  },
  {
    up: migration_20260604_045219_add_guide_journey_nav.up,
    down: migration_20260604_045219_add_guide_journey_nav.down,
    name: '20260604_045219_add_guide_journey_nav',
  },
  {
    up: migration_20260604_052913_add_job_experience_range.up,
    down: migration_20260604_052913_add_job_experience_range.down,
    name: '20260604_052913_add_job_experience_range',
  },
  {
    up: migration_20260604_063039_add_application_extra_fields.up,
    down: migration_20260604_063039_add_application_extra_fields.down,
    name: '20260604_063039_add_application_extra_fields',
  },
  {
    up: migration_20260605_094837_add_legal_documents.up,
    down: migration_20260605_094837_add_legal_documents.down,
    name: '20260605_094837_add_legal_documents',
  },
  {
    up: migration_20260608_114736_add_news_featured.up,
    down: migration_20260608_114736_add_news_featured.down,
    name: '20260608_114736_add_news_featured',
  },
  {
    up: migration_20260608_121245_add_event_country.up,
    down: migration_20260608_121245_add_event_country.down,
    name: '20260608_121245_add_event_country',
  },
  {
    up: migration_20260608_140513_add_news_region.up,
    down: migration_20260608_140513_add_news_region.down,
    name: '20260608_140513_add_news_region',
  },
  {
    up: migration_20260608_144837_add_kb_category_display_order.up,
    down: migration_20260608_144837_add_kb_category_display_order.down,
    name: '20260608_144837_add_kb_category_display_order',
  },
  {
    up: migration_20260608_153417_add_kb_video_url.up,
    down: migration_20260608_153417_add_kb_video_url.down,
    name: '20260608_153417_add_kb_video_url',
  },
  {
    up: migration_20260610_085422_add_users_api_key.up,
    down: migration_20260610_085422_add_users_api_key.down,
    name: '20260610_085422_add_users_api_key',
  },
  {
    up: migration_20260611_061406_add_seo_keywords.up,
    down: migration_20260611_061406_add_seo_keywords.down,
    name: '20260611_061406_add_seo_keywords',
  },
  {
    up: migration_20260619_120000_fix_kb_internal_links.up,
    down: migration_20260619_120000_fix_kb_internal_links.down,
    name: '20260619_120000_fix_kb_internal_links',
  },
  {
    up: migration_20260619_130000_unlink_broken_blog_guide_links.up,
    down: migration_20260619_130000_unlink_broken_blog_guide_links.down,
    name: '20260619_130000_unlink_broken_blog_guide_links',
  },
  {
    up: migration_20260619_140000_unlink_broken_kb_links.up,
    down: migration_20260619_140000_unlink_broken_kb_links.down,
    name: '20260619_140000_unlink_broken_kb_links',
  },
  {
    up: migration_20260619_150000_add_impact_stats_global.up,
    down: migration_20260619_150000_add_impact_stats_global.down,
    name: '20260619_150000_add_impact_stats_global',
  },
  {
    up: migration_20260622_065936_add_page_registry.up,
    down: migration_20260622_065936_add_page_registry.down,
    name: '20260622_065936_add_page_registry'
  },
  {
    up: migration_20260622_071500_add_seo_role.up,
    down: migration_20260622_071500_add_seo_role.down,
    name: '20260622_071500_add_seo_role',
  },
  {
    up: migration_20260622_130000_change_news_region_values.up,
    down: migration_20260622_130000_change_news_region_values.down,
    name: '20260622_130000_change_news_region_values',
  },
  {
    up: migration_20260622_170000_add_page_registry_order.up,
    down: migration_20260622_170000_add_page_registry_order.down,
    name: '20260622_170000_add_page_registry_order',
  },
  {
    up: migration_20260622_180000_add_page_registry_schema_history.up,
    down: migration_20260622_180000_add_page_registry_schema_history.down,
    name: '20260622_180000_add_page_registry_schema_history',
  },
  {
    up: migration_20260622_190000_add_page_registry_web_page_type.up,
    down: migration_20260622_190000_add_page_registry_web_page_type.down,
    name: '20260622_190000_add_page_registry_web_page_type',
  },
  {
    up: migration_20260622_200000_add_seo_schema_history.up,
    down: migration_20260622_200000_add_seo_schema_history.down,
    name: '20260622_200000_add_seo_schema_history',
  },
  {
    up: migration_20260622_210000_add_seo_defaults_additional_schema.up,
    down: migration_20260622_210000_add_seo_defaults_additional_schema.down,
    name: '20260622_210000_add_seo_defaults_additional_schema',
  },
  {
    up: migration_20260622_220000_remove_podcast_page_global.up,
    down: migration_20260622_220000_remove_podcast_page_global.down,
    name: '20260622_220000_remove_podcast_page_global',
  },
  {
    up: migration_20260622_230000_add_seo_defaults_organization_fields.up,
    down: migration_20260622_230000_add_seo_defaults_organization_fields.down,
    name: '20260622_230000_add_seo_defaults_organization_fields',
  },
  {
    up: migration_20260622_240000_retire_dead_globals_and_fields.up,
    down: migration_20260622_240000_retire_dead_globals_and_fields.down,
    name: '20260622_240000_retire_dead_globals_and_fields',
  },
  {
    up: migration_20260622_250000_merge_spotlights.up,
    down: migration_20260622_250000_merge_spotlights.down,
    name: '20260622_250000_merge_spotlights',
  },
  {
    up: migration_20260622_260000_drop_seo_defaults_brand_icons.up,
    down: migration_20260622_260000_drop_seo_defaults_brand_icons.down,
    name: '20260622_260000_drop_seo_defaults_brand_icons',
  },
  {
    up: migration_20260622_270000_drop_site_settings_timezone.up,
    down: migration_20260622_270000_drop_site_settings_timezone.down,
    name: '20260622_270000_drop_site_settings_timezone',
  },
  {
    up: migration_20260623_120000_add_deal_registrations.up,
    down: migration_20260623_120000_add_deal_registrations.down,
    name: '20260623_120000_add_deal_registrations',
  },
  {
    up: migration_20260623_140000_add_forms_hubspot_subscription_type_id.up,
    down: migration_20260623_140000_add_forms_hubspot_subscription_type_id.down,
    name: '20260623_140000_add_forms_hubspot_subscription_type_id',
  },
  {
    up: migration_20260623_160000_add_taxonomy_collections.up,
    down: migration_20260623_160000_add_taxonomy_collections.down,
    name: '20260623_160000_add_taxonomy_collections',
  },
  {
    up: migration_20260623_170000_reapply_taxonomy_collections.up,
    down: migration_20260623_170000_reapply_taxonomy_collections.down,
    name: '20260623_170000_reapply_taxonomy_collections',
  },
  {
    up: migration_20260624_120000_add_resources_hero_image.up,
    down: migration_20260624_120000_add_resources_hero_image.down,
    name: '20260624_120000_add_resources_hero_image',
  },
  {
    up: migration_20260625_120000_add_broken_links_details.up,
    down: migration_20260625_120000_add_broken_links_details.down,
    name: '20260625_120000_add_broken_links_details',
  },
  {
    up: migration_20260629_120000_drop_guides_legacy_sections_keywords_howto.up,
    down: migration_20260629_120000_drop_guides_legacy_sections_keywords_howto.down,
    name: '20260629_120000_drop_guides_legacy_sections_keywords_howto',
  },
  {
    up: migration_20260629_130000_guides_cover_title.up,
    down: migration_20260629_130000_guides_cover_title.down,
    name: '20260629_130000_guides_cover_title',
  },
  {
    up: migration_20260709_120000_add_media_folder_case_study.up,
    down: migration_20260709_120000_add_media_folder_case_study.down,
    name: '20260709_120000_add_media_folder_case_study',
  },
  {
    up: migration_20260715_120000_add_leads_attribution.up,
    down: migration_20260715_120000_add_leads_attribution.down,
    name: '20260715_120000_add_leads_attribution',
  },
  {
    up: migration_20260715_130000_add_hr_events_roles.up,
    down: migration_20260715_130000_add_hr_events_roles.down,
    name: '20260715_130000_add_hr_events_roles',
  },
  {
    up: migration_20260728_120000_add_email_signatures.up,
    down: migration_20260728_120000_add_email_signatures.down,
    name: '20260728_120000_add_email_signatures',
  },
  {
    up: migration_20260728_180000_add_email_signature_groups.up,
    down: migration_20260728_180000_add_email_signature_groups.down,
    name: '20260728_180000_add_email_signature_groups',
  },
  {
    up: migration_20260731_120000_add_legal_role.up,
    down: migration_20260731_120000_add_legal_role.down,
    name: '20260731_120000_add_legal_role',
  },
  {
    up: migration_20260821_120000_faq_answer_richtext.up,
    down: migration_20260821_120000_faq_answer_richtext.down,
    name: '20260821_120000_faq_answer_richtext',
  },
  {
    up: migration_20260909_120000_add_form_tel_and_business_email.up,
    down: migration_20260909_120000_add_form_tel_and_business_email.down,
    name: '20260909_120000_add_form_tel_and_business_email',
  },
  {
    up: migration_20260909_180000_add_submission_attribution.up,
    down: migration_20260909_180000_add_submission_attribution.down,
    name: '20260909_180000_add_submission_attribution',
  },
  {
    up: migration_20260910_060000_add_missing_job_task_slugs.up,
    down: migration_20260910_060000_add_missing_job_task_slugs.down,
    name: '20260910_060000_add_missing_job_task_slugs',
  },
  {
    up: migration_20260921_100000_add_case_study_detail_fields.up,
    down: migration_20260921_100000_add_case_study_detail_fields.down,
    name: '20260921_100000_add_case_study_detail_fields',
  },
  {
    up: migration_20260921_140000_add_content_updated_at.up,
    down: migration_20260921_140000_add_content_updated_at.down,
    name: '20260921_140000_add_content_updated_at',
  },
  {
    up: migration_20260922_090000_add_form_send_download_email.up,
    down: migration_20260922_090000_add_form_send_download_email.down,
    name: '20260922_090000_add_form_send_download_email',
  },
  {
    up: migration_20261005_090000_add_blog_cta_picks.up,
    down: migration_20261005_090000_add_blog_cta_picks.down,
    name: '20261005_090000_add_blog_cta_picks',
  },
  {
    up: migration_20261023_120000_add_advisories.up,
    down: migration_20261023_120000_add_advisories.down,
    name: '20261023_120000_add_advisories',
  },
  {
    up: migration_20261026_120000_add_missing_job_log_task_slugs.up,
    down: migration_20261026_120000_add_missing_job_log_task_slugs.down,
    name: '20261026_120000_add_missing_job_log_task_slugs',
  },
  {
    up: migration_20261027_120000_advisories_structured_fields.up,
    down: migration_20261027_120000_advisories_structured_fields.down,
    name: '20261027_120000_advisories_structured_fields',
  },
  {
    up: migration_20261028_120000_advisories_cover_title.up,
    down: migration_20261028_120000_advisories_cover_title.down,
    name: '20261028_120000_advisories_cover_title',
  },
  {
    up: migration_20261031_100000_add_videos.up,
    down: migration_20261031_100000_add_videos.down,
    name: '20261031_100000_add_videos',
  },
  {
    up: migration_20261102_120000_advisories_cta_picks.up,
    down: migration_20261102_120000_advisories_cta_picks.down,
    name: '20261102_120000_advisories_cta_picks',
  },
  {
    up: migration_20261123_100000_departments_editable.up,
    down: migration_20261123_100000_departments_editable.down,
    name: '20261123_100000_departments_editable',
  },
  {
    up: migration_20261125_100000_add_event_pages.up,
    down: migration_20261125_100000_add_event_pages.down,
    name: '20261125_100000_add_event_pages',
  },
  {
    up: migration_20261125_130000_event_pages_drafts.up,
    down: migration_20261125_130000_event_pages_drafts.down,
    name: '20261125_130000_event_pages_drafts',
  },
  {
    up: migration_20261127_100000_guides_blogs_video_url.up,
    down: migration_20261127_100000_guides_blogs_video_url.down,
    name: '20261127_100000_guides_blogs_video_url',
  },
  {
    up: migration_20261224_170000_add_retry_hr_email_task_slug.up,
    down: migration_20261224_170000_add_retry_hr_email_task_slug.down,
    name: '20261224_170000_add_retry_hr_email_task_slug',
  },
  {
    up: migration_20261225_100000_career_applications_resume_nullable.up,
    down: migration_20261225_100000_career_applications_resume_nullable.down,
    name: '20261225_100000_career_applications_resume_nullable',
  },
  {
    up: migration_20261225_110000_career_applications_screening.up,
    down: migration_20261225_110000_career_applications_screening.down,
    name: '20261225_110000_career_applications_screening',
  },
];
