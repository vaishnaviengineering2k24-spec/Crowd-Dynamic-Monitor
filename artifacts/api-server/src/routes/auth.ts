import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.post("/auth/login", async (req, res) => {
  const { phone, role, name } = req.body;
  if (!phone || !role || !name) {
    return res.status(400).json({ error: "phone, role, and name are required" });
  }
  const validRoles = ["admin", "field", "public"];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  try {
    const existing = await db.select().from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    let user;
    if (existing.length > 0) {
      const [updated] = await db.update(usersTable).set({ name, role }).where(eq(usersTable.phone, phone)).returning();
      user = updated;
    } else {
      const [created] = await db.insert(usersTable).values({ phone, name, role }).returning();
      user = created;
    }
    return res.json({
      id: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/auth/me", async (req, res) => {
  const userId = req.headers["x-user-id"];
  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(userId as string))).limit(1);
    if (!user) return res.status(401).json({ error: "User not found" });
    return res.json({
      id: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/auth/logout", (_req, res) => {
  return res.json({ ok: true });
});

export default router;
