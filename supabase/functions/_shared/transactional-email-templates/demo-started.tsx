import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface Props {
  firstName?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

const FEATURES = [
  "Votre page d'invitation publique, digne d'un magazine",
  'RSVP en ligne avec confirmation automatique',
  'Budget, dépenses et plan d\u2019épargne',
  'Plan de table interactif glisser-déposer',
  'Déroulé du Jour J exporté en PDF',
  'Tâches par pôles avec votre équipe',
  'Galerie collaborative & souvenirs des invités',
  'Assistant IA et guides intégrés',
]

export const DemoStartedEmail = ({ firstName = '' }: Props) => (
  <Html lang="fr">
    <Head />
    <Preview>Votre démo est ouverte — 5 minutes pour tout explorer ⏱</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
        <Section style={{ textAlign: 'center' as const, marginBottom: '16px' }}>
          <Img src={LOGO_URL} alt="Noces de Cana" width="120" height="120" style={{ margin: '0 auto 10px', display: 'block' }} />
          <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '14px auto' }} />
          <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>
            Votre session démo est ouverte
          </Text>
        </Section>

        <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6', margin: '0 0 6px' }}>
          {firstName ? `Bonjour ${firstName},` : 'Bonjour,'}
        </Text>
        <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6', margin: '0 0 16px' }}>
          Vous avez <strong>5 minutes</strong> pour explorer librement la plateforme. Voici ce qui vous attend :
        </Text>

        <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '18px 22px', margin: '0 0 20px' }}>
          {FEATURES.map((f) => (
            <Text key={f} style={{ fontSize: '14px', color: soft, margin: '6px 0', lineHeight: '1.5' }}>
              <span style={{ color: gold }}>✦</span>&nbsp;&nbsp;{f}
            </Text>
          ))}
        </div>

        <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6', margin: '0 0 18px' }}>
          Convaincu(e) ? Créez votre compte <strong>gratuitement</strong> et construisez le mariage de vos rêves, sans limite de temps.
        </Text>

        <Section style={{ textAlign: 'center' as const, margin: '0 0 14px' }}>
          <Button href="https://nocesdecana.app/inscription" style={{ backgroundColor: soft, color: ivory, padding: '14px 30px', textDecoration: 'none', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
            Créer mon compte gratuit
          </Button>
        </Section>

        <Hr style={{ borderColor: `${gold}44`, margin: '22px 0 16px' }} />

        <Text style={{ fontSize: '14px', color: '#444', lineHeight: '1.6', margin: '0 0 12px' }}>
          <strong>Envie d'être accompagné(e) ?</strong> Notre équipe d'organisation de mariage, forte de nombreuses
          années d'expérience, vous propose un <strong>échange gratuit et sans engagement</strong> pour parler de votre projet.
        </Text>
        <Section style={{ textAlign: 'center' as const, margin: '0 0 18px' }}>
          <Button href="https://nocesdecana.app/equipe#reserver" style={{ backgroundColor: 'transparent', color: soft, border: `1px solid ${gold}`, padding: '12px 26px', textDecoration: 'none', fontSize: '12px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
            Réserver un échange gratuit
          </Button>
        </Section>

        <Hr style={{ borderColor: `${gold}44`, margin: '22px 0 16px' }} />
        <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, fontStyle: 'italic' as const }}>
          Noces de Cana — Préparez votre mariage en toute sérénité
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: DemoStartedEmail,
  displayName: 'Démo — session ouverte',
  subject: (d: Props) => `${d?.firstName ? `${d.firstName}, votre` : 'Votre'} démo Noces de Cana est ouverte ⏱`,
  previewData: { firstName: 'Claire' },
} satisfies TemplateEntry
