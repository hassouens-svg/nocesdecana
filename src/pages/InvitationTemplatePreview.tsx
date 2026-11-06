import { useParams, Navigate } from "react-router-dom";
import { getInvitationTemplate } from "@/invitations/registry";
import { InvitationRenderer } from "@/invitations/InvitationRenderer";
import { SAMPLE_WEDDING } from "@/invitations/mapWedding";

/** Full-size demo of a template with sample data (RSVP disabled). */
export default function InvitationTemplatePreview() {
  const { templateId } = useParams();
  const t = getInvitationTemplate(templateId);
  if (!t) return <Navigate to="/" replace />;
  return <InvitationRenderer template={t} data={SAMPLE_WEDDING} demo />;
}
