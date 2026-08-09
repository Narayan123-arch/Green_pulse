import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Image,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    StatusBar,
    Alert,
    ActivityIndicator,
    Modal,
    RefreshControl,
    Platform,
    Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
    MapPin,
    Camera,
    Image as ImageIcon,
    BarChart2,
    Bell,
    Globe,
    Lock,
    Phone,
    LogOut,
    Home as HomeIcon,
    Map as MapIcon,
    User as UserIcon,
    ChevronRight,
    RefreshCw,
    X,
    LucideIcon,
    AlertCircle,
    CheckCircle2,
    Moon,
    Sun,
    Check,
    Calendar,
    FileText,
} from 'lucide-react-native';
import {
    getMyReports,
    submitReport,
    getHeatmap,
    getProfile,
    logoutUser,
    getStoredUser,
    WasteReport,
    HeatmapPoint,
    UserProfile,
} from '../services/api';
import { getApiBaseUrl, setCustomApiBaseUrl, resetCustomApiBaseUrl, DEFAULT_API_BASE_URL } from '../services/config';



export type TabType = 'home' | 'map' | 'profile';

export interface LocationData {
    address: string;
    coordsText: string;
    latitude: number | null;
    longitude: number | null;
}

export interface MenuItem {
    icon: LucideIcon;
    title: string;
    sub: string | null;
    action?: string;
}

export const LIGHT_COLORS = {
    bg: '#F0FDF8',             // Whitish Green shaded background (matching web app)
    cardBg: '#FFFFFF',         // Crisp White Cards
    accentGreen: '#10B981',    // Emerald 500
    textMain: '#0F172A',       // Dark Slate Text
    textSub: '#475569',        // Slate Subtext
    border: '#E2E8F0',         // Soft Gray Border
    badgeVerifiedBg: 'rgba(16, 185, 129, 0.15)',
    badgeVerifiedText: '#10B981',
    badgePendingBg: 'rgba(245, 158, 11, 0.15)',
    badgePendingText: '#D97706',
    badgeResolvedBg: 'rgba(107, 114, 128, 0.15)',
    badgeResolvedText: '#4B5563',
    navBg: '#FFFFFF',
    navBorder: '#E2E8F0',
    mapBg: '#F0FDF8',
};

export const DARK_COLORS = {
    bg: '#04080F',             // Dark Emerald Aesthetic
    cardBg: '#0D171E',         // Dark Card Background
    accentGreen: '#10B981',    // Emerald 500
    textMain: '#FFFFFF',       // Bright White Text
    textSub: '#8EA399',        // Mint Gray Subtext
    border: '#1E2C35',         // Dark Border
    badgeVerifiedBg: 'rgba(16, 185, 129, 0.15)',
    badgeVerifiedText: '#10B981',
    badgePendingBg: 'rgba(245, 158, 11, 0.15)',
    badgePendingText: '#F59E0B',
    badgeResolvedBg: 'rgba(107, 114, 128, 0.15)',
    badgeResolvedText: '#9CA3AF',
    navBg: '#02050A',
    navBorder: '#1E2C35',
    mapBg: '#04080F',
};

const getMenuItems = (isDarkMode: boolean, currentApiUrl: string): MenuItem[] => [
    {
        icon: isDarkMode ? Sun : Moon,
        title: 'App Theme',
        sub: isDarkMode ? 'Dark Emerald Mode' : 'Whitish Green Mode (Default)',
        action: 'theme',
    },
    {
        icon: Globe,
        title: 'Server Endpoint IP',
        sub: currentApiUrl || DEFAULT_API_BASE_URL,
        action: 'server_url',
    },
    {
        icon: Phone,
        title: 'Municipality Helpline',
        sub: 'Kathmandu Waste Management Cell (+977-1-4280000)',
        action: 'helpline',
    },
    {
        icon: Lock,
        title: 'Privacy & Security',
        sub: 'Account encryption & location permissions',
        action: 'privacy',
    },
    {
        icon: LogOut,
        title: 'Sign Out',
        sub: 'End active citizen session',
        action: 'logout',
    },
];

const StatusBadge: React.FC<{ status: string; colors: typeof LIGHT_COLORS; styles: any }> = ({ status, colors, styles }) => {
    let bgColor = colors.badgePendingBg;
    let textColor = colors.badgePendingText;
    let label = 'Reported';

    const normalizedStatus = (status || '').toLowerCase();

    if (normalizedStatus === 'resolved') {
        bgColor = colors.badgeResolvedBg;
        textColor = colors.badgeResolvedText;
        label = 'Resolved';
    } else if (normalizedStatus === 'in_progress' || normalizedStatus === 'acknowledged') {
        bgColor = colors.badgeVerifiedBg;
        textColor = colors.badgeVerifiedText;
        label = normalizedStatus === 'in_progress' ? 'In Progress' : 'Acknowledged';
    }

    return (
        <View style={[styles.badge, { backgroundColor: bgColor }]}>
            <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
        </View>
    );
};

