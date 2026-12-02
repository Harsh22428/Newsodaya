import { ValidationError } from 'payload'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook } from 'payload'
import { isEditorOrAbove } from '../access'
import type { Article } from '../payload-types'

export const prepareHomepageLead: CollectionBeforeChangeHook<Article> = ({ data, req, context }) => {
  if (data._status !== 'published' || data.setAsHomepageLead !== true) return data

  data.setAsHomepageLead = false
  if (!isEditorOrAbove({ req })) return data

  if (data.publishedAt && Date.parse(data.publishedAt) > Date.now()) {
    throw new ValidationError({
      collection: 'articles',
      errors: [
        {
          path: 'setAsHomepageLead',
          message: 'शेड्यूल करने के लिए यह विकल्प हटाएँ। लेख लाइव होने पर उसे होम लेआउट में चुनें।',
        },
      ],
      req,
    })
  }

  context.homepageLeadField = data.language === 'en' ? 'leadStoryEn' : 'leadStory'
  return data
}

export const applyHomepageLead: CollectionAfterChangeHook<Article> = async ({ doc, req, context }) => {
  const field = context.homepageLeadField
  if (field !== 'leadStory' && field !== 'leadStoryEn') return doc
  delete context.homepageLeadField
  if (!isEditorOrAbove({ req })) return doc

  // Write only the selected slot in the same transaction as the article.
  await req.payload.db.updateGlobal({
    slug: 'site-config',
    data: { [field]: doc.id, updatedAt: new Date().toISOString() },
    req,
    returning: false,
  })

  return doc
}
