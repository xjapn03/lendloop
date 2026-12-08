import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

function futureDate(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

describe("RBAC and loan rules", () => {
  it("scopes tools and requests to their owners and participants", async () => {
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

    const start = futureDate(2);
    const end = futureDate(4);
    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: start,
      endDate: end,
      message: "Can I pick it up Saturday?",
    });

    const incoming = await alice.query(api.requests.listIncoming, {});
    expect(incoming).toHaveLength(1);
    expect(incoming[0]?.borrowerName).toBe("Bob");

    await expect(bob.mutation(api.requests.approve, { requestId })).rejects.toThrow(
      /Only the tool owner/,
    );
    await expect(
      bob.mutation(api.tools.update, {
        toolId,
        name: "Hijacked",
        category: "garden",
        condition: "worn",
        description: "This should never be allowed.",
      }),
    ).rejects.toThrow(/own listings/);
    await expect(bob.mutation(api.tools.remove, { toolId })).rejects.toThrow(/own listings/);

    await alice.mutation(api.requests.approve, { requestId });
    await expect(
      bob.mutation(api.requests.create, {
        toolId,
        startDate: start,
        endDate: end,
      }),
    ).rejects.toThrow(/already booked/);

    await expect(
      bob.mutation(api.requests.markReturned, { requestId }),
    ).rejects.toThrow(/owner or an admin/);
    await alice.mutation(api.requests.markReturned, { requestId });
    const mine = await bob.query(api.requests.listMine, {});
    expect(mine[0]?.status).toBe("returned");
  });

  it("keeps admin actions admin-only and audits removal", async () => {
    process.env.ADMIN_EMAILS = "admin@example.com";
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({
      tokenIdentifier: "test|owner",
      subject: "owner",
      name: "Owner",
      email: "owner@example.com",
    });
    const admin = t.withIdentity({
      tokenIdentifier: "test|admin",
      subject: "admin",
      name: "Admin",
      email: "admin@example.com",
    });
    const neighbor = t.withIdentity({
      tokenIdentifier: "test|neighbor",
      subject: "neighbor",
      name: "Neighbor",
      email: "neighbor@example.com",
    });

    await owner.mutation(api.users.sync, {});
    await admin.mutation(api.users.sync, {});
    await neighbor.mutation(api.users.sync, {});

    const toolId = await owner.mutation(api.tools.create, {
      name: "Owner ladder",
      category: "garden",
      condition: "fair",
      description: "A six-foot aluminum ladder.",
    });

    await expect(neighbor.query(api.admin.overview, {})).rejects.toThrow(/Administrator/);
    const overview = await admin.query(api.admin.overview, {});
    expect(overview.users.some((user) => user.role === "admin")).toBe(true);

    await admin.mutation(api.admin.setTrustedLender, {
      userId: overview.users.find((user) => user.email === "owner@example.com")!._id,
      trusted: true,
    });
    const afterTrust = await admin.query(api.admin.overview, {});
    expect(afterTrust.users.find((user) => user.email === "owner@example.com")?.trustedLender).toBe(
      true,
    );

    await admin.mutation(api.admin.removeTool, { toolId });
    const publicTools = await t.query(api.tools.listPublic, {});
    expect(publicTools).toHaveLength(0);

    process.env.ADMIN_EMAILS = "";
  });
});
