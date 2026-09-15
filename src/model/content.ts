import type { FlagValue, LoopEndCause, SchoolId } from "./types";

export type Condition =
  | { type: "flag"; flag: string; equals: FlagValue }
  | { type: "loopFlag"; flag: string; equals: FlagValue }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "aptitudeBelow"; school: SchoolId; level: number }
  | { type: "journalTopic"; topicId: string }
  | { type: "loopNumberAtLeast"; loop: number }
  | { type: "resourceAtLeast"; resourceId: string; amount: number }
  | { type: "skillAtLeast"; skillId: string; competence: number }
  | { type: "journalTopicCountAtLeast"; prefix: string; count: number }
  | { type: "region"; regionId: string };

export type Trigger =
  | { type: "loopStart" }
  | { type: "location"; regionId: string }
  | { type: "actionPerformed"; actionId: string }
  | { type: "flagSet"; flag: string }
  | { type: "inLoopTimeAtLeast"; sec: number }
  | { type: "resourceThreshold"; resourceId: string; amount: number }
  | { type: "aptitudeAtLeast"; school: SchoolId; level: number }
  | { type: "explorationAtLeast"; regionId: string; percent: number };

export type Effect =
  | { type: "setFlag"; flag: string; value: FlagValue }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "showDialogue"; dialogueId: string }
  | { type: "grantLore"; loreId: string }
  | { type: "grantJournal"; topicId: string }
  | { type: "unlockAction"; actionId: string }
  | { type: "unlockRegion"; regionId: string }
  | { type: "grantResource"; resourceId: string; amount: number }
  | { type: "grantAptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "grantMuscleMemory"; points: number }
  | { type: "grantRecipe"; recipeId: string }
  | { type: "gateAptitudeTier"; school: SchoolId; tier: number }
  | { type: "endLoop"; cause: LoopEndCause; headline: string }
  | { type: "log"; text: string }
  | { type: "notable"; text: string }
  | { type: "playMusicCue"; cueId: string }
  | { type: "achievement"; id: string };

export interface StoryEvent { id: string; displayName?: string; trigger: Trigger; conditions?: Condition[]; effects: Effect[]; repeatable?: boolean; priority?: number; }
export interface DialogueChoice { text: string; effects?: Effect[]; conditions?: Condition[]; }
export interface DialogueLine { speaker: string; text: string; choices?: DialogueChoice[]; }
export interface Dialogue { id: string; pausesSim?: boolean; musicCue?: string; lines: DialogueLine[]; loopVariants?: { condition: Condition; overrideLineIndex: number; text: string }[]; }
export type XpSourceType = "instruction" | "dedicatedStudy" | "appliedUse" | "passiveExposure";

export const ACTION_CATEGORIES = ["Explore","Search","Gather","Hunt","Combat","Craft","Study","Train","Social","Stealth","Travel","Rest","Consume","Treat","Utility"] as const;
export type ActionCategory = (typeof ACTION_CATEGORIES)[number];
export const ACTION_EXERTIONS = ["None","Light","Moderate","Heavy","Extreme"] as const;
export type ActionExertion = (typeof ACTION_EXERTIONS)[number];
export const ACTION_PERSISTENCE_SEMANTICS = ["loopLocalPhysicalOutcome","persistentProgress","persistentCompletion","persistentMastery"] as const;
export type ActionPersistenceSemantic = (typeof ACTION_PERSISTENCE_SEMANTICS)[number];
export interface ActionSemanticsDef { category?: ActionCategory; exertion?: ActionExertion; persistence?: ActionPersistenceSemantic[]; }
export interface ResolvedActionSemantics { category: ActionCategory; exertion: ActionExertion; persistence: ActionPersistenceSemantic[]; }
export const LEGACY_ACTION_SEMANTICS: Readonly<ResolvedActionSemantics> = { category: "Utility", exertion: "None", persistence: [] };
export function resolveActionSemantics(semantics: ActionSemanticsDef, methodOverride?: Pick<ActionMethod, "category" | "exertion">): ResolvedActionSemantics { return { category: methodOverride?.category ?? semantics.category ?? LEGACY_ACTION_SEMANTICS.category, exertion: methodOverride?.exertion ?? semantics.exertion ?? LEGACY_ACTION_SEMANTICS.exertion, persistence: [...(semantics.persistence ?? LEGACY_ACTION_SEMANTICS.persistence)] }; }

export type Grant =
  | { type: "muscleMemoryReps"; repId: string; amount: number }
  | { type: "aptitudeXp"; school: SchoolId; amount: number; sourceType: XpSourceType }
  | { type: "resource"; resourceId: string; amount: number }
  | { type: "setLoopFlag"; flag: string; value: FlagValue }
  | { type: "setFlag"; flag: string; value: FlagValue };
export interface ContinuousPracticeDef { repId: string; repsPerLoopSec: number; failure?: { baseSurvivalSec: number; masteryExponent: number; headline: string }; }
export interface MethodMasteryDef { taskId?: string; groupId?: string; taskRepGain?: number; groupRepGain?: number; }
export interface SkillPracticeRelationship { quality: number; challengeProfileId: string; }
export interface MethodSkillRelationship { skillId: string; performance: "time" | "none"; practice?: SkillPracticeRelationship; }
export interface ActionMethod extends ActionSemanticsDef { id: string; label: string; requirements?: Condition[]; lockedHint?: string; primaryStat: string; animationCategory: string; baseTimeCostSec: number; costs?: { resourceId: string; amount: number }[]; grants?: Grant[]; practice?: ContinuousPracticeDef; mastery?: MethodMasteryDef; skillRelationship?: MethodSkillRelationship; committed?: boolean; onceSolvedFlag?: string; onceSolvedTimeCostSec?: number; }
export interface ActionDef extends ActionSemanticsDef { id: string; displayName: string; description?: string; regionId: string; hidden?: boolean; visibleIf?: Condition[]; repeatable?: boolean; depositId?: string; actionKind?: "search" | "gather" | "explore"; masteryGroup?: string; taskMasteryId?: string; taskRepGain?: number; groupRepGain?: number; methods: ActionMethod[]; }
export interface DepositDef { id: string; regionId: string; resourceId: string; displayName: string; baseCapPerLoop: number; capPerSearch: number; maxSearchesPerLoop?: number; discoveredFlag: string; }
export interface ExplorationMilestone { percent: number; id: string; title: string; hint: string; requires?: string; requiresClearedBy?: string; effects: Effect[]; }
export interface RegionExplorationDef { sweepBaseTimeSec: number; label?: string; description?: string; visibleIf?: Condition[]; tierHints?: { atPercent: number; text: string }[]; milestones: ExplorationMilestone[]; }
export interface TravelEdge extends ActionSemanticsDef { toRegionId: string; baseTimeCostSec: number; }
export interface RegionDef { id: string; displayName: string; description: string; startingRegion?: boolean; prologueStartingRegion?: boolean; mapKnownFromStart?: boolean; mapPosition?: {x:number;y:number}; unlockCondition?: Condition[]; unlockHint?: string; exploration?: RegionExplorationDef; travelEdges: TravelEdge[]; generatorsAvailable: string[]; musicCue?: string; }
export interface GeneratorDef { id: string; displayName: string; description: string; school?: SchoolId; unlock?: Condition[]; baseCost: {resourceId:string;amount:number}[]; costGrowth: number; outputs: {resourceId:string;ratePerSec:number}[]; inputs?: {resourceId:string;ratePerSec:number}[]; boost?: {multiplier:number;durationLoopSec:number;label:string}; }
export interface ResourceDef { id: string; displayName: string; icon: string; startAmount?: number; showFromStart?: boolean; }
export interface SchoolTier { tier:number; title:string; unlockText:string; knowledgeFlag?:string; knowledgeHint?:string; unlocksActions?:string[]; unlocksGenerators?:string[]; }
export interface SchoolDef { id:SchoolId; displayName:string; color:string; verb:string; description:string; unlockCondition?:Condition[]; unlockHint?:string; studyActionLabel:string; studySemantics?:ActionSemanticsDef; studyXpPerLoopSec:number; estimatedLoopsToMaxTier:number; tiers:SchoolTier[]; }
export interface NpcDef { id:string; name:string; role:"best_friend"|"antagonist"|"minor"; gender?:"opposite_of_player"|"boy"|"girl"|"none"; }
export interface LoreFragment { id:string; title:string; text:string; }
export interface JournalTopicDef { id:string; category:"intel"|"lore"|"people"|"places"; title:string; entryText:string; }
export interface MasteryCurveConfig { maxSpeed:number; softCapReps:number; }
export interface ExactMasteryCurveConfig extends MasteryCurveConfig { hardCapReps:number; }
export interface MasteryGroupConfig { displayName:string; maxSpeed?:number; softCapReps?:number; repGain?:number; }
export interface MasteryConfig { task:ExactMasteryCurveConfig; group:MasteryCurveConfig; totalMaxSpeed:number; defaultTaskRepGain:number; defaultGroupRepGain:number; groups:Record<string,MasteryGroupConfig>; }
export interface AdaptiveSkillChallengeProfile { kind:"adaptive"; }
export interface FixedCapabilitySkillChallengeProfile { kind:"fixedCapability"; masteryGroupId:string; fullRelevanceAtOrBelow:number; zeroRelevanceAtOrAbove:number; exactMasteryWeight:number; broadMasteryWeight:number; }
export type SkillChallengeProfile = AdaptiveSkillChallengeProfile | FixedCapabilitySkillChallengeProfile;
export interface SkillLearningConfig { competenceMax:number; baseRatePerEffectiveHour:number; plateauSnap:number; performancePerCompetence:number; performanceMaxSpeed:number; combinedProgressionMaxSpeed:number; challengeProfiles:Record<string,SkillChallengeProfile>; }
export interface BalanceConfig { timeScale:number; doomClockTotalSec:number; offlineCapRealSec:number; autosaveIntervalRealSec:number; xpSourceMultipliers:Record<XpSourceType,number>; aptitude:{xpBase:number;xpGrowth:number;timeCompressionPerLevel:number}; muscleMemory:{repPointBase:number;lifetimeSoftCap:number}; mastery:MasteryConfig; skillLearning:SkillLearningConfig; search:{timeGrowth:number;defaultMaxSearchesPerLoop:number}; exploration:{sweepYieldPercent:number;timeGrowth:number;maxSweepsPerLoop:number;crossLoopTimePenaltyDivisor:number;masteryGroupId:string}; loopHistoryCap:number; }
export interface SkillDef { id:string; name:string; description:string; selfTaughtCeiling?:number; }
export interface ContentPack { packId:string; version:number; minEngineVersion?:number; npcs?:NpcDef[]; resources?:ResourceDef[]; skills?:SkillDef[]; regions?:RegionDef[]; actions?:ActionDef[]; generators?:GeneratorDef[]; schools?:SchoolDef[]; storyEvents?:StoryEvent[]; dialogues?:Dialogue[]; loreFragments?:LoreFragment[]; journalTopics?:JournalTopicDef[]; deposits?:DepositDef[]; flagsDefined?:string[]; }
export interface ContentIndex { packs:string[]; balance:BalanceConfig; npcs:Record<string,NpcDef>; resources:Record<string,ResourceDef>; skills:Record<string,SkillDef>; regions:Record<string,RegionDef>; actions:Record<string,ActionDef>; generators:Record<string,GeneratorDef>; schools:Record<SchoolId,SchoolDef>; storyEvents:StoryEvent[]; dialogues:Record<string,Dialogue>; loreFragments:Record<string,LoreFragment>; journalTopics:Record<string,JournalTopicDef>; deposits:Record<string,DepositDef>; }
