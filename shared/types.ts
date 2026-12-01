export const supportedLocales = ["fr", "en"] as const;
export type Locale = (typeof supportedLocales)[number];

export const themeNames = ["light", "dark"] as const;
export type ThemeName = (typeof themeNames)[number];

export const shellRouteKeys = [
  "dashboard",
  "bibliotheque",
  "lecture",
  "notebook",
  "firstPaper",
  "progression",
  "parametres",
] as const;

export type ShellRouteKey = (typeof shellRouteKeys)[number];

export type ShellNavItem = {
  key: ShellRouteKey;
  href: string;
  label: string;
  description: string;
};

export type HeroStat = {
  label: string;
  value: string;
  detail: string;
};

export type LandingHighlight = {
  title: string;
  description: string;
};

export type LandingCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  primaryCta: string;
  secondaryCta: string;
  highlights: LandingHighlight[];
  stats: HeroStat[];
};

export type AuthCopy = {
  signIn: {
    eyebrow: string;
    title: string;
    lead: string;
    emailLabel: string;
    passwordLabel: string;
    submitLabel: string;
    forgotPasswordLabel: string;
    switchPrompt: string;
    switchLink: string;
    verificationHint: string;
  };
  signUp: {
    eyebrow: string;
    title: string;
    lead: string;
    firstNameLabel: string;
    lastNameLabel: string;
    yearLabel: string;
    yearOptions: string[];
    emailLabel: string;
    passwordLabel: string;
    submitLabel: string;
    verificationHint: string;
    switchPrompt: string;
    switchLink: string;
  };
  reset: {
    eyebrow: string;
    title: string;
    lead: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    submitLabel: string;
    successLabel: string;
    backLink: string;
    sessionHint: string;
  };
};

export type ShellProfileCopy = {
  eyebrow: string;
  name: string;
  role: string;
  year: string;
  timezone: string;
  thesis: string;
  verification: string;
  keywords: string[];
};

export type ShellProfileOverride = Partial<Pick<ShellProfileCopy, "name" | "year" | "timezone" | "thesis" | "keywords">>;

export type DoctoralProfileValues = {
  thesisTitle: string;
  doctoralYear: string;
  university: string;
  laboratory: string;
  timezone: string;
  keywords: string[];
};

export const timezoneOptions = [
  "Africa/Casablanca",
  "Africa/Tunis",
  "Africa/Algiers",
  "Europe/Paris",
  "Europe/Brussels",
  "Europe/Geneva",
  "America/Montreal",
  "America/New_York",
  "Asia/Dubai",
  "UTC",
] as const;

export type SourceName = "openalex" | "crossref" | "semanticscholar";

export type SourceHit = {
  source: SourceName;
  sourceId: string;
  doi: string | null;
  title: string;
  authors: string[];
  year: number | null;
  abstract: string | null;
  url: string | null;
  fetchedAt: string;
};

export type SearchResultItem = {
  key: string;
  doi: string | null;
  title: string;
  authors: string[];
  year: number | null;
  abstract: string | null;
  url: string | null;
  sources: Pick<SourceHit, "source" | "sourceId" | "fetchedAt">[];
};

export type SourceError = {
  source: SourceName;
  message: string;
};

export type SearchResponse = {
  results: SearchResultItem[];
  errors: SourceError[];
};

export type SearchFilters = {
  yearFrom?: number;
  yearTo?: number;
  source?: SourceName;
  theme?: string;
};

export type LibrarySearchCopy = {
  label: string;
  placeholder: string;
  submitLabel: string;
  loadingLabel: string;
  emptyLabel: string;
  errorLabel: string;
  doiLabel: string;
  filtersLabel: string;
  yearFromLabel: string;
  yearToLabel: string;
  themeLabel: string;
  themePlaceholder: string;
  sourceLabel: string;
  allSourcesLabel: string;
  saveLabel: string;
  savingLabel: string;
  savedLabel: string;
  alreadySavedLabel: string;
  possibleDuplicateLabel: string;
  saveErrorLabel: string;
  retryLabel: string;
};

export type QuotaState = {
  allowed: boolean;
  quotaBytes: number;
  usedBytes: number;
  remainingBytes: number;
};

export type LibraryAddCopy = {
  title: string;
  quotaTitle: string;
  quotaLoadingLabel: string;
  quotaUsedLabel: string;
  quotaRemainingLabel: string;
  manualTitle: string;
  titleLabel: string;
  titlePlaceholder: string;
  authorsLabel: string;
  authorsPlaceholder: string;
  yearLabel: string;
  doiLabel: string;
  doiPlaceholder: string;
  urlLabel: string;
  urlPlaceholder: string;
  abstractLabel: string;
  submitLabel: string;
  savingLabel: string;
  successLabel: string;
  alreadySavedLabel: string;
  possibleDuplicateLabel: string;
  errorLabel: string;
  retryLabel: string;
  pdfTitle: string;
  pdfHint: string;
  pdfButtonLabel: string;
  pdfDropLabel: string;
  uploadingLabel: string;
  uploadSuccessLabel: string;
  alreadyUploadedLabel: string;
  notPdfLabel: string;
  tooLargeLabel: string;
  quotaExceededLabel: string;
};

export type PriorityLevelKey = "essential" | "very_relevant" | "complementary" | "advanced_research";

