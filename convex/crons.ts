import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "reap stale notification leases",
  { minutes: 5 },
  internal.automation.reapStaleNotifications,
);

export default crons;
