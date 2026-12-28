import { sql } from "drizzle-orm";
import { index, pgTable, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "../auth/user";

export const b2bCompany = pgTable("b2b_companies", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  name: t.varchar({ length: 120 }).notNull(),
  city: t.varchar({ length: 120 }).notNull(),
  createdById: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp({ mode: "date", withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdateFn(() => sql`now()`),
}));

export const b2bCompanyMember = pgTable(
  "b2b_company_members",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    companyId: t
      .uuid()
      .notNull()
      .references(() => b2bCompany.id, { onDelete: "cascade" }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: t.varchar({ length: 20 }).notNull().default("member"),
    createdAt: t.timestamp().defaultNow().notNull(),
  }),
  (table) => [
    uniqueIndex("b2b_company_members_company_user_unique").on(
      table.companyId,
      table.userId,
    ),
    index("b2b_company_members_user_idx").on(table.userId),
  ],
);

export const b2bRequest = pgTable(
  "b2b_requests",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    companyId: t
      .uuid()
      .notNull()
      .references(() => b2bCompany.id, { onDelete: "cascade" }),
    createdById: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productType: t.varchar({ length: 80 }).notNull(),
    quantity: t.integer().notNull(),
    requestedDate: t.date({ mode: "string" }),
    pickupCity: t.varchar({ length: 240 }).notNull(),
    artworkUrl: t.varchar({ length: 500 }),
    artworkFileKey: t.varchar({ length: 500 }),
    artworkFileName: t.varchar({ length: 240 }),
    artworkFileSize: t.integer(),
    artworkContentType: t.varchar({ length: 160 }),
    note: t.text().notNull(),
    status: t.varchar({ length: 20 }).notNull().default("new"),
    quotedTotalCents: t.integer(),
    productionOrderId: t.uuid(),
    repeatedFromId: t.uuid(),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdateFn(() => sql`now()`),
  }),
  (table) => [index("b2b_requests_company_idx").on(table.companyId)],
);
