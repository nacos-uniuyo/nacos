import { z } from "zod";
import { richTextDoc } from "@/db/json";
import {
  opportunityStatuses,
  opportunityTypes,
  projectCategories,
  roleNames,
  roleTiers,
} from "@/lib/enums";

/**
 * Read contracts for the public portal and member dashboard. These describe
 * what pages receive, not the storage shape. The Drizzle tables in
 * docs/rfc-cms-architecture.md are the source of truth; each contract here
 * maps onto one of them.
 */

export const roleTier = z.enum(roleTiers);
export const roleName = z.enum(roleNames);
export const projectCategory = z.enum(projectCategories);
export const opportunityType = z.enum(opportunityTypes);
export const opportunityStatus = z.enum(opportunityStatuses);

export const departmentSummary = z.object({
  slug: z.string(),
  name: z.string(),
  shortName: z.string(),
  summary: z.string(),
  hodName: z.string().nullable(),
});

export const schoolSessionSummary = z.object({
  slug: z.string(),
  name: z.string(),
  theme: z.string().nullable(),
  isCurrent: z.boolean(),
});

export const socialPlatform = z.discriminatedUnion("platform", [
  z.object({ platform: z.literal("github"), url: z.string() }),
  z.object({ platform: z.literal("linkedin"), url: z.string() }),
  z.object({ platform: z.literal("x"), url: z.string() }),
  z.object({ platform: z.literal("instagram"), url: z.string() }),
  z.object({ platform: z.literal("facebook"), url: z.string() }),
  z.object({ platform: z.literal("website"), url: z.string() }),
]);

export type SocialPlatform = z.infer<typeof socialPlatform>;

export const personSummary = z.object({
  slug: z.string(),
  fullName: z.string(),
  roleTitle: z.string(),
  tier: roleTier,
  sessionSlug: z.string(),
  departmentSlug: z.string().nullable(),
  photoUrl: z.string().nullable(),
  isFeaturedHomepage: z.boolean(),
  quote: z.string().nullable().optional(),
  honours: z.string().nullable().optional(),
  matricNumber: z.string().nullable().optional(),
  currentRole: z.string().nullable().optional(),
  currentCompany: z.string().nullable().optional(),
  socials: z.array(socialPlatform).optional(),
  linkedinUrl: z.string().nullable().optional(),
  githubUrl: z.string().nullable().optional(),
  portfolioUrl: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  officeLocation: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  bioJson: richTextDoc.nullable().optional(),
  researchAreas: z.array(z.string()).optional(),
});

export const projectSummary = z.object({
  slug: z.string(),
  title: z.string(),
  tagline: z.string(),
  category: projectCategory,
  departmentSlug: z.string(),
  courseCode: z.string().nullable(),
  teamDisplayName: z.string().nullable(),
  repoUrl: z.string().nullable(),
  demoUrl: z.string().nullable(),
  featured: z.boolean(),
  bannerUrl: z.string().nullable().optional(),
  descriptionJson: richTextDoc.optional(),
  galleryUrls: z.array(z.string()).optional(),
  leadContributors: z
    .array(z.object({ name: z.string(), role: z.string().optional() }))
    .optional(),
  sessionSlug: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
});

export const opportunitySummary = z.object({
  slug: z.string(),
  title: z.string(),
  orgName: z.string(),
  type: opportunityType,
  departmentSlug: z.string().nullable(),
  location: z.string(),
  deadline: z.string().nullable(),
  applyUrl: z.string().nullable(),
  hasInternalDetails: z.boolean().default(false),
  imageUrl: z.string().nullable().optional(),
  excerpt: z.string().nullable().optional(),
  descriptionJson: richTextDoc.optional(),
  orgUrl: z.string().nullable().optional(),
  orgLogoUrl: z.string().nullable().optional(),
});

export const eventSummary = z.object({
  slug: z.string(),
  title: z.string(),
  tagline: z.string().nullable(),
  startDate: z.string(),
  endDate: z.string(),
  venueName: z.string(),
  flyerUrl: z.string().nullable(),
});

export const postSummary = z.object({
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  publishedAt: z.string().nullable(),
  coverUrl: z.string().nullable(),
  featured: z.boolean(),
});

export const goodwillSummary = z.object({
  authorName: z.string(),
  authorTitle: z.string(),
  message: z.string(),
});

/* -------------------------------------------------------------------------- */
/* Phase 4: Member Dashboard Contracts                                       */
/* -------------------------------------------------------------------------- */

export const userProfile = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  image: z.string().nullable(),
  role: roleName,
  departmentId: z.string().uuid().nullable(),
  departmentName: z.string().nullable(),
  departmentSlug: z.string().nullable(),
  regNumber: z.string().nullable(),
  createdAt: z.date().or(z.string()),
  claimedPerson: z
    .object({
      id: z.string().uuid(),
      slug: z.string(),
      fullName: z.string(),
      photoUrl: z.string().nullable(),
      currentRole: z.string().nullable(),
    })
    .nullable(),
});

export const dashboardStats = z.object({
  submittedProjectsCount: z.number(),
  approvedProjectsCount: z.number(),
  pendingProjectsCount: z.number(),
  submittedOpportunitiesCount: z.number(),
  savedBookmarksCount: z.number(),
  hasCompletedProfile: z.boolean(),
});

export const memberProjectSubmission = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  tagline: z.string(),
  category: projectCategory,
  departmentId: z.string().uuid(),
  departmentName: z.string().nullable(),
  departmentSlug: z.string().nullable(),
  status: z.enum(["draft", "submitted", "approved", "rejected"]),
  rejectionReason: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
});

