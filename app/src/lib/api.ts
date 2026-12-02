// The commands of the Rust side (app/src-tauri/src), typed.
import { invoke } from "@tauri-apps/api/core";

export type Group = "spell" | "class" | "feature" | "species" | "background" | "feat" | "item" | "creature" | "rule";

export const GLYPH: Record<Group, string> = {
  spell: "✦",
  class: "◆",
  feature: "◇",
  species: "●",
  background: "■",
  feat: "★",
  item: "♦",
  creature: "▲",
  rule: "¶",
};

// ---- data and campaigns ----

export interface CampaignInfo {
  slug: string;
  name: string;
  sources: string[];
  homebrew: string[];
  show_reprinted: boolean;
  source: string;
  active: boolean;
}

export interface Startup {
  ready: boolean;
  stage: string;
}

export const startup = () => invoke<Startup>("startup");

export interface Status {
  loaded: boolean;
  entries: number;
  imported: [string, number][];
  /// Imported homebrew: sources, entities.
  homebrew: [number, number];
  campaigns: CampaignInfo[];
  campaign: string | null;
  problems: string[];
  /// How the last load went: stage, milliseconds.
  timings: [string, number][];
}

export interface Imported {
  summary: string;
  skipped: [string, string][];
  status: Status;
}

export interface Source {
  id: string;
  name: string;
  group: string;
  published: string | null;
}

export interface BrewSource {
  id: string;
  name: string;
  authors: string[];
  /// `one` for homebrew written for the 2024 rules.
  edition: string;
  kinds: [string, number][];
}

export interface Sources {
  sources: Source[];
  presets: [string, string[]][];
  homebrew: BrewSource[];
}

export const status = () => invoke<Status>("status");
export const importZip = (path: string) => invoke<Imported>("import_zip", { path });

// ---- backups, exports and importing any file ----
export type Every = "off" | "day" | "week" | "month";
export interface SavedBackup {
  name: string;
  path: string;
  bytes: number;
}
export interface Backups {
  every: Every;
  keep: number;
  /// Where they go.
  folder: string;
  /// Whether that is a folder the user chose.
  chosen: boolean;
  /// Newest first.
  list: SavedBackup[];
}
/// What a picked file is, before importing it.
export interface ImportPlan {
  what: "backup" | "character" | "campaign" | "entries" | "data";
  name: string;
  /// Books it needs that are not here.
  missing: string[];
  /// What of that name is here already.
  clash: string | null;
  /// Entries all in the data already (from a book).
  already: boolean;
}
export type OnClash = "refuse" | "replace" | "keep_both";
export const backups = () => invoke<Backups>("backups");
export const backupNow = () => invoke<Backups>("backup_now");
export const backupSchedule = (every: Every, keep: number) => invoke<Backups>("backup_schedule", { every, keep });
/// Ask for another backups folder (the system's folder picker): it, or null.
export const pickBackupFolder = () => invoke<string | null>("pick_backup_folder");
/// Back up into `folder` from now on (null: the default folder).
export const backupFolder = (folder: string | null) => invoke<Backups>("backup_folder", { folder });
export const restoreBackup = (path: string) => invoke<Status>("restore_backup", { path });
export const importPlan = (path: string) => invoke<ImportPlan>("import_plan", { path });
export const importFile = (path: string, onClash: OnClash) =>
  invoke<{ summary: string; status: Status }>("import_file", { path, onClash });
export const exportCharacter = (path: string) => invoke<string>("export_character", { path });
export const exportCampaign = (slug: string, path: string) => invoke<string>("export_campaign", { slug, path });
export const exportEntry = (id: number, path: string) => invoke<string>("export_entry", { id, path });
export const sources = () => invoke<Sources>("sources");
export const createCampaign = (name: string, sources: string[]) => invoke<Status>("create_campaign", { name, sources });
export const activateCampaign = (slug: string) => invoke<Status>("activate_campaign", { slug });
export const setCampaignSources = (slug: string, sources: string[], homebrew: string[], showReprinted: boolean) =>
  invoke<Status>("set_campaign_sources", { slug, sources, homebrew, showReprinted });
export const clearImported = (homebrewOnly: boolean) => invoke<Status>("clear_imported", { homebrewOnly });
export const resetApp = () => invoke<Status>("reset_app");
export const deleteCampaign = (slug: string) => invoke<Status>("delete_campaign", { slug });
export const renameCampaign = (slug: string, name: string) => invoke<Status>("rename_campaign", { slug, name });

