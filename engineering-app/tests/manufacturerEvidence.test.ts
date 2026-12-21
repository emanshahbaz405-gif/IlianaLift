/* global describe, expect, it */
import { isManufacturerEvidenceVerified, validateManufacturerEvidence, type ManufacturerEvidence } from "../src/engineering/manufacturerEvidence";

const completeEvidence = (overrides: Partial<ManufacturerEvidence> = {}): ManufacturerEvidence => ({
  status: "verified",
  sourceUrl: "https://manufacturer.example/datasheets/rope.pdf",
  documentTitle: "Wire Rope Technical Datasheet",
  documentRevision: "Rev C",
  documentDate: "2026-04-15",
  reviewedBy: "Engineering reviewer",
  reviewedAt: "2026-12-21T10:00:00.000Z",
  ...overrides,
});

describe("manufacturer evidence verification", () => {
  it("accepts a complete source record with a valid ISO calendar date", () => {
    const evidence = completeEvidence();
    expect(validateManufacturerEvidence(evidence)).toHaveLength(0);
    expect(isManufacturerEvidenceVerified(evidence)).toBe(true);
  });

  it("rejects malformed and impossible document dates", () => {
    expect(validateManufacturerEvidence(completeEvidence({ documentDate: "2026-4-15" })).length).toBeGreaterThan(0);
    expect(validateManufacturerEvidence(completeEvidence({ documentDate: "2026-02-30" })).some(issue => issue.includes("تقویمی معتبر"))).toBe(true);
  });

  it("does not treat incomplete or unreviewed sources as verified", () => {
    expect(isManufacturerEvidenceVerified(completeEvidence({ documentRevision: "" }))).toBe(false);
    expect(isManufacturerEvidenceVerified(completeEvidence({ reviewedBy: "" }))).toBe(false);
    expect(isManufacturerEvidenceVerified({ status: "unverified", sourceUrl: "https://manufacturer.example" })).toBe(false);
  });

  it("rejects non-http source schemes", () => {
    expect(validateManufacturerEvidence(completeEvidence({ sourceUrl: "file:///tmp/rope.pdf" })).some(issue => issue.includes("HTTP"))).toBe(true);
  });
});
