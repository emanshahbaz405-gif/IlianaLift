import { z } from "zod";
import superjson from "superjson";
import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";

const schema = z.object({ projectId: z.string().uuid() });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const { projectId } = schema.parse(superjson.parse(await request.text()));
    const result = await db.deleteFrom("engineeringProjects")
      .where("id", "=", projectId)
      .where("ownerUserId", "=", user.id)
      .executeTakeFirst();

    if (Number(result.numDeletedRows) === 0) {
      return new Response(superjson.stringify({ message: "Project not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(superjson.stringify({ deleted: true, projectId }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ message: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    console.error("Engineering project delete failed:", error);
    return new Response(superjson.stringify({
      message: error instanceof Error ? error.message : "Unable to delete engineering project",
    }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
