import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type {
  DrugComparisonPayload,
  DrugProfilePayload,
  StoryboardPayload,
  TutorMessage,
} from '../types/pharmacology.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const drugs = pgTable('drugs', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  genericName: text('generic_name').notNull(),
  brandNames: jsonb('brand_names').$type<string[]>().notNull().default([]),
  synonyms: jsonb('synonyms').$type<string[]>().notNull().default([]),
  drugClass: text('drug_class').notNull(),
  category: text('category').notNull(),
  pharmacologicalClassification: text('pharmacological_classification').notNull(),
  chemicalClass: text('chemical_class').notNull().default('Not specified'),
  primaryTarget: text('primary_target').notNull(),
  targetOrgan: text('target_organ').notNull(),
  actionType: text('action_type').notNull(),
  stageTemplate: text('stage_template').notNull(),
  evidenceStatus: text('evidence_status').notNull().default('established'),
  summary: text('summary').notNull(),
  isFeatured: boolean('is_featured').notNull().default(false),
  isSeeded: boolean('is_seeded').notNull().default(false),
  searchCount: integer('search_count').notNull().default(0),
  profileData: jsonb('profile_data').$type<DrugProfilePayload>().notNull(),
  storyboardData: jsonb('storyboard_data').$type<StoryboardPayload>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userFavorites = pgTable(
  'user_favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    drugId: integer('drug_id')
      .references(() => drugs.id, { onDelete: 'cascade' })
      .notNull(),
    personalNote: text('personal_note').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_favorites_user_drug_idx').on(table.userId, table.drugId)],
);

export const searchHistory = pgTable('search_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  drugId: integer('drug_id').references(() => drugs.id, { onDelete: 'set null' }),
  query: text('query').notNull(),
  searchedAt: timestamp('searched_at').defaultNow().notNull(),
});

export const tutorConversations = pgTable(
  'tutor_conversations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    drugSlug: text('drug_slug').notNull(),
    previousInteractionId: text('previous_interaction_id'),
    messages: jsonb('messages').$type<TutorMessage[]>().notNull().default([]),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('tutor_conv_user_drug_idx').on(table.userId, table.drugSlug)],
);

export const drugComparisons = pgTable('drug_comparisons', {
  id: serial('id').primaryKey(),
  pairKey: text('pair_key').notNull().unique(),
  drugASlug: text('drug_a_slug').notNull(),
  drugBSlug: text('drug_b_slug').notNull(),
  comparisonData: jsonb('comparison_data').$type<DrugComparisonPayload>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  favorites: many(userFavorites),
  searches: many(searchHistory),
  conversations: many(tutorConversations),
}));

export const drugsRelations = relations(drugs, ({ many }) => ({
  favorites: many(userFavorites),
  searches: many(searchHistory),
}));

export const userFavoritesRelations = relations(userFavorites, ({ one }) => ({
  user: one(users, { fields: [userFavorites.userId], references: [users.id] }),
  drug: one(drugs, { fields: [userFavorites.drugId], references: [drugs.id] }),
}));

export const searchHistoryRelations = relations(searchHistory, ({ one }) => ({
  user: one(users, { fields: [searchHistory.userId], references: [users.id] }),
  drug: one(drugs, { fields: [searchHistory.drugId], references: [drugs.id] }),
}));

export const tutorConversationsRelations = relations(tutorConversations, ({ one }) => ({
  user: one(users, { fields: [tutorConversations.userId], references: [users.id] }),
}));
