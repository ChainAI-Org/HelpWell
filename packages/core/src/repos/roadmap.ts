/**
 * Roadmap.
 *
 * Four columns, one vote per contact per item, and public submissions that land
 * in "under review" rather than straight onto the board (RM-01..RM-07).
 *
 * An install keeps several roadmaps (migration 0018). At most one is public:
 * that is the board customers see in the widget and help center, vote on and
 * suggest ideas to. The rest are internal, for the team only, and nothing on
 * them ever reaches a public route. Readers that serve customers ask for the
 * public board, which is also the default, so a caller that names no roadmap
 * can never leak an internal item.
 */

import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { rowsOf } from '../db/rows.js';
import {
  type RoadmapStatus,
  type RoadmapVisibility,
  roadmapItems,
  roadmaps,
  roadmapVotes,
} from '../db/schema.js';
import { HelpWellError } from '../errors.js';
import { idPrefix, newId } from '../ids.js';

export const ROADMAP_STATUSES: RoadmapStatus[] = [
  'under_review',
  'planned',
  'in_progress',
  'shipped',
];

export interface RoadmapCard {
  id: string;
  title: string;
  body: string | null;
  status: RoadmapStatus;
  /** The roadmap the item is on. */
  roadmapId: string;
  votesCount: number;
  voted: boolean;
  changelogEntryId: string | null;
  createdAt: Date;
}

export interface RoadmapBoard {
  under_review: RoadmapCard[];
  planned: RoadmapCard[];
  in_progress: RoadmapCard[];
  shipped: RoadmapCard[];
}

type CardRow = {
  id: string;
  title: string;
  body: string | null;
  status: RoadmapStatus;
  roadmap_id: string;
  votes_count: number;
  voted: boolean | null;
  changelog_entry_id: string | null;
  created_at: string | Date;
};

export interface RoadmapSummary {
  id: string;
  name: string;
  visibility: RoadmapVisibility;
  position: number;
  itemCount: number;
}

export const ROADMAP_VISIBILITIES: RoadmapVisibility[] = ['public', 'internal'];

export function isRoadmapVisibility(value: unknown): value is RoadmapVisibility {
  return value === 'public' || value === 'internal';
}

/** Every roadmap, in the order the team sees them, with how many items each holds. */
export async function listRoadmaps(db: Db): Promise<RoadmapSummary[]> {
  const result = await db.execute<{
    id: string;
    name: string;
    visibility: RoadmapVisibility;
    position: number;
    item_count: number | string;
  }>(sql`
    SELECT r.id, r.name, r.visibility, r.position,
      (SELECT count(*) FROM helpwell.roadmap_items i WHERE i.roadmap_id = r.id) AS item_count
    FROM helpwell.roadmaps r
    ORDER BY r.position ASC, r.created_at ASC
  `);
  return rowsOf<{
    id: string;
    name: string;
    visibility: RoadmapVisibility;
    position: number;
    item_count: number | string;
  }>(result).map((row) => ({
    id: row.id,
    name: row.name,
    visibility: row.visibility,
    position: Number(row.position),
    itemCount: Number(row.item_count) || 0,
  }));
}

/** The roadmap customers see, or null when every roadmap is internal. */
export async function publicRoadmapId(db: Db): Promise<string | null> {
  const rows = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(sql`visibility = 'public'`)
    .limit(1);
  return rows[0]?.id ?? null;
}

function roadmapName(name: unknown): string {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) {
    throw new HelpWellError('bad_request', 'A roadmap needs a name.', {
      publicMessage: 'Give the roadmap a name.',
    });
  }
  if (trimmed.length > 80) {
    throw new HelpWellError('bad_request', 'Roadmap name too long', {
      publicMessage: 'Keep the name under 80 characters.',
    });
  }
  return trimmed;
}

/**
 * A new roadmap, internal unless asked otherwise. Making it public turns the
 * roadmap that was public internal, in the same transaction, so customers only
 * ever see one.
 */
export async function createRoadmap(
  db: Db,
  input: { name: string; visibility?: RoadmapVisibility },
): Promise<string> {
  const name = roadmapName(input.name);
  const visibility = input.visibility === 'public' ? 'public' : 'internal';
  const id = newId(idPrefix.roadmapBoard);
  await db.transaction(async (tx) => {
    if (visibility === 'public') {
      await tx.execute(
        sql`UPDATE helpwell.roadmaps SET visibility = 'internal', updated_at = now() WHERE visibility = 'public'`,
      );
    }
    await tx.execute(sql`
      INSERT INTO helpwell.roadmaps (id, name, visibility, position)
      VALUES (${id}, ${name}, ${visibility},
        (SELECT coalesce(max(position), -1) + 1 FROM helpwell.roadmaps))
    `);
  });
  return id;
}

