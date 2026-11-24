import type { DefaultServerCellComponentProps } from 'payload'
import { istDateTime } from '../../fields/publicationTime'

export function EditionPublicationStatus({ cellData }: DefaultServerCellComponentProps) {
  if (typeof cellData !== 'string') return <span>ड्राफ़्ट</span>
  const release = new Date(cellData)
  return (
    <span>
      {release.getTime() > Date.now() ? 'शेड्यूल्ड' : 'प्रकाशित'} ·{' '}
      <time dateTime={cellData}>{istDateTime(release).replace('T', ' ')} IST</time>
    </span>
  )
}
