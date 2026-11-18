import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  firstName?: string
  partner1?: string
  partner2?: string
  inviterName?: string
  email?: string
  password?: string
  existingAccount?: boolean
  loginUrl?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const CollaboratorInviteEmail = ({
  firstName = '', partner1 = '', partner2 = '', inviterName = '', email = '', password = '',
  existingAccount = false, loginUrl = 'https://nocesdecana.app/connexion',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'des mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>{`Vous êtes invité·e à organiser le mariage de ${couple}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="120" height="120" style={{ margin: '0 auto 12px', display: 'block' }} />
            <Heading style={{ fontSize: '26px', color: soft, margin: 0, fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Invitation à organiser</Text>
          </Section>

          <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>Bonjour {firstName || 'à vous'},</Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            {inviterName ? <><strong>{inviterName}</strong> vous invite</> : 'Vous êtes invité·e'} à participer à l'organisation du mariage de <strong>{couple}</strong> sur Noces de Cana.
            Vous pourrez tout voir et tout modifier : invités, budget, tâches, plan de table, menus, page d'invitation…
          </Text>

          <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
            <Text style={{ fontSize: '12px', color: gold, letterSpacing: '2px', textTransform: 'uppercase' as const, margin: '0 0 12px' }}>Vos accès</Text>
            <Text style={{ fontSize: '15px', color: soft, margin: '6px 0' }}><strong>Email :</strong> {email}</Text>
            {password
              ? <Text style={{ fontSize: '15px', color: soft, margin: '6px 0' }}><strong>Mot de passe :</strong> {password}</Text>
              : existingAccount && <Text style={{ fontSize: '14px', color: '#555', margin: '6px 0' }}>Vous avez déjà un compte Noces de Cana : connectez-vous avec votre mot de passe habituel.</Text>}
          </div>

          <Section style={{ textAlign: 'center' as const, margin: '28px 0' }}>
            <Button href={loginUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', textDecoration: 'none', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
              Me connecter
            </Button>
          </Section>

          {password && (
            <Text style={{ fontSize: '13px', color: '#666', lineHeight: '1.6' }}>
              Pour votre sécurité, vous pouvez choisir votre propre mot de passe avec « Mot de passe oublié ? » sur la page de connexion.
            </Text>
          )}

          <Hr style={{ borderColor: `${gold}44`, margin: '24px 0 16px' }} />
          <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, fontStyle: 'italic' as const }}>Merci de votre aide précieuse,<br />{couple}</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: CollaboratorInviteEmail,
  displayName: 'Invitation à organiser',
  subject: (d: Props) => `Vous êtes invité·e à organiser le mariage de ${[d?.partner1, d?.partner2].filter(Boolean).join(' & ') || 'vos proches'}`,
  previewData: { firstName: 'Claire', partner1: 'Emmanuella', partner2: 'Hass', inviterName: 'Emmanuella', email: 'claire@example.com', password: 'Mariage2027!', loginUrl: 'https://nocesdecana.app/connexion' },
} satisfies TemplateEntry
