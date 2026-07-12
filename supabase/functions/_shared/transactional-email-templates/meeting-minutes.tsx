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
  title?: string
  meetingDate?: string
  poleName?: string
  contentHtml?: string
  pdfUrl?: string
  pdfFileName?: string
}

export const MeetingMinutesEmail = ({
  memberName = '', partner1 = '', partner2 = '', title = 'Réunion',
  meetingDate = '', poleName = '', contentHtml = '',
  pdfUrl = '', pdfFileName = 'compte-rendu.pdf',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>{`Compte rendu : ${title}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '640px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="120" height="120" style={{ margin: '0 auto 12px', display: 'block' }} />
            <Heading style={{ fontSize: '24px', color: soft, margin: 0, fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '14px auto' }} />
            <Text style={{ color: soft, fontSize: '12px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Compte rendu de réunion</Text>
          </Section>
          <Text style={{ fontSize: '15px', color: '#333', lineHeight: '1.6', margin: '0 0 4px' }}>Bonjour {memberName || 'à vous'},</Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6', margin: '0 0 16px' }}>
            Voici le compte rendu de la réunion <strong>« {title} »</strong>{meetingDate ? <> — <em>{meetingDate}</em></> : null}{poleName ? <> · {poleName}</> : null}.
          </Text>
          <Section style={{ backgroundColor: '#ffffff', padding: '20px 22px', border: `1px solid #ece6dc`, borderLeft: `3px solid ${gold}` }}>
            <div
              style={{ fontFamily: 'Georgia, serif', color: '#222', fontSize: '14px', lineHeight: '1.7' }}
              dangerouslySetInnerHTML={{ __html: contentHtml || '<p><em>Aucun contenu</em></p>' }}
            />
          </Section>
          {pdfUrl ? (
            <Section style={{ textAlign: 'center' as const, marginTop: '28px' }}>
              <Button
                href={pdfUrl}
                style={{
                  backgroundColor: soft,
                  color: ivory,
                  padding: '14px 28px',
                  fontSize: '13px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase' as const,
                  textDecoration: 'none',
                  border: `1px solid ${gold}`,
                  display: 'inline-block',
                }}
              >
                Télécharger le PDF
              </Button>
              <Text style={{ fontSize: '11px', color: '#999', marginTop: '8px' }}>{pdfFileName}</Text>
            </Section>
          ) : null}
          <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, marginTop: '24px' }}>Noces de Cana — Organisation de mariage</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: MeetingMinutesEmail,
  subject: (d: Props) => `Compte rendu : ${d.title || 'Réunion'}`,
  displayName: 'Compte rendu de réunion',
  previewData: {
    memberName: 'Marie',
    partner1: 'Anna', partner2: 'Pierre',
    title: 'Préparation cérémonie',
    meetingDate: '15 mai 2026',
    poleName: 'Cérémonie',
    contentHtml: '<p><strong>Points abordés :</strong></p><ul><li>Confirmation du lieu</li><li>Choix des fleurs</li></ul><p>À faire pour la prochaine réunion : finaliser la playlist.</p>',
    pdfUrl: 'https://example.com/compte-rendu.pdf',
    pdfFileName: 'preparation-ceremonie.pdf',
  },
} satisfies TemplateEntry
