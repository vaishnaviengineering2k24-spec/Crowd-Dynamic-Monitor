import { Router } from "express";
import { db, zonesTable, locationsTable, alertsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { computeRiskLevel } from "./zones";

const router = Router();

function computeTrend(count: number, capacity: number): string {
  const ratio = count / capacity;
  if (ratio > 0.6) return "increasing";
  if (ratio < 0.3) return "decreasing";
  return "stable";
}

function computeTimeToCritical(count: number, capacity: number): number | null {
  const ratio = count / capacity;
  if (ratio >= 0.9) return 0;
  if (ratio >= 0.5) {
    const remaining = capacity * 0.9 - count;
    const rate = 5;
    return Math.round((remaining / rate) * 2);
  }
  return null;
}

function suggestAction(riskLevel: string): string | null {
  if (riskLevel === "critical") return "Immediately open all emergency exits and redirect crowd to Zone D";
  if (riskLevel === "high") return "Open alternate gate and slow entry rate";
  if (riskLevel === "medium") return "Monitor closely and prepare for redirection";
  return null;
}

router.get("/crowd/snapshot", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    let zones = await db.select().from(zonesTable).orderBy(zonesTable.id);
    const locations = await db.select().from(locationsTable);
    const locMap = Object.fromEntries(locations.map(l => [l.id, l]));
    if (locationId) zones = zones.filter(z => z.locationId === locationId);

    const snapshots = zones.map(z => {
      const risk = computeRiskLevel(z.currentCount, z.capacity);
      return {
        zoneId: z.id,
        zoneName: z.name,
        locationId: z.locationId,
        locationName: locMap[z.locationId]?.name ?? "Unknown",
        currentCount: z.currentCount,
        capacity: z.capacity,
        riskLevel: risk,
        flowDirection: z.flowDirection ?? null,
        confidence: z.confidence,
        timeToCritical: computeTimeToCritical(z.currentCount, z.capacity),
        trend: computeTrend(z.currentCount, z.capacity),
        suggestedAction: suggestAction(risk),
        updatedAt: z.updatedAt.toISOString(),
      };
    });
    return res.json(snapshots);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.patch("/crowd/zone/:zoneId", async (req, res) => {
  const zoneId = parseInt(req.params.zoneId);
  if (isNaN(zoneId)) return res.status(400).json({ error: "Invalid zoneId" });
  const { currentCount, flowDirection, confidence } = req.body;
  try {
    const [existing] = await db.select().from(zonesTable).where(eq(zonesTable.id, zoneId)).limit(1);
    if (!existing) return res.status(404).json({ error: "Zone not found" });
    const updates: Record<string, unknown> = {};
    const newCount = currentCount !== undefined ? currentCount : existing.currentCount;
    updates.currentCount = newCount;
    updates.riskLevel = computeRiskLevel(newCount, existing.capacity);
    if (flowDirection !== undefined) updates.flowDirection = flowDirection;
    if (confidence !== undefined) updates.confidence = confidence;
    const [updated] = await db.update(zonesTable).set(updates).where(eq(zonesTable.id, zoneId)).returning();

    const locations = await db.select().from(locationsTable).where(eq(locationsTable.id, updated.locationId));
    const locName = locations[0]?.name ?? "Unknown";
    const risk = computeRiskLevel(updated.currentCount, updated.capacity);

    if (risk === "critical" || risk === "high") {
      await db.insert(alertsTable).values({
        locationId: updated.locationId,
        zoneId: updated.id,
        zoneName: updated.name,
        type: risk === "critical" ? "high_density" : "surge_detected",
        message: `${risk === "critical" ? "Critical" : "High"} crowd density in ${updated.name}`,
        action: suggestAction(risk),
        severity: risk === "critical" ? "critical" : "warning",
        dismissed: false,
      });
    }

    return res.json({
      zoneId: updated.id,
      zoneName: updated.name,
      locationId: updated.locationId,
      locationName: locName,
      currentCount: updated.currentCount,
      capacity: updated.capacity,
      riskLevel: risk,
      flowDirection: updated.flowDirection ?? null,
      confidence: updated.confidence,
      timeToCritical: computeTimeToCritical(updated.currentCount, updated.capacity),
      trend: computeTrend(updated.currentCount, updated.capacity),
      suggestedAction: suggestAction(risk),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/crowd/simulate", async (req, res) => {
  const { locationId, zoneId, surgeAmount } = req.body;
  if (!locationId || surgeAmount === undefined) {
    return res.status(400).json({ error: "locationId and surgeAmount are required" });
  }
  try {
    let zones = await db.select().from(zonesTable).where(eq(zonesTable.locationId, locationId));
    if (zoneId) zones = zones.filter(z => z.id === zoneId);
    const locations = await db.select().from(locationsTable).where(eq(locationsTable.id, locationId));
    const locName = locations[0]?.name ?? "Unknown";

    const snapshots = [];
    for (const zone of zones) {
      const newCount = Math.min(zone.currentCount + surgeAmount, zone.capacity * 1.2);
      const risk = computeRiskLevel(newCount, zone.capacity);
      const [updated] = await db.update(zonesTable).set({
        currentCount: Math.round(newCount),
        riskLevel: risk,
        confidence: Math.max(60, zone.confidence - 5),
      }).where(eq(zonesTable.id, zone.id)).returning();

      if (risk === "critical" || risk === "high") {
        await db.insert(alertsTable).values({
          locationId,
          zoneId: zone.id,
          zoneName: zone.name,
          type: "surge_detected",
          message: `Simulated surge detected in ${zone.name}: ${Math.round(newCount)} people`,
          action: suggestAction(risk),
          severity: risk === "critical" ? "critical" : "warning",
          dismissed: false,
        });
      }

      snapshots.push({
        zoneId: updated.id,
        zoneName: updated.name,
        locationId: updated.locationId,
        locationName: locName,
        currentCount: updated.currentCount,
        capacity: updated.capacity,
        riskLevel: risk,
        flowDirection: updated.flowDirection ?? null,
        confidence: updated.confidence,
        timeToCritical: computeTimeToCritical(updated.currentCount, updated.capacity),
        trend: "increasing",
        suggestedAction: suggestAction(risk),
        updatedAt: updated.updatedAt.toISOString(),
      });
    }

    return res.json({
      affected: snapshots.length,
      message: `Surge of ${surgeAmount} people applied to ${snapshots.length} zone(s)`,
      snapshots,
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.get("/crowd/stats", async (req, res) => {
  try {
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    let zones = await db.select().from(zonesTable);
    if (locationId) zones = zones.filter(z => z.locationId === locationId);
    const alerts = await db.select().from(alertsTable);
    const activeAlerts = alerts.filter(a => !a.dismissed).length;

    const totalPeople = zones.reduce((s, z) => s + z.currentCount, 0);
    const totalZones = zones.length;
    const riskCounts = zones.map(z => ({ risk: computeRiskLevel(z.currentCount, z.capacity), z }));
    const highRiskZones = riskCounts.filter(r => r.risk === "high").length;
    const criticalZones = riskCounts.filter(r => r.risk === "critical").length;
    const peakZone = zones.reduce((a, b) => a.currentCount > b.currentCount ? a : b, zones[0]);
    const avgDensity = totalZones > 0 ? Math.round((zones.reduce((s, z) => s + z.currentCount / z.capacity, 0) / totalZones) * 100) : 0;
    const overallConfidence = totalZones > 0 ? Math.round(zones.reduce((s, z) => s + z.confidence, 0) / totalZones) : 0;

    return res.json({
      totalPeople,
      averageDensity: avgDensity,
      highRiskZones,
      criticalZones,
      totalZones,
      peakZone: peakZone?.name ?? null,
      overallConfidence,
      activeAlerts,
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
