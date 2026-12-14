/** Associate only notes whose text names the person. Dialogue observations
 * identify speakers separately. Author-only cast notes live under docs/story. */
export const journalPeople: Readonly<Record<string, { rememberedName: string; topics: readonly string[] }>> = {
  best_friend: { rememberedName: "{friend}", topics: [] },
  bess_orm: { rememberedName: "Bess Orm", topics: ["topic_orm_charcoal_order"] },
  bram: { rememberedName: "Bram", topics: ["topic_bram_wound", "topic_bram_courier", "topic_bram_nella_intro"] },
  maren: { rememberedName: "Maren", topics: ["topic_maren_wild_herb_commission", "topic_maren_leaf_cuts"] },
  nella: { rememberedName: "Nella", topics: ["topic_bram_courier", "topic_bram_nella_intro"] },
  orren_pike: { rememberedName: "Orren", topics: ["topic_pike_rope_guide", "topic_pike_storm_bell"] },
  poll: { rememberedName: "Poll", topics: ["topic_orm_charcoal_order"] },
  sema: { rememberedName: "Sema", topics: ["topic_sema_commission", "topic_sema_reading_table_leads", "topic_sema_glyphs_i", "topic_sema_glyphs_ii", "topic_tower_counterstroke"] },
  serah: { rememberedName: "Serah", topics: ["topic_serah_measure", "topic_serah_listening_step"] },
  toren: { rememberedName: "Toren", topics: ["topic_field_dressing"] },
  vane: { rememberedName: "Vane", topics: ["topic_vane_relief_anchor_theory", "evidence_vane_authorization"] },
  witch: { rememberedName: "The witch", topics: ["topic_scroll_life_intro", "topic_magic_teacher_terms"] },
};

/** The speaker id is shared by different unnamed bandits. */
export const anonymousJournalSpeakers = new Set(["bandit"]);
