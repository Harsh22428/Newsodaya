'use client'

import { FieldDescription, FieldLabel, useConfig, useField, useForm } from '@payloadcms/ui'
import type { UploadFieldClientComponent } from 'payload'
import { useState, type ChangeEvent } from 'react'

export const ProfilePictureField: UploadFieldClientComponent = ({ field, path, readOnly }) => {
  const { config } = useConfig()
  const { disabled, setValue, value } = useField<number | null>({ path })
  const { setProcessing } = useForm()
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [changed, setChanged] = useState(false)
  const fieldPath = path ?? field.name
  const inputId = `field-${fieldPath.replaceAll('.', '__')}`
  const status = uploading
    ? 'Uploading photo…'
    : changed
      ? 'Select Save to update your profile.'
      : value != null
        ? 'Profile picture set.'
        : ''

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file || disabled || readOnly || uploading) return

    setError('')
    setUploading(true)
    setProcessing(true)
    try {
      const body = new FormData()
      body.append('file', file)
      body.append('_payload', '{}')
      const response = await fetch(`${config.routes.api}/staff-profile-photos`, {
        body,
        credentials: 'same-origin',
        method: 'POST',
      })
      const result = (await response.json().catch(() => null)) as {
        doc?: { id?: number }
        errors?: { message?: string }[]
      } | null
      if (!response.ok || typeof result?.doc?.id !== 'number') {
        setError(result?.errors?.[0]?.message || 'The photo could not be uploaded.')
        return
      }
      setValue(result.doc.id)
      setChanged(true)
    } catch {
      setError('The photo could not be uploaded. Try again.')
    } finally {
      setUploading(false)
      setProcessing(false)
    }
  }

  return (
    <div className="field-type nd-profile-picture-field">
      <FieldLabel label={field.label} path={fieldPath} />
      {!readOnly && (
        <div className="nd-profile-picture-field__controls">
          <input
            accept="image/jpeg,image/png,image/webp"
            aria-describedby={`${inputId}-formats`}
            disabled={disabled || uploading}
            id={inputId}
            onChange={upload}
            type="file"
          />
          {value != null && (
            <button
              className="nd-action"
              disabled={disabled || uploading}
              onClick={() => {
                setError('')
                setValue(null)
                setChanged(true)
              }}
              type="button"
            >
              Remove photo
            </button>
          )}
        </div>
      )}
      {!readOnly && (
        <div className="field-description" id={`${inputId}-formats`}>
          JPEG, PNG or WebP
        </div>
      )}
      <FieldDescription description={field.admin?.description} path={fieldPath} />
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </div>
  )
}
