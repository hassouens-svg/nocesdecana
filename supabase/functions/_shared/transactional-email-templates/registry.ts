import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: any) => string)
  displayName?: string
  previewData?: Record<string, unknown>
  to?: string | ((data: any) => string)
}

import { template as rsvpConfirmation } from './rsvp-confirmation.tsx'
import { template as rsvpNocesConfirmation } from './rsvp-noces-confirmation.tsx'
import { template as taskAssigned } from './task-assigned.tsx'
import { template as timelineExport } from './timeline-export.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'rsvp-confirmation': rsvpConfirmation,
  'rsvp-noces-confirmation': rsvpNocesConfirmation,
  'task-assigned': taskAssigned,
  'timeline-export': timelineExport,
}