// ---- compendium ----

export interface Row {
  id: number;
  name: string;
  source: string;
  group: Group;
}

export interface Found {
  rows: Row[];
  total: number;
  /// (label, count, its kinds' colour group: "all" for All).
  categories: [string, number, Group | "all"][];
  category: number;
  hints: [string, string][];
  suggestions: [string, number][];
  /// The orders results can be in, and the one used.
  orders: string[];
  order: number;
}

export interface Style {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  mechanic: boolean;
  muted: boolean;
}

export interface Link {
  tag: string;
  args: string;
}

export interface Span {
  text: string;
  style: Style;
  link: Link | null;
}

export interface Table {
  caption: Span[] | null;
  header: Span[][];
  rows: Span[][][];
}

export type Block =
  | { type: "heading"; c: { level: number; text: Span[] } }
  | { type: "paragraph"; c: Span[] }
  | { type: "list"; c: Block[][] }
  | { type: "table"; c: Table }
  | { type: "inset"; c: { title: Span[] | null; body: Block[] } }
  | { type: "quote"; c: { body: Block[]; by: string | null } }
  | { type: "properties"; c: Span[][] }
  | { type: "rule" };

export interface Entry {
  id: number;
  name: string;
  kind: string;
  group: Group;
  source: string;
  page: number | null;
  blocks: Block[];
  /// For a feature of a bigger entry (a species trait): that entry.
  from: { id: number; name: string; kind: string; group: Group } | null;
}

export const search = (category: number, query: string, order = 0) => invoke<Found>("search", { category, query, order });
export const entry = (id: number) => invoke<Entry>("entry", { id });
/// One feature of an entry (a species trait), or the whole entry.
export const featureEntry = (id: number, part: string) => invoke<Entry>("feature_entry", { id, part });
export const follow = (link: Link) => invoke<number | null>("follow", { tag: link.tag, args: link.args });

// ---- characters ----

export interface RosterRow {
  slug: string;
  name: string;
  identity: string;
}

export interface Header {
  name: string;
  identity: string;
  level: number;
  pending: number;
  spells_to_choose: number;
  warnings: string[];
}

export interface Ability {
  key: string;
  name: string;
  score: string;
  modifier: string;
  save: string;
  proficient: boolean;
}

export interface Skill {
  key: string;
  name: string;
  ability: string;
  proficiency: "none" | "half" | "proficient" | "expertise";
  bonus: string;
}

export interface Tracker {
  id: string;
  name: string;
  left: number;
  max: number;
  recharge: string;
  stat: string;
  /// The feature whose rules keep it, for a feature's resource.
  feature: number | null;
  /// The part of the feature to show (one trait of a species).
  part: string | null;
}

export interface AttackRow {
  slug: string;
  name: string;
  hand: "" | "main" | "off" | "both" | "pair";
  hit: string;
  proficient: boolean;
  damage: string;
  range: string;
  notes: string[];
  problems: string[];
  properties: string[];
  /// Can be held in both hands (Versatile or Two-Handed).
  both_hands: boolean;
  line: number | null;
}

export interface Rolled {
  title: string;
  result: string;
  detail: string;
  extra: string[];
  crit: boolean | null;
}

export interface Condition {
  name: string;
  summary: string;
}

export interface Overview {
  abilities: Ability[];
  casting: { name: string; dc: string; attack: string }[];
  skills: Skill[];
  tiles: { key: string; label: string; value: string }[];
  hp: { current: number; max: number; temp: number; death_successes: number; death_failures: number; dead: boolean };
  conditions: Condition[];
  /** The condition had at a level (Exhaustion), if the rules have one, and its levels. */
  exhaustion_name: string | null;
  exhaustion_max: number;
  exhaustion: number;
  exhaustion_summary: string;
  concentration: string | null;
  rolls: Rolled[];
  next_roll: "normal" | "advantage" | "disadvantage";
  /// The names a custom roll can use, with their values.
  roll_vars: [string, number][];
  trackers: Tracker[];
  toggles: { key: string; name: string; on: boolean }[];
  held: string[];
  attacks: AttackRow[];
  riders: { value: string; name: string; when: string }[];
  /** Actions the rules give. */
  actions: ActionRow[];
  traits: Traits;
}