/** Rename a roadmap or change who sees it. Returns false when there is no such roadmap. */
export async function updateRoadmap(
  db: Db,
  id: string,
  input: { name?: string; visibility?: RoadmapVisibility },
): Promise<boolean> {
  const name = input.name === undefined ? undefined : roadmapName(input.name);
  if (input.visibility !== undefined && !isRoadmapVisibility(input.visibility)) {
    throw new HelpWellError('bad_request', 'Visibility is public or internal', {
      publicMessage: 'Pick Public or Internal.',
    });
  }
  return db.transaction(async (tx) => {
    const found = rowsOf<{ id: string }>(
      await tx.execute(sql`SELECT id FROM helpwell.roadmaps WHERE id = ${id} FOR UPDATE`),
    );
    if (found.length === 0) return false;
    if (input.visibility === 'public') {
      await tx.execute(
        sql`UPDATE helpwell.roadmaps SET visibility = 'internal', updated_at = now() WHERE visibility = 'public' AND id <> ${id}`,
      );
    }
    if (input.visibility !== undefined) {
      await tx.execute(
        sql`UPDATE helpwell.roadmaps SET visibility = ${input.visibility}, updated_at = now() WHERE id = ${id}`,
      );
    }
    if (name !== undefined) {
      await tx.execute(
        sql`UPDATE helpwell.roadmaps SET name = ${name}, updated_at = now() WHERE id = ${id}`,
      );
    }
    return true;
  });
}

/** Delete a roadmap and every item on it. The last roadmap stays, so items always have a home. */
export async function deleteRoadmap(db: Db, id: string): Promise<boolean> {
  const all = await listRoadmaps(db);
  if (!all.some((roadmap) => roadmap.id === id)) return false;
  if (all.length <= 1) {
    throw new HelpWellError('conflict', 'The last roadmap cannot be deleted', {
      publicMessage: 'Keep at least one roadmap. Add another before deleting this one.',
    });
  }
  await db.delete(roadmaps).where(sql`id = ${id}`);
  return true;
}

/** Move an item onto another roadmap. Its votes go with it. */
export async function moveRoadmapItem(db: Db, itemId: string, roadmapId: string): Promise<boolean> {
  const target = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(sql`id = ${roadmapId}`)
    .limit(1);
  if (target.length === 0) {
    throw new HelpWellError('not_found', `No roadmap ${roadmapId}`, {
      publicMessage: 'That roadmap no longer exists.',
    });
  }
  const rows = await db
    .update(roadmapItems)
    .set({ roadmapId, updatedAt: new Date() })
    .where(sql`id = ${itemId}`)
    .returning({ id: roadmapItems.id });
  return rows.length > 0;
}

/** One item wherever it is, for callers that hold its id (linked issues). */
export async function getRoadmapItem(db: Db, id: string): Promise<RoadmapCard | null> {
  const result = await db.execute<CardRow>(sql`
    SELECT i.id, i.title, i.body, i.status, i.roadmap_id, i.votes_count, i.changelog_entry_id,
      i.created_at, FALSE AS voted
    FROM helpwell.roadmap_items i WHERE i.id = ${id}
  `);
  const row = rowsOf<CardRow>(result)[0];
  return row ? toCard(row) : null;
}

function toCard(row: CardRow): RoadmapCard {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    status: row.status,
    roadmapId: row.roadmap_id,
    votesCount: row.votes_count,
    voted: Boolean(row.voted),
    changelogEntryId: row.changelog_entry_id,
    createdAt: new Date(row.created_at),
  };
}

/**
 * A roadmap's board. `roadmapId` names one roadmap; 'public' (the default) is
 * the one customers see, and is empty when every roadmap is internal.
 */
export async function getRoadmap(
  db: Db,
  options: { contactId?: string | null; limitPerColumn?: number; roadmapId?: string } = {},
): Promise<RoadmapBoard> {
  const perColumn = Math.min(options.limitPerColumn ?? 50, 200);
  const which = options.roadmapId ?? 'public';
  const scope =
    which === 'public'
      ? sql`i.roadmap_id IN (SELECT r.id FROM helpwell.roadmaps r WHERE r.visibility = 'public')`
      : sql`i.roadmap_id = ${which}`;
  const voted = options.contactId
    ? sql`EXISTS (SELECT 1 FROM helpwell.roadmap_votes v
          WHERE v.item_id = i.id AND v.contact_id = ${options.contactId})`
    : sql`FALSE`;

  const result = await db.execute<CardRow & { rank: number }>(sql`
    SELECT * FROM (
      SELECT
        i.id, i.title, i.body, i.status, i.roadmap_id, i.votes_count, i.changelog_entry_id,
        i.created_at,
        ${voted} AS voted,
        row_number() OVER (PARTITION BY i.status ORDER BY i.votes_count DESC, i.created_at DESC)
          AS rank
      FROM helpwell.roadmap_items i
      WHERE ${scope}
    ) ranked
    WHERE rank <= ${perColumn}
    ORDER BY votes_count DESC, created_at DESC
  `);

  const board: RoadmapBoard = {
    under_review: [],
    planned: [],
    in_progress: [],
    shipped: [],
  };

  for (const row of rowsOf<CardRow>(result)) {
    board[row.status]?.push(toCard(row));
  }
  return board;
}

