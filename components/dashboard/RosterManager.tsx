"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  Award,
  ExternalLink,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/dashboard/DashboardStates";
import { ImageCropDialog } from "@/components/dashboard/ImageCropDialog";
import { PillTabs } from "@/components/dashboard/PillTabs";
import { RichTextEditor } from "@/components/dashboard/RichTextEditor";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { richTextDoc } from "@/db/json";
import type { RoleTier } from "@/lib/enums";
import { EMPTY_RICH_TEXT_DOC, isRichTextDocEmpty } from "@/lib/richtext";
import { trpc } from "@/lib/trpc/client";
import { uploadImageToCloudinary } from "@/lib/upload";
import type { AdminRosterEntry, RosterSection } from "@/server/contracts";

const NO_DEPARTMENT = "none";

const TIER_LABELS: Record<RoleTier, string> = {
  elected_exco: "Elected Exco",
  aide: "Presidential Aide",
  dev_team: "Dev Team",
  alumni: "Alumni",
  staff: "Staff",
};

const SECTION_CONFIG: Record<
  RosterSection,
  {
    title: string;
    description: string;
    singular: string;
    defaultTier: RoleTier;
    rolePlaceholder: string;
    quotePlaceholder: string;
    publicUrl: (entry: AdminRosterEntry) => string;
  }
> = {
  alumni: {
    title: "Alumni & Yearbook",
    description: "Manage graduating cohort profiles, honours, statements, and yearbook stories.",
    singular: "Alumnus",
    defaultTier: "alumni",
    rolePlaceholder: "e.g. Valedictorian & Best Graduating Student",
    quotePlaceholder: "Yearbook statement or reflection...",
    publicUrl: (entry) => `/yearbook/${entry.slug}`,
  },
  staff: {
    title: "Faculty Staff",
    description: "Manage academic leadership, departmental heads, lecturers, and technologists.",
    singular: "Staff Member",
    defaultTier: "staff",
    rolePlaceholder: "e.g. Head of Department, Computer Science",
    quotePlaceholder: "Faculty quote or guiding philosophy...",
    publicUrl: (entry) => `/staff/${entry.slug}`,
  },
  executives: {
    title: "Executive Leadership",
    description: "Manage elected council officers, presidential aides, and the software dev team.",
    singular: "Executive",
    defaultTier: "elected_exco",
    rolePlaceholder: "e.g. President",
    quotePlaceholder: "Leadership statement or manifesto note...",
    publicUrl: (entry) => `/executives#${entry.slug}`,
  },
};

const optionalUrlField = z
  .string()
  .trim()
  .refine(
    (value) => !value || z.httpUrl().safeParse(value).success,
    "Enter a full URL starting with https:// or http://.",
  );

const rosterFormSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(128),
  roleTitle: z.string().trim().min(2, "Role or title must be at least 2 characters.").max(128),
  tier: z.enum(["elected_exco", "aide", "dev_team", "alumni", "staff"]),
  sessionSlug: z.string().min(1, "Select an academic session."),
  departmentSlug: z.string(),
  photoUrl: z.string().trim(),
  photoPublicId: z.string().trim(),
  honours: z.string().trim().max(255),
  quote: z.string().trim().max(1000),
  currentRole: z.string().trim().max(128),
  currentCompany: z.string().trim().max(128),
  linkedinUrl: optionalUrlField,
  githubUrl: optionalUrlField,
  portfolioUrl: optionalUrlField,
  bioJson: richTextDoc,
  sortOrder: z.number().int().min(0).max(9999),
  isFeaturedHomepage: z.boolean(),
});

type RosterFormValues = z.infer<typeof rosterFormSchema>;

