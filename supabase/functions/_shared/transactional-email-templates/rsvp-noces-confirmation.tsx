import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text, Hr } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface GiftItem {
  title?: string
  price?: number | string
  image_url?: string
  external_url?: string
}

interface ProgramItem {
  time?: string
  title?: string
  location?: string
  address?: string
  description?: string
  image_url?: string
}

interface Props {
  guestName?: string
  partner1?: string
  partner2?: string
  weddingDate?: string
  venueName?: string
  venueAddress?: string
  tableLabel?: string
  personalCode?: string
  coverPhotoUrl?: string
  giftsUrl?: string
  giftsIntro?: string
  giftsTitle?: string
  gifts?: GiftItem[]
  cagnottePaymentUrl?: string
  program?: ProgramItem[]
  ceremonyLocation?: string
  ceremonyAddress?: string
  ceremonyTime?: string
  receptionLocation?: string
  receptionAddress?: string
  receptionTime?: string
}


const gold = '#C9A961'
const ivory = '#FAF7F2'
const soft = '#1A1A1A'

export const RsvpNocesConfirmation = ({
  guestName = 'Cher invité',
  partner1 = '',
  partner2 = '',
  weddingDate = '',
  venueName = '',
  venueAddress = '',
  tableLabel = '',
  personalCode = '',
  coverPhotoUrl = '',
  giftsUrl = '',
  giftsIntro = '',
  giftsTitle = '',
  gifts = [],
  cagnottePaymentUrl = '',
  program = [],
  ceremonyLocation = '',
  ceremonyAddress = '',
  ceremonyTime = '',
  receptionLocation = '',
  receptionAddress = '',
  receptionTime = '',
}: Props) => {
  const couple = [partner1, partner2].filter(Boolean).join(' & ') || 'Les mariés'
  const showGifts = !!(giftsUrl || cagnottePaymentUrl || (gifts && gifts.length))
  const showProgram = !!(program && program.length) || !!(ceremonyLocation || receptionLocation)
  const gmaps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`

  return (
    <Html lang="fr">
      <Head />
      <Preview>Confirmation de votre présence au mariage de {couple}</Preview>
      <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Georgia, serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: ivory }}>
          {coverPhotoUrl && (
            <Section style={{ padding: 0 }}>
              <Img src={coverPhotoUrl} alt={couple} width="600" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover', maxHeight: '320px' }} />
            </Section>
          )}
          <Section style={{ padding: '32px 32px 8px', textAlign: 'center' as const }}>
            <Text style={{ color: gold, fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase' as const, margin: '0 0 12px' }}>Noces de Cana</Text>
            <Heading style={{ fontSize: '34px', color: soft, margin: '0 0 4px', fontWeight: 400, fontStyle: 'italic' as const }}>{couple}</Heading>
            <div style={{ width: '60px', height: '1px', backgroundColor: gold, margin: '20px auto' }} />
            <Text style={{ color: soft, fontSize: '14px', letterSpacing: '3px', textTransform: 'uppercase' as const, margin: 0 }}>Confirmation de présence</Text>
          </Section>

          <Section style={{ padding: '24px 32px' }}>
            <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.7' }}>Bonjour {guestName},</Text>
            <Text style={{ fontSize: '16px', color: '#333', lineHeight: '1.7' }}>
              Nous avons bien reçu votre confirmation et sommes ravis de vous accueillir à notre mariage. Voici les détails :
            </Text>
            <div style={{ backgroundColor: '#ffffff', border: `1px solid ${gold}33`, padding: '20px', margin: '20px 0' }}>
              {weddingDate && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Date :</strong> {weddingDate}</Text>}
              {venueName && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Lieu :</strong> {venueName}</Text>}
              {venueAddress && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Adresse :</strong> {venueAddress}</Text>}
              {tableLabel && <Text style={{ margin: '4px 0', color: soft, fontSize: '15px' }}><strong>Votre table :</strong> {tableLabel}</Text>}
            </div>

            {personalCode && (
              <div style={{ textAlign: 'center' as const, padding: '20px', backgroundColor: soft, color: ivory, margin: '20px 0' }}>
                <Text style={{ fontSize: '10px', letterSpacing: '3px', textTransform: 'uppercase' as const, color: gold, margin: '0 0 6px' }}>Votre identifiant personnel</Text>
                <Text style={{ fontSize: '22px', fontFamily: 'monospace', letterSpacing: '3px', color: ivory, margin: 0 }}>{personalCode}</Text>
                <Text style={{ fontSize: '11px', color: '#ccc', margin: '8px 0 0' }}>À conserver précieusement — il vous suffira de donner votre nom à l'accueil le jour J.</Text>
              </div>
            )}
          </Section>

          {showProgram && (
            <>
              <Hr style={{ borderColor: `${gold}44`, margin: '0 32px' }} />
              <Section style={{ padding: '28px 32px 8px', textAlign: 'center' as const }}>
                <Text style={{ color: gold, fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase' as const, margin: '0 0 8px' }}>Programme</Text>
                <Heading style={{ fontSize: '22px', color: soft, margin: '0 0 12px', fontWeight: 400, fontStyle: 'italic' as const }}>Le déroulé du jour J</Heading>
              </Section>
              <Section style={{ padding: '0 32px 12px' }}>
                {(ceremonyLocation || ceremonyAddress) && (
                  <div style={{ padding: '12px 0', borderBottom: `1px solid ${gold}22` }}>
                    <Text style={{ margin: 0, fontSize: '11px', color: gold, letterSpacing: '3px', textTransform: 'uppercase' as const }}>Cérémonie{ceremonyTime ? ` — ${ceremonyTime}` : ''}</Text>
                    {ceremonyLocation && <Text style={{ margin: '4px 0 0', fontSize: '15px', color: soft }}>{ceremonyLocation}</Text>}
                    {ceremonyAddress && <Text style={{ margin: '2px 0 0', fontSize: '13px', color: '#666' }}>{ceremonyAddress}</Text>}
                    <Text style={{ margin: '8px 0 0' }}>
                      <a href={gmaps([ceremonyLocation, ceremonyAddress].filter(Boolean).join(' '))} style={{ fontSize: '11px', color: soft, backgroundColor: gold, padding: '6px 12px', textDecoration: 'none', letterSpacing: '2px', textTransform: 'uppercase' as const }}>📍 Y aller</a>
                    </Text>
                  </div>
                )}
                {(receptionLocation || receptionAddress) && (
                  <div style={{ padding: '12px 0', borderBottom: `1px solid ${gold}22` }}>
                    <Text style={{ margin: 0, fontSize: '11px', color: gold, letterSpacing: '3px', textTransform: 'uppercase' as const }}>Réception{receptionTime ? ` — ${receptionTime}` : ''}</Text>
                    {receptionLocation && <Text style={{ margin: '4px 0 0', fontSize: '15px', color: soft }}>{receptionLocation}</Text>}
                    {receptionAddress && <Text style={{ margin: '2px 0 0', fontSize: '13px', color: '#666' }}>{receptionAddress}</Text>}
                    <Text style={{ margin: '8px 0 0' }}>
                      <a href={gmaps([receptionLocation, receptionAddress].filter(Boolean).join(' '))} style={{ fontSize: '11px', color: soft, backgroundColor: gold, padding: '6px 12px', textDecoration: 'none', letterSpacing: '2px', textTransform: 'uppercase' as const }}>📍 Y aller</a>
                    </Text>
                  </div>
                )}
                {program.map((p, i) => (
                  <div key={i} style={{ padding: '14px 0', borderBottom: `1px solid ${gold}22` }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' as const }}>
                      <tbody>
                        <tr>
                          {p.image_url && (
                            <td style={{ width: '80px', verticalAlign: 'top', paddingRight: '12px' }}>
                              <Img src={p.image_url} alt={p.title || ''} width="76" height="76" style={{ objectFit: 'cover', borderRadius: '4px', display: 'block' }} />
                            </td>
                          )}
                          <td style={{ verticalAlign: 'top' }}>
                            <Text style={{ margin: 0, fontSize: '11px', color: gold, letterSpacing: '3px', textTransform: 'uppercase' as const }}>{p.time || ''}</Text>
                            <Text style={{ margin: '2px 0 0', fontSize: '15px', color: soft, fontStyle: 'italic' as const }}>{p.title || ''}</Text>
                            {p.location && <Text style={{ margin: '2px 0 0', fontSize: '13px', color: '#666' }}>{p.location}</Text>}
                            {p.description && <Text style={{ margin: '4px 0 0', fontSize: '13px', color: '#666', lineHeight: 1.5 }}>{p.description}</Text>}
                            {(p.address || p.location) && (
                              <Text style={{ margin: '8px 0 0' }}>
                                <a href={gmaps([p.location, p.address].filter(Boolean).join(' '))} style={{ fontSize: '11px', color: soft, backgroundColor: gold, padding: '6px 12px', textDecoration: 'none', letterSpacing: '2px', textTransform: 'uppercase' as const }}>📍 Y aller</a>
                              </Text>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
              </Section>
            </>
          )}


          {showGifts && (
            <>
              <Hr style={{ borderColor: `${gold}44`, margin: '0 32px' }} />
              <Section style={{ padding: '28px 32px 8px', textAlign: 'center' as const }}>
                <Text style={{ color: gold, fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase' as const, margin: '0 0 8px' }}>{giftsTitle || 'Liste de cadeaux'}</Text>
                <Heading style={{ fontSize: '22px', color: soft, margin: '0 0 12px', fontWeight: 400, fontStyle: 'italic' as const }}>Envie de nous faire plaisir ?</Heading>
                <Text style={{ fontSize: '14px', color: '#555', lineHeight: '1.7', margin: '0 auto', maxWidth: '460px' }}>
                  {giftsIntro || "Votre présence est le plus beau des cadeaux. Mais si vous souhaitez aller plus loin, voici quelques idées qui nous feraient chaud au cœur."}
                </Text>
              </Section>

              {gifts && gifts.length > 0 && (
                <Section style={{ padding: '12px 32px' }}>
                  {gifts.slice(0, 6).map((g, i) => (
                    <div key={i} style={{ display: 'flex', gap: '12px', padding: '12px 0', borderBottom: `1px solid ${gold}22` }}>
                      {g.image_url && (
                        <Img src={g.image_url} alt={g.title || 'cadeau'} width="70" height="70" style={{ objectFit: 'cover', borderRadius: '4px' }} />
                      )}
                      <div style={{ flex: 1 }}>
                        <Text style={{ margin: 0, fontSize: '14px', color: soft, fontWeight: 600 }}>{g.title}</Text>
                        {g.price != null && g.price !== '' && (
                          <Text style={{ margin: '4px 0 0', fontSize: '13px', color: '#777' }}>{g.price} €</Text>
                        )}
                        {g.external_url && (
                          <Text style={{ margin: '6px 0 0' }}>
                            <a href={g.external_url} style={{ fontSize: '11px', color: gold, textTransform: 'uppercase', letterSpacing: '2px' }}>Voir le cadeau →</a>
                          </Text>
                        )}
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              <Section style={{ padding: '12px 32px 24px', textAlign: 'center' as const }}>
                {giftsUrl && (
                  <Button href={giftsUrl} style={{ backgroundColor: soft, color: ivory, padding: '14px 28px', fontSize: '12px', letterSpacing: '3px', textTransform: 'uppercase', textDecoration: 'none', display: 'inline-block', margin: '4px' }}>
                    Voir toute la liste
                  </Button>
                )}
                {cagnottePaymentUrl && (
                  <Button href={cagnottePaymentUrl} style={{ backgroundColor: gold, color: soft, padding: '14px 28px', fontSize: '12px', letterSpacing: '3px', textTransform: 'uppercase', textDecoration: 'none', display: 'inline-block', margin: '4px' }}>
                    Participer à la cagnotte
                  </Button>
                )}
              </Section>
            </>
          )}

          <Hr style={{ borderColor: `${gold}44`, margin: '0 32px' }} />
          <Section style={{ padding: '20px 32px', textAlign: 'center' as const }}>
            <Text style={{ fontSize: '13px', color: '#888', fontStyle: 'italic' as const }}>Avec toute notre gratitude,<br />{couple}</Text>
            <Text style={{ fontSize: '10px', color: '#aaa', letterSpacing: '2px', textTransform: 'uppercase' as const, marginTop: '16px' }}>Envoyé via Noces de Cana</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: RsvpNocesConfirmation,
  displayName: 'RSVP Noces de Cana',
  subject: (data: Props) => `Confirmation — Mariage de ${[data?.partner1, data?.partner2].filter(Boolean).join(' & ') || 'nos mariés'}`,
  previewData: {
    guestName: 'Marie Dupont',
    partner1: 'Claire',
    partner2: 'Julien',
    weddingDate: 'Samedi 14 juin 2026',
    venueName: 'Château des Fleurs',
    venueAddress: '12 rue des Vignes, Paris',
    tableLabel: 'Table 5',
    personalCode: 'NDC-A3F9K2',
    coverPhotoUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    giftsIntro: "Votre présence est le plus beau des cadeaux. Mais si vous souhaitez aller plus loin, voici quelques idées qui nous feraient chaud au cœur.",
    giftsTitle: 'Notre liste',
    giftsUrl: 'https://noces-de-cana.fr/exemple/rsvp/confirmation',
    gifts: [
      { title: 'Machine à café', price: 120, image_url: 'https://images.unsplash.com/photo-1517059224940-d4af9eec41b7?w=200' },
    ],
    cagnottePaymentUrl: 'https://lydia.me/exemple',
  },
} satisfies TemplateEntry
