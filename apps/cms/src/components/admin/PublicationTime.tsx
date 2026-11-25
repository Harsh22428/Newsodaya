'use client'

import { FieldError, FieldLabel, PublishButton, useField, useFormFields } from '@payloadcms/ui'
import type { DateFieldClientProps } from 'payload'
import { fromIstDateTime, istDateTime } from '../../fields/publicationTime'

export function ArticlePublicationTime({ field, path, readOnly }: DateFieldClientProps) {
  const { value, setValue, showError } = useField<string | null>({ path })
  const id = `field-${path}`
  const local = value ? istDateTime(new Date(value)) : ''
  const helpId = `${id}-help`

  return (
    <div className="field-type date-time publication-time">
      <FieldLabel label={field.label} path={path} />
      <FieldError path={path} showError={showError} />
      <input
        aria-describedby={helpId}
        aria-invalid={showError || undefined}
        id={id}
        type="datetime-local"
        value={local}
        disabled={readOnly}
        onChange={(event) =>
          setValue(event.target.value ? fromIstDateTime(event.target.value) : null)
        }
      />
      <p className="field-description" id={helpId}>
        समय IST में है। बाद में प्रकाशित करने के लिए तारीख और समय चुनें, फिर शेड्यूल करें। अभी
        प्रकाशित करने के लिए समय खाली छोड़ें।
      </p>
      {!readOnly && local && (
        <div className="publication-time__actions">
          <button type="button" onClick={() => setValue(null)}>
            समय हटाएँ
          </button>
        </div>
      )}
    </div>
  )
}

export function ArticlePublishButton() {
  const value = useFormFields(([fields]) => fields.publishedAt?.value)
  const future = typeof value === 'string' && Date.parse(value) > Date.now()

  return <PublishButton label={future ? 'शेड्यूल करें' : 'प्रकाशित करें'} />
}
