/**
 * The professional record (SRS 14).
 *
 * Separate from Achievement: the timeline tells a story, the resume states
 * facts in the order a recruiter expects to find them.
 */
export interface Resume {
  readonly summary: string;

  /** Path to the downloadable PDF, once one exists. */
  readonly pdfUrl: string;

  readonly education: readonly EducationEntry[];
  readonly experience: readonly ExperienceEntry[];
  readonly skillGroups: readonly SkillGroup[];
  readonly certifications: readonly Certification[];
  readonly languages: readonly string[];
}

export interface EducationEntry {
  readonly id: number;
  readonly qualification: string;
  readonly institution: string;
  readonly period: string;
  readonly detail: string;
}

export interface ExperienceEntry {
  readonly id: number;
  readonly role: string;
  readonly organisation: string;
  readonly period: string;

  /** Bullet points, phrased as things done rather than duties held. */
  readonly highlights: readonly string[];
}

export interface SkillGroup {
  readonly id: number;
  readonly area: string;
  readonly skills: readonly string[];
}

export interface Certification {
  readonly id: number;
  readonly name: string;
  readonly issuer: string;
  readonly year: string;
}
