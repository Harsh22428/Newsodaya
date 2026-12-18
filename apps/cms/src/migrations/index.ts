import * as migration_20260818_201544_initial from './20260818_201544_initial'
import * as migration_20261010_082959_ui_review_formats from './20261010_082959_ui_review_formats'
import * as migration_20261028_120000_english_nav_labels from './20261028_120000_english_nav_labels'
import * as migration_20261101_175804_cartoons from './20261101_175804_cartoons'
import * as migration_20261110_010000_media_storage_prefix from './20261110_010000_media_storage_prefix'
import * as migration_20261123_120000_horoscope_editions from './20261123_120000_horoscope_editions'
import * as migration_20261124_120000_horoscope_sign_publication from './20261124_120000_horoscope_sign_publication'
import * as migration_20261207_120000_official_social_links from './20261207_120000_official_social_links'
import * as migration_20261218_120000_short_news_description from './20261218_120000_short_news_description'
import * as migration_20261218_120100_cartoon_publish_time from './20261218_120100_cartoon_publish_time'
import * as migration_20261218_120200_staff_profile_photos from './20261218_120200_staff_profile_photos'

export const migrations = [
  {
    up: migration_20260818_201544_initial.up,
    down: migration_20260818_201544_initial.down,
    name: '20260818_201544_initial',
  },
  {
    up: migration_20261010_082959_ui_review_formats.up,
    down: migration_20261010_082959_ui_review_formats.down,
    name: '20261010_082959_ui_review_formats',
  },
  {
    up: migration_20261028_120000_english_nav_labels.up,
    down: migration_20261028_120000_english_nav_labels.down,
    name: '20261028_120000_english_nav_labels',
  },
  {
    up: migration_20261101_175804_cartoons.up,
    down: migration_20261101_175804_cartoons.down,
    name: '20261101_175804_cartoons',
  },
  {
    up: migration_20261110_010000_media_storage_prefix.up,
    down: migration_20261110_010000_media_storage_prefix.down,
    name: '20261110_010000_media_storage_prefix',
  },
  {
    up: migration_20261123_120000_horoscope_editions.up,
    down: migration_20261123_120000_horoscope_editions.down,
    name: '20261123_120000_horoscope_editions',
  },
  {
    up: migration_20261124_120000_horoscope_sign_publication.up,
    down: migration_20261124_120000_horoscope_sign_publication.down,
    name: '20261124_120000_horoscope_sign_publication',
  },
  {
    up: migration_20261207_120000_official_social_links.up,
    down: migration_20261207_120000_official_social_links.down,
    name: '20261207_120000_official_social_links',
  },
  {
    up: migration_20261218_120000_short_news_description.up,
    down: migration_20261218_120000_short_news_description.down,
    name: '20261218_120000_short_news_description',
  },
  {
    up: migration_20261218_120100_cartoon_publish_time.up,
    down: migration_20261218_120100_cartoon_publish_time.down,
    name: '20261218_120100_cartoon_publish_time',
  },
  {
    up: migration_20261218_120200_staff_profile_photos.up,
    down: migration_20261218_120200_staff_profile_photos.down,
    name: '20261218_120200_staff_profile_photos',
  },
]
