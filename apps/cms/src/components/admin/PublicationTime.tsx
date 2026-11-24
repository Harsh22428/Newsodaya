'use client'

import { FieldError, FieldLabel, PublishButton, useField, useFormFields } from '@payloadcms/ui'
import type { DateFieldClientProps, TextFieldClientProps } from 'payload'
import { fromIstDateTime, istDateTime } from '../../fields/publicationTime'

function PublicationTimeField({
  field,
  path,
  readOnly,
  editionDay,
}: DateFieldClientProps & { editionDay?: string | null }) {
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
        min={editionDay ? `${editionDay}T00:00` : undefined}
        max={editionDay ? `${editionDay}T23:59` : undefined}
        disabled={readOnly || editionDay === null}
        onChange={(event) =>
          setValue(event.target.value ? fromIstDateTime(event.target.value) : null)
        }
      />
      <p className="field-description" id={helpId}>
        {editionDay !== undefined
          ? 'समय IST में है। तय समय पर इस तारीख की सभी राशियाँ दिखेंगी। समय हटाकर सहेजने से प्रकाशन रुक जाएगा।'
          : 'समय IST में है। बाद में प्रकाशित करने के लिए तारीख और समय चुनें, फिर शेड्यूल करें। अभी प्रकाशित करने के लिए समय खाली छोड़ें।'}
      </p>
      {!readOnly && (local || editionDay) && (
        <div className="publication-time__actions">
          {editionDay && (
            <button type="button" onClick={() => setValue(fromIstDateTime(`${editionDay}T05:00`))}>
              सुबह 5:00 बजे रखें (IST)
            </button>
          )}
          {local && (
            <button type="button" onClick={() => setValue(null)}>
              समय हटाएँ
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function ArticlePublicationTime(props: DateFieldClientProps) {
  return <PublicationTimeField {...props} />
}

export function ArticlePublishButton() {
  const value = useFormFields(([fields]) => fields.publishedAt?.value)
  const future = typeof value === 'string' && Date.parse(value) > Date.now()

  return <PublishButton label={future ? 'शेड्यूल करें' : 'प्रकाशित करें'} />
}

export function EditionPublicationTime(props: DateFieldClientProps) {
  const date = useFormFields(([fields]) => fields.date?.value)
  return (
    <PublicationTimeField {...props} editionDay={typeof date === 'string' && date ? date : null} />
  )
}

export function EditionDateField({ field, path, readOnly }: TextFieldClientProps) {
  const { value, setValue, showError } = useField<string>({ path })
  return (
    <div className="field-type publication-time">
      <FieldLabel label={field.label} path={path} required />
      <FieldError path={path} showError={showError} />
      <input
        id={`field-${path}`}
        aria-invalid={showError || undefined}
        type="date"
        value={value ?? ''}
        disabled={readOnly}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  )
}
