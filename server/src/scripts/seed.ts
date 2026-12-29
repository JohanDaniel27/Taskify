/**
 * Seed the database with a demo workspace, users, projects and tasks.
 *
 *   npm run seed            # create demo data (skips if it already exists)
 *   npm run seed -- --reset # delete existing demo data first, then re-create
 *
 * Uses DATABASE_URL from the environment / server/.env.
 * Demo password: SEED_PASSWORD env var, or "Demo@1234" by default.
 * Only touches records belonging to the demo workspace / demo emails.
 */
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { connectDB } from "../config/database";
import { WorkspaceModel } from "../models/workspace.model";
import { UserModel } from "../models/user.model";
import { ProjectModel } from "../models/project.model";
import { ProjectMemberModel } from "../models/project-member.model";
import { TaskModel } from "../models/task.model";

const WORKSPACE_NAME = "Taskify Demo";
const PASSWORD = process.env.SEED_PASSWORD || "Demo@1234";
const RESET = process.argv.includes("--reset");

const USERS = [
  { key: "admin", name: "Alex Morgan", email: "admin@example.com", role: "admin" },
  { key: "priya", name: "Priya Sharma", email: "priya@example.com", role: "member" },
  { key: "rahul", name: "Rahul Verma", email: "rahul@example.com", role: "member" },
  { key: "sara", name: "Sara Lee", email: "sara@example.com", role: "member" },
  { key: "david", name: "David Kim", email: "david@example.com", role: "member" },
] as const;

type UserKey = (typeof USERS)[number]["key"];

const PROJECTS: { key: string; name: string; members: [UserKey, "admin" | "member"][] }[] = [
  {
    key: "web",
    name: "Website Redesign",
    members: [["admin", "admin"], ["priya", "admin"], ["sara", "member"], ["david", "member"]],
  },
  {
    key: "mobile",
    name: "Mobile App Launch",
    members: [["admin", "admin"], ["rahul", "admin"], ["priya", "member"], ["david", "member"]],
  },
  {
    key: "api",
    name: "Public API v2",
    members: [["admin", "admin"], ["rahul", "member"], ["sara", "member"]],
  },
];

type Status = "Backlog" | "Todo" | "In Progress" | "In Review" | "Done";
type Priority = "Low" | "Medium" | "High";

const TASKS: {
  project: string; title: string; description: string; status: Status;
  priority: Priority; assignee: UserKey | null; dueInDays: number | null; createdBy: UserKey;
}[] = [
  // Website Redesign
  { project: "web", title: "Audit current site performance", description: "Run Lighthouse on key pages and record baseline scores.", status: "Done", priority: "Medium", assignee: "david", dueInDays: -10, createdBy: "priya" },
  { project: "web", title: "Design new homepage hero", description: "Create two hero variants in Figma for stakeholder review.", status: "In Review", priority: "High", assignee: "sara", dueInDays: 2, createdBy: "priya" },
  { project: "web", title: "Build responsive navigation", description: "Mobile drawer + desktop mega menu, keyboard accessible.", status: "In Progress", priority: "High", assignee: "david", dueInDays: 5, createdBy: "priya" },
  { project: "web", title: "Migrate blog to new CMS", description: "Export existing posts and import into the headless CMS.", status: "Todo", priority: "Medium", assignee: "priya", dueInDays: 12, createdBy: "admin" },
  { project: "web", title: "Write copy for pricing page", description: "", status: "Todo", priority: "Low", assignee: "sara", dueInDays: 9, createdBy: "priya" },
  { project: "web", title: "Set up analytics events", description: "Track sign-up funnel and CTA clicks.", status: "Backlog", priority: "Medium", assignee: null, dueInDays: null, createdBy: "admin" },
  { project: "web", title: "Accessibility review (WCAG AA)", description: "Contrast, focus states, alt text, landmarks.", status: "Backlog", priority: "High", assignee: null, dueInDays: 20, createdBy: "priya" },

  // Mobile App Launch
  { project: "mobile", title: "Finalize onboarding flow", description: "Three-screen onboarding with skip option.", status: "Done", priority: "High", assignee: "priya", dueInDays: -5, createdBy: "rahul" },
  { project: "mobile", title: "Implement push notifications", description: "FCM for Android, APNs for iOS; opt-in prompt after first task.", status: "In Progress", priority: "High", assignee: "rahul", dueInDays: 3, createdBy: "rahul" },
  { project: "mobile", title: "Offline task caching", description: "Persist tasks locally and sync on reconnect.", status: "In Progress", priority: "Medium", assignee: "david", dueInDays: 7, createdBy: "rahul" },
  { project: "mobile", title: "App Store screenshots", description: "6.7\" and 5.5\" sizes, light and dark mode.", status: "Todo", priority: "Medium", assignee: "priya", dueInDays: 10, createdBy: "admin" },
  { project: "mobile", title: "Beta test with 20 users", description: "Distribute via TestFlight and collect feedback form responses.", status: "In Review", priority: "High", assignee: "rahul", dueInDays: 1, createdBy: "admin" },
  { project: "mobile", title: "Crash reporting setup", description: "", status: "Done", priority: "Low", assignee: "david", dueInDays: -2, createdBy: "rahul" },
  { project: "mobile", title: "Dark mode polish", description: "Fix contrast issues on task cards and modals.", status: "Backlog", priority: "Low", assignee: null, dueInDays: null, createdBy: "priya" },

  // Public API v2
  { project: "api", title: "Draft OpenAPI spec", description: "Cover tasks, projects and members endpoints.", status: "Done", priority: "High", assignee: "rahul", dueInDays: -14, createdBy: "admin" },
  { project: "api", title: "Add rate limiting", description: "Per-token limits with 429 responses and Retry-After header.", status: "In Progress", priority: "High", assignee: "rahul", dueInDays: 4, createdBy: "admin" },
  { project: "api", title: "Pagination for list endpoints", description: "Cursor-based pagination for tasks and members.", status: "Todo", priority: "Medium", assignee: "sara", dueInDays: 8, createdBy: "admin" },
  { project: "api", title: "Webhooks for task events", description: "task.created / task.updated / task.deleted with signed payloads.", status: "Backlog", priority: "Medium", assignee: null, dueInDays: 30, createdBy: "rahul" },
  { project: "api", title: "API docs site", description: "Publish generated docs with examples.", status: "In Review", priority: "Low", assignee: "sara", dueInDays: 6, createdBy: "admin" },
  { project: "api", title: "Deprecate v1 endpoints", description: "Add Sunset headers and email existing integrators.", status: "Todo", priority: "Low", assignee: "admin", dueInDays: 25, createdBy: "admin" },
];

