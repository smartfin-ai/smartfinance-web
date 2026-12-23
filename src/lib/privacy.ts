/** Date of the published policy text. Stored with the account as the accepted version. */
export const privacyVersion = "2026-12-23";

/** Account metadata that records an explicit consent to the current policy. */
export const privacyConsent = () => ({
  privacy_version: privacyVersion,
  privacy_accepted_at: new Date().toISOString(),
});

export const privacyAuthorityUrl = "https://www.gov.il/he/Departments/General/public_inquiries_ilita";
