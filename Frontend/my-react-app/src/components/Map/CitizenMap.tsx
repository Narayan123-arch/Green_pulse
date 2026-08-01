// src/components/Map/CitizenMap.tsx

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getMyReports } from "../../services/api";
import type { WasteReport } from "../../services/api";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix Leaflet marker icons for Vite asset bundling
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

// ── STATUS CONFIG ─────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string; emoji: string }> = {
    reported: { color: "#F43F5E", bg: "#FFE4E6", label: "Reported", emoji: "🔴" },
    acknowledged: { color: "#F59E0B", bg: "#FEF3C7", label: "Acknowledged", emoji: "🟡" },
    in_progress: { color: "#3B82F6", bg: "#DBEAFE", label: "In Progress", emoji: "🔵" },
    resolved: { color: "#10B981", bg: "#D1FAE5", label: "Resolved", emoji: "🟢" },
};

// ── RECENTER HELPER ────────────────────────────────────────────────────────────
function RecenterMap({ reports }: { reports: WasteReport[] }) {
    const map = useMap();

    useEffect(() => {
        const validReports = reports.filter(
            (r) => r.latitude && r.longitude && !isNaN(Number(r.latitude)) && !isNaN(Number(r.longitude))
        );

        if (validReports.length > 0) {
            const bounds = L.latLngBounds(
                validReports.map((r) => [Number(r.latitude), Number(r.longitude)])
            );
            map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
        }
    }, [reports, map]);

    return null;
}

// ── CUSTOM STATUS MARKER ────────────────────────────────────
const createCustomMarker = (status: string) => {
    const cfg = STATUS_CONFIG[status?.toLowerCase()] || STATUS_CONFIG.reported;

    return L.divIcon({
        className: "",
        html: `
            <div style="
                position: relative;
                width: 36px;
                height: 44px;
                filter: drop-shadow(0 3px 6px rgba(0,0,0,0.25));
            ">
                <!-- Pin body -->
                <div style="
                    width: 36px;
                    height: 36px;
                    background: ${cfg.color};
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    border: 3px solid white;
                    position: absolute;
                    top: 0; left: 0;
                "></div>
                <!-- Pin center dot -->
                <div style="
                    position: absolute;
                    top: 11px;
                    left: 11px;
                    width: 14px;
                    height: 14px;
                    background: white;
                    border-radius: 50%;
                    z-index: 1;
                "></div>
            </div>
        `,
        iconSize: [36, 44],
        iconAnchor: [18, 44],
        popupAnchor: [0, -45],
    });
};

interface CitizenMapProps {
    reports?: WasteReport[];
}

export default function CitizenMap({ reports: propReports }: CitizenMapProps) {
    const [internalReports, setInternalReports] = useState<WasteReport[]>([]);
    const [loading, setLoading] = useState(true);

    const reports = propReports !== undefined ? propReports : internalReports;

    // Default Kathmandu valley coordinates fallback
    const defaultCenter: [number, number] = [27.7172, 85.3240];

    useEffect(() => {
        if (propReports === undefined) {
            fetchMyReports();
        } else {
            setLoading(false);
        }
    }, [propReports]);

    const fetchMyReports = async () => {
        try {
            const response = await getMyReports();
            setInternalReports(response.reports || []);
        } catch (error) {
            console.error("Failed to fetch reports:", error);
        } finally {
            setLoading(false);
        }
    };

    // Filter out items without valid numeric lat/lng
    const validReports = reports.filter(
        (r) => r.latitude !== null && r.longitude !== null && !isNaN(Number(r.latitude)) && !isNaN(Number(r.longitude))
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64 bg-white border border-gray-100 rounded-xl">
                <p className="text-gray-500 text-sm font-medium animate-pulse">Loading map reports...</p>
            </div>
        );
    }

    return (
        <div className="w-full rounded-xl overflow-hidden border border-gray-100 shadow-sm">
            <div className="w-full h-96">
                <MapContainer
                    center={defaultCenter}
                    zoom={13}
                    style={{ height: "100%", width: "100%" }}
                >
                    {/* Base map tiles */}
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />

                    {/* Auto-adjust bounds when user adds or receives reports */}
                    <RecenterMap reports={validReports} />

                    {/* Report markers */}
                    {validReports.map((report) => {
                        const statusKey = report.status?.toLowerCase() || 'reported';
                        const cfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.reported;
                        return (
                            <Marker
                                key={report.id}
                                position={[Number(report.latitude), Number(report.longitude)]}
                                icon={createCustomMarker(report.status)}
                            >
                                <Popup minWidth={220}>
                                    <div style={{ fontFamily: "system-ui, sans-serif", padding: "2px" }}>

                                        {/* Header */}
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                                            <div>
                                                <div style={{ fontWeight: 700, fontSize: "13px", color: "#111827" }}>
                                                    Report #{report.id}
                                                </div>
                                                <div style={{ fontSize: "10px", color: "#6B7280", marginTop: "1px" }}>
                                                    {new Date(report.created_at).toLocaleDateString("en-US", {
                                                        month: "short", day: "numeric", year: "numeric"
                                                    })}
                                                </div>
                                            </div>
                                            {/* Status badge */}
                                            <div style={{
                                                marginLeft: "auto",
                                                background: cfg.bg,
                                                color: cfg.color,
                                                borderRadius: "20px",
                                                padding: "3px 10px",
                                                fontSize: "10px",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                letterSpacing: "0.5px",
                                                whiteSpace: "nowrap",
                                            }}>
                                                {cfg.emoji} {cfg.label}
                                            </div>
                                        </div>

                                        {/* Photo */}
                                        {report.photo_url && (
                                            <img
                                                src={report.photo_url}
                                                alt="Report"
                                                style={{
                                                    width: "100%",
                                                    height: "100px",
                                                    objectFit: "cover",
                                                    borderRadius: "8px",
                                                    marginBottom: "10px",
                                                    border: "1px solid #F3F4F6",
                                                }}
                                            />
                                        )}

                                        {/* Location */}
                                        <div style={{ fontSize: "10px", color: "#6B7280", textAlign: "center", fontWeight: 500 }}>
                                            📍 GPS: {Number(report.latitude).toFixed(5)}, {Number(report.longitude).toFixed(5)}
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>
            </div>

            {/* Legend */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "12px 16px", background: "#FAFAFA", borderTop: "1px solid #F3F4F6" }}>
                <span style={{ fontSize: "10px", fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.5px" }}>Status Progress</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                        <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <div style={{
                                width: "10px", height: "10px", borderRadius: "50%",
                                background: cfg.color, boxShadow: `0 0 0 2px ${cfg.bg}`
                            }} />
                            <span style={{ fontSize: "11px", fontWeight: 600, color: "#374151" }}>{cfg.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}