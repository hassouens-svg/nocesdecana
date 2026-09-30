import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  name?: string
  subject?: string
  message?: string
  originalMessage?: string
}

const gold = '#C9A961'
const soft = '#1A1A1A'

const AdminReplyEmail = ({ name = '', message = '', originalMessage = '' }: Props) => (
  <Html lang="fr">
    <Head />
    <Preview>{message.slice(0, 90) || "Un message de l'équipe Noces de Cana"}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: '#FAF7F2', padding: '32px' }}>
        <Section style={{ textAlign: 'center' as const, marginBottom: '16px' }}>
          <Img src={LOGO_URL} alt="Noces de Cana" width="110" height="110" style={{ margin: '0 auto 8px', display: 'block' }} />
          <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '12px auto' }} />
        </Section>
        <Text style={{ fontSize: '16px', color: soft, margin: '0 0 14px' }}>{name ? `Bonjour ${name},` : 'Bonjour,'}</Text>
        <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.7', whiteSpace: 'pre-wrap' as const }}>{message}</Text>
        <Text style={{ fontSize: '15px', color: soft, margin: '24px 0 0' }}>L'équipe Noces de Cana</Text>
        {originalMessage ? (
          <>
            <Hr style={{ borderColor: `${gold}44`, margin: '24px 0 12px' }} />
            <Text style={{ fontSize: '12px', color: '#888', margin: '0 0 4px' }}>Votre message :</Text>
            <Text style={{ fontSize: '12px', color: '#888', lineHeight: '1.6', whiteSpace: 'pre-wrap' as const, fontStyle: 'italic' as const }}>{originalMessage}</Text>
          </>
        ) : null}
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: AdminReplyEmail,
  displayName: 'Admin — réponse / message',
  subject: (d: Props) => d?.subject || 'Un message de Noces de Cana',
  previewData: { name: 'Marie', subject: 'Re: Question sur les tarifs', message: 'Merci pour votre message !\nLa formule premium inclut…', originalMessage: 'Bonjour, quels sont vos tarifs ?' },
} satisfies TemplateEntry
