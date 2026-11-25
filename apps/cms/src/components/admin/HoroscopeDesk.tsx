import { Gutter, SetStepNav } from '@payloadcms/ui'
import type { ListViewServerProps } from 'payload'
import { HoroscopeEditor } from './HoroscopeEditor'

const steps = [{ label: 'राशिफल' }]

export function HoroscopeDesk({ hasCreatePermission, payload }: ListViewServerProps) {
  return (
    <Gutter className="nd-rashifal">
      <SetStepNav nav={steps} />
      <h1 className="list-header__title">दैनिक राशिफल</h1>
      <p className="nd-rashifal__intro">
        राशि चुनें, फिर आज से अगले 7 दिनों में जिस तारीख का राशिफल लिखना है, उसे खोलें।
      </p>
      <HoroscopeEditor
        apiURL={`${payload.config.routes.api}/horoscope`}
        canEdit={hasCreatePermission}
        initialTime={Date.now()}
      />
    </Gutter>
  )
}
