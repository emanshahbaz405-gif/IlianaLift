import { sql } from "kysely";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema } from "./update_user_role_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: actor } = await getServerUserSession(request);
    if (actor.role !== "admin") {
      return new Response(superjson.stringify({ message: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const input = schema.parse(superjson.parse(await request.text()));
    if (actor.id === input.userId && input.role !== "admin") {
      return new Response(superjson.stringify({ message: "You cannot remove your own administrator role" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const updatedUser = await db.transaction().execute(async (trx) => {
      // Serialize role changes so two administrators cannot demote the last admin concurrently.
      await sql`SELECT id FROM users FOR UPDATE`.execute(trx);
      const target = await trx
        .selectFrom("users")
        .select(["id", "role"])
        .where("id", "=", input.userId)
        .executeTakeFirst();

      if (!target) throw new Error("User not found");
      if (target.role === "admin" && input.role !== "admin") {
        const admins = await trx
          .selectFrom("users")
          .select(({ fn }) => fn.countAll<number>().as("count"))
          .where("role", "=", "admin")
          .executeTakeFirstOrThrow();
        if (Number(admins.count) <= 1) throw new Error("At least one administrator must remain");
      }

      return trx
        .updateTable("users")
        .set({ role: input.role, updatedAt: new Date() })
        .where("id", "=", input.userId)
        .returning(["id", "email", "displayName", "avatarUrl", "role", "createdAt"])
        .executeTakeFirstOrThrow();
    });

    return new Response(superjson.stringify({ user: updatedUser }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ message: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const message = error instanceof Error ? error.message : "Unable to update role";
    const status = message === "User not found" ? 404 : 400;
    return new Response(superjson.stringify({ message }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
}
