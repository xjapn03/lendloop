import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

function futureDate(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

describe("loan lifecycle", () => {
  it("creates, approves, rejects conflicts, and marks returned", async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({
      tokenIdentifier: "test|owner",
      subject: "owner",
      name: "Owner",
      email: "owner@example.com",
    });
    const borrower = t.withIdentity({
      tokenIdentifier: "test|borrower",
      subject: "borrower",
      name: "Borrower",
      email: "borrower@example.com",
    });

    await owner.mutation(api.users.sync, {});
    await borrower.mutation(api.users.sync, {});
    const toolId = await owner.mutation(api.tools.create, {
      name: "Owner ladder",
      category: "garden",
      condition: "fair",
      description: "A six-foot aluminum ladder for the loan test.",
    });

    const start = futureDate(2);
    const end = futureDate(4);
    const requestId = await borrower.mutation(api.requests.create, {
      toolId,
      startDate: start,
      endDate: end,
    });

    await expect(borrower.mutation(api.requests.approve, { requestId })).rejects.toThrow(
      /Only the tool owner/,
    );
    await owner.mutation(api.requests.approve, { requestId });
    await expect(
      borrower.mutation(api.requests.create, { toolId, startDate: start, endDate: end }),
    ).rejects.toThrow(/already booked/);
    await expect(
      borrower.mutation(api.requests.markReturned, { requestId }),
    ).rejects.toThrow(/owner or an admin/);
    await owner.mutation(api.requests.markReturned, { requestId });

    const mine = await borrower.query(api.requests.listMine, {});
    expect(mine[0]?.status).toBe("returned");
  });
});
