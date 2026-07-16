// src/components/Map/CitizenMap.tsx

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getMyReports } from "../../services/api";
import type { WasteReport } from "../../services/api";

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
    reported: { color: "#EF4444", bg: "#FEE2E2", label: "Reported", emoji: "🔴" },
    acknowledged: { color: "#F59E0B", bg: "#FEF3C7", label: "Acknowledged", emoji: "🟡" },
    in_progress: { color: "#3B82F6", bg: "#DBEAFE", label: "In Progress", emoji: "🔵" },
    resolved: { color: "#10B981", bg: "#D1FAE5", label: "Resolved", emoji: "🟢" },
};

// ── WASTE TYPE ICONS ──────────────────────────────────────────────────────────
const WASTE_ICONS: Record<string, string> = {
    plastic: "🧴",
    paper: "📄",
    cardboard: "📦",
    metal: "🔩",
    biodegradable: "🌿",
    glass: "🍶",
    default: "🗑️",
};

const getWasteIcon = (wasteType: string) =>
    WASTE_ICONS[wasteType?.toLowerCase()] || WASTE_ICONS.default;

// ── MOCK DATA (shown when no real reports are available) ──────────────────────
const MOCK_REPORTS: WasteReport[] = [
    {
        id: 1001, citizen_name: "You", citizen_email: "me@example.com",
        photo_url: "", latitude: 27.7172, longitude: 85.3240,
        waste_type: "PLASTIC", category: "recyclable", confidence: 88,
        needs_review: false, description: "Plastic bottles near park", status: "reported",
        confirmations: 2, created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date().toISOString(), resolved_at: null,
    },
    {
        id: 1002, citizen_name: "You", citizen_email: "me@example.com",
        photo_url: "", latitude: 27.7195, longitude: 85.3180,
        waste_type: "PAPER", category: "recyclable", confidence: 76,
        needs_review: false, description: "Newspapers dumped on roadside", status: "acknowledged",
        confirmations: 1, created_at: new Date(Date.now() - 172800000).toISOString(),
        updated_at: new Date().toISOString(), resolved_at: null,
    },
    {
        id: 1003, citizen_name: "You", citizen_email: "me@example.com",
        photo_url: "", latitude: 27.7145, longitude: 85.3310,
        waste_type: "BIODEGRADABLE", category: "disposable", confidence: 91,
        needs_review: false, description: "Food waste near market", status: "in_progress",
        confirmations: 4, created_at: new Date(Date.now() - 259200000).toISOString(),
        updated_at: new Date().toISOString(), resolved_at: null,
    },
    {
        id: 1004, citizen_name: "You", citizen_email: "me@example.com",
        photo_url: "", latitude: 27.7210, longitude: 85.3150,
        waste_type: "METAL", category: "recyclable", confidence: 82,
        needs_review: false, description: "Old metal cans near bus stop", status: "resolved",
        confirmations: 3, created_at: new Date(Date.now() - 432000000).toISOString(),
        updated_at: new Date().toISOString(), resolved_at: new Date().toISOString(),
    },
    {
        id: 1005, citizen_name: "You", citizen_email: "me@example.com",
        photo_url: "", latitude: 27.7130, longitude: 85.3270,
        waste_type: "CARDBOARD", category: "recyclable", confidence: 68,
        needs_review: true, description: "Cardboard boxes in alley", status: "reported",
        confirmations: 0, created_at: new Date(Date.now() - 3600000).toISOString(),
        updated_at: new Date().toISOString(), resolved_at: null,
    },
];

// ── CUSTOM MARKER WITH STATUS + WASTE TYPE ────────────────────────────────────
const createCustomMarker = (status: string, wasteType: string) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.reported;
    const icon = getWasteIcon(wasteType);

    return L.divIcon({
        className: "",
        html: `
            <div style="
                position: relative;
                width: 40px;
                height: 48px;
                filter: drop-shadow(0 3px 6px rgba(0,0,0,0.25));
            ">
                <!-- Pin body -->
                <div style="
                    width: 40px;
                    height: 40px;
                    background: ${cfg.color};
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    border: 3px solid white;
                    position: absolute;
                    top: 0; left: 0;
                "></div>
                <!-- Waste type emoji inside pin -->
                <div style="
                    position: absolute;
                    top: 5px;
                    left: 5px;
                    width: 30px;
                    height: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    line-height: 1;
                    z-index: 1;
                ">${icon}</div>
            </div>
        `,
        iconSize: [40, 48],
        iconAnchor: [20, 48],
        popupAnchor: [0, -50],
    });
};

interface CitizenMapProps {
    reports?: WasteReport[];
}

export default function CitizenMap({ reports: propReports }: CitizenMapProps) {
    const [internalReports, setInternalReports] = useState<WasteReport[]>([]);
    const [loading, setLoading] = useState(true);

    const reports = propReports !== undefined ? propReports : internalReports;

    // Kathmandu center
    const center: [number, number] = [27.7172, 85.3240];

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
            setInternalReports(response.reports);
        } catch (error) {
            console.error("Failed to fetch reports:", error);
        } finally {
            setLoading(false);
        }
    };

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
                    center={center}
                    zoom={13}
                    style={{ height: "100%", width: "100%" }}
                >
                    {/* Base map tiles */}
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />

                    {/* Report markers */}
                    {reports.map((report) => {
                        const cfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.reported;
                        return (
                            <Marker
                                key={report.id}
                                position={[Number(report.latitude), Number(report.longitude)]}
                                icon={createCustomMarker(report.status, report.waste_type)}
                            >
                                <Popup minWidth={220}>
                                    <div style={{ fontFamily: "system-ui, sans-serif", padding: "2px" }}>

                                        {/* Header */}
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                                            <span style={{ fontSize: "20px" }}>{getWasteIcon(report.waste_type)}</span>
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
                                                padding: "2px 8px",
                                                fontSize: "9px",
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
                                                alt="Waste"
                                                style={{
                                                    width: "100%",
                                                    height: "80px",
                                                    objectFit: "cover",
                                                    borderRadius: "8px",
                                                    marginBottom: "10px",
                                                    border: "1px solid #F3F4F6",
                                                }}
                                            />
                                        )}

                                        {/* Info grid */}
                                        <div style={{
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr",
                                            gap: "6px",
                                            background: "#F9FAFB",
                                            borderRadius: "8px",
                                            padding: "8px",
                                            marginBottom: "8px",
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
                                                            }}></div>
                                                        </div>
                                                        <span style={{ fontSize: "10px", fontWeight: 700, color: "#374151" }}>
                                                            {Math.round(report.confidence)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Location */}
                                        <div style={{ fontSize: "10px", color: "#9CA3AF", textAlign: "center" }}>
                                            📍 {Number(report.latitude).toFixed(5)}, {Number(report.longitude).toFixed(5)}
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>
            </div>

            {/* Legend */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", padding: "10px 16px", background: "#FAFAFA", borderTop: "1px solid #F3F4F6" }}>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                    <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <div style={{
                            width: "10px", height: "10px", borderRadius: "50%",
                            background: cfg.color, boxShadow: `0 0 0 2px ${cfg.bg}`
                        }} />
                        <span style={{ fontSize: "11px", fontWeight: 600, color: "#4B5563" }}>{cfg.label}</span>
                    </div>
                ))}
                <div style={{ marginLeft: "auto", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {Object.entries(WASTE_ICONS).filter(([k]) => k !== "default").map(([type, emoji]) => (
                        <span key={type} style={{ fontSize: "11px", color: "#6B7280" }} title={type}>
                            {emoji} <span style={{ textTransform: "capitalize", fontWeight: 600 }}>{type}</span>
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}