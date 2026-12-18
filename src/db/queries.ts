import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  drugComparisons,
  drugs,
  searchHistory,
  tutorConversations,
  userFavorites,
  users,
} from './schema.ts';
import { SEED_DRUGS } from '../data/seeds/index.ts';
import { makeComparisonPairKey, slugifyDrug } from '../lib/url.ts';
import type {
  DrugComparisonPayload,
  DrugRecord,
  DrugSummary,
  FavoriteRecord,
  SearchHistoryRecord,
  TutorMessage,
} from '../types/pharmacology.ts';

let seedPromise: Promise<void> | null = null;
let seededChecked = false;

function mapRowToDrugRecord(row: typeof drugs.$inferSelect): DrugRecord {
  return {
    id: row.id,
    slug: row.slug,
    genericName: row.genericName,
    brandNames: row.brandNames ?? [],
    synonyms: row.synonyms ?? [],
    drugClass: row.drugClass,
    category: row.category,
    pharmacologicalClassification: row.pharmacologicalClassification,
    chemicalClass: row.chemicalClass,
    primaryTarget: row.primaryTarget,
    targetOrgan: row.targetOrgan,
    actionType: row.actionType as DrugRecord['actionType'],
    stageTemplate: row.stageTemplate as DrugRecord['stageTemplate'],
    evidenceStatus: row.evidenceStatus as DrugRecord['evidenceStatus'],
    summary: row.summary,
    isFeatured: row.isFeatured,
    isSeeded: row.isSeeded,
    searchCount: row.searchCount,
    profileData: row.profileData,
    storyboardData: row.storyboardData,
    updatedAt: row.updatedAt?.toISOString(),
  };
}

function mapRowToSummary(row: typeof drugs.$inferSelect): DrugSummary {
  return {
    slug: row.slug,
    genericName: row.genericName,
    brandNames: row.brandNames ?? [],
    drugClass: row.drugClass,
    category: row.category,
    primaryTarget: row.primaryTarget,
    targetOrgan: row.targetOrgan,
    actionType: row.actionType as DrugSummary['actionType'],
    evidenceStatus: row.evidenceStatus as DrugSummary['evidenceStatus'],
    summary: row.summary,
    isFeatured: row.isFeatured,
    searchCount: row.searchCount,
    adrCount: row.storyboardData?.adrScenes?.length ?? 0,
  };
}

/**
 * Lazily seeds the 6 curated reference drugs on first incoming request
 * (never called during module load or server boot).
 */
