import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'

const LOGO_URL = 'https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png'
import type { TemplateEntry } from './registry.ts'

interface Props {
  memberName?: string
  partner1?: string
  partner2?: string
  taskTitle?: string
  taskDescription?: string
  dueDate?: string
  priority?: string
  poleName?: string
  taskUrl?: string
}

const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const TaskAssignedEmail = ({
  memberName = '',
  partner1 = '',
  partner2 = '',
  taskTitle = '',
  taskDescription = '',
  dueDate = '',
  priority = '',
  poleName = '',
  taskUrl = '',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  return (
    <Html lang="fr">
      <Head />
      <Preview>{taskTitle ? `Nouvelle tâche : ${taskTitle}` : 'Une tâche vous a été attribuée'}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', backgroundColor: ivory, padding: '32px' }}>
          <Section style={{ textAlign: 'center' as const, marginBottom: '20px' }}>
            <Text style={{ color: gold, fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase' as const, margin: '0 0 8px' }}>Noces de Cana</Text>
            <Heading style={{ fontSize: '26px', color: soft, margin: 0, fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '50px', height: '1px', backgroundColor: gold, margin: '16px auto' }} />
            <Text style={{ color: soft, fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Nouvelle tâche attribuée</Text>
          </Section>

          <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.6' }}>Bonjour {memberName || 'à vous'},</Text>
          <Text style={{ fontSize: '15px', color: '#444', lineHeight: '1.6' }}>
            Une nouvelle tâche vous a été attribuée pour le mariage de <strong>{couple}</strong>.
          </Text>

          <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}55`, padding: '20px', margin: '20px 0' }}>
            <Text style={{ fontSize: '18px', color: soft, margin: '0 0 8px', fontWeight: 600 }}>{taskTitle}</Text>
            {poleName && <Text style={{ fontSize: '12px', color: gold, letterSpacing: '2px', textTransform: 'uppercase' as const, margin: '0 0 12px' }}>{poleName}</Text>}
            {taskDescription && <Text style={{ fontSize: '14px', color: '#555', lineHeight: '1.6', margin: '8px 0' }}>{taskDescription}</Text>}
            {dueDate && <Text style={{ fontSize: '14px', color: soft, margin: '6px 0' }}><strong>Échéance :</strong> {dueDate}</Text>}
            {priority && <Text style={{ fontSize: '14px', color: soft, margin: '6px 0' }}><strong>Priorité :</strong> {priority}</Text>}
          </div>

          {taskUrl && (
            <Section style={{ textAlign: 'center' as const, margin: '28px 0' }}>
              <Button href={taskUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', textDecoration: 'none', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' as const }}>
                Voir mes tâches
              </Button>
            </Section>
          )}

          <Hr style={{ borderColor: `${gold}44`, margin: '24px 0 16px' }} />
          <Text style={{ fontSize: '12px', color: '#888', textAlign: 'center' as const, fontStyle: 'italic' as const }}>Merci de votre aide précieuse,<br />{couple}</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: TaskAssignedEmail,
  displayName: 'Tâche attribuée',
  subject: (d: Props) => `Nouvelle tâche : ${d?.taskTitle || 'à réaliser'}`,
  previewData: {
    memberName: 'Sophie',
    partner1: 'Claire',
    partner2: 'Julien',
    taskTitle: 'Réserver le fleuriste',
    taskDescription: 'Contacter trois fleuristes et obtenir un devis avant fin du mois.',
    dueDate: '31 mars 2026',
    priority: 'Haute',
    poleName: 'Décoration & Fleurs',
    taskUrl: 'https://nocesdecana.lovable.app/equipe/abc123',
  },
} satisfies TemplateEntry