function daysFromNow(days: number | null): Date | null {
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(17, 0, 0, 0);
  return d;
}

async function removeDemoData() {
  const workspaces = await WorkspaceModel.find({ name: WORKSPACE_NAME }).select("_id").lean();
  const wsIds = workspaces.map((w) => w._id);
  const projects = await ProjectModel.find({ workspaceId: { $in: wsIds } }).select("_id").lean();
  const projectIds = projects.map((p) => p._id);

  await TaskModel.deleteMany({ projectId: { $in: projectIds } });
  await ProjectMemberModel.deleteMany({ projectId: { $in: projectIds } });
  await ProjectModel.deleteMany({ _id: { $in: projectIds } });
  await UserModel.deleteMany({ email: { $in: USERS.map((u) => u.email) } });
  await WorkspaceModel.deleteMany({ _id: { $in: wsIds } });
  console.log(`Removed existing demo data (${projectIds.length} projects).`);
}

async function seed() {
  if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL !== "mongodb://127.0.0.1:27027/taskify_demo") {
    throw new Error("Seed only runs against the separate local taskify_demo database");
  }
  await connectDB();

  if (RESET) {
    await removeDemoData();
  } else if (await UserModel.exists({ email: USERS[0].email })) {
    console.log("Demo data already exists. Run with --reset to re-create it.");
    return;
  }

  const workspace = await WorkspaceModel.create({ name: WORKSPACE_NAME, imageUrl: "" });
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const userIds = {} as Record<UserKey, mongoose.Types.ObjectId>;
  for (const u of USERS) {
    const doc = await UserModel.create({
      name: u.name,
      email: u.email,
      role: u.role,
      passwordHash,
      avatarUrl: "",
      workspaceId: workspace._id,
    });
    userIds[u.key] = doc._id as mongoose.Types.ObjectId;
  }

  const projectIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const p of PROJECTS) {
    const doc = await ProjectModel.create({ name: p.name, workspaceId: workspace._id, imageUrl: "" });
    projectIds[p.key] = doc._id as mongoose.Types.ObjectId;
    await ProjectMemberModel.insertMany(
      p.members.map(([user, role]) => ({ projectId: doc._id, userId: userIds[user], role }))
    );
  }

  // position = order within each (project, status) column
  const positions: Record<string, number> = {};
  await TaskModel.insertMany(
    TASKS.map((t) => {
      const col = `${t.project}:${t.status}`;
      positions[col] = (positions[col] ?? -1) + 1;
      return {
        title: t.title,
        description: t.description,
        status: t.status,
        priority: t.priority,
        projectId: projectIds[t.project],
        assigneeId: t.assignee ? userIds[t.assignee] : null,
        dueDate: daysFromNow(t.dueInDays),
        position: positions[col],
        createdBy: userIds[t.createdBy],
      };
    })
  );

  console.log(
    `Seeded workspace "${WORKSPACE_NAME}": ${USERS.length} users, ` +
      `${PROJECTS.length} projects, ${TASKS.length} tasks.`
  );
  console.log(`Demo logins: ${USERS.map((u) => u.email).join(", ")}`);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
