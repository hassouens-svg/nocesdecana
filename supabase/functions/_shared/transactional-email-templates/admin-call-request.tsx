import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  preferredDate?: string
  preferredSlot?: string
  message?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const AdminCallRequestEmail = ({
  firstName = '',
  lastName = '',
  email = '',
  phone = '',
  preferredDate = '',
  preferredSlot = '',
  message = '',
}: Props) => {
  const name = [firstName, lastName].filter(Boolean).join(' ')
  return (
    <Html lang="fr">
      <Head />
      <Preview>{`Nouvelle demande d'échange : ${name}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="140" height="140" style={{ margin: '0 auto 12px', display: 'block' }} />
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>
              Demande d'échange — Accompagnement
            </Text>
          </Section>

          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            Un visiteur souhaite <strong>réserver un créneau</strong> pour échanger avec l'équipe au sujet de son mariage.
          </Text>

          <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
            <Text style={{ fontSize: '18px', color: soft, margin: '0 0 10px', fontWeight: 600 }}>{name}</Text>
            <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}><strong>Email :</strong> {email}</Text>
            {phone && <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}><strong>Téléphone :</strong> {phone}</Text>}
            <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}>
              <strong>Créneau souhaité :</strong> {preferredDate}{preferredSlot ? ` à ${preferredSlot}` : ''}
            </Text>
            {message && (
              <Text style={{ fontSize: '14px', color: '#444', margin: '12px 0 0', lineHeight: '1.6', fontStyle: 'italic' as const }}>
                « {message} »
              </Text>
            )}
          </div>

          <Text style={{ fontSize: '14px', color: '#444', lineHeight: '1.6' }}>
            Retrouvez et gérez cette demande dans l'administration, onglet <strong>Demandes d'échange</strong>.
          </Text>

          <Hr style={{ borderColor: `${gold}44`, margin: '24px 0 16px' }} />
          <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, fontStyle: 'italic' as const }}>
            Notification automatique — Noces de Cana
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: AdminCallRequestEmail,
  displayName: 'Admin — demande d\u2019échange',
  subject: (d: Props) => `Nouvelle demande d'échange : ${[d?.firstName, d?.lastName].filter(Boolean).join(' ') || 'un visiteur'}`,
  previewData: {
    firstName: 'Claire',
    lastName: 'Dubois',
    email: 'claire@example.com',
    phone: '06 12 34 56 78',
    preferredDate: '2026-08-20',
    preferredSlot: '14:00',
    message: 'Nous aimerions être accompagnés pour la coordination du Jour J.',
  },
} satisfies TemplateEntry
