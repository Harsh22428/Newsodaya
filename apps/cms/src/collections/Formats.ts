import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove, isStaff } from '../access'
import { languageField, slugField } from '../fields/shared'

/**
 * वेब स्टोरी — a tap-through sequence of full-screen picture slides.
 *
 * Its own collection rather than an article format: a story has no body, its
 * slides are the content, and it is published as an AMP story at
 * /web-stories/<slug>, which Google surfaces in Discover as a separate card
 * type from articles.
 */
export const WebStories: CollectionConfig = {
  slug: 'web-stories',
  labels: { singular: 'Web Story', plural: 'वेब स्टोरीज़' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'publishedAt'],
    group: 'Content',
  },
  access: { read: anyone, create: isStaff, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 90 },
    slugField({ description: 'URL is /web-stories/<slug>.' }),
    {
      name: 'cover',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'Portrait works best. Shown on the listing and as slide one.' },
    },
    {
      name: 'slides',
      type: 'array',
      minRows: 4,
      maxRows: 20,
      required: true,
      admin: { description: 'Four to twenty slides. One idea per slide.' },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'heading', type: 'text', maxLength: 90 },
        { name: 'caption', type: 'textarea', maxLength: 200 },
      ],
    },
    languageField,
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Leave empty to keep it unpublished.',
      },
    },
  ],
}

/**
 * आज का क्विज़ — one question a day.
 *
 * Dated, not drafted: the question for a day goes live on that date, and the
 * site shows the newest one that is not in the future. The answer is sent to
 * the browser with the question; this is a habit feature, not an exam.
 */
export const Quizzes: CollectionConfig = {
  slug: 'quizzes',
  labels: { singular: 'Quiz', plural: 'क्विज़' },
  admin: { useAsTitle: 'question', defaultColumns: ['question', 'date'], group: 'Content' },
  access: { read: anyone, create: isStaff, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: '-date',
  fields: [
    { name: 'question', type: 'text', required: true, maxLength: 200 },
    {
      name: 'options',
      type: 'array',
      minRows: 2,
      maxRows: 4,
      required: true,
      fields: [{ name: 'text', type: 'text', required: true, maxLength: 80 }],
    },
    {
      name: 'answerIndex',
      type: 'number',
      required: true,
      min: 0,
      max: 3,
      admin: { description: 'Which option is right: 0 for the first, 1 for the second…' },
    },
    {
      name: 'explanation',
      type: 'textarea',
      maxLength: 300,
      admin: { description: 'Shown after the reader answers. One or two lines.' },
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
    },
    languageField,
  ],
}
