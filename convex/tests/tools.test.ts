import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

describe("tool listings", () => {
  it("creates a tool, exposes it publicly, and blocks cross-user edits", async () => {
    const t = convexTest(schema, modules);
    const alice = t.withIdentity({
      tokenIdentifier: "test|alice",
      subject: "alice",
      name: "Alice",
      email: "alice@example.com",
    });
    const bob = t.withIdentity({
      tokenIdentifier: "test|bob",
      subject: "bob",
      name: "Bob",
      email: "bob@example.com",
    });

    await alice.mutation(api.users.sync, {});
    await bob.mutation(api.users.sync, {});
    const toolId = await alice.mutation(api.tools.create, {
      name: "Alice drill",
      category: "power-tools",
      condition: "good",
      description: "A cordless drill with two batteries.",
    });

    const publicTools = await t.query(api.tools.listPublic, {});
    expect(publicTools).toHaveLength(1);
    expect(publicTools[0]).toMatchObject({ name: "Alice drill", category: "power-tools" });
    expect(publicTools[0]).not.toHaveProperty("ownerName");

    await expect(
      bob.mutation(api.tools.update, {
        toolId,
        name: "Hijacked",
        category: "garden",
        condition: "worn",
        description: "This should never be allowed.",
      }),
    ).rejects.toThrow(/own listings/);
  });
});
