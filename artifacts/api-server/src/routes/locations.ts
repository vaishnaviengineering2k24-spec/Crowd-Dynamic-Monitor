import { Router } from "express";
import { db, locationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/locations", async (req, res) => {
  try {
    const rows = await db.select().from(locationsTable).orderBy(locationsTable.createdAt);
    return res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      latitude: r.latitude ?? null,
      longitude: r.longitude ?? null,
    })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/locations", async (req, res) => {
  const { name, type, address, latitude, longitude } = req.body;
  if (!name || !type || !address) {
    return res.status(400).json({ error: "name, type, and address are required" });
  }
  try {
    const [loc] = await db.insert(locationsTable).values({ name, type, address, latitude: latitude ?? null, longitude: longitude ?? null }).returning();
    return res.status(201).json({ ...loc, createdAt: loc.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/locations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.id, id)).limit(1);
    if (!loc) return res.status(404).json({ error: "Location not found" });
    return res.json({ ...loc, createdAt: loc.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/locations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(locationsTable).where(eq(locationsTable.id, id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
