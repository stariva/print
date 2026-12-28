import { sql } from "@acme/db";
import { z } from "zod";

import { protectedProcedure } from "../../orpc";
import { currentCompany } from "./shared";

type CreatedRow = {
  company_id: string;
  company_name: string;
  company_city: string;
  company_created_by_id: string;
  company_created_at: Date;
  company_updated_at: Date;
  member_id: string;
  member_created_at: Date;
};

export const createCompany = protectedProcedure
  .errors({
    CONFLICT: { message: "У аккаунта уже есть компания" },
  })
  .input(
    z.object({
      name: z.string().trim().min(1).max(120),
      city: z.string().trim().min(2).max(120),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (await currentCompany(context)) throw errors.CONFLICT();
    const userId = context.session.user.id;
    const result = await context.db.execute(sql`
      with inserted_company as (
        insert into b2b_companies (name, city, created_by_id)
        values (${input.name}, ${input.city}, ${userId})
        returning id, name, city, created_by_id, created_at, updated_at
      ), inserted_member as (
        insert into b2b_company_members (company_id, user_id, role)
        select id, ${userId}, 'owner' from inserted_company
        returning id, created_at
      )
      select
        inserted_company.id as company_id,
        inserted_company.name as company_name,
        inserted_company.city as company_city,
        inserted_company.created_by_id as company_created_by_id,
        inserted_company.created_at as company_created_at,
        inserted_company.updated_at as company_updated_at,
        inserted_member.id as member_id,
        inserted_member.created_at as member_created_at
      from inserted_company, inserted_member
    `);
    const row = (result as { rows: CreatedRow[] }).rows[0];
    if (!row) throw new Error("Failed to create company");
    return {
      company: {
        id: row.company_id,
        name: row.company_name,
        city: row.company_city,
        createdById: row.company_created_by_id,
        createdAt: row.company_created_at,
        updatedAt: row.company_updated_at,
      },
      membership: {
        id: row.member_id,
        companyId: row.company_id,
        userId,
        role: "owner",
        createdAt: row.member_created_at,
      },
    };
  });
