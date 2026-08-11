import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  kind?: 'signup' | 'demo'
  partner1?: string
  partner2?: string
  email?: string
  slug?: string
  firstName?: string
  lastName?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const AdminNewSignupEmail = ({
  kind = 'signup',
  partner1 = '',
  partner2 = '',
  email = '',
  slug = '',
  firstName = '',
  lastName = '',
}: Props) => {
  const isDemo = kind === 'demo'
  const couple = [partner1, partner2].filter(Boolean).join(' & ')
  const pageUrl = slug ? `https://nocesdecana.app/${slug}` : ''
  return (
    <Html lang="fr">
      <Head />
      <Preview>{isDemo ? 'Une nouvelle session démo vient de démarrer' : `Nouveau mariage créé : ${couple}`}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Img src={LOGO_URL} alt="Noces de Cana" width="140" height="140" style={{ margin: '0 auto 12px', display: 'block' }} />
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>
              {isDemo ? 'Nouvelle session démo' : 'Nouveau compte mariage'}
            </Text>
          </Section>

          {isDemo ? (
            <>
              <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
                Un visiteur vient de lancer une <strong>session démo</strong> (compte temporaire de 5 minutes) depuis le site.
              </Text>
              {(firstName || email) && (
                <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
                  <Text style={{ fontSize: '16px', color: soft, margin: '0 0 8px', fontWeight: 600 }}>
                    {[firstName, lastName].filter(Boolean).join(' ') || 'Visiteur'}
                  </Text>
                  {email && <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}><strong>Email :</strong> {email}</Text>}
                </div>
              )}
            </>
          ) : (
            <>
              <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
                Un nouveau mariage vient d'être créé sur la plateforme.
              </Text>
              <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
                <Text style={{ fontSize: '18px', color: soft, margin: '0 0 10px', fontWeight: 600 }}>{couple}</Text>
                <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}><strong>Email :</strong> {email}</Text>
                {slug && <Text style={{ fontSize: '14px', color: soft, margin: '4px 0' }}><strong>Page :</strong> nocesdecana.app/{slug}</Text>}
              </div>
              {pageUrl && (
                <Section style={{ textAlign: 'center' as const, margin: '24px 0' }}>
                  <Button href={pageUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', textDecoration: 'none', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
                    Voir la page publique
                  </Button>
                </Section>
              )}
            </>
          )}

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
  component: AdminNewSignupEmail,
  displayName: 'Admin — nouveau compte / démo',
  subject: (d: Props) =>
    d?.kind === 'demo'
      ? 'Nouvelle session démo sur Noces de Cana'
      : `Nouveau mariage créé : ${[d?.partner1, d?.partner2].filter(Boolean).join(' & ') || 'un couple'}`,
  previewData: {
    kind: 'signup',
    partner1: 'Claire',
    partner2: 'Julien',
    email: 'claire.julien@example.com',
    slug: 'claire-et-julien',
  },
} satisfies TemplateEntry
