import { Router } from "express";
import { db, alertsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/alerts", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    const activeOnly = req.query.active === "true";
    let rows = await db.select().from(alertsTable).orderBy(alertsTable.createdAt);
    if (locationId) rows = rows.filter(r => r.locationId === locationId);
    if (activeOnly) rows = rows.filter(r => !r.dismissed);
    return res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.patch("/alerts/:id/dismiss", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    const [updated] = await db.update(alertsTable).set({ dismissed: true }).where(eq(alertsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Alert not found" });
    return res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
