// src/components/Map/Adminmap.tsx

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
// @ts-ignore
import "leaflet.heat";
import { getHeatmap, getAllReports, updateStatus } from "../../services/api";
import type { WasteReport, HeatmapPoint } from "../../services/api";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix leaflet marker icons for Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

// ── STATUS CONFIG ─────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string; emoji: string }> = {
    reported:     { color: "#EF4444", bg: "#FEE2E2", label: "Reported",     emoji: "🔴" },
    acknowledged: { color: "#F59E0B", bg: "#FEF3C7", label: "Acknowledged", emoji: "🟡" },
    in_progress:  { color: "#3B82F6", bg: "#DBEAFE", label: "In Progress",  emoji: "🔵" },
    resolved:     { color: "#10B981", bg: "#D1FAE5", label: "Resolved",     emoji: "🟢" },
};

// ── WASTE TYPE ICONS ──────────────────────────────────────────────────────────
const WASTE_ICONS: Record<string, string> = {
    plastic:       "🧴",
    paper:         "📄",
    cardboard:     "📦",
    metal:         "🔩",
    biodegradable: "🌿",
    glass:         "🍶",
    default:       "🗑️",
};

const getWasteIcon = (wasteType: string) =>
    WASTE_ICONS[wasteType?.toLowerCase()] || WASTE_ICONS.default;

// ── CUSTOM ADMIN MARKER WITH REPORTER LABEL ───────────────────────────────────
// Shows waste type emoji inside pin + reporter's first name as a label above
const createAdminMarker = (status: string, wasteType: string, reporterName: string, isSelected: boolean) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.reported;
    const icon = getWasteIcon(wasteType);
    const shortName = reporterName?.split(" ")[0] || "Unknown";
    const pinColor = isSelected ? "#7C3AED" : cfg.color;
    const ringWidth = isSelected ? "3px" : "2px";

    return L.divIcon({
        className: "",
        html: `
            <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                <!-- Reporter name label -->
                <div style="
                    background: ${pinColor};
                    color: white;
                    font-size: 9px;
                    font-weight: 800;
                    font-family: system-ui, sans-serif;
                    padding: 2px 6px;
                    border-radius: 10px;
                    white-space: nowrap;
                    margin-bottom: 3px;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.2);
                    letter-spacing: 0.3px;
                ">${shortName}</div>

                <!-- Pin -->
                <div style="
                    position: relative;
                    width: 36px;
                    height: 44px;
                    filter: drop-shadow(0 3px 6px rgba(0,0,0,0.28));
                ">
                    <div style="
                        width: 36px;
                        height: 36px;
                        background: ${pinColor};
                        border-radius: 50% 50% 50% 0;
                        transform: rotate(-45deg);
                        border: ${ringWidth} solid white;
                        position: absolute;
                        top: 0; left: 0;
                        ${isSelected ? "outline: 2px solid #7C3AED; outline-offset: 2px;" : ""}
                    "></div>
                    <div style="
                        position: absolute;
                        top: 4px; left: 4px;
                        width: 28px; height: 28px;
                        display: flex; align-items: center; justify-content: center;
                        font-size: 13px;
                        z-index: 1;
                    ">${icon}</div>
                </div>
            </div>
        `,
        iconSize: [36, 72],
        iconAnchor: [18, 72],
        popupAnchor: [0, -75],
    });
};

// ── HEATMAP LAYER ─────────────────────────────────────────────────────────────
interface HeatmapLayerProps {
    points: HeatmapPoint[];
}

function HeatmapLayer({ points }: HeatmapLayerProps) {
    const map = useMap();

    useEffect(() => {
        if (!points || points.length === 0) return;

        const heatPoints = points.map((p) => [
            Number(p.lat),
            Number(p.lng),
            Number(p.intensity) * 0.3
        ]);

        const heatLayer = (L as any).heatLayer(heatPoints, {
            radius: 30,
            blur: 20,
            maxZoom: 17,
            max: 1.0,
            gradient: {
                0.0: "#3B82F6",
                0.3: "#06B6D4",
                0.5: "#84CC16",
                0.7: "#F59E0B",
                1.0: "#EF4444"
            }
        });

        heatLayer.addTo(map);

        return () => {
            map.removeLayer(heatLayer);
        };
    }, [map, points]);

    return null;
}

// ── MAP RECENTER ──────────────────────────────────────────────────────────────
interface MapRecenterProps {
    center: [number, number];
}

