import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const projects = await db
      .selectFrom("engineeringProjects")
      .select(["id", "name", "category", "specs", "createdAt", "updatedAt"])
      .where("ownerUserId", "=", user.id)
      .orderBy("updatedAt", "desc")
      .execute();
    return new Response(superjson.stringify({ projects }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ message: "Not authenticated" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }
    console.error("Engineering project list failed:", error);
    return new Response(superjson.stringify({ message: "Unable to load engineering projects" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}