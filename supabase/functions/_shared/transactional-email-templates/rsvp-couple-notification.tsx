import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'
import { rsvpSubject } from '../rsvpNotify.ts'

interface Props {
  guestName?: string
  statusLabel?: string
  status?: string
  sideLabel?: string
  guestCount?: number
  companions?: string[]
  partnerNote?: string
  dietary?: string
  message?: string
  conflict?: boolean
  conflictText?: string
  partner1?: string
  partner2?: string
  guestsUrl?: string
  totals?: string
}

const gold = '#B8924A'
const ink = '#1A1A1A'

const Row = ({ label, value }: { label: string; value?: string | number | null }) =>
  value === undefined || value === null || value === '' ? null : (
    <Text style={{ fontSize: '15px', color: ink, margin: '4px 0', lineHeight: '1.5' }}>
      <span style={{ color: '#777' }}>{label} : </span>{String(value)}
    </Text>
  )

const RsvpCoupleNotification = ({
  guestName = 'Un invité', statusLabel = '', sideLabel = '', guestCount, companions = [], partnerNote = '', dietary = '',
  message = '', conflict = false, conflictText = '', partner1 = '', partner2 = '', guestsUrl = 'https://nocesdecana.app/dashboard/invites', totals = '',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ')
  return (
    <Html lang="fr" dir="ltr">
      <Head />
      <Preview>{`${guestName} — ${statusLabel}${sideLabel ? ` · ${sideLabel}` : ''}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', padding: '28px 24px' }}>
          <Text style={{ fontSize: '15px', color: ink, margin: '0 0 14px' }}>Bonjour {couple || 'à vous deux'},</Text>
          <Heading style={{ fontSize: '20px', color: ink, margin: '0 0 6px', fontWeight: 600 }}>{guestName} vient de répondre à votre invitation</Heading>
          {sideLabel && <Text style={{ fontSize: '13px', color: gold, margin: '0 0 18px', fontWeight: 600 }}>{sideLabel}</Text>}

          {conflict && (
            <Section style={{ border: '1px solid #E0A458', backgroundColor: '#FFF7EC', padding: '14px 16px', margin: '0 0 18px' }}>
              <Text style={{ fontSize: '14px', color: '#7A4B00', margin: 0, fontWeight: 600 }}>Une vérification est nécessaire</Text>
              <Text style={{ fontSize: '14px', color: '#7A4B00', margin: '6px 0 0', lineHeight: '1.5' }}>{conflictText}</Text>
            </Section>
          )}

          <Section style={{ borderLeft: `3px solid ${gold}`, padding: '4px 0 4px 14px', margin: '0 0 18px' }}>
            <Row label="Réponse" value={statusLabel} />
            <Row label="Nombre de personnes" value={guestCount && guestCount > 0 ? guestCount : null} />
            <Row label="Conjoint·e" value={partnerNote} />
            <Row label="Accompagnants" value={companions.length ? companions.join(', ') : null} />
            <Row label="Régime alimentaire" value={dietary} />
          </Section>

          {message && (
            <Text style={{ fontSize: '15px', color: '#444', fontStyle: 'italic' as const, lineHeight: '1.6', margin: '0 0 18px' }}>« {message} »</Text>
          )}

          {totals && <Text style={{ fontSize: '13px', color: '#777', margin: '0 0 18px' }}>{totals}</Text>}

          <Button href={guestsUrl} style={{ backgroundColor: ink, color: '#ffffff', padding: '12px 22px', textDecoration: 'none', fontSize: '14px', borderRadius: '6px' }}>
            {conflict ? 'Vérifier dans ma liste d\u2019invités' : 'Voir ma liste d\u2019invités'}
          </Button>

          <Hr style={{ borderColor: '#eeeeee', margin: '26px 0 12px' }} />
          <Text style={{ fontSize: '12px', color: '#999', margin: 0 }}>
            Vous recevez ce mail car votre adresse est enregistrée dans les paramètres de votre mariage sur Noces de Cana.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: RsvpCoupleNotification,
  displayName: 'Nouvelle réponse (mariés)',
  subject: (d: Props) => rsvpSubject(d?.guestName || 'Un invité', d?.status, d?.sideLabel || 'Côté non précisé', !!d?.conflict),
  previewData: {
    guestName: 'Marie Kodjo', status: 'yes', statusLabel: 'Sera présente', sideLabel: 'Côté Hass', guestCount: 2,
    companions: ['Paul Kodjo (conjoint)'], dietary: 'Végétarien', message: 'Tellement heureuse pour vous !',
    conflict: true, conflictText: 'Cette réponse porte le même nom de famille que « Marc Kodjo ». Vérifiez s\u2019il s\u2019agit de la même personne.',
    partner1: 'Emmanuella', partner2: 'Hass', totals: '42 présents confirmés sur 120 invités',
  },
} satisfies TemplateEntry
