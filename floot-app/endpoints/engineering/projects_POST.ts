import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import type { ElevatorProjectCategory, Json } from "../../helpers/schema";
import { schema } from "./projects_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const project = input.project;
    const system = project.equipmentType === "elevator" ? String(project.parameters.system || "passenger") : "escalator";
    const allowedCategories = ["passenger", "freight", "hospital", "home", "car_lift", "industrial", "escalator"];
    const category = (allowedCategories.includes(system) ? system : "passenger") as ElevatorProjectCategory;
    const specs = project as unknown as Json;

    const existing = await db.selectFrom("engineeringProjects")
      .select("id")
      .where("id", "=", project.id)
      .where("ownerUserId", "=", user.id)
      .executeTakeFirst();

    if (existing) {
      await db.updateTable("engineeringProjects")
        .set({ name: project.name, category, specs, updatedAt: new Date() })
        .where("id", "=", project.id)
        .where("ownerUserId", "=", user.id)
        .executeTakeFirst();
    } else {
      const collision = await db.selectFrom("engineeringProjects").select("id").where("id", "=", project.id).executeTakeFirst();
      if (collision) {
        return new Response(superjson.stringify({ message: "Project ID is unavailable" }), { status: 409, headers: { "Content-Type": "application/json" } });
      }
      await db.insertInto("engineeringProjects").values({
        id: project.id,
        ownerUserId: user.id,
        name: project.name,
        category,
        specs,
      }).executeTakeFirst();
    }

    return new Response(superjson.stringify({ saved: true, projectId: project.id, savedAt: new Date().toISOString() }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ message: "Not authenticated" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }
    console.error("Engineering project save failed:", error);
    return new Response(superjson.stringify({ message: error instanceof Error ? error.message : "Unable to save engineering project" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}