export const memberOpportunitySubmission = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  orgName: z.string(),
  type: opportunityType,
  status: opportunityStatus,
  rejectionReason: z.string().nullable(),
  location: z.string(),
  deadline: z.date().or(z.string()).nullable(),
  applyUrl: z.string(),
  createdAt: z.date().or(z.string()),
});

export const bookmarkedOpportunity = z.object({
  bookmarkId: z.string().uuid(),
  bookmarkedAt: z.date().or(z.string()),
  opportunity: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    title: z.string(),
    orgName: z.string(),
    orgLogoUrl: z.string().nullable(),
    type: opportunityType,
    location: z.string(),
    deadline: z.date().or(z.string()).nullable(),
    applyUrl: z.string(),
    status: opportunityStatus,
  }),
});

export type DepartmentSummary = z.infer<typeof departmentSummary>;
export type SchoolSessionSummary = z.infer<typeof schoolSessionSummary>;
export type PersonSummary = z.infer<typeof personSummary>;
export type ProjectSummary = z.infer<typeof projectSummary>;
export type OpportunitySummary = z.infer<typeof opportunitySummary>;
export type EventSummary = z.infer<typeof eventSummary>;
export type PostSummary = z.infer<typeof postSummary>;
export type GoodwillSummary = z.infer<typeof goodwillSummary>;
export type UserProfile = z.infer<typeof userProfile>;
export type DashboardStats = z.infer<typeof dashboardStats>;
export type MemberProjectSubmission = z.infer<typeof memberProjectSubmission>;
export type MemberOpportunitySubmission = z.infer<typeof memberOpportunitySubmission>;
export type BookmarkedOpportunity = z.infer<typeof bookmarkedOpportunity>;

export const deansMessageSummary = z.object({
  heading: z.string().min(1),
  body: z.string().min(1),
  authorName: z.string().min(1),
  authorTitle: z.string().min(1),
  photoUrl: z.string().nullable().optional(),
  photoPublicId: z.string().nullable().optional(),
});

export type DeansMessageSummary = z.infer<typeof deansMessageSummary>;

/** What an admin may save as the Dean's message. The editor form and the mutation share it. */
export const deansMessageInput = z.object({
  heading: z
    .string()
    .trim()
    .min(1, "Add a heading.")
    .max(120, "Keep the heading under 120 characters."),
  body: z
    .string()
    .trim()
    .min(1, "Write the message.")
    .max(4000, "Keep the message under 4000 characters."),
  authorName: z
    .string()
    .trim()
    .min(1, "Add the author's name.")
    .max(128, "Keep the name under 128 characters."),
  authorTitle: z
    .string()
    .trim()
    .min(1, "Add the author's title.")
    .max(128, "Keep the title under 128 characters."),
  photoUrl: z.string().url().nullable().optional(),
  photoPublicId: z.string().nullable().optional(),
});

export type DeansMessageInput = z.infer<typeof deansMessageInput>;

export const rosterSection = z.enum(["alumni", "staff", "executives"]);
export type RosterSection = z.infer<typeof rosterSection>;

export const executiveTier = z.enum(["elected_exco", "aide", "dev_team"]);
export type ExecutiveTier = z.infer<typeof executiveTier>;

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (value) => !value || z.httpUrl().safeParse(value).success,
    "Enter a valid URL starting with https:// or http://.",
  );

export const adminRosterEntry = z.object({
  roleId: z.string().uuid(),
  personId: z.string().uuid(),
  slug: z.string(),
  fullName: z.string(),
  roleTitle: z.string(),
  tier: roleTier,
  sessionSlug: z.string(),
  sessionName: z.string(),
  departmentSlug: z.string().nullable(),
  departmentName: z.string().nullable(),
  departmentShortName: z.string().nullable(),
  photoUrl: z.string().nullable(),
  photoPublicId: z.string().nullable(),
  honours: z.string().nullable(),
  quote: z.string().nullable(),
  currentRole: z.string().nullable(),
  currentCompany: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  githubUrl: z.string().nullable(),
  portfolioUrl: z.string().nullable(),
  bioJson: richTextDoc.nullable(),
  sortOrder: z.number(),
  isFeaturedHomepage: z.boolean(),
  claimedByUserId: z.string().uuid().nullable(),
  createdAt: z.date().or(z.string()),
});

export type AdminRosterEntry = z.infer<typeof adminRosterEntry>;

export const saveRosterMemberInput = z.object({
  roleId: z.string().uuid().optional(),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(128),
  roleTitle: z.string().trim().min(2, "Role or title must be at least 2 characters.").max(128),
  tier: roleTier,
  sessionSlug: z.string().trim().min(1, "Select an academic session."),
  departmentSlug: z.string().nullable(),
  photoUrl: z.string().trim().nullable().optional(),
  photoPublicId: z.string().trim().nullable().optional(),
  honours: z.string().trim().max(255).nullable().optional(),
  quote: z.string().trim().max(1000).nullable().optional(),
  currentRole: z.string().trim().max(128).nullable().optional(),
  currentCompany: z.string().trim().max(128).nullable().optional(),
  linkedinUrl: optionalHttpUrl.nullable().optional(),
  githubUrl: optionalHttpUrl.nullable().optional(),
  portfolioUrl: optionalHttpUrl.nullable().optional(),
  bioJson: richTextDoc.nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999),
  isFeaturedHomepage: z.boolean(),
});

export type SaveRosterMemberInput = z.infer<typeof saveRosterMemberInput>;

export const rosterStatsSummary = z.object({
  alumniCount: z.number(),
  staffCount: z.number(),
  executivesCount: z.number(),
});

export type RosterStatsSummary = z.infer<typeof rosterStatsSummary>;
