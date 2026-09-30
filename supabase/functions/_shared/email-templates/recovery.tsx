/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Réinitialisez votre mot de passe {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={{ textAlign: 'center' as const }}>
          <Img src={LOGO_URL} alt="Noces de Cana" width="120" height="120" style={{ margin: '0 auto 12px', display: 'block' }} />
          <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '12px auto 24px' }} />
        </Section>
        <Heading style={h1}>Nouveau mot de passe</Heading>
        <Text style={text}>
          Vous avez demandé à réinitialiser le mot de passe de votre compte {siteName}.
          Cliquez sur le bouton ci-dessous pour en choisir un nouveau. Ce lien est valable 1 heure.
        </Text>
        <Section style={{ textAlign: 'center' as const }}>
          <Button style={button} href={confirmationUrl}>
            Choisir mon nouveau mot de passe
          </Button>
        </Section>
        <Text style={footer}>
          Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email :
          votre mot de passe restera inchangé.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const gold = '#C9A961'
const main = { backgroundColor: '#ffffff', fontFamily: 'Georgia, serif' }
const container = { maxWidth: '560px', margin: '0 auto', backgroundColor: '#FAF7F2', padding: '32px' }
const h1 = { fontSize: '24px', fontWeight: 'normal' as const, color: '#1A1A1A', margin: '0 0 20px', textAlign: 'center' as const }
const text = { fontSize: '15px', color: '#555555', lineHeight: '1.7', margin: '0 0 28px' }
const button = {
  backgroundColor: '#1A1A1A',
  color: '#FAF7F2',
  fontSize: '13px',
  letterSpacing: '2px',
  textTransform: 'uppercase' as const,
  padding: '14px 24px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0', fontStyle: 'italic' as const }