export default function CitizenDash() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<TabType>('home');
    const [reports, setReports] = useState<WasteReport[]>([]);
    const [heatmapPoints, setHeatmapPoints] = useState<HeatmapPoint[]>([]);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [selectedReport, setSelectedReport] = useState<WasteReport | null>(null);

    const [loadingReports, setLoadingReports] = useState<boolean>(false);
    const [loadingLocation, setLoadingLocation] = useState<boolean>(false);
    const [submittingReport, setSubmittingReport] = useState<boolean>(false);
    const [uploadModalVisible, setUploadModalVisible] = useState<boolean>(false);

    // Dynamic Theme State (Default false: Light Whitish-Green #F0FDF8 matching Web App)
    const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

    useEffect(() => {
        AsyncStorage.getItem('@app_theme').then((savedTheme) => {
            if (savedTheme === 'dark') setIsDarkMode(true);
            else if (savedTheme === 'light') setIsDarkMode(false);
        });
    }, []);

    const toggleTheme = async () => {
        const nextMode = !isDarkMode;
        setIsDarkMode(nextMode);
        await AsyncStorage.setItem('@app_theme', nextMode ? 'dark' : 'light');
    };

    const COLORS = isDarkMode ? DARK_COLORS : LIGHT_COLORS;
    const styles = getStyles(COLORS);

    const [currentLocation, setCurrentLocation] = useState<LocationData>({
        address: 'Detecting live location...',
        coordsText: 'GPS Syncing...',
        latitude: null,
        longitude: null,
    });



    const fetchCurrentLocation = async (): Promise<LocationData | null> => {
        setLoadingLocation(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Location access is required for geotagging reports.');
                setLoadingLocation(false);
                return null;
            }

            const location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const lat = location.coords.latitude;
            const lng = location.coords.longitude;
            const coordsString = `${lat.toFixed(4)}°, ${lng.toFixed(4)}° · GPS Active`;

            let addressString = 'Current Location';
            const geocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });

            if (geocode && geocode.length > 0) {
                const place = geocode[0];
                const parts = [
                    place.name,
                    place.street,
                    place.district || place.city || place.subregion,
                ].filter(Boolean);
                addressString = parts.length > 0 ? parts.join(', ') : 'Current Location';
            }

            const updatedLocation: LocationData = {
                address: addressString,
                coordsText: coordsString,
                latitude: lat,
                longitude: lng,
            };

            setCurrentLocation(updatedLocation);
            setLoadingLocation(false);
            return updatedLocation;
        } catch (error) {
            setLoadingLocation(false);
            return null;
        }
    };

    const loadBackendData = async () => {
        setLoadingReports(true);
        try {
            const [reportRes, heatmapRes, profileRes] = await Promise.allSettled([
                getMyReports(),
                getHeatmap(),
                getProfile().catch(() => getStoredUser()),
            ]);

            if (reportRes.status === 'fulfilled' && reportRes.value.reports) {
                const fetchedReports = reportRes.value.reports;
                setReports(fetchedReports);
            }
            if (heatmapRes.status === 'fulfilled' && heatmapRes.value.data) {
                setHeatmapPoints(heatmapRes.value.data);
            }
            if (profileRes.status === 'fulfilled' && profileRes.value) {
                setUserProfile(profileRes.value as UserProfile);
            }
        } catch (err: any) {
            console.error('Error fetching backend data:', err);
        } finally {
            setLoadingReports(false);
        }
    };

    useEffect(() => {
        fetchCurrentLocation();
        loadBackendData();
    }, []);

    const handleReportUpload = async (photoUri: string) => {
        setUploadModalVisible(false);
        setSubmittingReport(true);

        try {
            let loc = currentLocation;
            if (!loc.latitude || !loc.longitude) {
                const freshLoc = await fetchCurrentLocation();
                if (freshLoc) loc = freshLoc;
            }

            const lat = loc.latitude || 27.7172;
            const lng = loc.longitude || 85.3240;

            const result = await submitReport(photoUri, lat, lng, `Reported via SafaCity Mobile at ${loc.address}`);

            setSubmittingReport(false);

            if (result.is_duplicate) {
                Alert.alert(
                    'Duplicate Report Merged',
                    result.message || 'An identical or nearby report has already been logged. Confirmation added!'
                );
            } else {
                Alert.alert(
                    'Report Submitted',
                    'Your waste report was uploaded successfully!'
                );
            }

            loadBackendData();
        } catch (error: any) {
            setSubmittingReport(false);
            Alert.alert('Upload Failed', error?.message || 'Could not submit report to server.');
        }
    };

    const handleLaunchCamera = async () => {
        const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
        if (!cameraPerm.granted) {
            Alert.alert('Permission Required', 'Camera access is required.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            handleReportUpload(result.assets[0].uri);
        }
    };

    const handlePickImage = async () => {
        const libraryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!libraryPerm.granted) {
            Alert.alert('Permission Required', 'Gallery access is required.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            handleReportUpload(result.assets[0].uri);
        }
    };

    const handleSignOut = () => {
        Alert.alert('Sign Out', 'Are you sure you want to end your session?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out',
                style: 'destructive',
                onPress: async () => {
                    await logoutUser();
                    router.replace('/auth');
                },
            },
        ]);
    };

    const resolvedCount = reports.filter((r) => r.status && r.status.toLowerCase() === 'resolved').length;

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={COLORS.bg} />

            {/* FULL SCREEN SUBMISSION SPINNER */}
            {submittingReport && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={COLORS.accentGreen} />
                    <Text style={styles.loadingOverlayText}>Uploading Photo & Submitting Report...</Text>
                </View>
            )}

            <View style={{ flex: 1 }}>
                {activeTab === 'home' && (
                    <HomeView
                        reports={reports}
                        currentLocation={currentLocation}
                        loadingLocation={loadingLocation}
                        loadingReports={loadingReports}
                        userProfile={userProfile}
                        onRefreshData={loadBackendData}
                        onRefreshLocation={fetchCurrentLocation}
                        onOpenUploadModal={() => setUploadModalVisible(true)}
                        onNavigateMap={() => setActiveTab('map')}
                        onSelectReport={(report) => setSelectedReport(report)}
                        colors={COLORS}
                        styles={styles}
                    />
                )}
                {activeTab === 'map' && (
                    <MapView
                        currentLocation={currentLocation}
                        heatmapPoints={heatmapPoints}
                        reports={reports}
                        isDarkMode={isDarkMode}
                        colors={COLORS}
                        styles={styles}
                    />
                )}
                {activeTab === 'profile' && (
                    <ProfileView
                        userProfile={userProfile}
                        reportCount={reports.length}
                        resolvedCount={resolvedCount}
                        onSignOut={handleSignOut}
                        isDarkMode={isDarkMode}
                        onToggleTheme={toggleTheme}
                        colors={COLORS}
                        styles={styles}
                    />
                )}
            </View>

            {/* FLOATING CAMERA BUTTON */}
            <TouchableOpacity
                style={styles.fabCameraRight}
                activeOpacity={0.8}
                onPress={() => setUploadModalVisible(true)}
            >
                <Camera size={24} color="#FFFFFF" />
            </TouchableOpacity>

            {/* BOTTOM NAV */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('home')}>
                    <HomeIcon size={22} color={activeTab === 'home' ? COLORS.accentGreen : COLORS.textSub} />
                    <Text style={[styles.navText, activeTab === 'home' && styles.navTextActive]}>Home</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('map')}>
                    <MapIcon size={22} color={activeTab === 'map' ? COLORS.accentGreen : COLORS.textSub} />
                    <Text style={[styles.navText, activeTab === 'map' && styles.navTextActive]}>Map</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('profile')}>
                    <UserIcon size={22} color={activeTab === 'profile' ? COLORS.accentGreen : COLORS.textSub} />
                    <Text style={[styles.navText, activeTab === 'profile' && styles.navTextActive]}>Profile</Text>
                </TouchableOpacity>
            </View>

            {/* UPLOAD MODAL */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={uploadModalVisible}
                onRequestClose={() => setUploadModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setUploadModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Create Waste Report</Text>
                            <TouchableOpacity onPress={() => setUploadModalVisible(false)}>
                                <X size={20} color={COLORS.textSub} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.modalSub}>Select photo source to tag live GPS location</Text>

                        <View style={styles.modalOptions}>
                            <TouchableOpacity style={styles.modalOptionBtn} onPress={handleLaunchCamera}>
                                <View style={styles.modalOptionIcon}>
                                    <Camera size={24} color={COLORS.accentGreen} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalOptionTitle}>Take Photo</Text>
                                    <Text style={styles.modalOptionSub}>Use camera with auto GPS geotagging</Text>
                                </View>
                                <ChevronRight size={18} color={COLORS.textSub} />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.modalOptionBtn} onPress={handlePickImage}>
                                <View style={styles.modalOptionIcon}>
                                    <ImageIcon size={24} color={COLORS.accentGreen} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalOptionTitle}>Choose from Gallery</Text>
                                    <Text style={styles.modalOptionSub}>Select existing image from phone</Text>
                                </View>
                                <ChevronRight size={18} color={COLORS.textSub} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* RICH REPORT DETAILS MODAL */}
            <ReportDetailsModal
                report={selectedReport}
                onClose={() => setSelectedReport(null)}
                onViewOnMap={(report) => {
                    setSelectedReport(null);
                    setActiveTab('map');
                }}
                colors={COLORS}
                styles={styles}
            />
        </SafeAreaView>
    );
}

