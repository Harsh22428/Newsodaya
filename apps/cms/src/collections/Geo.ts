import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { bilingualName, slugField } from '../fields/shared'

/**
 * state -> district -> city, seeded from LGD (lgdirectory.gov.in).
 *
 * `lgdCode` is the government-canonical integer and the real identity here.
 * Indian district boundaries change -- districts get carved out and renamed --
 * and the code survives what the name does not. It is also the join key for
 * any census or election data imported later.
 *
 * Slugs are frozen at seed time because they are URLs (/lucknow/).
 */

const lgdCodeField = {
  name: 'lgdCode',
  type: 'number' as const,
  unique: true,
  index: true,
  admin: {
    position: 'sidebar' as const,
    description: 'Local Government Directory code. The stable identity — do not edit.',
  },
}

export const States: CollectionConfig = {
  slug: 'states',
  labels: { singular: 'State', plural: 'राज्य' },
  admin: { useAsTitle: 'name_hi', defaultColumns: ['name_hi', 'name_en', 'slug'], group: 'Geo' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: 'name_en',
  fields: [
    // name_hi is not required: LGD ships English, and machine-transliterating
    // district names produces text editors can see is wrong. Curated Hindi
    // gets filled in per-state as the newsroom expands.
    ...bilingualName({ required: false }),
    slugField(),
    lgdCodeField,
    { name: 'isUnionTerritory', type: 'checkbox', defaultValue: false },
  ],
}

export const Districts: CollectionConfig = {
  slug: 'districts',
  labels: { singular: 'District', plural: 'ज़िला' },
  admin: { useAsTitle: 'name_en', defaultColumns: ['name_en', 'name_hi', 'state'], group: 'Geo' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: 'name_en',
  fields: [
    ...bilingualName({ required: false }),
    slugField({ unique: false }),
    lgdCodeField,
    { name: 'state', type: 'relationship', relationTo: 'states', required: true, index: true },
  ],
}

export const Cities: CollectionConfig = {
  slug: 'cities',
  labels: { singular: 'City', plural: 'शहर' },
  admin: { useAsTitle: 'name_en', defaultColumns: ['name_en', 'name_hi', 'district'], group: 'Geo' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: 'name_en',
  fields: [
    ...bilingualName({ required: false }),
    // City slugs sit at the URL root (/lucknow/) alongside section slugs, so
    // they must be globally unique and must never collide with a reserved
    // word. The web app keeps the reserved list; this keeps them unique.
    slugField({ description: 'Sits at the URL root, e.g. /lucknow/. Must be globally unique.' }),
    lgdCodeField,
    { name: 'district', type: 'relationship', relationTo: 'districts', required: true, index: true },
    { name: 'state', type: 'relationship', relationTo: 'states', required: true, index: true },
    {
      type: 'row',
      fields: [
        { name: 'lat', type: 'number', admin: { width: '50%' } },
        { name: 'lng', type: 'number', admin: { width: '50%' } },
      ],
    },
    {
      name: 'isPopular',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar', description: 'Surfaced at the top of the city picker.' },
    },
  ],
}
