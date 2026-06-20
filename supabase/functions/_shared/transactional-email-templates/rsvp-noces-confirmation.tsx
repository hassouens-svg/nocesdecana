import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  guestName?: string
  partner1?: string
  partner2?: string
  weddingDate?: string
  venueName?: string
  venueAddress?: string
  tableLabel?: string
  personalCode?: string
  qrUrl?: string
  coverPhotoUrl?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const RsvpNocesConfirmation = ({
  guestName = 'Cher invité',
  partner1 = '',
  partner2 = '',
  weddingDate = '',
  venueName = '',
  venueAddress = '',
  tableLabel = '',
  personalCode = '',
  qrUrl = '',
  coverPhotoUrl = '',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>Confirmation de votre présence au mariage de {couple}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: ivory }}>
          {coverPhotoUrl && (
            <Section style={{ padding: 0 }}>
              <Img src={coverPhotoUrl} alt={couple} width="600" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover', maxHeight: '320px' }} />
            </Section>
          )}
          <Section style={{ padding: '32px 32px 8px', textAlign: 'center' as const }}>
            <Text style={{ color: gold, fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase' as const, margin: '0 0 12px' }}>Noces de Cana</Text>
            <Heading style={{ fontSize: '34px', color: soft, margin: '0 0 4px', fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '60px', height: '1px', backgroundColor: gold, margin: '20px auto' }} />
            <Text style={{ color: soft, fontSize: '14px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Confirmation de présence</Text>
          </Section>

          <Section style={{ padding: '24px 32px' }}>
            <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.7' }}>Bonjour {guestName},</Text>
            <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.7' }}>
              Nous avons bien reçu votre confirmation et sommes ravis de vous accueillir à notre mariage. Voici les détails :
            </Text>
            <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}33`, padding: '20px', margin: '20px 0' }}>
              {weddingDate && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Date :</strong> {weddingDate}</Text>}
              {venueName && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Lieu :</strong> {venueName}</Text>}
              {venueAddress && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Adresse :</strong> {venueAddress}</Text>}
              {tableLabel && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Votre table :</strong> {tableLabel}</Text>}
            </div>

            {personalCode && (
              <div style={{ textAlign: 'center' as const, padding: '20px', backgroundColor: soft, color: ivory, margin: '20px 0' }}>
                <Text style={{ fontSize: '10px', letterSpacing: '3px', textTransform: 'uppercase' as const, color: gold, margin: '0 0 6px' }}>Votre identifiant personnel</Text>
                <Text style={{ fontSize: '22px', fontFamily: 'monospace', letterSpacing: '3px', color: ivory, margin: 0 }}>{personalCode}</Text>
                <Text style={{ fontSize: '11px', color: '#ccc', margin: '8px 0 0' }}>À présenter le jour J pour votre check-in.</Text>
              </div>
            )}

            {qrUrl && (
              <div style={{ textAlign: 'center' as const, margin: '24px 0' }}>
                <Img src={qrUrl} alt="QR code de check-in" width="180" height="180" style={{ margin: '0 auto', border: `4px solid ${ivory}` }} />
                <Text style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>Présentez ce QR code à l'accueil</Text>
              </div>
            )}
          </Section>

          <Hr style={{ borderColor: `${gold}44`, margin: '0 32px' }} />
          <Section style={{ padding: '20px 32px', textAlign: 'center' as const }}>
            <Text style={{ fontSize: '13px', color: '#888', fontStyle: 'italic' as const }}>Avec toute notre gratitude,<br />{couple}</Text>
            <Text style={{ fontSize: '10px', color: '#aaa', letterSpacing: '2px', textTransform: 'uppercase' as const, marginTop: '16px' }}>Envoyé via Noces de Cana</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: RsvpNocesConfirmation,
  displayName: 'RSVP Noces de Cana',
  subject: (data: Props) => `Confirmation — Mariage de ${[data?.partner1, data?.partner2].filter(Boolean).join(' & ') || 'nos mariés'}`,
  previewData: {
    guestName: 'Marie Dupont',
    partner1: 'Claire',
    partner2: 'Julien',
    weddingDate: 'Samedi 14 juin 2026',
    venueName: 'Château des Fleurs',
    venueAddress: '12 rue des Vignes, Paris',
    tableLabel: 'Table 5',
    personalCode: 'NDC-A3F9K2',
    qrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=NDC-A3F9K2',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
  },
} satisfies TemplateEntry