const ReportDetailsModal: React.FC<{
    report: WasteReport | null;
    onClose: () => void;
    onViewOnMap: (report: WasteReport) => void;
    colors: typeof LIGHT_COLORS;
    styles: any;
}> = ({ report, onClose, onViewOnMap, colors, styles }) => {
    if (!report) return null;

    const normalizedStatus = (report.status || 'reported').toLowerCase();

    const isAck = ['acknowledged', 'in_progress', 'resolved'].includes(normalizedStatus);
    const isInProg = ['in_progress', 'resolved'].includes(normalizedStatus);
    const isResolved = normalizedStatus === 'resolved';

    const steps = [
        { label: 'Reported', desc: 'Submitted by citizen', active: true },
        { label: 'Acknowledged', desc: 'Reviewed by municipal cell', active: isAck },
        { label: 'In Progress', desc: 'Cleanup crew deployed', active: isInProg },
        { label: 'Resolved', desc: 'Waste cleared & verified', active: isResolved },
    ];

    const formattedDate = new Date(report.created_at).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={!!report}
            onRequestClose={onClose}
        >
            <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
                <TouchableOpacity activeOpacity={1} style={styles.detailModalContent}>
                    {/* Header Image */}
                    <View style={styles.detailImageContainer}>
                        <Image
                            source={{ uri: report.bounded_photo_url || report.photo_url }}
                            style={styles.detailPhoto}
                            resizeMode="cover"
                        />
                        <TouchableOpacity style={styles.detailCloseBtn} onPress={onClose}>
                            <X size={18} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={{ padding: 20, maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                        {/* Title & Badge */}
                        <View style={styles.detailTitleRow}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                                <Text style={styles.detailTitle}>Waste Report #{report.id}</Text>
                                <Text style={styles.detailDateText}>Logged {formattedDate}</Text>
                            </View>
                            <StatusBadge status={report.status} colors={colors} styles={styles} />
                        </View>

                        {/* Status Stepper Timeline */}
                        <Text style={styles.detailSectionHeader}>CLEANUP TIMELINE</Text>
                        <View style={styles.timelineContainer}>
                            {steps.map((step, idx) => (
                                <View key={idx} style={styles.timelineItem}>
                                    <View style={styles.timelineLeftColumn}>
                                        <View style={[
                                            styles.timelineDot,
                                            step.active && styles.timelineDotActive
                                        ]}>
                                            {step.active ? (
                                                <Check size={11} color="#FFFFFF" />
                                            ) : (
                                                <View style={styles.timelineDotInner} />
                                            )}
                                        </View>
                                        {idx < steps.length - 1 && (
                                            <View style={[
                                                styles.timelineLine,
                                                steps[idx + 1].active && styles.timelineLineActive
                                            ]} />
                                        )}
                                    </View>
                                    <View style={styles.timelineContent}>
                                        <Text style={[
                                            styles.timelineLabel,
                                            step.active && styles.timelineLabelActive
                                        ]}>
                                            {step.label}
                                        </Text>
                                        <Text style={styles.timelineDesc}>{step.desc}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>

                        {/* Location & Details Info */}
                        <Text style={styles.detailSectionHeader}>GEOTAG & LOCATION</Text>
                        <View style={styles.detailInfoBox}>
                            <View style={styles.detailInfoRow}>
                                <MapPin size={18} color={colors.accentGreen} style={{ marginRight: 10 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.detailInfoTitle}>GPS Coordinates</Text>
                                    <Text style={styles.detailInfoSub}>
                                        {report.latitude.toFixed(5)}°, {report.longitude.toFixed(5)}°
                                    </Text>
                                </View>
                            </View>

                            <View style={[styles.detailInfoRow, { marginTop: 12 }]}>
                                <FileText size={18} color={colors.accentGreen} style={{ marginRight: 10 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.detailInfoTitle}>Description / Note</Text>
                                    <Text style={styles.detailInfoSub}>
                                        {report.description || 'Reported via SafaCity Mobile'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Action Buttons */}
                        <View style={styles.detailActionRow}>
                            <TouchableOpacity
                                style={styles.detailMapBtn}
                                activeOpacity={0.8}
                                onPress={() => onViewOnMap(report)}
                            >
                                <MapIcon size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                                <Text style={styles.detailMapBtnText}>View Location on Map</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const HomeView: React.FC<{
    reports: WasteReport[];
    currentLocation: LocationData;
    loadingLocation: boolean;
    loadingReports: boolean;
    userProfile: UserProfile | null;
    onRefreshData: () => void;
    onRefreshLocation: () => void;
    onOpenUploadModal: () => void;
    onNavigateMap: () => void;
    onSelectReport: (report: WasteReport) => void;
    colors: typeof LIGHT_COLORS;
    styles: any;
}> = ({
    reports,
    currentLocation,
    loadingLocation,
    loadingReports,
    userProfile,
    onRefreshData,
    onRefreshLocation,
    onOpenUploadModal,
    onNavigateMap,
    onSelectReport,
    colors,
    styles,
}) => {
    const [statusFilter, setStatusFilter] = useState<'all' | 'reported' | 'in_progress' | 'resolved'>('all');

    const filteredReports = reports.filter((r) => {
        const s = (r.status || 'reported').toLowerCase();
        if (statusFilter === 'all') return true;
        if (statusFilter === 'reported') return s === 'reported';
        if (statusFilter === 'in_progress') return s === 'in_progress' || s === 'acknowledged';
        if (statusFilter === 'resolved') return s === 'resolved';
        return true;
    });

    return (
        <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl refreshing={loadingReports} onRefresh={onRefreshData} tintColor={colors.accentGreen} />
            }
        >
            <View style={{ marginTop: 16 }}>
                <Text style={styles.greeting}>Welcome back,</Text>
                <View style={styles.userHeader}>
                    <Text style={styles.userName}>{userProfile?.username || 'SafaCity Citizen'} 👋</Text>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {(userProfile?.username || 'CU').substring(0, 2).toUpperCase()}
                        </Text>
                    </View>
                </View>
            </View>

            <TouchableOpacity style={styles.locationCard} activeOpacity={0.8} onPress={onNavigateMap}>
                <View style={styles.locationIconBg}>
                    <MapPin size={20} color={colors.accentGreen} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.locationTitle} numberOfLines={1}>
                        {currentLocation.address}
                    </Text>
                    <Text style={styles.locationSub}>{currentLocation.coordsText}</Text>
                </View>

                <TouchableOpacity
                    style={{ padding: 6 }}
                    onPress={(e) => {
                        e.stopPropagation();
                        onRefreshLocation();
                    }}
                >
                    {loadingLocation ? (
                        <ActivityIndicator size="small" color={colors.accentGreen} />
                    ) : (
                        <RefreshCw size={16} color={colors.textSub} />
                    )}
                </TouchableOpacity>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
            <View style={styles.quickActionsGrid}>
                <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={onOpenUploadModal}>
                    <Camera size={24} color={colors.accentGreen} style={styles.actionIcon} />
                    <Text style={styles.actionTitle}>Report Waste</Text>
                    <Text style={styles.actionSub}>Camera or Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionCard}
                    activeOpacity={0.7}
                    onPress={() => Alert.alert('Impact Summary', `Total reports submitted: ${reports.length}`)}
                >
                    <BarChart2 size={24} color={colors.accentGreen} style={styles.actionIcon} />
                    <Text style={styles.actionTitle}>My Impact</Text>
                    <Text style={styles.actionSub}>{reports.length} logged</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>MY RECENT REPORTS ({filteredReports.length})</Text>
                <TouchableOpacity onPress={onRefreshData}>
                    <Text style={styles.seeAllText}>Refresh</Text>
                </TouchableOpacity>
            </View>

            {/* Status Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                <View style={styles.filterRow}>
                    {(['all', 'reported', 'in_progress', 'resolved'] as const).map((filterKey) => {
                        const active = statusFilter === filterKey;
                        const labelMap = {
                            all: 'All',
                            reported: 'Reported',
                            in_progress: 'In Progress',
                            resolved: 'Resolved',
                        };
                        return (
                            <TouchableOpacity
                                key={filterKey}
                                style={[styles.filterChip, active && styles.filterChipActive]}
                                onPress={() => setStatusFilter(filterKey)}
                            >
                                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                                    {labelMap[filterKey]}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>

            <View style={styles.reportList}>
                {filteredReports.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <AlertCircle size={32} color={colors.textSub} style={{ marginBottom: 8 }} />
                        <Text style={styles.emptyTitle}>No reports match filter</Text>
                        <Text style={styles.emptySub}>Tap the camera button to submit your first waste report!</Text>
                    </View>
                ) : (
                    filteredReports.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.reportCard}
                            activeOpacity={0.8}
                            onPress={() => onSelectReport(item)}
                        >
                            <Image
                                source={{ uri: item.bounded_photo_url || item.photo_url }}
                                style={styles.reportThumb}
                            />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.reportTitle}>Waste Report #{item.id}</Text>
                                <Text style={styles.reportSub} numberOfLines={1}>
                                    {item.latitude.toFixed(4)}°, {item.longitude.toFixed(4)}°
                                </Text>
                                <View style={styles.badgeRow}>
                                    <StatusBadge status={item.status} colors={colors} styles={styles} />
                                    <Text style={styles.reportTime}>
                                        {new Date(item.created_at).toLocaleDateString()}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </View>
        </ScrollView>
    );
};

const MapView: React.FC<{
    currentLocation: LocationData;
    heatmapPoints: HeatmapPoint[];
    reports?: WasteReport[];
    isDarkMode?: boolean;
    colors: typeof LIGHT_COLORS;
    styles: any;
}> = ({ currentLocation, heatmapPoints, reports = [], isDarkMode = false, colors, styles }) => {
    const validReports = reports
        .filter((r) => r.latitude !== null && r.longitude !== null && !isNaN(Number(r.latitude)) && !isNaN(Number(r.longitude)))
        .map((r) => ({
            id: r.id,
            lat: Number(r.latitude),
            lng: Number(r.longitude),
            status: r.status ? r.status.toLowerCase() : 'reported',
            photo: r.bounded_photo_url || r.photo_url || '',
            date: new Date(r.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            }),
        }));

    const defaultLat = currentLocation.latitude || 27.7172;
    const defaultLng = currentLocation.longitude || 85.3240;

    const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background: ${isDarkMode ? '#04080F' : '#F0FDF8'};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .leaflet-popup-content-wrapper {
      background: ${isDarkMode ? '#0F172A' : '#FFFFFF'} !important;
      color: ${isDarkMode ? '#F8FAFC' : '#0F172A'} !important;
      border-radius: 14px !important;
      border: 1px solid ${isDarkMode ? '#1E293B' : '#E2E8F0'} !important;
      padding: 2px !important;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2) !important;
    }
    .leaflet-popup-tip {
      background: ${isDarkMode ? '#0F172A' : '#FFFFFF'} !important;
    }
    .popup-container {
      padding: 6px;
      min-width: 170px;
    }
    .popup-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .popup-id {
      font-weight: 700;
      font-size: 13px;
      color: ${isDarkMode ? '#FFFFFF' : '#0F172A'};
    }
    .popup-date {
      font-size: 10px;
      color: ${isDarkMode ? '#94A3B8' : '#64748B'};
    }
    .popup-badge {
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .popup-img {
      width: 100%;
      height: 100px;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 8px;
      border: 1px solid ${isDarkMode ? '#334155' : '#E2E8F0'};
    }
    .popup-gps {
      font-size: 10px;
      color: ${isDarkMode ? '#94A3B8' : '#64748B'};
      text-align: center;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const STATUS_CONFIG = {
      reported: { color: "#F43F5E", bg: "rgba(244, 63, 94, 0.25)", label: "Reported", emoji: "🔴" },
      acknowledged: { color: "#F59E0B", bg: "rgba(245, 158, 11, 0.25)", label: "Acknowledged", emoji: "🟡" },
      in_progress: { color: "#3B82F6", bg: "rgba(59, 130, 246, 0.25)", label: "In Progress", emoji: "🔵" },
      resolved: { color: "#10B981", bg: "rgba(16, 185, 129, 0.25)", label: "Resolved", emoji: "🟢" }
    };

    const map = L.map('map', { zoomControl: true }).setView([${defaultLat}, ${defaultLng}], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const reportsData = ${JSON.stringify(validReports)};
    const bounds = [];

    reportsData.forEach(r => {
      if (r.lat && r.lng) {
        bounds.push([r.lat, r.lng]);
        const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.reported;
        
        const customIcon = L.divIcon({
          className: '',
          html: \`<div style="
            position: relative; width: 32px; height: 38px;
            filter: drop-shadow(0 3px 6px rgba(0,0,0,0.3));
          ">
            <div style="
              width: 32px; height: 32px;
              background: \${cfg.color};
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              border: 2px solid white;
              position: absolute; top: 0; left: 0;
            "></div>
            <div style="
              position: absolute; top: 10px; left: 10px;
              width: 12px; height: 12px;
              background: white; border-radius: 50%;
              z-index: 1;
            "></div>
          </div>\`,
          iconSize: [32, 38],
          iconAnchor: [16, 38],
          popupAnchor: [0, -38]
        });

        const imgHtml = r.photo ? \`<img src="\${r.photo}" class="popup-img" />\` : '';
        const popupContent = \`
          <div class="popup-container">
            <div class="popup-header">
              <div>
                <div class="popup-id">Report #\${r.id}</div>
                <div class="popup-date">\${r.date}</div>
              </div>
              <div class="popup-badge" style="background: \${cfg.bg}; color: \${cfg.color};">
                \${cfg.emoji} \${cfg.label}
              </div>
            </div>
            \${imgHtml}
            <div class="popup-gps">📍 GPS: \${r.lat.toFixed(4)}, \${r.lng.toFixed(4)}</div>
          </div>
        \`;

        L.marker([r.lat, r.lng], { icon: customIcon })
          .addTo(map)
          .bindPopup(popupContent);
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
    }
  </script>
</body>
</html>
`;

    return (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={{ marginTop: 16, marginBottom: 16 }}>
                <Text style={styles.userName}>Live Incidents Map</Text>
                <Text style={styles.greeting}>
                    {validReports.length > 0
                        ? `${validReports.length} reports plotted on OpenStreetMap`
                        : 'OpenStreetMap view synced with backend'}
                </Text>
            </View>

            {/* MAP CONTAINER */}
            <View style={styles.mapContainerWeb}>
                {Platform.OS === 'web' ? (
                    <iframe
                        srcDoc={leafletHtml}
                        style={{ width: '100%', height: '100%', border: 'none', borderRadius: 16 }}
                        title="OpenStreetMap"
                    />
                ) : (
                    <WebView
                        originWhitelist={['*']}
                        source={{ html: leafletHtml }}
                        style={{ flex: 1, borderRadius: 16, backgroundColor: colors.bg }}
                        javaScriptEnabled
                        domStorageEnabled
                        nestedScrollEnabled
                    />
                )}
            </View>

            {/* STATUS LEGEND BAR */}
            <View style={styles.legendContainer}>
                <Text style={styles.legendTitle}>STATUS PROGRESS</Text>
                <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#F43F5E' }]} />
                        <Text style={styles.legendText}>Reported</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                        <Text style={styles.legendText}>Acknowledged</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
                        <Text style={styles.legendText}>In Progress</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                        <Text style={styles.legendText}>Resolved</Text>
                    </View>
                </View>
            </View>
        </ScrollView>
    );
};

const ProfileView: React.FC<{
    userProfile: UserProfile | null;
    reportCount: number;
    resolvedCount: number;
    onSignOut: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    colors: typeof LIGHT_COLORS;
    styles: any;
}> = ({ userProfile, reportCount, resolvedCount, onSignOut, isDarkMode, onToggleTheme, colors, styles }) => {
    const [currentApiUrl, setCurrentApiUrl] = useState<string>(DEFAULT_API_BASE_URL);

    useEffect(() => {
        getApiBaseUrl().then((url) => setCurrentApiUrl(url));
    }, []);

    const handleServerUrlChange = () => {
        Alert.alert(
            'Server Endpoint IP',
            `Connected Server:\n${currentApiUrl}\n\nDefault Server:\n${DEFAULT_API_BASE_URL}`,
            [
                {
                    text: 'Reset to Default',
                    onPress: async () => {
                        await resetCustomApiBaseUrl();
                        const updated = await getApiBaseUrl();
                        setCurrentApiUrl(updated);
                        Alert.alert('Server Reset', `Server IP reset to: ${updated}`);
                    },
                },
                { text: 'OK', style: 'cancel' },
            ]
        );
    };

    const menuItems = getMenuItems(isDarkMode, currentApiUrl);

    return (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.profileHeader}>
                <View style={[styles.avatar, styles.largeAvatar]}>
                    <Text style={styles.largeAvatarText}>
                        {(userProfile?.username || 'CU').substring(0, 2).toUpperCase()}
                    </Text>
                </View>
                <Text style={styles.userName}>{userProfile?.username || 'Citizen User'}</Text>
                <Text style={styles.greeting}>{userProfile?.email || 'citizen@greenpulse.org'}</Text>
            </View>

            <View style={styles.statsRow}>
                <View style={styles.statCard}>
                    <Text style={styles.statValue}>{reportCount}</Text>
                    <Text style={styles.statLabel}>Total Reports</Text>
                </View>
                <View style={styles.statCard}>
                    <Text style={styles.statValue}>{resolvedCount}</Text>
                    <Text style={styles.statLabel}>Resolved</Text>
                </View>
            </View>

            <View style={styles.menuList}>
                {menuItems.map((item, index) => {
                    const Icon = item.icon;
                    const isLogout = item.action === 'logout';
                    const isTheme = item.action === 'theme';
                    const isServer = item.action === 'server_url';
                    return (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.menuItem,
                                isTheme && { borderColor: colors.accentGreen, borderWidth: 1.5 }
                            ]}
                            activeOpacity={0.7}
                            onPress={() => {
                                if (isLogout) {
                                    onSignOut();
                                } else if (isTheme) {
                                    onToggleTheme();
                                } else if (isServer) {
                                    handleServerUrlChange();
                                } else {
                                    Alert.alert(item.title, item.sub || 'Option selected');
                                }
                            }}
                        >
                            <Icon
                                size={20}
                                color={isLogout ? '#EF4444' : colors.accentGreen}
                                style={{ marginRight: 12 }}
                            />
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.menuTitle, isLogout && { color: '#EF4444' }]}>{item.title}</Text>
                                {item.sub && <Text style={styles.menuSub}>{item.sub}</Text>}
                            </View>
                            {isTheme ? (
                                <View style={[
                                    styles.themeBadge,
                                    { backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.12)' }
                                ]}>
                                    <Text style={[styles.themeBadgeText, { color: colors.accentGreen }]}>
                                        {isDarkMode ? 'DARK' : 'LIGHT'}
                                    </Text>
                                </View>
                            ) : (
                                <ChevronRight size={16} color={colors.textSub} />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>
        </ScrollView>
    );
};

const getStyles = (COLORS: typeof LIGHT_COLORS) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: COLORS.bg,
        },
        scrollContent: {
            padding: 20,
            paddingBottom: 110,
        },
        greeting: {
            color: COLORS.textSub,
            fontSize: 13,
        },
        userHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginVertical: 6,
            marginBottom: 20,
        },
        userName: {
            fontSize: 22,
            fontWeight: 'bold',
            color: COLORS.textMain,
        },
        avatar: {
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: COLORS.accentGreen,
            alignItems: 'center',
            justifyContent: 'center',
        },
        avatarText: {
            color: '#FFF',
            fontWeight: 'bold',
            fontSize: 14,
        },
        locationCard: {
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 24,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        locationIconBg: {
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
        },
        locationTitle: {
            color: COLORS.textMain,
            fontWeight: '600',
            fontSize: 14,
        },
        locationSub: {
            color: COLORS.textSub,
            fontSize: 11,
            marginTop: 2,
        },
        sectionTitle: {
            color: COLORS.textSub,
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 1,
            marginBottom: 12,
        },
        quickActionsGrid: {
            flexDirection: 'row',
            gap: 12,
            marginBottom: 24,
        },
        actionCard: {
            flex: 1,
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        actionIcon: {
            marginBottom: 12,
        },
        actionTitle: {
            color: COLORS.textMain,
            fontSize: 15,
            fontWeight: 'bold',
        },
        actionSub: {
            color: COLORS.textSub,
            fontSize: 12,
            marginTop: 2,
        },
        sectionHeaderRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        seeAllText: {
            color: COLORS.accentGreen,
            fontSize: 13,
        },
        reportList: {
            gap: 12,
        },
        emptyCard: {
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 24,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: COLORS.border,
            marginVertical: 10,
        },
        emptyTitle: {
            color: COLORS.textMain,
            fontWeight: 'bold',
            fontSize: 15,
        },
        emptySub: {
            color: COLORS.textSub,
            fontSize: 12,
            textAlign: 'center',
            marginTop: 4,
        },
        reportCard: {
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        reportThumb: {
            width: 56,
            height: 56,
            borderRadius: 12,
            backgroundColor: COLORS.border,
        },
        reportTitle: {
            color: COLORS.textMain,
            fontSize: 15,
            fontWeight: 'bold',
        },
        reportSub: {
            color: COLORS.textSub,
            fontSize: 12,
            marginVertical: 2,
        },
        badgeRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginTop: 4,
        },
        badge: {
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 6,
        },
        badgeText: {
            fontSize: 10,
            fontWeight: 'bold',
        },
        reportTime: {
            color: COLORS.textSub,
            fontSize: 11,
        },
        mapCanvas: {
            width: '100%',
            height: 450,
            backgroundColor: COLORS.bg,
            borderRadius: 16,
            marginTop: 16,
            position: 'relative',
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        mapContainerWeb: {
            width: '100%',
            height: Math.max(560, Dimensions.get('window').height * 0.65),
            borderRadius: 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: COLORS.border,
            backgroundColor: COLORS.bg,
        },
        legendContainer: {
            backgroundColor: COLORS.cardBg,
            borderRadius: 14,
            padding: 12,
            marginTop: 12,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        legendTitle: {
            fontSize: 10,
            fontWeight: '700',
            color: COLORS.textSub,
            letterSpacing: 0.8,
            marginBottom: 8,
        },
        legendRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        legendItem: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },
        legendDot: {
            width: 10,
            height: 10,
            borderRadius: 5,
        },
        legendText: {
            fontSize: 11,
            color: COLORS.textMain,
            fontWeight: '600',
        },
        profileHeader: {
            alignItems: 'center',
            marginVertical: 20,
        },
        largeAvatar: {
            width: 70,
            height: 70,
            borderRadius: 35,
            marginBottom: 12,
        },
        largeAvatarText: {
            color: '#FFF',
            fontWeight: 'bold',
            fontSize: 24,
        },
        statsRow: {
            flexDirection: 'row',
            gap: 12,
            marginBottom: 20,
        },
        statCard: {
            flex: 1,
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        statValue: {
            color: COLORS.accentGreen,
            fontSize: 22,
            fontWeight: 'bold',
        },
        statLabel: {
            color: COLORS.textSub,
            fontSize: 12,
            marginTop: 2,
        },
        menuList: {
            gap: 10,
        },
        menuItem: {
            backgroundColor: COLORS.cardBg,
            borderRadius: 16,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        menuTitle: {
            color: COLORS.textMain,
            fontSize: 14,
            fontWeight: '600',
        },
        menuSub: {
            color: COLORS.textSub,
            fontSize: 11,
            marginTop: 2,
        },
        themeBadge: {
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
        },
        themeBadgeText: {
            fontSize: 11,
            fontWeight: '800',
            letterSpacing: 0.5,
        },
        bottomNav: {
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'center',
            backgroundColor: COLORS.navBg,
            borderTopWidth: 1,
            borderTopColor: COLORS.navBorder,
            height: 60,
        },
        navItem: {
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
        },
        navText: {
            color: COLORS.textSub,
            fontSize: 11,
            marginTop: 2,
        },
        navTextActive: {
            color: COLORS.accentGreen,
            fontWeight: '700',
        },
        fabCameraRight: {
            position: 'absolute',
            bottom: 80,
            right: 20,
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: COLORS.accentGreen,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 6,
            shadowColor: '#10B981',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 6,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            justifyContent: 'flex-end',
        },
        modalContent: {
            backgroundColor: COLORS.cardBg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        modalHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        modalTitle: {
            fontSize: 18,
            fontWeight: 'bold',
            color: COLORS.textMain,
        },
        modalSub: {
            color: COLORS.textSub,
            fontSize: 13,
            marginTop: 4,
            marginBottom: 20,
        },
        modalOptions: {
            gap: 12,
        },
        modalOptionBtn: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: COLORS.bg,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        modalOptionIcon: {
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 14,
        },
        modalOptionTitle: {
            color: COLORS.textMain,
            fontSize: 15,
            fontWeight: 'bold',
        },
        modalOptionSub: {
            color: COLORS.textSub,
            fontSize: 12,
            marginTop: 2,
        },
        loadingOverlay: {
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(4, 8, 15, 0.85)',
            zIndex: 999,
            alignItems: 'center',
            justifyContent: 'center',
        },
        loadingOverlayText: {
            color: COLORS.textMain,
            marginTop: 12,
            fontSize: 14,
            fontWeight: '600',
        },
        detailModalContent: {
            backgroundColor: COLORS.cardBg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: COLORS.border,
            maxHeight: '85%',
        },
        detailImageContainer: {
            height: 200,
            width: '100%',
            position: 'relative',
        },
        detailPhoto: {
            width: '100%',
            height: '100%',
        },
        detailCloseBtn: {
            position: 'absolute',
            top: 14,
            right: 14,
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            alignItems: 'center',
            justifyContent: 'center',
        },
        detailTitleRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
        },
        detailTitle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: COLORS.textMain,
        },
        detailDateText: {
            fontSize: 12,
            color: COLORS.textSub,
            marginTop: 2,
        },
        detailSectionHeader: {
            fontSize: 11,
            fontWeight: '800',
            color: COLORS.textSub,
            letterSpacing: 1,
            marginTop: 16,
            marginBottom: 12,
        },
        timelineContainer: {
            paddingLeft: 4,
            marginBottom: 8,
        },
        timelineItem: {
            flexDirection: 'row',
            minHeight: 44,
        },
        timelineLeftColumn: {
            width: 26,
            alignItems: 'center',
        },
        timelineDot: {
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: COLORS.border,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
        },
        timelineDotActive: {
            backgroundColor: COLORS.accentGreen,
        },
        timelineDotInner: {
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: COLORS.textSub,
        },
        timelineLine: {
            width: 2,
            flex: 1,
            backgroundColor: COLORS.border,
            marginVertical: 2,
        },
        timelineLineActive: {
            backgroundColor: COLORS.accentGreen,
        },
        timelineContent: {
            flex: 1,
            paddingLeft: 12,
            paddingBottom: 12,
        },
        timelineLabel: {
            fontSize: 13,
            fontWeight: '600',
            color: COLORS.textSub,
        },
        timelineLabelActive: {
            color: COLORS.textMain,
            fontWeight: '700',
        },
        timelineDesc: {
            fontSize: 11,
            color: COLORS.textSub,
            marginTop: 1,
        },
        detailInfoBox: {
            backgroundColor: COLORS.bg,
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        detailInfoRow: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        detailInfoTitle: {
            fontSize: 12,
            fontWeight: '700',
            color: COLORS.textMain,
        },
        detailInfoSub: {
            fontSize: 12,
            color: COLORS.textSub,
            marginTop: 2,
        },
        detailActionRow: {
            marginTop: 20,
            marginBottom: 10,
        },
        detailMapBtn: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: COLORS.accentGreen,
            borderRadius: 14,
            paddingVertical: 14,
        },
        detailMapBtnText: {
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 'bold',
        },
        filterRow: {
            flexDirection: 'row',
            gap: 8,
        },
        filterChip: {
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderRadius: 20,
            backgroundColor: COLORS.cardBg,
            borderWidth: 1,
            borderColor: COLORS.border,
        },
        filterChipActive: {
            backgroundColor: COLORS.accentGreen,
            borderColor: COLORS.accentGreen,
        },
        filterChipText: {
            fontSize: 12,
            fontWeight: '600',
            color: COLORS.textSub,
        },
        filterChipTextActive: {
            color: '#FFFFFF',
        },
    });