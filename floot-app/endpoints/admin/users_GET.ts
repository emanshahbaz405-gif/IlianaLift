import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") {
      return new Response(superjson.stringify({ message: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const users = await db
      .selectFrom("users")
      .select(["id", "email", "displayName", "avatarUrl", "role", "createdAt"])
      .orderBy("createdAt", "desc")
      .execute();

    return new Response(superjson.stringify({ users }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ message: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    console.error("Admin user list failed:", error);
    return new Response(superjson.stringify({ message: "Unable to load users" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
