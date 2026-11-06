import type { ComponentType } from "react";

/** Single source of wedding data consumed by every invitation template. */
export interface Venue {
  name: string;
  address: string;
  time: string; // "14h30"
  maps_url: string;
}

export interface ProgramStep {
  time: string;
  title: string;
  description?: string;
}

export interface WeddingData {
  wedding_id: string;
  slug: string;
  bride_name: string;
  groom_name: string;
  /** ISO local date-time "2027-06-12T14:30" (wall clock in `timezone`) or null */
  wedding_date: string | null;
  timezone: string;
  ceremony: Venue | null;
  reception: Venue | null;
  invitation_message: string;
  quote?: string;
  program: ProgramStep[];
  photos: { main: string | null; gallery: string[] };
  dress_code?: string;
  music_url?: string;
  rsvp_deadline: string | null;
  /** Personalised greeting name, e.g. "Paul" */
  guest_name?: string;
  /** Matched guest id (from the unique link), used to update their RSVP */
  guest_id?: string;
  /** Per-template editable content (texts, photos, links, extra blocks) */
  content?: Record<string, unknown>;
}

export interface InvitationTheme {
  primary: string;
  secondary: string;
  accent: string;
  headingFont: string;
  bodyFont: string;
}

export interface TemplateProps {
  data: WeddingData;
  theme: InvitationTheme;
  /** True in the template picker thumbnail: no network writes, no fixed elements */
  preview?: boolean;
  /** Full-size demo with sample data: animations play, RSVP is not sent */
  demo?: boolean;
}

export interface InvitationTemplateDef {
  id: string;
  name: string;
  description: string;
  defaultTheme: InvitationTheme;
  component: ComponentType<TemplateProps>;
}