function initialsFor(name: string) {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

interface RosterEditorDialogProps {
  mode: RosterSection;
  open: boolean;
  entry: AdminRosterEntry | null;
  defaultSessionSlug: string;
  onOpenChange: (open: boolean) => void;
}

function RosterEditorDialog({
  mode,
  open,
  entry,
  defaultSessionSlug,
  onOpenChange,
}: RosterEditorDialogProps) {
  const config = SECTION_CONFIG[mode];
  const utils = trpc.useUtils();
  const { data: departments } = trpc.department.list.useQuery();
  const { data: sessions } = trpc.session.list.useQuery();

  const [photoUploading, setPhotoUploading] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<{ src: string; name: string } | null>(null);

  const defaultValues: RosterFormValues = entry
    ? {
        fullName: entry.fullName,
        roleTitle: entry.roleTitle,
        tier: entry.tier,
        sessionSlug: entry.sessionSlug,
        departmentSlug: entry.departmentSlug ?? NO_DEPARTMENT,
        photoUrl: entry.photoUrl ?? "",
        photoPublicId: entry.photoPublicId ?? "",
        honours: entry.honours ?? "",
        quote: entry.quote ?? "",
        currentRole: entry.currentRole ?? "",
        currentCompany: entry.currentCompany ?? "",
        linkedinUrl: entry.linkedinUrl ?? "",
        githubUrl: entry.githubUrl ?? "",
        portfolioUrl: entry.portfolioUrl ?? "",
        bioJson: entry.bioJson ?? EMPTY_RICH_TEXT_DOC,
        sortOrder: entry.sortOrder,
        isFeaturedHomepage: entry.isFeaturedHomepage,
      }
    : {
        fullName: "",
        roleTitle: "",
        tier: config.defaultTier,
        sessionSlug: defaultSessionSlug,
        departmentSlug: NO_DEPARTMENT,
        photoUrl: "",
        photoPublicId: "",
        honours: "",
        quote: "",
        currentRole: "",
        currentCompany: mode === "staff" ? "University of Uyo" : "",
        linkedinUrl: "",
        githubUrl: "",
        portfolioUrl: "",
        bioJson: EMPTY_RICH_TEXT_DOC,
        sortOrder: 0,
        isFeaturedHomepage: false,
      };

  const form = useForm({
    resolver: zodResolver(rosterFormSchema),
    defaultValues,
    values: open ? defaultValues : undefined,
  });

  const watchedPhotoUrl = useWatch({ control: form.control, name: "photoUrl" });
  const watchedName = useWatch({ control: form.control, name: "fullName" });

  const saveMutation = trpc.admin.saveRosterMember.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.admin.listRoster.invalidate({ section: mode }),
        utils.admin.rosterStats.invalidate(),
      ]);
      toast.success(entry ? `${config.singular} updated.` : `${config.singular} added.`);
      onOpenChange(false);
    },
    onError: (err) => toast.error(err.message),
  });

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPendingCrop({ src: URL.createObjectURL(file), name: file.name });
  }

  function closeCropDialog() {
    if (pendingCrop) {
      URL.revokeObjectURL(pendingCrop.src);
      setPendingCrop(null);
    }
  }

  async function handleCroppedUpload(croppedFile: File) {
    closeCropDialog();
    setPhotoUploading(true);
    try {
      const uploaded = await uploadImageToCloudinary(croppedFile);
      form.setValue("photoUrl", uploaded.secureUrl, { shouldDirty: true });
      form.setValue("photoPublicId", uploaded.publicId, { shouldDirty: true });
      toast.success("Photo uploaded. Save to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setPhotoUploading(false);
    }
  }

  return (
    <>
      <ImageCropDialog
        imageSrc={pendingCrop?.src ?? null}
        fileName={pendingCrop?.name ?? "portrait.webp"}
        onClose={closeCropDialog}
        onConfirm={handleCroppedUpload}
      />

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (saveMutation.isPending || photoUploading) return;
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-base font-semibold">
              {entry ? `Edit ${config.singular}` : `Add ${config.singular}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Changes appear immediately on the public portal once saved.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) => {
                saveMutation.mutate({
                  roleId: entry?.roleId,
                  fullName: values.fullName,
                  roleTitle: values.roleTitle,
                  tier: mode === "executives" ? values.tier : config.defaultTier,
                  sessionSlug: values.sessionSlug,
                  departmentSlug:
                    values.departmentSlug === NO_DEPARTMENT ? null : values.departmentSlug,
                  photoUrl: values.photoUrl.trim() || null,
                  photoPublicId: values.photoPublicId.trim() || null,
                  honours: values.honours.trim() || null,
                  quote: values.quote.trim() || null,
                  currentRole: values.currentRole.trim() || null,
                  currentCompany: values.currentCompany.trim() || null,
                  linkedinUrl: values.linkedinUrl.trim() || null,
                  githubUrl: values.githubUrl.trim() || null,
                  portfolioUrl: values.portfolioUrl.trim() || null,
                  bioJson: isRichTextDocEmpty(values.bioJson) ? null : values.bioJson,
                  sortOrder: values.sortOrder,
                  isFeaturedHomepage: values.isFeaturedHomepage,
                });
              })}
              className="flex flex-col gap-4"
            >
              {/* Portrait upload */}
              <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3.5 sm:flex-row sm:items-center">
                <Avatar className="size-16 shrink-0 border">
                  {watchedPhotoUrl ? (
                    <AvatarImage src={watchedPhotoUrl} alt={watchedName || "Portrait"} />
                  ) : null}
                  <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                    {initialsFor(watchedName || config.singular)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" asChild disabled={photoUploading}>
                      <label className="cursor-pointer">
                        {photoUploading ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Upload className="size-3.5" />
                        )}
                        {photoUploading
                          ? "Uploading..."
                          : watchedPhotoUrl
                            ? "Change photo"
                            : "Upload photo"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={handlePhotoChange}
                        />
                      </label>
                    </Button>
                    {watchedPhotoUrl ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          form.setValue("photoUrl", "", { shouldDirty: true });
                          form.setValue("photoPublicId", "", { shouldDirty: true });
                        }}
                      >
                        <X className="size-3.5" />
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  <FormField
                    control={form.control}
                    name="photoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder="Or paste an image URL (https://...)"
                            className="h-8 text-xs"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Full name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Aniebiet O. Udo" maxLength={128} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="roleTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {mode === "executives" ? "Office / Title" : "Role / Designation"}
                      </FormLabel>
                      <FormControl>
                        <Input placeholder={config.rolePlaceholder} maxLength={128} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="departmentSlug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Department</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="h-9 w-full rounded-xl">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={NO_DEPARTMENT}>Faculty-wide / None</SelectItem>
                          {departments?.map((dept) => (
                            <SelectItem key={dept.slug} value={dept.slug}>
                              {dept.name} ({dept.shortName})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sessionSlug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Academic Session</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="h-9 w-full rounded-xl">
                            <SelectValue placeholder="Select session" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {sessions?.map((s) => (
                            <SelectItem key={s.slug} value={s.slug}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {mode === "executives" ? (
                <FormField
                  control={form.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Leadership Tier</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="h-9 w-full rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="elected_exco">Elected Executive</SelectItem>
                          <SelectItem value="aide">Presidential Aide</SelectItem>
                          <SelectItem value="dev_team">Software &amp; Dev Team</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {mode === "alumni" ? (
                <FormField
                  control={form.control}
                  name="honours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Academic Honours / Distinction</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. First Class Honours (4.89 CGPA)"
                          maxLength={255}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="currentRole"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {mode === "staff" ? "Academic Rank / Position" : "Current Role"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={mode === "staff" ? "e.g. Senior Lecturer" : "e.g. Software Engineer"}
                          maxLength={128}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currentCompany"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {mode === "staff" ? "Institution / Unit" : "Current Organization"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={mode === "staff" ? "University of Uyo" : "e.g. Paystack"}
                          maxLength={128}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="quote"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Quote / Statement</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        maxLength={1000}
                        placeholder={config.quotePlaceholder}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bioJson"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">
                      {mode === "alumni"
                        ? "Yearbook Article & Reflection"
                        : "Biography & Profile Article"}
                    </FormLabel>
                    <FormControl>
                      <RichTextEditor
                        value={field.value}
                        onChange={field.onChange}
                        placeholder={
                          mode === "alumni"
                            ? "Write their academic journey, highlights, and post-graduation story..."
                            : "Write their biography, research focus, and responsibilities..."
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="linkedinUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">LinkedIn URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://linkedin.com/in/..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="githubUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">GitHub URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://github.com/..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="portfolioUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Website / Portfolio</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 rounded-xl border bg-muted/35 p-3.5 sm:grid-cols-2 sm:items-center">
                <FormField
                  control={form.control}
                  name="isFeaturedHomepage"
                  render={({ field }) => (
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                      />
                      <span>Feature in homepage highlights</span>
                    </label>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3 space-y-0 sm:justify-end">
                      <FormLabel className="text-xs whitespace-nowrap">Display order</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={9999}
                          className="h-8 w-24"
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saveMutation.isPending}
                  onClick={() => onOpenChange(false)}
                  className="h-9 rounded-xl px-4 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={saveMutation.isPending || photoUploading}
                  className="h-9 rounded-xl px-4 text-xs"
                >
                  {saveMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
                  {entry ? "Save Changes" : `Add ${config.singular}`}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RosterManager({ mode }: { mode: RosterSection }) {
  const config = SECTION_CONFIG[mode];
  const utils = trpc.useUtils();

  const { data: entries, isLoading, error } = trpc.admin.listRoster.useQuery({ section: mode });
  const { data: departments } = trpc.department.list.useQuery();
  const { data: sessions } = trpc.session.list.useQuery();

  const [tab, setTab] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [sessionFilter, setSessionFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<AdminRosterEntry | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const deleteMutation = trpc.admin.deleteRosterMember.useMutation({
    onSuccess: async () => {
      setConfirmDeleteId(null);
      await Promise.all([
        utils.admin.listRoster.invalidate({ section: mode }),
        utils.admin.rosterStats.invalidate(),
      ]);
      toast.success(`${config.singular} removed.`);
    },
    onError: (err) => toast.error(err.message),
  });

  const allEntries = useMemo(() => entries ?? [], [entries]);
  const defaultSessionSlug =
    sessions?.find((s) => s.isCurrent)?.slug ?? sessions?.[0]?.slug ?? "2024-2025";

  const tabs = useMemo(() => {
    if (mode === "executives") {
      return [
        { value: "all", label: "All", count: allEntries.length },
        {
          value: "elected_exco",
          label: "Elected Excos",
          count: allEntries.filter((e) => e.tier === "elected_exco").length,
        },
        {
          value: "aide",
          label: "Presidential Aides",
          count: allEntries.filter((e) => e.tier === "aide").length,
        },
        {
          value: "dev_team",
          label: "Dev Team",
          count: allEntries.filter((e) => e.tier === "dev_team").length,
        },
      ] as const;
    }

    return [
      { value: "all", label: "All", count: allEntries.length },
      {
        value: "featured",
        label: "Featured",
        count: allEntries.filter((e) => e.isFeaturedHomepage).length,
      },
    ] as const;
  }, [mode, allEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter((item) => {
      if (mode === "executives") {
        if (tab !== "all" && item.tier !== tab) return false;
      } else if (tab === "featured" && !item.isFeaturedHomepage) {
        return false;
      }

      if (departmentFilter !== "all" && item.departmentSlug !== departmentFilter) return false;
      if (sessionFilter !== "all" && item.sessionSlug !== sessionFilter) return false;

      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.roleTitle.toLowerCase().includes(q) ||
        (item.currentCompany?.toLowerCase().includes(q) ?? false) ||
        (item.honours?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allEntries, mode, tab, departmentFilter, sessionFilter, search]);

  return (
    <div className="flex flex-col gap-6">
      <DashboardHeader
        title={config.title}
        description={config.description}
        badge={
          !isLoading ? (
            <Badge variant="outline" className="rounded-full text-[11px] font-semibold">
              {allEntries.length} total
            </Badge>
          ) : null
        }
        action={
          <Button
            type="button"
            size="sm"
            className="h-9 rounded-xl px-4 text-xs"
            onClick={() => {
              setEditEntry(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-3.5" />
            Add {config.singular}
          </Button>
        }
      />

      <PillTabs label={`Filter ${config.title}`} value={tab} onValueChange={setTab} tabs={tabs} />

      {isLoading ? (
        <ListSkeleton count={5} />
      ) : error ? (
        <ErrorState title={`Could not load ${config.title.toLowerCase()}`} message={error.message} />
      ) : (
        <Card className="overflow-hidden rounded-2xl py-0 shadow-2xs">
          <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">{config.title}</h2>
              <p className="text-xs text-muted-foreground">
                {filtered.length} record{filtered.length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              {mode !== "staff" && sessions && sessions.length > 0 ? (
                <Select value={sessionFilter} onValueChange={setSessionFilter}>
                  <SelectTrigger
                    aria-label="Filter by session"
                    className="h-9 w-full rounded-xl text-xs sm:w-44"
                  >
                    <SelectValue placeholder="All sessions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All sessions</SelectItem>
                    {sessions.map((s) => (
                      <SelectItem key={s.slug} value={s.slug}>
                        {s.name.replace(" Academic Session", "")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}

              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger
                  aria-label="Filter by department"
                  className="h-9 w-full rounded-xl text-xs sm:w-48"
                >
                  <SelectValue placeholder="All departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All departments</SelectItem>
                  {departments?.map((dept) => (
                    <SelectItem key={dept.slug} value={dept.slug}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name, role, company..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 rounded-xl bg-background pl-9 text-xs"
                />
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={
                  mode === "alumni" ? (
                    <GraduationCap className="size-5" />
                  ) : mode === "executives" ? (
                    <Award className="size-5" />
                  ) : (
                    <Users className="size-5" />
                  )
                }
                title={allEntries.length ? "No matching records" : `No ${config.title.toLowerCase()} yet`}
                action={
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-xl px-4 text-xs"
                    onClick={() => {
                      setEditEntry(null);
                      setDialogOpen(true);
                    }}
                  >
                    <Plus className="size-3.5" />
                    Add {config.singular}
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="text-xs hover:bg-transparent">
                  <TableHead className="py-3.5 pl-5 font-medium">Person</TableHead>
                  <TableHead className="py-3.5 font-medium">Department</TableHead>
                  <TableHead className="py-3.5 font-medium">
                    {mode === "staff" ? "Position" : "Session"}
                  </TableHead>
                  <TableHead className="py-3.5 font-medium">
                    {mode === "executives" ? "Tier" : mode === "alumni" ? "Honours" : "Status"}
                  </TableHead>
                  <TableHead className="py-3.5 pr-5 text-right font-medium">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.roleId} className="text-xs">
                    <TableCell className="py-3.5 pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          {item.photoUrl ? (
                            <AvatarImage src={item.photoUrl} alt={item.fullName} />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                            {initialsFor(item.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-medium text-foreground">{item.fullName}</p>
                            {item.isFeaturedHomepage ? (
                              <Star
                                className="size-3 shrink-0 fill-amber-500 text-amber-500"
                                aria-label="Featured"
                              />
                            ) : null}
                          </div>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {item.roleTitle}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {item.departmentShortName ? (
                        <Badge variant="outline" className="rounded-full text-[11px] font-medium">
                          {item.departmentShortName}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">Faculty-wide</span>
                      )}
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {mode === "staff" ? (
                        <span>{item.currentRole ?? "-"}</span>
                      ) : (
                        <span className="font-mono text-[11px]">{item.sessionSlug}</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {mode === "executives" ? (
                        <Badge variant="secondary" className="rounded-full text-[11px] font-normal">
                          {TIER_LABELS[item.tier]}
                        </Badge>
                      ) : mode === "alumni" ? (
                        item.honours ? (
                          <span className="line-clamp-1 text-foreground">{item.honours}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )
                      ) : item.isFeaturedHomepage ? (
                        <Badge variant="secondary" className="rounded-full text-[11px] font-normal">
                          Featured
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">Directory</span>
                      )}
                    </TableCell>

                    <TableCell className="pr-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          asChild
                          variant="outline"
                          size="icon-sm"
                          className="size-8 rounded-xl"
                          aria-label={`View ${item.fullName} on public portal`}
                        >
                          <Link href={config.publicUrl(item)} target="_blank">
                            <ExternalLink className="size-3.5" />
                          </Link>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditEntry(item);
                            setDialogOpen(true);
                          }}
                          className="h-8 rounded-xl px-2.5 text-xs"
                        >
                          <Pencil className="size-3" />
                          Edit
                        </Button>

                        {confirmDeleteId === item.roleId ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="h-8 rounded-xl px-2.5 text-xs"
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate({ roleId: item.roleId })}
                            >
                              {deleteMutation.isPending ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                "Delete"
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 rounded-xl px-2.5 text-xs"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="size-8 rounded-xl border-destructive/25 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setConfirmDeleteId(item.roleId)}
                            aria-label={`Delete ${item.fullName}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {dialogOpen ? (
        <RosterEditorDialog
          mode={mode}
          open={dialogOpen}
          entry={editEntry}
          defaultSessionSlug={defaultSessionSlug}
          onOpenChange={(next) => {
            setDialogOpen(next);
            if (!next) setEditEntry(null);
          }}
        />
      ) : null}
    </div>
  );
}
