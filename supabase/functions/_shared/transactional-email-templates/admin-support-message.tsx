import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  name?: string
  email?: string
  subject?: string
  message?: string
  source?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const AdminSupportMessageEmail = ({
  name = '',
  email = '',
  subject = '',
  message = '',
  source = '',
}: Props) => (
  <Html lang="fr">
    <Head />
    <Preview>{`Message de ${name || 'un visiteur'} via le formulaire de contact`}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
        <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
          <Img src={LOGO_URL} alt="Noces de Cana" width="140" height="140" style={{ margin: '0 auto 12px', display: 'block' }} />
          <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
          <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Nouveau message de contact</Text>
        </Section>

        <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
          <Text style={{ fontSize: '14px', color: soft, margin: '0 0 6px' }}>
            <strong>De :</strong> {name || 'Visiteur'} &lt;{email}&gt;
          </Text>
          {subject ? (
            <Text style={{ fontSize: '14px', color: soft, margin: '0 0 6px' }}><strong>Sujet :</strong> {subject}</Text>
          ) : null}
          {source ? (
            <Text style={{ fontSize: '12px', color: '#888', margin: '0 0 4px' }}>Envoyé depuis la page : {source}</Text>
          ) : null}
          <Hr style={{ borderColor: `${gold}44`, margin: '14px 0' }} />
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.7', whiteSpace: 'pre-wrap' as const }}>{message}</Text>
        </div>

        <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, fontStyle: 'italic' as const }}>
          Répondez directement à {email}. Ce message est aussi visible dans l'espace admin, onglet « Messages ».
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: AdminSupportMessageEmail,
  displayName: 'Admin — message de contact',
  subject: (d: Props) => `Contact site : ${d?.name || 'visiteur'}${d?.subject ? ` — ${d.subject}` : ''}`,
  previewData: {
    name: 'Marie Dupont',
    email: 'marie@example.com',
    subject: 'Question sur les tarifs',
    message: 'Bonjour, je souhaite en savoir plus sur la formule premium avant de créer notre mariage. Merci !',
    source: '/',
  },
} satisfies TemplateEntry