function MapRecenter({ center }: MapRecenterProps) {
    const map = useMap();
    useEffect(() => {
        map.setView(center, 14);
    }, [map, center]);
    return null;
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function AdminHeatmap() {
    const [heatPoints, setHeatPoints] = useState<HeatmapPoint[]>([]);
    const [reports, setReports] = useState<WasteReport[]>([]);
    const [selectedReport, setSelected] = useState<WasteReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
    const [mapCenter, setMapCenter] = useState<[number, number]>([27.7172, 85.3240]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [heatRes, reportsRes] = await Promise.all([
                getHeatmap(),
                getAllReports()
            ]);
            setHeatPoints(heatRes.data || []);
            setReports(reportsRes.reports || []);
        } catch (error) {
            console.error("Failed to fetch admin map data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (reportId: number, newStatus: "reported" | "acknowledged" | "in_progress" | "resolved") => {
        setUpdating(true);
        try {
            await updateStatus(reportId, { status: newStatus });
            const cfg = STATUS_CONFIG[newStatus];
            setUpdateSuccess(`${cfg?.emoji} Status updated to "${cfg?.label}"`);
            await fetchData();
            setSelected(null);
            setTimeout(() => setUpdateSuccess(null), 3000);
        } catch (error) {
            alert("Failed to update status");
        } finally {
            setUpdating(false);
        }
    };

    const handleSelectReport = (report: WasteReport) => {
        setSelected((prev) => prev?.id === report.id ? null : report);
        setMapCenter([Number(report.latitude), Number(report.longitude)]);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64 bg-white border border-gray-100 rounded-2xl shadow-sm">
                <p className="text-gray-500 text-sm font-semibold animate-pulse">Loading heatmap & reports...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col lg:flex-row gap-4 bg-white border border-gray-100 p-4 rounded-2xl shadow-sm">

            {/* ── Map ── */}
            <div className="flex-1 rounded-xl overflow-hidden border border-gray-100 relative" style={{ height: "480px" }}>

                {/* Success Toast */}
                {updateSuccess && (
                    <div style={{
                        position: "absolute", top: "12px", left: "50%", transform: "translateX(-50%)",
                        zIndex: 1000, background: "#10B981", color: "white", borderRadius: "12px",
                        padding: "8px 16px", fontSize: "12px", fontWeight: 700,
                        boxShadow: "0 4px 12px rgba(16,185,129,0.35)", whiteSpace: "nowrap",
                    }}>
                        {updateSuccess}
                    </div>
                )}

                <MapContainer
                    center={mapCenter}
                    zoom={13}
                    style={{ height: "100%", width: "100%" }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />

                    {/* Heatmap overlay */}
                    <HeatmapLayer points={heatPoints} />

                    {/* All report markers */}
                    {reports.map((report) => {
                        const cfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.reported;
                        const isSelected = selectedReport?.id === report.id;
                        return (
                            <Marker
                                key={report.id}
                                position={[Number(report.latitude), Number(report.longitude)]}
                                icon={createAdminMarker(report.status, report.waste_type, report.citizen_name, isSelected)}
                                eventHandlers={{ click: () => handleSelectReport(report) }}
                            >
                                <Popup minWidth={240}>
                                    <div style={{ fontFamily: "system-ui, sans-serif", padding: "2px" }}>

                                        {/* Header */}
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                                            <span style={{ fontSize: "22px" }}>{getWasteIcon(report.waste_type)}</span>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontWeight: 700, fontSize: "13px", color: "#111827" }}>
                                                    Report #{report.id}
                                                </div>
                                                <div style={{ fontSize: "10px", color: "#6B7280", marginTop: "2px" }}>
                                                    👤 {report.citizen_name} · {report.citizen_email}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Status badge */}
                                        <div style={{
                                            display: "inline-flex", alignItems: "center", gap: "5px",
                                            background: cfg.bg, borderRadius: "20px",
                                            padding: "4px 10px", marginBottom: "10px",
                                        }}>
                                            <div style={{
                                                width: "8px", height: "8px", borderRadius: "50%",
                                                background: cfg.color,
                                            }} />
                                            <span style={{ fontSize: "10px", fontWeight: 800, color: cfg.color, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                                {cfg.label}
                                            </span>
                                        </div>

                                        {/* Photo */}
                                        {report.photo_url && (
                                            <img
                                                src={report.photo_url}
                                                alt="Waste"
                                                style={{
                                                    width: "100%", height: "90px", objectFit: "cover",
                                                    borderRadius: "8px", marginBottom: "10px",
                                                    border: "1px solid #F3F4F6",
                                                }}
                                            />
                                        )}

                                        {/* Info grid */}
                                        <div style={{
                                            display: "grid", gridTemplateColumns: "1fr 1fr",
                                            gap: "6px", background: "#F9FAFB",
                                            borderRadius: "8px", padding: "8px", marginBottom: "10px",
                                        }}>
                                            <div>
                                                <div style={{ fontSize: "9px", color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase" }}>Waste Type</div>
                                                <div style={{ fontSize: "11px", color: "#111827", fontWeight: 700, textTransform: "capitalize", marginTop: "2px" }}>
                                                    {report.waste_type?.toLowerCase()}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: "9px", color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase" }}>Category</div>
                                                <div style={{ fontSize: "11px", color: "#111827", fontWeight: 700, textTransform: "capitalize", marginTop: "2px" }}>
                                                    {report.category}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: "9px", color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase" }}>Reported</div>
                                                <div style={{ fontSize: "10px", color: "#374151", fontWeight: 600, marginTop: "2px" }}>
                                                    {new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: "9px", color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase" }}>Confirmations</div>
                                                <div style={{ fontSize: "11px", color: "#111827", fontWeight: 700, marginTop: "2px" }}>
                                                    {report.confirmations}
                                                </div>
                                            </div>
                                            {report.confidence > 0 && (
                                                <div style={{ gridColumn: "1 / -1" }}>
                                                    <div style={{ fontSize: "9px", color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase" }}>AI Confidence</div>
                                                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                                                        <div style={{
                                                            flex: 1, height: "5px", borderRadius: "4px",
                                                            background: "#E5E7EB", overflow: "hidden"
                                                        }}>
                                                            <div style={{
                                                                height: "100%",
                                                                width: `${Math.round(report.confidence)}%`,
                                                                background: report.confidence > 75 ? "#10B981" : report.confidence > 50 ? "#F59E0B" : "#EF4444",
                                                                borderRadius: "4px",
                                                            }} />
                                                        </div>
                                                        <span style={{ fontSize: "10px", fontWeight: 700, color: "#374151" }}>
                                                            {Math.round(report.confidence)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Status update actions */}
                                        <div style={{ display: "flex", gap: "6px" }}>
                                            {report.status === "reported" && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "acknowledged"); }}
                                                    disabled={updating}
                                                    style={{
                                                        flex: 1, background: "#F59E0B", color: "white",
                                                        border: "none", borderRadius: "8px", padding: "6px 4px",
                                                        fontSize: "10px", fontWeight: 800, cursor: "pointer",
                                                        opacity: updating ? 0.5 : 1,
                                                    }}
                                                >
                                                    🟡 Acknowledge
                                                </button>
                                            )}
                                            {report.status === "acknowledged" && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "in_progress"); }}
                                                    disabled={updating}
                                                    style={{
                                                        flex: 1, background: "#3B82F6", color: "white",
                                                        border: "none", borderRadius: "8px", padding: "6px 4px",
                                                        fontSize: "10px", fontWeight: 800, cursor: "pointer",
                                                        opacity: updating ? 0.5 : 1,
                                                    }}
                                                >
                                                    🔵 In Progress
                                                </button>
                                            )}
                                            {report.status === "in_progress" && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "resolved"); }}
                                                    disabled={updating}
                                                    style={{
                                                        flex: 1, background: "#10B981", color: "white",
                                                        border: "none", borderRadius: "8px", padding: "6px 4px",
                                                        fontSize: "10px", fontWeight: 800, cursor: "pointer",
                                                        opacity: updating ? 0.5 : 1,
                                                    }}
                                                >
                                                    ✅ Mark Resolved
                                                </button>
                                            )}
                                            {report.status === "resolved" && (
                                                <div style={{
                                                    flex: 1, background: "#D1FAE5", color: "#065F46",
                                                    borderRadius: "8px", padding: "6px 4px",
                                                    fontSize: "10px", fontWeight: 800, textAlign: "center",
                                                }}>
                                                    ✅ Resolved
                                                </div>
                                            )}
                                        </div>

                                        {/* Coordinates */}
                                        <div style={{ fontSize: "9px", color: "#9CA3AF", textAlign: "center", marginTop: "8px" }}>
                                            📍 {Number(report.latitude).toFixed(5)}, {Number(report.longitude).toFixed(5)}
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}

                    {/* Map recenter */}
                    <MapRecenter center={mapCenter} />
                </MapContainer>
            </div>

            {/* ── Sidebar Reports List ── */}
            <div className="w-full lg:w-80 overflow-y-auto pr-1 flex flex-col gap-2" style={{ height: "480px" }}>
                <div className="sticky top-0 bg-white pb-3 pt-1 border-b border-gray-100 mb-1">
                    <h3 className="font-bold text-gray-900 text-sm">All Reports ({reports.length})</h3>
                    <p className="text-xs text-gray-400">Click a report to highlight on the map</p>
                </div>

                {/* Status Summary Bar */}
                <div className="flex gap-2 mb-2">
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                        const count = reports.filter(r => r.status === key).length;
                        return (
                            <div key={key} style={{
                                flex: 1, background: cfg.bg, borderRadius: "8px",
                                padding: "4px 6px", textAlign: "center",
                            }}>
                                <div style={{ fontSize: "13px", fontWeight: 800, color: cfg.color }}>{count}</div>
                                <div style={{ fontSize: "8px", fontWeight: 700, color: cfg.color, textTransform: "uppercase", letterSpacing: "0.3px" }}>
                                    {cfg.label.split(" ")[0]}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {reports.map((report) => {
                    const cfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.reported;
                    const isSelected = selectedReport?.id === report.id;
                    return (
                        <div
                            key={report.id}
                            onClick={() => handleSelectReport(report)}
                            style={{
                                padding: "10px", borderRadius: "12px", cursor: "pointer",
                                border: isSelected ? `2px solid ${cfg.color}` : "1px solid #F3F4F6",
                                background: isSelected ? cfg.bg : "white",
                                transition: "all 0.15s ease",
                            }}
                        >
                            <div className="flex justify-between items-start gap-2">
                                {/* Left: icon + info */}
                                <div className="flex items-start gap-2">
                                    <span style={{ fontSize: "20px", flexShrink: 0 }}>{getWasteIcon(report.waste_type)}</span>
                                    <div>
                                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#111827" }}>
                                            Report #{report.id}
                                        </div>
                                        <div style={{ fontSize: "10px", color: "#6B7280", marginTop: "1px" }}>
                                            {report.waste_type?.toLowerCase()} · {report.category}
                                        </div>
                                        <div style={{ fontSize: "10px", color: "#9CA3AF", marginTop: "1px" }}>
                                            👤 {report.citizen_name}
                                        </div>
                                    </div>
                                </div>

                                {/* Right: status badge */}
                                <div style={{
                                    flexShrink: 0, background: cfg.bg,
                                    border: `1px solid ${cfg.color}30`,
                                    borderRadius: "20px", padding: "2px 7px",
                                    fontSize: "9px", fontWeight: 800,
                                    color: cfg.color, textTransform: "uppercase",
                                    letterSpacing: "0.4px", whiteSpace: "nowrap",
                                }}>
                                    {cfg.emoji} {cfg.label}
                                </div>
                            </div>

                            {/* Expanded actions when selected */}
                            {isSelected && (
                                <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid #F3F4F6", display: "flex", gap: "6px" }}>
                                    {report.status === "reported" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "acknowledged"); }}
                                            disabled={updating}
                                            className="flex-1 text-white font-bold text-[10px] py-1.5 rounded-lg transition-colors cursor-pointer"
                                            style={{ background: "#F59E0B", border: "none", opacity: updating ? 0.5 : 1 }}
                                        >
                                            🟡 Acknowledge
                                        </button>
                                    )}
                                    {report.status === "acknowledged" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "in_progress"); }}
                                            disabled={updating}
                                            className="flex-1 text-white font-bold text-[10px] py-1.5 rounded-lg transition-colors cursor-pointer"
                                            style={{ background: "#3B82F6", border: "none", opacity: updating ? 0.5 : 1 }}
                                        >
                                            🔵 In Progress
                                        </button>
                                    )}
                                    {report.status === "in_progress" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleStatusUpdate(report.id, "resolved"); }}
                                            disabled={updating}
                                            className="flex-1 text-white font-bold text-[10px] py-1.5 rounded-lg transition-colors cursor-pointer"
                                            style={{ background: "#10B981", border: "none", opacity: updating ? 0.5 : 1 }}
                                        >
                                            ✅ Mark Resolved
                                        </button>
                                    )}
                                    {report.status === "resolved" && (
                                        <div className="flex-1 text-center font-bold text-[10px] py-1.5 rounded-lg"
                                            style={{ background: "#D1FAE5", color: "#065F46" }}>
                                            ✅ Resolved
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}