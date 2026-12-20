// The shapes the API answers and accepts beside the reads: the opening load,
// the settings and the plans' patches. They live here, not in @tekio/db, so a
// client such as the web app takes them from the same package as the reads and
// never needs the database layer (RFC 0116).
import type {
  Adaptation, WeightEntry, BodyweightEntry, CardioEntry, MobilityEntry, MuscleGroup, ExerciseMuscleLink,
  SportEntry, DonationEntry, SleepEntry, ExposureBout, ExerciseAlias, ReadinessInput, PlannedExercise, PlannedSession,
  WeekStartDay,
} from './types'
import type { HrMaxSource } from './hrMax'
import type { ReadinessMethod } from './fusedRead'

/** One menu section and where it sits (user_section_config). */
export interface SectionConfig {
  sectionKey: string
  showInMenu: boolean
  sortOrder: number
}

/** Everything the prefs store reads off the profile row. One select rather than
 *  one per setting — they all live in `user_profiles`, and bootstrap wants them
 *  all at once. */
export interface UserProfile {
  weekStartDay: WeekStartDay
  /** The HRmax the user set and where it came from, plus the birth date the age estimate needs (roadmap 060). */
  hrMaxStored: number | null
  hrMaxSource: HrMaxSource | null
  birthDate: string | null
  /** The readiness method picked in Profile; null = automatic (RFC 0092). */
  readinessMethod: ReadinessMethod | null
}

/** A change to the profile: only the fields given are written. HRmax and its
 *  source share a column, last write wins, and clearing it clears its source too. */
export interface ProfilePatch {
  weekStartDay?: WeekStartDay
  hrMax?: { value: number | null; source: HrMaxSource }
  birthDate?: string | null
  readinessMethod?: ReadinessMethod | null
}

/** What a sport needs on first use: whether it has an opponent and a teammate. */
export interface NewSportFlags {
  hasCompetitor: boolean
  hasTeammate: boolean
}

interface AdaptationTarget {
  weeklyMuscleTarget: number
  weeklySessionTarget: number
  weeklyMinutesTarget: number
}

/** Per-adaptation weekly targets stored server-side (override the built-in defaults). */
export type AdaptationTargetMap = Partial<Record<Adaptation, AdaptationTarget>>

/** One Garmin sync asked for on demand (RFC 0110). */
export interface SyncRun {
  id: number
  status: 'requested' | 'ok' | 'failed'
  requestedAt: string
  finishedAt?: string
}

/** What a plan says, as the columns hold it. */
export type SessionPlanPatch = Omit<PlannedSession, 'id' | 'plannedBy' | 'loggedAs'>

/** Every row the web app opens with (`GET /api/start`). */
export interface StartRows {
  weights: WeightEntry[]
  bodyweight: BodyweightEntry[]
  cardio: CardioEntry[]
  mobility: MobilityEntry[]
  muscleGroups: MuscleGroup[]
  exerciseMuscles: ExerciseMuscleLink[]
  exerciseAdaptations: Record<string, Adaptation>
  sports: SportEntry[]
  sportTypes: Array<NewSportFlags & { name: string }>
  donations: DonationEntry[]
  sleep: SleepEntry[]
  sauna: ExposureBout[]
  cold: ExposureBout[]
  adaptationTargets: AdaptationTargetMap
  exerciseAliases: ExerciseAlias[]
  readinessInputs: ReadinessInput[]
  plans: PlannedExercise[]
  sessionPlans: PlannedSession[]
}

/** The profile and the menu's sections, made sure of on a first sign-in. */
export interface StartSettings {
  profile: UserProfile
  sections: SectionConfig[]
}