export interface ActionRow {
  name: string;
  /** The rule it comes from. */
  origin: string;
  /** `+5 to hit`, `DC 13 Constitution`, `7 temporary hit points`. */
  what: string;
  /** `2d6 cold`, `heals 1d8 + 3`. */
  dice: string;
  /** What a use costs, with what is left. */
  cost: string | null;
  note: string | null;
}

/** What the character is, senses, moves by and withstands. */
export interface Traits {
  creature_type: string | null;
  speeds: string[];
  senses: string[];
  resistances: string[];
  immunities: string[];
  vulnerabilities: string[];
  condition_immunities: string[];
  tools: string[];
}

export interface Feature {
  index: number;
  entity: number;
  name: string;
  level: number;
  automated: boolean;
  mastery: string | null;
}

export interface Target {
  kind: "class" | "grant";
  class_id?: string;
  key?: string;
}

export type SpellRow =
  | {
      type: "header";
      title: string;
      detail: string;
      counts: [string, number, number][];
      class_id: string | null;
      /// A casting class's save DC, spell attack and highest spell level.
      dc: string | null;
      attack: string | null;
      max_level: number | null;
    }
  | {
      type: "spell";
      id: string;
      entity: number | null;
      name: string;
      mark: "cantrip" | "prepared" | "book" | "granted";
      detail: string;
      /// 0 for a cantrip; null when the spell is not in the data.
      level: number | null;
      /// It has dice to roll (damage or healing).
      rollable: boolean;
      favorite: boolean;
      castable: boolean;
      free: boolean;
      target: Target | null;
      class_id: string | null;
      /// Where the character has it: the casting class or the feature, for
      /// its attack and DC and how it is cast.
      origin: string | null;
      in_favorites: boolean;
      /// What a cast without a slot spends, when a resource pays for it.
      cost: string | null;
    }
  | { type: "choice"; key: string; filter: string; missing: number; text: string };

export interface Line {
  index: number;
  depth: number;
  name: string;
  entity: number | null;
  quantity: number;
  weight: number;
  /// A quick item's description.
  description: string | null;
  kind: string;
  worn: boolean;
  held: boolean;
  attuned: boolean;
  needs_attunement: boolean;
  fill: string | null;
  /// An equipment pack, to unpack into its contents.
  pack: boolean;
  over: boolean;
  weightless: boolean;
  /// Its container settings as typed (`30`, `no limit weightless`), or "".
  container: string;
  /// A weapon: whether it counts as a monk weapon (null when that does
  /// not apply).
  weapon_kind: { name: string; on: boolean } | null;
  /// Something to wear or hold, or worn or held already.
  equippable: boolean;
}

export interface Inventory {
  lines: Line[];
  carried: number;
  capacity: number;
  attuned: number;
  coins: [string, number][];
  worn: { slot: string; label: string; items: [number, string][] }[];
  main_hand: [number, string] | null;
  off_hand: [number, string] | null;
}

export interface Sheet {
  slug: string;
  header: Header;
  overview: Overview;
  features: { title: string; features: Feature[] }[];
  spells: SpellRow[];
  inventory: Inventory;
  companions: Companions;
}

export interface Companions {
  list: CompanionCard[];
  /// What gives companions, and what each may be.
  givers: Giver[];
}

export interface CompanionCard {
  index: number;
  name: string;
  creature: string;
  creature_id: string;
  /// Its creature, to show its stat block.
  entity: number | null;
  /// `Familiar`, or `Follower` for one nothing gives.
  kind: string;
  type_line: string;
  away: boolean;
  /// Null: its creature is not in the data.
  numbers: CompanionNumbers | null;
  conditions: string[];
  notes: string;
}

export interface CompanionNumbers {
  hp: number;
  hp_max: number;
  temp_hp: number;
  ac: number;
  initiative: number;
  speed: string;
  abilities: { key: string; score: number; modifier: number; save: number }[];
  skills: { key: string; name: string; bonus: number }[];
  passive_perception: number;
  senses: string;
  languages: string;
  cr: string | null;
  actions: CompanionAction[];
}

export interface CompanionAction {
  name: string;
  section: string;
  attack: number | null;
  save: string | null;
  dc: number | null;
  damage: string | null;
  heal: string | null;
}

