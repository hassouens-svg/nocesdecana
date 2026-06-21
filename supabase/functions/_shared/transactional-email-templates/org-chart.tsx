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
  pdfUrl?: string
}

export const OrgChartEmail = ({ memberName = '', partner1 = '', partner2 = '', pdfUrl = '' }: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>Organigramme de l'événement</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="140" height="140" style={{ margin: '0 auto 12px', display: 'block' }} />
            <Heading style={{ fontSize: '26px', color: soft, margin: 0, fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Organigramme de l'événement</Text>
          </Section>
          <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>Bonjour {memberName || 'à vous'},</Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            Veuillez trouver ci-joint l'organigramme complet du mariage de <strong>{couple}</strong>. Vous y retrouverez la direction de l'événement, les directeurs adjoints, ainsi que toutes les équipes avec leurs responsables et membres.
          </Text>
          {pdfUrl && (
            <Section style={{ textAlign: 'center' as const, margin: '24px 0' }}>
              <Button href={pdfUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const, textDecoration: 'none', display: 'inline-block' }}>
                Télécharger l'organigramme (PDF)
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
  component: OrgChartEmail,
  subject: (d: Props) => `Organigramme — ${[d.partner1, d.partner2].filter(Boolean).join(' & ') || 'Mariage'}`,
  displayName: 'Organigramme événement',
  previewData: { memberName: 'Marie', partner1: 'Anna', partner2: 'Pierre', pdfUrl: 'https://example.com/org.pdf' },
} satisfies TemplateEntry
