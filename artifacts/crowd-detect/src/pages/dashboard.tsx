import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useGetCrowdSnapshot, getGetCrowdSnapshotQueryKey, useGetCrowdStats, getGetCrowdStatsQueryKey, useListAlerts, getListAlertsQueryKey, CrowdSnapshot, Alert } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, AlertTriangle, Activity, ShieldAlert, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { user } = useAuth();
  
  // Data fetching with polling
  const { data: stats } = useGetCrowdStats(undefined, {
    query: { refetchInterval: 3000, queryKey: getGetCrowdStatsQueryKey(undefined) }
  });
  
  const { data: snapshots = [] } = useGetCrowdSnapshot(undefined, {
    query: { refetchInterval: 3000, queryKey: getGetCrowdSnapshotQueryKey(undefined) }
  });

  const { data: alerts = [] } = useListAlerts({ active: true }, {
    query: { refetchInterval: 3000, queryKey: getListAlertsQueryKey({ active: true }) }
  });

  const getRiskColor = (level: string) => {
    switch(level) {
      case 'critical': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'high': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      case 'medium': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'low': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-muted-foreground bg-muted/10 border-border';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch(trend) {
      case 'increasing': return <Activity className="w-4 h-4 text-red-500" />;
      case 'decreasing': return <Activity className="w-4 h-4 text-emerald-500" />;
      default: return <Activity className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Total Crowd Count
              <Users className="w-4 h-4 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">{stats?.totalPeople?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Across {stats?.totalZones || 0} active zones</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Critical Zones
              <AlertTriangle className="w-4 h-4 text-destructive" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-destructive">{stats?.criticalZones || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires immediate attention</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Active Alerts
              <ShieldAlert className="w-4 h-4 text-orange-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-orange-500">{alerts.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Unresolved security alerts</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Data Confidence
              <Activity className="w-4 h-4 text-emerald-500" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-emerald-500">
              {stats?.overallConfidence ? `${Math.round(stats.overallConfidence * 100)}%` : '0%'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Sensor & camera reliability</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-medium tracking-tight">Live Zone Heatmap</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {snapshots.map((snapshot) => (
              <Card key={snapshot.zoneId} className={cn("border bg-card/60 backdrop-blur overflow-hidden transition-all duration-500", getRiskColor(snapshot.riskLevel).split(' ')[2])}>
                <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base">{snapshot.zoneName}</CardTitle>
                    <CardDescription className="text-xs mt-1">{snapshot.locationName}</CardDescription>
                  </div>
                  <Badge variant="outline" className={cn("uppercase text-[10px] tracking-wider", getRiskColor(snapshot.riskLevel))}>
                    {snapshot.riskLevel}
                  </Badge>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="flex items-end justify-between mb-4">
                    <div className="space-y-1">
                      <div className="text-sm text-muted-foreground">Current Count</div>
                      <div className="text-2xl font-mono font-bold">
                        {snapshot.currentCount} <span className="text-sm font-normal text-muted-foreground">/ {snapshot.capacity}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-1 text-right">
                      <div className="text-sm text-muted-foreground">Flow</div>
                      <div className="text-sm font-mono flex items-center gap-1">
                        {getTrendIcon(snapshot.trend)}
                        {snapshot.flowDirection || "N/A"}
                      </div>
                    </div>
                  </div>

                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all duration-500", 
                        snapshot.riskLevel === 'critical' ? 'bg-destructive' : 
                        snapshot.riskLevel === 'high' ? 'bg-orange-500' : 
                        snapshot.riskLevel === 'medium' ? 'bg-yellow-500' : 'bg-emerald-500'
                      )} 
                      style={{ width: `${Math.min(100, (snapshot.currentCount / snapshot.capacity) * 100)}%` }}
                    />
                  </div>

                  {snapshot.timeToCritical && snapshot.timeToCritical < 30 && (
                    <div className="mt-4 flex items-center gap-2 text-xs font-medium text-orange-500 bg-orange-500/10 p-2 rounded border border-orange-500/20">
                      <Clock className="w-3 h-3" />
                      Critical density expected in {snapshot.timeToCritical} mins
                    </div>
                  )}
                  {snapshot.suggestedAction && (
                    <div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 p-2 rounded">
                      <Info className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>{snapshot.suggestedAction}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {snapshots.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-card/30 rounded-lg border border-dashed">
                <Activity className="w-8 h-8 mb-4 opacity-50" />
                <p>No active zones monitoring data available.</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium tracking-tight">Smart Alerts</h3>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <Card key={alert.id} className={cn("border bg-card/60 backdrop-blur", alert.severity === 'critical' ? 'border-destructive/50' : alert.severity === 'warning' ? 'border-orange-500/50' : 'border-border')}>
                <CardContent className="p-4 flex gap-3">
                  <div className="shrink-0 mt-0.5">
                    {alert.severity === 'critical' ? <AlertTriangle className="w-5 h-5 text-destructive" /> :
                     alert.severity === 'warning' ? <ShieldAlert className="w-5 h-5 text-orange-500" /> :
                     <Info className="w-5 h-5 text-blue-400" />}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className={cn("uppercase text-[10px] tracking-wider font-mono", alert.severity === 'critical' ? 'text-destructive border-destructive/30' : alert.severity === 'warning' ? 'text-orange-500 border-orange-500/30' : 'text-blue-400 border-blue-400/30')}>
                        {alert.type}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {new Date(alert.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{alert.message}</p>
                    {alert.zoneName && (
                      <p className="text-xs text-muted-foreground font-mono">Zone: {alert.zoneName}</p>
                    )}
                    {alert.action && (
                      <div className="mt-2 text-xs font-semibold px-2 py-1 bg-accent/50 rounded inline-block">
                        ACTION: {alert.action}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {alerts.length === 0 && (
              <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground bg-card/30 rounded-lg border border-dashed">
                <ShieldAlert className="w-6 h-6 mb-2 opacity-50" />
                <p className="text-sm">No active alerts</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
