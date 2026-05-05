import * as React from 'npm:react@18.3.1'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Hr,
  Link,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface RsvpConfirmationProps {
  guestName?: string
  coupleNames?: string
  weddingDate?: string
  venueName?: string
  venueAddress?: string
  tableNumber?: string | number
  pdfUrl?: string
  searchUrl?: string
}

export const RsvpConfirmationEmail = ({
  guestName = 'Cher invité',
  coupleNames = 'Les mariés',
  weddingDate = '',
  venueName = '',
  venueAddress = '',
  tableNumber,
  pdfUrl,
  searchUrl,
}: RsvpConfirmationProps) => (
  <Html>
    <Head />
    <Preview>Merci pour votre confirmation au mariage de {coupleNames}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', padding: '40px 24px' }}>
        <Heading style={{ fontSize: '28px', color: '#1a1a1a', textAlign: 'center', marginBottom: '8px' }}>
          {coupleNames}
        </Heading>
        <Text style={{ textAlign: 'center', color: '#888', fontSize: '14px', letterSpacing: '2px', textTransform: 'uppercase' }}>
          Confirmation de présence
        </Text>
        <Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
        <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>
          Bonjour {guestName},
        </Text>
        <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>
          Nous sommes ravis de confirmer votre présence à notre mariage. Voici les détails de l'événement :
        </Text>
        <Section style={{ backgroundColor: '#f9f7f4', padding: '20px', borderRadius: '8px', margin: '20px 0' }}>
          {weddingDate && (
            <Text style={{ margin: '4px 0', color: '#333' }}><strong>Date :</strong> {weddingDate}</Text>
          )}
          {venueName && (
            <Text style={{ margin: '4px 0', color: '#333' }}><strong>Lieu :</strong> {venueName}</Text>
          )}
          {venueAddress && (
            <Text style={{ margin: '4px 0', color: '#333' }}><strong>Adresse :</strong> {venueAddress}</Text>
          )}
          {tableNumber && (
            <Text style={{ margin: '4px 0', color: '#333' }}><strong>Votre table :</strong> {tableNumber}</Text>
          )}
        </Section>
        {pdfUrl && (
          <Section style={{ textAlign: 'center', margin: '32px 0' }}>
            <Link
              href={pdfUrl}
              style={{
                backgroundColor: '#1a1a1a',
                color: '#ffffff',
                padding: '14px 28px',
                borderRadius: '6px',
                textDecoration: 'none',
                display: 'inline-block',
                fontSize: '15px',
              }}
            >
              Télécharger votre invitation PDF
            </Link>
          </Section>
        )}
        {searchUrl && (
          <Text style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
            Le jour J, retrouvez votre table ici : <Link href={searchUrl}>{searchUrl}</Link>
          </Text>
        )}
        <Hr style={{ borderColor: '#e5e5e5', margin: '32px 0 16px' }} />
        <Text style={{ fontSize: '13px', color: '#999', textAlign: 'center' }}>
          À très bientôt,<br />{coupleNames}
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: RsvpConfirmationEmail,
  displayName: 'RSVP Confirmation',
  subject: (data: RsvpConfirmationProps) =>
    `Confirmation - Mariage de ${data?.coupleNames ?? 'nos mariés'}`,
  previewData: {
    guestName: 'Marie Dupont',
    coupleNames: 'Anna & Thomas',
    weddingDate: 'Samedi 15 juin 2026',
    venueName: 'Château des Fleurs',
    venueAddress: '12 rue des Vignes, 75001 Paris',
    tableNumber: 5,
    pdfUrl: 'https://example.com/invitation.pdf',
    searchUrl: 'https://example.com/recherche-table',
  },
} satisfies TemplateEntry
