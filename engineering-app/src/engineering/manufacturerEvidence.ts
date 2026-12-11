export type ManufacturerEvidenceStatus = "unverified" | "verified" | "rejected";

export type ManufacturerEvidence = {
  status: ManufacturerEvidenceStatus;
  sourceUrl?: string;
  documentTitle?: string;
  documentRevision?: string;
  documentDate?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
};

export function validateManufacturerEvidence(evidence: ManufacturerEvidence): string[] {
  const issues: string[] = [];
  if (evidence.sourceUrl) {
    try {
      const url = new URL(evidence.sourceUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") issues.push("منبع باید نشانی HTTP یا HTTPS باشد.");
    } catch {
      issues.push("نشانی منبع سند معتبر نیست.");
    }
  }
  if (evidence.status === "verified") {
    if (!evidence.sourceUrl) issues.push("برای تأیید، نشانی سند رسمی سازنده لازم است.");
    if (!evidence.documentTitle?.trim()) issues.push("عنوان سند سازنده لازم است.");
    if (!evidence.documentRevision?.trim()) issues.push("شماره نسخه یا بازنگری سند لازم است.");
    if (!evidence.documentDate || !/^\\d{4}-\\d{2}-\\d{2}$/.test(evidence.documentDate)) issues.push("تاریخ سند باید به شکل YYYY-MM-DD ثبت شود.");
    if (!evidence.reviewedBy?.trim()) issues.push("نام بازبین متخصص لازم است.");
    if (!evidence.reviewedAt || Number.isNaN(Date.parse(evidence.reviewedAt))) issues.push("زمان بازبینی معتبر لازم است.");
  }
  return issues;
}

export function isManufacturerEvidenceVerified(evidence?: ManufacturerEvidence): boolean {
  return Boolean(evidence && evidence.status === "verified" && validateManufacturerEvidence(evidence).length === 0);
}
