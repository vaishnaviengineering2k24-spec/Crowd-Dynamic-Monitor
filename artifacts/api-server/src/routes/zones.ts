import { Router } from "express";
import { db, zonesTable, locationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function computeRiskLevel(count: number, capacity: number): string {
  const ratio = count / capacity;
  if (ratio >= 0.9) return "critical";
  if (ratio >= 0.7) return "high";
  if (ratio >= 0.4) return "medium";
  return "low";
}

router.get("/zones", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    let rows = await db.select().from(zonesTable).orderBy(zonesTable.id);
    if (locationId) rows = rows.filter(r => r.locationId === locationId);
    return res.json(rows.map(r => ({
      ...r,
      riskLevel: computeRiskLevel(r.currentCount, r.capacity),
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/zones", async (req, res) => {
  const { locationId, name, capacity } = req.body;
  if (!locationId || !name || !capacity) {
    return res.status(400).json({ error: "locationId, name, and capacity are required" });
  }
  try {
    const [zone] = await db.insert(zonesTable).values({ locationId, name, capacity, currentCount: 0, riskLevel: "low" }).returning();
    return res.status(201).json({ ...zone, createdAt: zone.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.patch("/zones/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const { name, capacity, currentCount, flowDirection } = req.body;
  try {
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (capacity !== undefined) updates.capacity = capacity;
    if (currentCount !== undefined) {
      updates.currentCount = currentCount;
      const [existing] = await db.select().from(zonesTable).where(eq(zonesTable.id, id)).limit(1);
      if (existing) updates.riskLevel = computeRiskLevel(currentCount, capacity ?? existing.capacity);
    }
    if (flowDirection !== undefined) updates.flowDirection = flowDirection;
    const [updated] = await db.update(zonesTable).set(updates).where(eq(zonesTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Zone not found" });
    return res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/zones/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(zonesTable).where(eq(zonesTable.id, id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export { computeRiskLevel };
export default router;
