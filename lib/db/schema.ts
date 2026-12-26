import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const cakes = pgTable('cakes', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  ownerKeyHash: text('owner_key_hash').notNull(),
  ownerName: text('owner_name').notNull(),
  config: jsonb('config').notNull(),
  decor: jsonb('decor').notNull(),
  photo: text('photo'),
  photoV: integer('photo_v').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const candles = pgTable('candles', {
  id: uuid('id').primaryKey().defaultRandom(),
  cakeId: uuid('cake_id').notNull(),
  name: text('name').notNull(),
  design: integer('design').notNull(),
  audio: text('audio'),
  isOwner: boolean('is_owner').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
