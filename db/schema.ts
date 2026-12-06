import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
export const siteContent = sqliteTable('site_content', {
  id: integer('id').primaryKey(), payload: text('payload').notNull(), revision: integer('revision').notNull().default(0),
});
