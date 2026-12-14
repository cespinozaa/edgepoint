import { CONTACT } from '@/content'

const digits = CONTACT.phone.replace(/\D/g, '')

/** Tap-to-call and tap-to-email links for the phone number and email in CONTACT. */
export const PHONE_HREF = `tel:+${digits.length === 10 ? `1${digits}` : digits}`
export const EMAIL_HREF = `mailto:${CONTACT.email}`
