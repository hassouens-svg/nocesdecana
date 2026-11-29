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
  /** Poles this access was created for (empty = whole wedding) */
  poleNames?: string[]
  /** Login link that opens Tâches › Par pôle on the person's pole */
  poleUrl?: string
  /** 'all' = edits everything, 'poles' = sees everything, edits only their poles */
  scope?: 'all' | 'poles'
}

const listNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const CollaboratorInviteEmail = ({
  firstName = '', partner1 = '', partner2 = '', inviterName = '', email = '', password = '',
  existingAccount = false, loginUrl = 'https://nocesdecana.app/connexion',
  poleNames = [], poleUrl = '', scope = 'all',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'des mariés'
  const poles = (poleNames || []).filter(Boolean)
  const poleLabel = poles.length > 1 ? `les pôles ${listNames(poles)}` : poles.length ? `le pôle ${poles[0]}` : ''
  const limited = scope === 'poles' && poles.length > 0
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
            {!poles.length && ' Vous pourrez tout voir et tout modifier : invités, budget, tâches, plan de table, menus, page d\'invitation…'}
          </Text>
          {poles.length > 0 && (
            <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
              Ces accès ont été créés pour <strong>{poleLabel}</strong>.{' '}
              {limited
                ? <>Vous voyez toute l'organisation du mariage, et vous gérez {poles.length > 1 ? 'vos pôles' : 'votre pôle'} : tâches, membres de votre équipe, réunions et fiche du pôle.</>
                : <>Vous pouvez tout voir et tout modifier sur le mariage, et vous retrouvez directement {poles.length > 1 ? 'vos pôles' : 'votre pôle'} avec le bouton ci-dessous.</>}
            </Text>
          )}

          <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
            <Text style={{ fontSize: '12px', color: gold, letterSpacing: '2px', textTransform: 'uppercase' as const, margin: '0 0 12px' }}>Vos accès</Text>
            <Text style={{ fontSize: '15px', color: soft, margin: '6px 0' }}><strong>Email :</strong> {email}</Text>
            {password
              ? <Text style={{ fontSize: '15px', color: soft, margin: '6px 0' }}><strong>Mot de passe :</strong> {password}</Text>
              : existingAccount && <Text style={{ fontSize: '14px', color: '#555', margin: '6px 0' }}>Vous avez déjà un compte Noces de Cana : connectez-vous avec votre mot de passe habituel.</Text>}
          </div>

          <Section style={{ textAlign: 'center' as const, margin: '28px 0' }}>
            <Button href={poleUrl || loginUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', textDecoration: 'none', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
              {poleUrl ? (poles.length > 1 ? 'Accéder à mes pôles' : 'Accéder à mon pôle') : 'Me connecter'}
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
  subject: (d: Props) => {
    const couple = [d?.partner1, d?.partner2].filter(Boolean).join(' & ') || 'vos proches'
    const poles = (d?.poleNames || []).filter(Boolean)
    return poles.length
      ? `Vos accès pour ${poles.length > 1 ? `les pôles ${listNames(poles)}` : `le pôle ${poles[0]}`} — mariage de ${couple}`
      : `Vous êtes invité·e à organiser le mariage de ${couple}`
  },
  previewData: { firstName: 'Claire', partner1: 'Emmanuella', partner2: 'Hass', inviterName: 'Emmanuella', email: 'claire@example.com', password: 'Mariage2027!', loginUrl: 'https://nocesdecana.app/connexion', poleNames: ['Cérémonie'], poleUrl: 'https://nocesdecana.app/connexion?redirect=%2Fdashboard%2Ftaches', scope: 'poles' },
} satisfies TemplateEntry
