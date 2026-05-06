import { Router } from "express";
import { db, camerasTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/cameras", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    let rows = await db.select().from(camerasTable).orderBy(camerasTable.id);
    if (locationId) rows = rows.filter(r => r.locationId === locationId);
    return res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/cameras", async (req, res) => {
  const { locationId, zoneId, cameraNumber, name, brand, ipAddress, status, type, streamUrl, notes } = req.body;
  if (!locationId || !cameraNumber || !name || !status || !type) {
    return res.status(400).json({ error: "locationId, cameraNumber, name, status, and type are required" });
  }
  try {
    const [cam] = await db.insert(camerasTable).values({
      locationId,
      zoneId: zoneId ?? null,
      cameraNumber,
      name,
      brand: brand ?? null,
      ipAddress: ipAddress ?? null,
      status,
      type,
      streamUrl: streamUrl ?? null,
      notes: notes ?? null,
    }).returning();
    return res.status(201).json({ ...cam, createdAt: cam.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.patch("/cameras/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const { name, brand, ipAddress, status, streamUrl, notes, zoneId } = req.body;
  try {
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (brand !== undefined) updates.brand = brand;
    if (ipAddress !== undefined) updates.ipAddress = ipAddress;
    if (status !== undefined) updates.status = status;
    if (streamUrl !== undefined) updates.streamUrl = streamUrl;
    if (notes !== undefined) updates.notes = notes;
    if (zoneId !== undefined) updates.zoneId = zoneId;
    const [updated] = await db.update(camerasTable).set(updates).where(eq(camerasTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Camera not found" });
    return res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/cameras/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(camerasTable).where(eq(camerasTable.id, id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
