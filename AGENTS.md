# Architecture rules
- Keep the table QR page and the photo-sharing page on the same PhotoUpload experience so payment settings and memory submission cannot diverge.
- Keep licensed illustrative wedding photos separate from customer memories, with source attribution and clearly identified illustrative engagement, so examples never masquerade as client submissions.
- Animated invitation templates live in src/invitations: every template receives the same WeddingData (built by toWeddingData) and reads colours/fonts only through --inv-* CSS variables, so couples can retheme without breaking layouts.
- The Lovus variants (lovus, lovus-2, lovus-3) are one LovusBase component with a variant prop and share invitation_content and the editor, so couples can switch layouts without losing anything.
- Resolve Lovus hero image selection through the shared content helper, preserving slideshow photos when switching to a single image.
- Edit the public intro envelope in Ma page using weddings.envelope_message and envelope_monogram, so personalization stays on the page and uses the public renderer's source.
- Keep gift-page and post-RSVP gifts in the same renderer, with cagnotte as the visibility/payment source, to prevent divergent links or settings.
- Merge refreshed wedding fields with locally edited page drafts, and save envelope text explicitly, so focus refreshes cannot erase typing.
- Build the RSVP email programme with emailProgram() from the same mapping as the public site, so the email never diverges from the displayed programme.
