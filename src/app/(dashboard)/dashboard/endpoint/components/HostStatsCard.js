"use client";

// Host statistics for the Endpoint page: system and router process details.
// Polls /api/host-stats every 10 seconds; CPU% is a delta between samples,
// so the first load shows n/a until the second sample arrives.
import { useEffect, useState } from "react";
import { Card } from "@/shared/components";

const GB = 1024 ** 3;

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "n/a";
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${bytes} B`;
}

function fmtUptime(seconds) {
  if (!Number.isFinite(seconds)) return "n/a";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d > 0 ? `${d} hari ${h} jam` : `${h} jam ${m} menit`;
}

function tone(pct) {
  if (pct >= 85) return "coral";
  if (pct >= 65) return "yellow";
  return "mint";
}

function Row({ label, value, wide }) {
  return (
    <div className={wide ? "hs-row hs-row-full" : "hs-row"}>
      <span className="hs-label">{label}</span>
      <strong className="hs-value">{value}</strong>
    </div>
  );
}

function Meter({ label, usedText, freeText, percent }) {
  const safe = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div className="hs-meter">
      <div className="hs-meter-head">
        <span className="hs-label">{label}</span>
        <span className="hs-meter-pct">{Number.isFinite(percent) ? `${Math.round(safe)}%` : "n/a"}</span>
      </div>
      <div className="hs-track">
        <div className={`hs-fill hs-fill-${tone(safe)}`} style={{ width: `${Math.max(2, safe)}%` }} />
      </div>
      <div className="hs-meter-foot">
        <span>{usedText} terpakai</span>
        <span>{freeText} kosong</span>
      </div>
    </div>
  );
}

export default function HostStatsCard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/host-stats", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (alive) {
          setStats(data);
          setError("");
        }
      } catch (err) {
        if (alive) setError(err?.message || "Gagal memuat statistik host");
      }
    };
    load();
    const timer = setInterval(load, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const mem = stats?.memory;
  const storage = stats?.storage;
  const cpu = stats?.cpu;
  const proc = stats?.process;

  return (
    <Card className="hs-card">
      <div className="hs-head">
        <span className="hs-mark" aria-hidden="true" />
        <h2 className="hs-title">Statistik host</h2>
        {stats?.platform ? <span className="hs-platform">{stats.platform}</span> : null}
      </div>

      {error ? <p className="hs-error">{error}</p> : null}

      <div className="hs-panels">
        <section className="hs-group">
          <div className="hs-group-head">
            <span className="material-symbols-outlined hs-group-icon">computer</span>
            <h3>Sistem</h3>
          </div>
          <div className="hs-rows">
            <Row label="Penggunaan CPU" value={cpu?.usagePercent == null ? "n/a" : `${cpu.usagePercent}%`} />
            <Row label="Beban rata-rata" value={cpu ? cpu.loadavg.map((l) => l.toFixed(2)).join(" / ") : "n/a"} />
            <Row label="Jumlah inti" value={cpu ? `${cpu.cores}` : "n/a"} />
            <Row label="Waktu aktif" value={fmtUptime(stats?.uptimeSeconds)} />
            <Row label="Prosesor" value={cpu?.model || "n/a"} wide />
            <div className="hs-meters">
              <Meter
                label="Memori (RAM)"
                usedText={mem ? fmtBytes(mem.used) : "n/a"}
                freeText={mem ? fmtBytes(mem.free) : "n/a"}
                percent={mem?.usedPercent}
              />
              <Meter
                label="Penyimpanan"
                usedText={storage ? fmtBytes(storage.used) : "n/a"}
                freeText={storage ? fmtBytes(storage.free) : "n/a"}
                percent={storage?.usedPercent}
              />
            </div>
          </div>
        </section>

        <section className="hs-group">
          <div className="hs-group-head">
            <span className="material-symbols-outlined hs-group-icon">memory</span>
            <h3>Proses</h3>
          </div>
          <div className="hs-rows">
            <Row label="Memori proses" value={proc ? fmtBytes(proc.rss) : "n/a"} />
            <Row label="Heap terpakai" value={proc ? fmtBytes(proc.heapUsed) : "n/a"} />
            <Row label="Versi Node" value={proc ? proc.nodeVersion : "n/a"} />
            <Row label="PID" value={proc ? proc.pid : "n/a"} />
          </div>
        </section>
      </div>
    </Card>
  );
}
