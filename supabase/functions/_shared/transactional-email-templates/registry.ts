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
import { template as rsvpCoupleNotification } from './rsvp-couple-notification.tsx'
import { template as taskAssigned } from './task-assigned.tsx'
import { template as timelineExport } from './timeline-export.tsx'
import { template as orgChart } from './org-chart.tsx'
import { template as meetingMinutes } from './meeting-minutes.tsx'
import { template as adminSupportMessage } from './admin-support-message.tsx'
import { template as adminNewSignup } from './admin-new-signup.tsx'
import { template as adminCallRequest } from './admin-call-request.tsx'
import { template as demoStarted } from './demo-started.tsx'
import { template as adminReply } from './admin-reply.tsx'
import { template as collaboratorInvite } from './collaborator-invite.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'rsvp-confirmation': rsvpConfirmation,
  'rsvp-noces-confirmation': rsvpNocesConfirmation,
  'rsvp-couple-notification': rsvpCoupleNotification,
  'task-assigned': taskAssigned,
  'timeline-export': timelineExport,
  'org-chart': orgChart,
  'meeting-minutes': meetingMinutes,
  'admin-support-message': adminSupportMessage,
  'admin-new-signup': adminNewSignup,
  'admin-call-request': adminCallRequest,
  'demo-started': demoStarted,
  'admin-reply': adminReply,
  'collaborator-invite': collaboratorInvite,
}
