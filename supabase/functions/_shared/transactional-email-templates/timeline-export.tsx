import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'
const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

interface Props {
  memberName?: string
  partner1?: string
  partner2?: string
  timelineName?: string
  eventDate?: string
  pdfUrl?: string
}

export const TimelineExportEmail = ({
  memberName = '', partner1 = '', partner2 = '', timelineName = '', eventDate = '', pdfUrl = '',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>{`Déroulé : ${timelineName || 'Jour J'}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="140" height="140" style={{ margin: '0 auto 12px', display: 'block' }} />
            <Heading style={{ fontSize: '26px', color: soft, margin: 0, fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Déroulé du Jour J</Text>
          </Section>
          <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>Bonjour {memberName || 'à vous'},</Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            Voici le déroulé <strong>« {timelineName} »</strong> pour le mariage de <strong>{couple}</strong>{eventDate ? <> — <em>{eventDate}</em></> : null}.
          </Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            Merci de le consulter attentivement et de respecter les créneaux qui vous concernent.
          </Text>
          {pdfUrl && (
            <Section style={{ textAlign: 'center' as const, margin: '24px 0' }}>
              <Button href={pdfUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const, textDecoration: 'none', display: 'inline-block' }}>
                Télécharger le déroulé (PDF)
              </Button>
            </Section>
          )}
          <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, marginTop: '24px' }}>Noces de Cana — Organisation de mariage</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: TimelineExportEmail,
  subject: (d: Props) => `Déroulé : ${d.timelineName || 'Jour J'}`,
  displayName: 'Déroulé Jour J',
  previewData: { memberName: 'Marie', partner1: 'Anna', partner2: 'Pierre', timelineName: 'Cérémonie nuptiale', eventDate: '27 juin 2026', pdfUrl: 'https://example.com/derouler.pdf' },
} satisfies TemplateEntry