export type LibraryListCopy = {
  title: string;
  loadingLabel: string;
  emptyLabel: string;
  errorLabel: string;
  retryLabel: string;
  pdfLabel: string;
  duplicateHint: string;
  openLabel: string;
};

export type LibraryDetailCopy = {
  backLabel: string;
  readLabel: string;
  linkedNotesLabel: string;
  notFoundLabel: string;
  authorsLabel: string;
  noAuthorsLabel: string;
  yearLabel: string;
  doiLabel: string;
  sourceLabel: string;
  provenanceLabel: string;
  abstractLabel: string;
  noAbstractLabel: string;
  addedAtLabel: string;
  statusLabel: string;
  statusLabels: Record<string, string>;
  fileLabel: string;
  openPdfLabel: string;
  priorityTitle: string;
  priorityHint: string;
  priorityLabels: Record<PriorityLevelKey, string>;
  prioritySavedLabel: string;
  priorityErrorLabel: string;
  retryLabel: string;
  relevanceTitle: string;
  relevanceSuggestedLabel: string;
  noSignalLabel: string;
  keywordMatchLabel: string;
  thesisMatchLabel: string;
  inTitleLabel: string;
  inAbstractLabel: string;
};

export type NoteExtrasCopy = {
  attachmentsTitle: string;
  attachLabel: string;
  uploadingLabel: string;
  noAttachmentsLabel: string;
  removeLabel: string;
  invalidFileLabel: string;
  tooLargeLabel: string;
  quotaLabel: string;
  errorLabel: string;
  linksTitle: string;
  noLinksLabel: string;
  linkPlaceholder: string;
  unlinkLabel: string;
};

export type DailyPlanCopy = {
  recoTitle: string;
  statsTitle: string;
  startLabel: string;
  postponeLabel: string;
  completeLabel: string;
  doneLabel: string;
  allDoneLabel: string;
  noRecoLabel: string;
  todayLabel: string;
  weekLabel: string;
  streakLabel: string;
  inProgressLabel: string;
  editGoalsLabel: string;
  dailyGoalLabel: string;
  weeklyGoalLabel: string;
  saveLabel: string;
  resumeLabel: string;
  inTitleLabel: string;
  inAbstractLabel: string;
  priorityLabels: Record<string, string>;
};

export type NotebookCopy = {
  newLabel: string;
  untitledLabel: string;
  searchPlaceholder: string;
  favoritesLabel: string;
  favoriteLabel: string;
  ideaLabel: string;
  questionLabel: string;
  folderPlaceholder: string;
  tagsPlaceholder: string;
  categoryLabel: string;
  categories: Record<string, string>;
  selectLabel: string;
  emptyLabel: string;
  deleteLabel: string;
  savingLabel: string;
  savedLabel: string;
  saveErrorLabel: string;
  extras: NoteExtrasCopy;
};

export type PdfViewerCopy = {
  loadingLabel: string;
  errorLabel: string;
  pageLabel: string;
  prevLabel: string;
  nextLabel: string;
  zoomInLabel: string;
  zoomOutLabel: string;
};

export type AnalysisCopy = {
  title: string;
  loadingLabel: string;
  naLabel: string;
  savingLabel: string;
  savedLabel: string;
  saveErrorLabel: string;
  confirmLabel: string;
  confirmedAtLabel: string;
  incompleteLabel: string;
  questions: Record<string, string>;
};

export type AnnotationUiCopy = {
  categories: Record<string, string>;
  kindLabels: Record<string, string>;
  noteLabel: string;
  notePlaceholder: string;
  saveLabel: string;
  cancelLabel: string;
  deleteLabel: string;
  captureLabel: string;
  captureHintLabel: string;
  captureCategoryLabel: string;
  openCaptureLabel: string;
};

export type ReadingStatusCopy = {
  labels: Record<"not_started" | "in_progress" | "finished", string>;
  startLabel: string;
  finishLabel: string;
  resumeLabel: string;
  startedAtLabel: string;
  finishedAtLabel: string;
  lastActivityLabel: string;
  progressLabel: string;
};

export type ReadingCopy = {
  backLabel: string;
  noPdfLabel: string;
  fileErrorLabel: string;
  panelTitle: string;
  analysisSoonLabel: string;
  viewer: PdfViewerCopy;
  status: ReadingStatusCopy;
  analysis: AnalysisCopy;
  annotations: AnnotationUiCopy;
};

export type DeleteAccountCopy = {
  buttonLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  deletingLabel: string;
};

export type OnboardingCopy = {
  eyebrow: string;
  title: string;
  editTitle: string;
  lead: string;
  thesisLabel: string;
  thesisPlaceholder: string;
  yearLabel: string;
  yearOptions: string[];
  universityLabel: string;
  laboratoryLabel: string;
  timezoneLabel: string;
  timezoneHint: string;
  keywordsLabel: string;
  keywordsPlaceholder: string;
  keywordsAddLabel: string;
  keywordsHint: string;
  prefillNote: string;
  createSubmitLabel: string;
  editSubmitLabel: string;
  savingLabel: string;
  savedLabel: string;
};

export type ShellCopy = {
  eyebrow: string;
  title: string;
  description: string;
  status: string;
  profile: ShellProfileCopy;
  themeLabel: string;
  lightLabel: string;
  darkLabel: string;
  signOutLabel: string;
  nav: ShellNavItem[];
};
