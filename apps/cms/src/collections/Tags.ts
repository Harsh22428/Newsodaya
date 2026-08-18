import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { bilingualName, slugField } from '../fields/shared'

/** Free-form entities. Also the source of the header's trending chip row. */
export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'टैग' },
  admin: { useAsTitle: 'name_hi', defaultColumns: ['name_hi', 'slug', 'isTrending'], group: 'Taxonomy' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  fields: [
    ...bilingualName(),
    slugField(),
    { name: 'isTrending', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar' } },
    { name: 'trendingRank', type: 'number', admin: { position: 'sidebar' } },
  ],
}
