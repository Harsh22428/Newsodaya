/* Payload admin root layout. Generated shape from create-payload-app. */
import type { ServerFunctionClient } from 'payload'
import config from '@payload-config'
import { RootLayout, handleServerFunctions } from '@payloadcms/next/layouts'
import { importMap } from './admin/importMap.js'
import React from 'react'

import '@payloadcms/next/css'
// The Newsodaya admin theme. MUST come after Payload's own sheet -- it
// overrides --color-base-* and a handful of component rules, and CSS order
// is the only thing making those win. Plain .css rather than the .scss
// create-payload-app scaffolds: nothing in it needs a SCSS feature, and
// `sass` is not a dependency of this app.
import './custom.css'
import { sans, serif } from './fonts'

type Args = { children: React.ReactNode }

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({ ...args, config, importMap })
}

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    htmlProps={{ className: `${sans.variable} ${serif.variable}` }}
    importMap={importMap}
    serverFunction={serverFunction}
  >
    {children}
  </RootLayout>
)

export default Layout