export interface Giver {
  id: string;
  name: string;
  kind: string;
  /// [id, name, challenge rating]
  creatures: [string, string, string][];
  types: string[];
  most: number;
  have: number;
  spell_level: number | null;
}

/// What a companion rolls.
export type CompanionRoll =
  | { roll: "ability"; key: string }
  | { roll: "save"; key: string }
  | { roll: "skill"; key: string }
  | { roll: "initiative" }
  | { roll: "action"; name: string };

export interface Outcome {
  message: string;
  changed: boolean;
  rolled: Rolled | null;
  /// A cast spell that gives a companion: ask for it.
  summon: { giver: Giver; spell_level: number } | null;
}

export interface Done {
  outcome: Outcome;
  sheet: Sheet;
}

export interface Choice {
  label: string;
  hint: string;
  warning: string | null;
  value: string;
}

export interface Options {
  title: string;
  choices: Choice[];
  pick: number;
  /// How many more can be chosen at once (several spells).
  left: number;
  /// Spells: each choice's level, the spells already had, the counts.
  spells: SpellLists | null;
  default: number;
  target: Target | null;
}

/// A list of spells to choose from, by level (`Options.spells`).
export interface SpellLists {
  levels: number[];
  had: { choice: Choice; level: number; how: string }[];
  /// Had, and the most there may be.
  cantrips: [number, number];
  /// Levelled spells: one count for every level.
  spells: [number, number];
  max_level: number;
}

/// A spell given up in the spell picker, and how it was had.
export type RemovedSpell = { id: string; how: string };

export interface Part {
  kind: string;
  value: string;
  origin: string;
  note: string | null;
  applied: boolean;
}

export interface Breakdown {
  title: string;
  value: string;
  parts: Part[];
}

/// A dnt-core command (see crates/dnt-core/src/commands.rs).
export type Command = { command: string; [field: string]: unknown };

export type Roll =
  | { type: "ability"; key: string }
  | { type: "save"; key: string }
  | { type: "skill"; key: string }
  | { type: "initiative" }
  | { type: "attack"; slug: string }
  | { type: "spell"; id: string; origin?: string | null }
  | { type: "custom"; text: string }
  | { type: "companion"; index: number; roll: CompanionRoll };

export type Wanted =
  | { type: "items" }
  | { type: "creatures"; giver?: string | null }
  | { type: "wear"; line: number }
  | { type: "containers"; line: number }
  | { type: "class_spells"; class_id: string; all?: boolean }
  | { type: "grant_spells"; key: string; filter: string; missing: number }
  | { type: "cast"; id: string; origin?: string | null }
  | { type: "mastery" };

export type Question =
  | { type: "pick"; title: string; choices: Choice[]; count: number }
  | { type: "number"; title: string }
  | { type: "abilities"; scores: { method: Method; scores: number[] } }
  | { type: "confirm" };

/// How ability scores are set.
export type Method = "standard_array" | "point_buy" | "manual";

export type Answer =
  | { type: "pick"; value: string[] }
  | { type: "number"; value: number }
  | { type: "scores"; value: number[] }
  | { type: "method"; value: Method };

export interface Step {
  question: Question;
  summary: string[];
}

/// A step of the new character's checklist, with what was chosen in it.
export interface CreationStepRow {
  label: string;
  done: boolean;
  current: boolean;
  chosen: [string, string][];
  /// Whether it can be opened again (it asked something already).
  reopens: boolean;
}

export interface CreationStep {
  question: Question;
  summary: [string, string][];
  steps: CreationStepRow[];
  /// Whether the choices have a text to read (creationPreview).
  details: boolean;
  name: string;
}

export interface Preview {
  entity: Entry | null;
  equipment: [string, string[]] | null;
  identity: string;
  stats: [string, string][];
  abilities: [string, string, string][];
  warnings: string[];
}

export interface PendingChoice {
  level: number;
  key: string;
  from: string;
  left: number;
  question: Question;
}