/**
 * Toggle a vote. Returns the new count so the button can animate without a
 * second round trip. The count lives on the row and is recomputed from the
 * votes table, so a double-click cannot drift it.
 */
export async function toggleVote(
  db: Db,
  itemId: string,
  contactId: string,
  options: { publicOnly?: boolean } = {},
): Promise<{ voted: boolean; votesCount: number }> {
  // Customers vote only on the public roadmap; an internal item answers as if it did not exist.
  if (options.publicOnly) {
    const visible = rowsOf<{ id: string }>(
      await db.execute(sql`
        SELECT i.id FROM helpwell.roadmap_items i
        JOIN helpwell.roadmaps r ON r.id = i.roadmap_id AND r.visibility = 'public'
        WHERE i.id = ${itemId}
      `),
    );
    if (visible.length === 0) {
      throw new HelpWellError('not_found', `No public roadmap item ${itemId}`, {
        publicMessage: 'That item no longer exists.',
      });
    }
  }
  const existing = await db
    .select({ itemId: roadmapVotes.itemId })
    .from(roadmapVotes)
    .where(sql`item_id = ${itemId} AND contact_id = ${contactId}`)
    .limit(1);

  if (existing.length > 0) {
    await db.delete(roadmapVotes).where(sql`item_id = ${itemId} AND contact_id = ${contactId}`);
  } else {
    const item = await db
      .select({ id: roadmapItems.id })
      .from(roadmapItems)
      .where(sql`id = ${itemId}`)
      .limit(1);
    if (item.length === 0) {
      throw new HelpWellError('not_found', `No roadmap item ${itemId}`, {
        publicMessage: 'That item no longer exists.',
      });
    }
    await db.insert(roadmapVotes).values({ itemId, contactId }).onConflictDoNothing();
  }

  const result = await db.execute<{ n: number | string }>(sql`
    UPDATE helpwell.roadmap_items
    SET votes_count = (
          SELECT count(*) FROM helpwell.roadmap_votes v
          WHERE v.item_id = helpwell.roadmap_items.id
        ),
        updated_at = now()
    WHERE helpwell.roadmap_items.id = ${itemId}
    RETURNING votes_count AS n
  `);

  return {
    voted: existing.length === 0,
    votesCount: Number(rowsOf<{ n: number | string }>(result)[0]?.n ?? 0),
  };
}

export interface SubmitIdeaInput {
  title: string;
  body?: string;
  contactId?: string | null;
  /** The roadmap it goes on. Unset: the public one (customer suggestions always go there). */
  roadmapId?: string;
}

/** A public submission (RM-06). Lands unvoted in "under review". */
export async function submitIdea(db: Db, input: SubmitIdeaInput): Promise<string> {
  const title = input.title?.trim();
  if (!title) {
    throw new HelpWellError('bad_request', 'An idea needs a title.', {
      publicMessage: 'Give your idea a title.',
    });
  }
  if (title.length > 140) {
    throw new HelpWellError('bad_request', 'Idea title too long', {
      publicMessage: 'Keep the title under 140 characters.',
    });
  }

  const roadmapId = input.roadmapId ?? (await publicRoadmapId(db));
  if (!roadmapId) {
    throw new HelpWellError('not_found', 'No public roadmap', {
      publicMessage: 'The roadmap is not taking ideas right now.',
    });
  }
  const id = newId(idPrefix.roadmap);
  await db.insert(roadmapItems).values({
    id,
    title,
    body: input.body?.trim() || null,
    status: 'under_review',
    roadmapId,
    createdBy: input.contactId ?? null,
  });

  // The submitter's own vote, so an idea never shows zero support.
  if (input.contactId) {
    await toggleVote(db, id, input.contactId);
  }
  return id;
}

export async function setRoadmapStatus(
  db: Db,
  id: string,
  status: RoadmapStatus,
  options: { changelogEntryId?: string | null } = {},
): Promise<boolean> {
  const patch: Record<string, unknown> = { status, updatedAt: new Date() };
  if (options.changelogEntryId !== undefined) {
    patch.changelogEntryId = options.changelogEntryId;
  }
  const rows = await db
    .update(roadmapItems)
    .set(patch)
    .where(sql`id = ${id}`)
    .returning({ id: roadmapItems.id });
  return rows.length > 0;
}

export async function updateRoadmapItem(
  db: Db,
  id: string,
  input: { title?: string; body?: string | null },
): Promise<boolean> {
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.body !== undefined) patch.body = input.body;
  const rows = await db
    .update(roadmapItems)
    .set(patch)
    .where(sql`id = ${id}`)
    .returning({ id: roadmapItems.id });
  return rows.length > 0;
}

export async function deleteRoadmapItem(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .delete(roadmapItems)
    .where(sql`id = ${id}`)
    .returning({ id: roadmapItems.id });
  return rows.length > 0;
}
