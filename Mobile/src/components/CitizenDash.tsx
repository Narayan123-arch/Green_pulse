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
} from 'react-native';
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
    Clock,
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

const COLORS = {
    bg: '#04080F',
    cardBg: '#0D171E',
    accentGreen: '#10B981',
    textMain: '#FFFFFF',
    textSub: '#8EA399',
    border: '#1E2C35',
    badgeVerifiedBg: 'rgba(16, 185, 129, 0.15)',
    badgeVerifiedText: '#10B981',
    badgePendingBg: 'rgba(245, 158, 11, 0.15)',
    badgePendingText: '#F59E0B',
    badgeResolvedBg: 'rgba(107, 114, 128, 0.15)',
    badgeResolvedText: '#9CA3AF',
};

const MENU_ITEMS: MenuItem[] = [
    { icon: Bell, title: 'Notifications', sub: '3 unread updates' },
    { icon: MapPin, title: 'Saved Zones', sub: 'Kathmandu Civic Sectors' },
    { icon: Globe, title: 'Language', sub: 'English / Nepali' },
    { icon: Lock, title: 'Privacy & Permissions', sub: 'Location & Camera active' },
    { icon: Phone, title: 'Help & Civic Support', sub: 'SafaCity Helpline 103' },
    { icon: LogOut, title: 'Sign Out', sub: 'End session', action: 'logout' },
];

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    let bgColor = COLORS.badgePendingBg;
    let textColor = COLORS.badgePendingText;
    let label = 'Reported';

    if (status === 'resolved') {
        bgColor = COLORS.badgeResolvedBg;
        textColor = COLORS.badgeResolvedText;
        label = 'Resolved';
    } else if (status === 'in_progress' || status === 'acknowledged') {
        bgColor = COLORS.badgeVerifiedBg;
        textColor = COLORS.badgeVerifiedText;
        label = status === 'in_progress' ? 'In Progress' : 'Acknowledged';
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

    const [loadingReports, setLoadingReports] = useState<boolean>(false);
    const [loadingLocation, setLoadingLocation] = useState<boolean>(false);
    const [submittingReport, setSubmittingReport] = useState<boolean>(false);
    const [uploadModalVisible, setUploadModalVisible] = useState<boolean>(false);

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
                setReports(reportRes.value.reports);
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
                    'Your waste report was uploaded to Cloudinary and dispatched for AI inference!'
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

    const resolvedCount = reports.filter((r) => r.status === 'resolved').length;

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

            {/* FULL SCREEN SUBMISSION SPINNER */}
            {submittingReport && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={COLORS.accentGreen} />
                    <Text style={styles.loadingOverlayText}>Uploading Photo & Processing AI...</Text>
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
                    />
                )}
                {activeTab === 'map' && (
                    <MapView currentLocation={currentLocation} heatmapPoints={heatmapPoints} />
                )}
                {activeTab === 'profile' && (
                    <ProfileView
                        userProfile={userProfile}
                        reportCount={reports.length}
                        resolvedCount={resolvedCount}
                        onSignOut={handleSignOut}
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
        </SafeAreaView>
    );
}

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
}) => (
    <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
            <RefreshControl refreshing={loadingReports} onRefresh={onRefreshData} tintColor={COLORS.accentGreen} />
        }
    >
        <Text style={styles.greeting}>Welcome back,</Text>
        <View style={styles.userHeader}>
            <Text style={styles.userName}>{userProfile?.username || 'SafaCity Citizen'} 👋</Text>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {(userProfile?.username || 'CU').substring(0, 2).toUpperCase()}
                </Text>
            </View>
        </View>

        <TouchableOpacity style={styles.locationCard} activeOpacity={0.8} onPress={onNavigateMap}>
            <View style={styles.locationIconBg}>
                <MapPin size={20} color={COLORS.accentGreen} />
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
                    <ActivityIndicator size="small" color={COLORS.accentGreen} />
                ) : (
                    <RefreshCw size={16} color={COLORS.textSub} />
                )}
            </TouchableOpacity>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
        <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={styles.actionCard} activeOpacity={0.7} onPress={onOpenUploadModal}>
                <Camera size={24} color={COLORS.accentGreen} style={styles.actionIcon} />
                <Text style={styles.actionTitle}>Report Waste</Text>
                <Text style={styles.actionSub}>Camera or Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.7}
                onPress={() => Alert.alert('Impact Summary', `Total reports submitted: ${reports.length}`)}
            >
                <BarChart2 size={24} color={COLORS.accentGreen} style={styles.actionIcon} />
                <Text style={styles.actionTitle}>My Impact</Text>
                <Text style={styles.actionSub}>{reports.length} logged</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>MY RECENT REPORTS ({reports.length})</Text>
            <TouchableOpacity onPress={onRefreshData}>
                <Text style={styles.seeAllText}>Refresh</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.reportList}>
            {reports.length === 0 ? (
                <View style={styles.emptyCard}>
                    <AlertCircle size={32} color={COLORS.textSub} style={{ marginBottom: 8 }} />
                    <Text style={styles.emptyTitle}>No reports submitted yet</Text>
                    <Text style={styles.emptySub}>Tap the camera button to submit your first waste report!</Text>
                </View>
            ) : (
                reports.map((item) => (
                    <TouchableOpacity
                        key={item.id}
                        style={styles.reportCard}
                        activeOpacity={0.8}
                        onPress={() =>
                            Alert.alert(
                                `Report #${item.id}`,
                                `Waste Type: ${item.waste_type}\nCategory: ${item.category}\nConfirmations: ${item.confirmations}\nDescription: ${item.description || 'N/A'}\nStatus: ${item.status}`
                            )
                        }
                    >
                        <Image
                            source={{ uri: item.bounded_photo_url || item.photo_url }}
                            style={styles.reportThumb}
                        />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.reportTitle}>{item.waste_type || 'Waste Report'}</Text>
                            <Text style={styles.reportSub} numberOfLines={1}>
                                {item.latitude.toFixed(4)}°, {item.longitude.toFixed(4)}° · {item.category}
                            </Text>
                            <View style={styles.badgeRow}>
                                <StatusBadge status={item.status} />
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

const MapView: React.FC<{ currentLocation: LocationData; heatmapPoints: HeatmapPoint[] }> = ({
    currentLocation,
    heatmapPoints,
}) => (
    <View style={{ padding: 20, flex: 1 }}>
        <Text style={styles.userName}>Live Incidents Overview</Text>
        <Text style={styles.greeting}>
            {heatmapPoints.length > 0 ? `${heatmapPoints.length} active waste locations logged` : 'Map heatmap syncing...'}
        </Text>

        <View style={styles.mapCanvas}>
            {heatmapPoints.map((point, index) => {
                const topPercent = Math.min(85, Math.max(10, ((point.lat % 0.05) / 0.05) * 100));
                const leftPercent = Math.min(85, Math.max(10, ((point.lng % 0.05) / 0.05) * 100));
                const color = point.category === 'recyclable' ? '#10B981' : '#F59E0B';

                return (
                    <TouchableOpacity
                        key={index}
                        style={[styles.pin, { backgroundColor: color, top: `${topPercent}%`, left: `${leftPercent}%` }]}
                        onPress={() =>
                            Alert.alert(
                                `Waste Incident`,
                                `Type: ${point.waste_type}\nCategory: ${point.category}\nConfirmations: ${point.intensity}`
                            )
                        }
                    />
                );
            })}

            <View style={[styles.userPin, { top: '50%', left: '50%' }]}>
                <View style={styles.userPinInner} />
            </View>
        </View>
    </View>
);

const ProfileView: React.FC<{
    userProfile: UserProfile | null;
    reportCount: number;
    resolvedCount: number;
    onSignOut: () => void;
}> = ({ userProfile, reportCount, resolvedCount, onSignOut }) => (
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
            {MENU_ITEMS.map((item, index) => {
                const Icon = item.icon;
                const isLogout = item.action === 'logout';
                return (
                    <TouchableOpacity
                        key={index}
                        style={styles.menuItem}
                        activeOpacity={0.7}
                        onPress={isLogout ? onSignOut : () => Alert.alert(item.title, item.sub || 'Option selected')}
                    >
                        <Icon
                            size={20}
                            color={isLogout ? '#EF4444' : COLORS.accentGreen}
                            style={{ marginRight: 12 }}
                        />
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.menuTitle, isLogout && { color: '#EF4444' }]}>{item.title}</Text>
                            {item.sub && <Text style={styles.menuSub}>{item.sub}</Text>}
                        </View>
                        <ChevronRight size={16} color={COLORS.textSub} />
                    </TouchableOpacity>
                );
            })}
        </View>
    </ScrollView>
);

const styles = StyleSheet.create({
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
        backgroundColor: '#1E2C35',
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
        backgroundColor: '#02050A',
        borderRadius: 16,
        marginTop: 16,
        position: 'relative',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    pin: {
        position: 'absolute',
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    userPin: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(16, 185, 129, 0.25)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    userPinInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.accentGreen,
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
    bottomNav: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: '#02050A',
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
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
});