export const roster = () => invoke<RosterRow[]>("roster");
export const unreadableCharacters = () => invoke<string[]>("unreadable_characters");
export const openCharacter = (slug: string) => invoke<Sheet>("open_character", { slug });
export const closeCharacter = () => invoke<void>("close_character");
export const deleteCharacter = () => invoke<string>("delete_character");
export const sheet = () => invoke<Sheet>("sheet");
export const command = (command: Command) => invoke<Done>("command", { command });
export const roll = (what: Roll) => invoke<{ line: string; rolled: Rolled; sheet: Sheet }>("roll", { what });
export const cycleAdvantage = () => invoke<Sheet>("cycle_advantage");
export const breakdown = (key: string) => invoke<Breakdown | null>("breakdown", { key });
export const conditions = () => invoke<[Condition, boolean][]>("conditions");
export const options = (wanted: Wanted) => invoke<Options>("options", { wanted });
export const pending = () => invoke<PendingChoice | null>("pending");
export const levelupStart = () => invoke<Step>("levelup_start");
export const levelupAnswer = (answer: Answer) => invoke<Step>("levelup_answer", { answer });
export const levelupApply = () => invoke<Done>("levelup_apply");
export const creationStart = (name: string) => invoke<CreationStep>("creation_start", { name });
export const creationAnswer = (answer: Answer) => invoke<CreationStep>("creation_answer", { answer });
export const creationBack = () => invoke<CreationStep | null>("creation_back");
export const creationReopen = (step: number) => invoke<CreationStep>("creation_reopen", { step });
export const creationPreview = (value: string | null, scores: number[] | null) =>
  invoke<Preview>("creation_preview", { value, scores });
export const creationFinish = () => invoke<Sheet>("creation_finish");

// ---- notes ----

export interface NoteRow {
  path: string;
  name: string;
  is_dir: boolean;
  depth: number;
  /// A note's status, else its type.
  kind: string | null;
}

export interface Note {
  path: string;
  title: string;
  text: string;
  backlinks: [string, string][];
  /// Its query blocks, run: (title, query, results as (path, title)).
  queries: { title: string; query: string; results: [string, string][] }[];
}

export type NoteLink =
  | { type: "entity"; id: number }
  | { type: "note"; path: string }
  | { type: "missing"; title: string; compendium: boolean };

export const noteTree = (expanded: string[]) => invoke<NoteRow[]>("note_tree", { expanded });
export const noteRead = (path: string) => invoke<Note>("note_read", { path });
export const noteWrite = (path: string, text: string) => invoke<void>("note_write", { path, text });
export const noteCreate = (folder: string, title: string) => invoke<string>("note_create", { folder, title });
export const noteCreateFolder = (parent: string, name: string) => invoke<string>("note_create_folder", { parent, name });
export const noteRename = (path: string, name: string) => invoke<string>("note_rename", { path, name });
export const noteDelete = (path: string) => invoke<void>("note_delete", { path });
/// Move a top-level folder up (-1) or down (+1).
export const noteMoveFolder = (name: string, delta: number) => invoke<void>("note_move_folder", { name, delta });
export const noteSearch = (query: string) => invoke<[string, string][]>("note_search", { query });
export const noteResolve = (target: string) => invoke<NoteLink>("note_resolve", { target });
export const noteCapture = (text: string) => invoke<string>("note_capture", { text });
export const noteNewSession = () => invoke<string>("note_new_session");
/// The kinds of note a template makes and the folder each goes in: (kind, folder).
export const noteKinds = () => invoke<[string, string][]>("note_kinds");
export const noteForCharacter = (name: string) => invoke<string>("note_character_note", { name });

// ---- homebrew editing ----

export interface BrewActions {
  /// Your own entry: it can be edited.
  edit: boolean;
  /// A book entry: it can be cloned into the campaign.
  clone: boolean;
  /// A campaign version: its book original can be shown.
  original: boolean;
  why: string;
}

export interface FieldRow {
  name: string;
  display: string;
  widget: "text" | "number" | "bool" | "entries" | "json" | "form";
  hint: string;
  choices: string[] | null;
  /// Several choices can be ticked (and custom ones added).
  multi: boolean;
  /// Its name for people (empty: use name).
  label: string;
  help: string;
  text: string;
  changed: boolean;
  extra: boolean;
}

export interface Editing {
  id: number;
  name: string;
  kind: string;
  doc: "campaign" | "global";
  replaces: boolean;
  fields: FieldRow[];
  message: string;
}

export type SetTo =
  | { type: "text"; value: string }
  | { type: "choice"; value: number }
  | { type: "toggle" }
  | { type: "json"; value: string }
  | { type: "clear" };

