import { z } from "zod";
import { PORTFOLIO_PROJECTS } from "@/data/portfolio";
import { PROFILE } from "@/data/profile";
import {
  ArchitecturalPillarSchema,
  CapabilityGroupSchema,
  CareerRoleSchema,
  EducationEntrySchema,
  HeroMetricSchema,
  PortfolioProjectSchema,
} from "@/types/profile";

export const ProfileSummarySchema = z.object({
  name: z.string().min(1),
  title: z.string().min(1),
  tagline: z.string().min(1),
  location: z.string().min(1),
  availabilityStatus: z.string().min(1),
  heroLead: z.string().min(1),
  about: z.array(z.string().min(1)).min(1),
  languages: z.array(z.string().min(1)).min(1),
  metrics: z.array(HeroMetricSchema).min(1),
  pillars: z.array(ArchitecturalPillarSchema).min(1),
  education: z.array(EducationEntrySchema).min(1),
});

export const ContactInfoSchema = z.object({
  email: z.string().email(),
  location: z.string().min(1),
  linkedinUrl: z.string().url(),
  githubUrl: z.string().url(),
  availabilityStatus: z.string().min(1),
});

export const ProfileApiResponseSchema = z.object({
  profile: ProfileSummarySchema,
  contact: ContactInfoSchema,
  career: z.array(CareerRoleSchema).min(1),
  stack: z.array(CapabilityGroupSchema).min(1),
  portfolio: z.array(PortfolioProjectSchema),
});

export type ProfileApiResponse = Readonly<
  z.infer<typeof ProfileApiResponseSchema>
>;

/**
 * Builds the public, parameterless profile snapshot returned by `GET /api/profile`.
 * Excludes UI-only presentation fields such as `monogram` and `portraitPath`.
 */
export function buildProfileApiResponse(): ProfileApiResponse {
  return {
    profile: {
      name: PROFILE.name,
      title: PROFILE.title,
      tagline: PROFILE.tagline,
      location: PROFILE.location,
      availabilityStatus: PROFILE.availabilityStatus,
      heroLead: PROFILE.heroLead,
      about: PROFILE.aboutParagraphs,
      languages: PROFILE.languages,
      metrics: PROFILE.metrics,
      pillars: PROFILE.pillars,
      education: PROFILE.education,
    },
    contact: {
      email: PROFILE.email,
      location: PROFILE.location,
      linkedinUrl: PROFILE.linkedinUrl,
      githubUrl: PROFILE.githubUrl,
      availabilityStatus: PROFILE.availabilityStatus,
    },
    career: PROFILE.career,
    stack: PROFILE.capabilities,
    portfolio: [...PORTFOLIO_PROJECTS],
  };
}
