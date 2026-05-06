import { Router } from "express";
import { db, reportsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// IMPORTANT: /reports/summary must be registered BEFORE /reports/:id
router.get("/reports/summary", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    let rows = await db.select().from(reportsTable);
    if (locationId) rows = rows.filter(r => r.locationId === locationId);

    const grouped: Record<string, { type: string; zoneId: number | null; count: number }> = {};
    for (const r of rows) {
      const key = `${r.type}__${r.zoneId ?? "null"}`;
      if (!grouped[key]) grouped[key] = { type: r.type, zoneId: r.zoneId, count: 0 };
      grouped[key].count++;
    }

    return res.json(Object.values(grouped).map(v => ({
      zoneId: v.zoneId,
      zoneName: null,
      type: v.type,
      count: v.count,
    })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/reports", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    const zoneId = req.query.zoneId ? parseInt(req.query.zoneId as string) : undefined;
    let rows = await db.select().from(reportsTable).orderBy(reportsTable.createdAt);
    if (locationId) rows = rows.filter(r => r.locationId === locationId);
    if (zoneId) rows = rows.filter(r => r.zoneId === zoneId);
    return res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/reports", async (req, res) => {
  const { locationId, zoneId, reporterName, reporterPhone, type, description } = req.body;
  if (!locationId || !type) {
    return res.status(400).json({ error: "locationId and type are required" });
  }
  try {
    const [report] = await db.insert(reportsTable).values({
      locationId,
      zoneId: zoneId ?? null,
      reporterName: reporterName ?? null,
      reporterPhone: reporterPhone ?? null,
      type,
      description: description ?? null,
    }).returning();
    return res.status(201).json({ ...report, createdAt: report.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/reports/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(reportsTable).where(eq(reportsTable.id, id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