export const brewActions = (id: number) => invoke<BrewActions>("brew_actions", { id });
export const brewOriginal = (id: number) => invoke<Entry>("brew_original", { id });
export const brewOpen = (id: number) => invoke<Editing>("brew_open", { id });
/// Clone into the campaign: replacing the book entry, or (with a name) as a copy.
export const brewClone = (id: number, copy: string | null) => invoke<Editing>("brew_clone", { id, copy });
export const brewTemplates = () => invoke<[number, string][]>("brew_templates");
export const brewCreate = (template: number, name: string) => invoke<Editing>("brew_create", { template, name });
export const brewItemTemplates = () => invoke<[number, string][]>("brew_item_templates");
/// A new campaign item, added to the open character; then edit it.
export const brewCreateItem = (template: number, name: string) => invoke<Editing>("brew_create_item", { template, name });
export const brewSet = (field: string, to: SetTo) => invoke<Editing>("brew_set", { field, to });
export const brewJson = () => invoke<string>("brew_json");
export const brewReplace = (json: string) => invoke<Editing>("brew_replace", { json });
export const brewDelete = () => invoke<string>("brew_delete");
export const brewPromote = () => invoke<Editing>("brew_promote");
export const brewClose = () => invoke<void>("brew_close");

/// Export the open character, to a path from the save dialog.
export const exportSheet = (format: "html" | "markdown", path: string) => invoke<string>("export_sheet", { format, path });
/// Add a roll to the latest session note (its path, or null without one).
export const noteLog = (line: string) => invoke<string | null>("note_log", { line });
/// The open character's file (TOML), and saving it from edited text.
export const characterText = () => invoke<string>("character_text");
export const characterSetText = (text: string) => invoke<Sheet>("character_set_text", { text });

// ---- a feature's rules ----

export interface Checked {
  errors: string[];
  changes: string[];
}

export interface RulesDraft {
  id: string;
  name: string;
  origin: "user" | "builtin" | "new";
  text: string;
  checked: Checked;
}

export const rulesOpen = (entity: number) => invoke<RulesDraft>("rules_open", { entity });
export const rulesCheck = (entity: number, text: string) => invoke<Checked>("rules_check", { entity, text });
export const rulesSave = (entity: number, text: string) => invoke<Sheet>("rules_save", { entity, text });
/// Whether this much damage would kill the open character outright.
export const killsOutright = (amount: number) => invoke<boolean>("kills_outright", { amount });
/// The new character in progress (kept while other sections are open), and giving it up.
export const creationCurrent = () => invoke<CreationStep | null>("creation_current");
export const creationCancel = () => invoke<void>("creation_cancel");

// ---- the rules library ----

export type RuleStatus = "new" | "same" | "differs";
export interface LibraryRule {
  id: string;
  label: string;
  text: string;
  status: RuleStatus;
  /// dnt has its own rules for the feature (these replace them).
  builtin: boolean;
}
export interface LibraryFile {
  path: string;
  label: string;
  rules: LibraryRule[];
}
export interface LibraryFolder {
  name: string;
  label: string;
  files: LibraryFile[];
}
export interface RulesLibrary {
  folders: LibraryFolder[];
  problems: string[];
}
/// The rules library's tree, read again.
export const rulesLibrary = () => invoke<RulesLibrary>("rules_library");
/// Import these rules as yours; `overwrite`: those of them that replace yours.
export const rulesLibraryImport = (ids: string[], overwrite: string[]) =>
  invoke<{ summary: string; library: RulesLibrary }>("rules_library_import", { ids, overwrite });

// ---- updating dnt ----

export interface UpdateState {
  /// This dnt's version.
  current: string;
  /// Whether it checks by itself, once a day.
  auto: boolean;
  /// An app store's build: the store updates it.
  store: boolean;
}
export interface Newer {
  version: string;
  /// Its release notes (Markdown).
  notes: string;
}
export const updateState = () => invoke<UpdateState>("update_state");
export const updateAuto = (on: boolean) => invoke<UpdateState>("update_auto", { on });
/// A newer dnt, if any: `asked` by the user, else the day's quiet check.
export const updateCheck = (asked: boolean) => invoke<Newer | null>("update_check", { asked });
/// Download, check and install it: what happens next.
export const updateInstall = () => invoke<string>("update_install");