export async function ensureSeedDrugsLoaded(): Promise<void> {
  if (seededChecked) return;
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      const existing = await db
        .select({ slug: drugs.slug })
        .from(drugs)
        .where(eq(drugs.isSeeded, true));
      const existingSet = new Set(existing.map((r) => r.slug));
      for (const seed of SEED_DRUGS) {
        if (!existingSet.has(seed.slug)) {
          await db
            .insert(drugs)
            .values({
              slug: seed.slug,
              genericName: seed.genericName,
              brandNames: seed.brandNames,
              synonyms: seed.synonyms,
              drugClass: seed.drugClass,
              category: seed.category,
              pharmacologicalClassification: seed.pharmacologicalClassification,
              chemicalClass: seed.chemicalClass,
              primaryTarget: seed.primaryTarget,
              targetOrgan: seed.targetOrgan,
              actionType: seed.actionType,
              stageTemplate: seed.stageTemplate,
              evidenceStatus: seed.evidenceStatus,
              summary: seed.summary,
              isFeatured: seed.isFeatured,
              isSeeded: true,
              searchCount: seed.isFeatured ? 10 : 5,
              profileData: seed.profileData,
              storyboardData: seed.storyboardData,
            })
            .onConflictDoNothing({ target: drugs.slug });
        }
      }
      seededChecked = true;
    } catch (error) {
      seedPromise = null;
      console.error('Lazy seed operation failed:', error);
      throw new Error('Database initialization failed. Please try again later.', { cause: error });
    }
  })();
  return seedPromise;
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, displayName: displayName ?? null })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName: displayName ?? null },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAtlasDrugs(): Promise<{ featured: DrugSummary[]; recent: DrugSummary[] }> {
  try {
    await ensureSeedDrugsLoaded();
    const rows = await db
      .select()
      .from(drugs)
      .orderBy(desc(drugs.isFeatured), desc(drugs.searchCount), desc(drugs.updatedAt))
      .limit(60);
    const summaries = rows.map(mapRowToSummary);
    return {
      featured: summaries.filter((d) => d.isFeatured).slice(0, 4),
      recent: summaries,
    };
  } catch (error) {
    console.error('listAtlasDrugs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getDrugBySlug(slug: string): Promise<DrugRecord | null> {
  try {
    await ensureSeedDrugsLoaded();
    const clean = slugifyDrug(slug);
    if (!clean) return null;
    const rows = await db.select().from(drugs).where(eq(drugs.slug, clean)).limit(1);
    return rows[0] ? mapRowToDrugRecord(rows[0]) : null;
  } catch (error) {
    console.error('getDrugBySlug failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findExactCachedDrug(query: string): Promise<DrugRecord | null> {
  try {
    await ensureSeedDrugsLoaded();
    const normalized = query.trim().toLowerCase();
    const slug = slugifyDrug(query);
    if (!normalized || !slug) return null;

    const bySlug = await db.select().from(drugs).where(eq(drugs.slug, slug)).limit(1);
    if (bySlug[0]) return mapRowToDrugRecord(bySlug[0]);

    const all = await db.select().from(drugs).limit(150);
    for (const row of all) {
      if (row.genericName.toLowerCase() === normalized) return mapRowToDrugRecord(row);
      if ((row.brandNames ?? []).some((b) => b.toLowerCase() === normalized)) {
        return mapRowToDrugRecord(row);
      }
      if ((row.synonyms ?? []).some((s) => s.toLowerCase() === normalized)) {
        return mapRowToDrugRecord(row);
      }
    }
    return null;
  } catch (error) {
    console.error('findExactCachedDrug failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function searchCachedDrugs(query: string): Promise<DrugSummary[]> {
  try {
    await ensureSeedDrugsLoaded();
    const q = query.trim();
    if (!q) return [];
    const pattern = `%${q.replace(/[%_]/g, '')}%`;
    const rows = await db
      .select()
      .from(drugs)
      .where(
        or(
          ilike(drugs.genericName, pattern),
          ilike(drugs.drugClass, pattern),
          ilike(drugs.category, pattern),
          ilike(drugs.primaryTarget, pattern),
          ilike(drugs.summary, pattern),
          sql`${drugs.brandNames}::text ILIKE ${pattern}`,
          sql`${drugs.synonyms}::text ILIKE ${pattern}`,
        ),
      )
      .orderBy(desc(drugs.searchCount))
      .limit(12);
    return rows.map(mapRowToSummary);
  } catch (error) {
    console.error('searchCachedDrugs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertDrugRecord(record: DrugRecord): Promise<DrugRecord> {
  try {
    const slug = slugifyDrug(record.slug || record.genericName);
    const now = new Date();
    const result = await db
      .insert(drugs)
      .values({
        slug,
        genericName: record.genericName,
        brandNames: record.brandNames ?? [],
        synonyms: record.synonyms ?? [],
        drugClass: record.drugClass,
        category: record.category,
        pharmacologicalClassification: record.pharmacologicalClassification,
        chemicalClass: record.chemicalClass || 'Not specified',
        primaryTarget: record.primaryTarget,
        targetOrgan: record.targetOrgan,
        actionType: record.actionType,
        stageTemplate: record.stageTemplate,
        evidenceStatus: record.evidenceStatus,
        summary: record.summary,
        isFeatured: Boolean(record.isFeatured),
        isSeeded: Boolean(record.isSeeded),
        searchCount: 1,
        profileData: record.profileData,
        storyboardData: record.storyboardData,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: drugs.slug,
        set: {
          genericName: record.genericName,
          brandNames: record.brandNames ?? [],
          synonyms: record.synonyms ?? [],
          drugClass: record.drugClass,
          category: record.category,
          pharmacologicalClassification: record.pharmacologicalClassification,
          chemicalClass: record.chemicalClass || 'Not specified',
          primaryTarget: record.primaryTarget,
          targetOrgan: record.targetOrgan,
          actionType: record.actionType,
          stageTemplate: record.stageTemplate,
          evidenceStatus: record.evidenceStatus,
          summary: record.summary,
          profileData: record.profileData,
          storyboardData: record.storyboardData,
          updatedAt: now,
        },
      })
      .returning();
    return mapRowToDrugRecord(result[0]);
  } catch (error) {
    console.error('upsertDrugRecord failed:', error);
    throw new Error('Database save failed. Please try again later.', { cause: error });
  }
}

export async function incrementDrugSearchCount(slug: string): Promise<void> {
  try {
    await db
      .update(drugs)
      .set({ searchCount: sql`${drugs.searchCount} + 1` })
      .where(eq(drugs.slug, slug));
  } catch (error) {
    console.error('incrementDrugSearchCount failed:', error);
  }
}

export async function recordUserSearch(uid: string, email: string, query: string, drugId?: number | null) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db.insert(searchHistory).values({
      userId: user.id,
      drugId: drugId ?? null,
      query: query.slice(0, 160),
    });
  } catch (error) {
    console.error('recordUserSearch failed:', error);
  }
}

export async function getUserLibrary(uid: string): Promise<{
  favorites: FavoriteRecord[];
  history: SearchHistoryRecord[];
}> {
  try {
    const favRows = await db
      .select({
        drugSlug: drugs.slug,
        genericName: drugs.genericName,
        drugClass: drugs.drugClass,
        category: drugs.category,
        primaryTarget: drugs.primaryTarget,
        targetOrgan: drugs.targetOrgan,
        personalNote: userFavorites.personalNote,
        createdAt: userFavorites.createdAt,
      })
      .from(userFavorites)
      .innerJoin(users, eq(userFavorites.userId, users.id))
      .innerJoin(drugs, eq(userFavorites.drugId, drugs.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(userFavorites.createdAt));

    const histRows = await db
      .select({
        id: searchHistory.id,
        query: searchHistory.query,
        drugSlug: drugs.slug,
        genericName: drugs.genericName,
        drugClass: drugs.drugClass,
        searchedAt: searchHistory.searchedAt,
      })
      .from(searchHistory)
      .innerJoin(users, eq(searchHistory.userId, users.id))
      .leftJoin(drugs, eq(searchHistory.drugId, drugs.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(searchHistory.searchedAt))
      .limit(20);

    return {
      favorites: favRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      history: histRows.map((r) => ({
        id: r.id,
        query: r.query,
        drugSlug: r.drugSlug ?? null,
        genericName: r.genericName ?? null,
        drugClass: r.drugClass ?? null,
        searchedAt: r.searchedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('getUserLibrary failed:', error);
    throw new Error('Failed to load your saved library.', { cause: error });
  }
}

export async function saveUserFavorite(uid: string, email: string, drugSlug: string, personalNote: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    const drug = await db.select().from(drugs).where(eq(drugs.slug, slugifyDrug(drugSlug))).limit(1);
    if (!drug[0]) return null;
    await db
      .insert(userFavorites)
      .values({
        userId: user.id,
        drugId: drug[0].id,
        personalNote: personalNote.slice(0, 1000),
      })
      .onConflictDoUpdate({
        target: [userFavorites.userId, userFavorites.drugId],
        set: { personalNote: personalNote.slice(0, 1000) },
      });
    return drug[0].slug;
  } catch (error) {
    console.error('saveUserFavorite failed:', error);
    throw new Error('Failed to save favorite drug.', { cause: error });
  }
}

export async function removeUserFavorite(uid: string, drugSlug: string) {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRows[0]) return;
    const drugRows = await db.select().from(drugs).where(eq(drugs.slug, slugifyDrug(drugSlug))).limit(1);
    if (!drugRows[0]) return;
    await db
      .delete(userFavorites)
      .where(and(eq(userFavorites.userId, userRows[0].id), eq(userFavorites.drugId, drugRows[0].id)));
  } catch (error) {
    console.error('removeUserFavorite failed:', error);
    throw new Error('Failed to remove favorite drug.', { cause: error });
  }
}

export async function clearUserSearchHistory(uid: string) {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRows[0]) return;
    await db.delete(searchHistory).where(eq(searchHistory.userId, userRows[0].id));
  } catch (error) {
    console.error('clearUserSearchHistory failed:', error);
    throw new Error('Failed to clear search history.', { cause: error });
  }
}

export async function getCachedComparison(drugA: string, drugB: string): Promise<DrugComparisonPayload | null> {
  try {
    const key = makeComparisonPairKey(drugA, drugB);
    const rows = await db.select().from(drugComparisons).where(eq(drugComparisons.pairKey, key)).limit(1);
    return rows[0]?.comparisonData ?? null;
  } catch (error) {
    console.error('getCachedComparison failed:', error);
    return null;
  }
}

export async function saveCachedComparison(drugA: string, drugB: string, data: DrugComparisonPayload) {
  try {
    const key = makeComparisonPairKey(drugA, drugB);
    const [a, b] = [slugifyDrug(drugA), slugifyDrug(drugB)].sort();
    await db
      .insert(drugComparisons)
      .values({ pairKey: key, drugASlug: a, drugBSlug: b, comparisonData: data })
      .onConflictDoUpdate({
        target: drugComparisons.pairKey,
        set: { comparisonData: data },
      });
  } catch (error) {
    console.error('saveCachedComparison failed:', error);
  }
}

export async function getTutorConversation(uid: string, drugSlug: string) {
  try {
    const rows = await db
      .select({
        id: tutorConversations.id,
        messages: tutorConversations.messages,
        previousInteractionId: tutorConversations.previousInteractionId,
      })
      .from(tutorConversations)
      .innerJoin(users, eq(tutorConversations.userId, users.id))
      .where(and(eq(users.uid, uid), eq(tutorConversations.drugSlug, drugSlug)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('getTutorConversation failed:', error);
    throw new Error('Failed to load tutor history.', { cause: error });
  }
}

export async function saveTutorConversation(
  uid: string,
  email: string,
  drugSlug: string,
  messages: TutorMessage[],
  previousInteractionId?: string | null,
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const bounded = messages.slice(-40);
    await db
      .insert(tutorConversations)
      .values({
        userId: user.id,
        drugSlug,
        messages: bounded,
        previousInteractionId: previousInteractionId ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [tutorConversations.userId, tutorConversations.drugSlug],
        set: {
          messages: bounded,
          previousInteractionId: previousInteractionId ?? null,
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error('saveTutorConversation failed:', error);
  }
}

export async function clearTutorConversation(uid: string, drugSlug: string) {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRows[0]) return;
    await db
      .delete(tutorConversations)
      .where(and(eq(tutorConversations.userId, userRows[0].id), eq(tutorConversations.drugSlug, drugSlug)));
  } catch (error) {
    console.error('clearTutorConversation failed:', error);
    throw new Error('Failed to clear tutor conversation.', { cause: error });
  }
}

export async function getCachedSlugSet(slugs: string[]): Promise<Set<string>> {
  try {
    if (slugs.length === 0) return new Set();
    const rows = await db.select({ slug: drugs.slug }).from(drugs).limit(500);
    const set = new Set(rows.map((r) => r.slug));
    return new Set(slugs.filter((s) => set.has(s)));
  } catch {
    return new Set();
  }
}
