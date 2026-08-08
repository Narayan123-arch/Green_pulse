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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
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
} from 'lucide-react-native';

export type TabType = 'home' | 'map' | 'profile';
export type BadgeStatus = 'Verified' | 'Pending' | 'Resolved';

export interface LocationData {
    address: string;
    coordsText: string;
    latitude: number | null;
    longitude: number | null;
}

export interface ReportItem {
    id: string;
    title: string;
    location: string;
    coordinates?: string;
    time: string;
    status: BadgeStatus;
    imageUri: string;
}

export interface MenuItem {
    icon: LucideIcon;
    title: string;
    sub: string | null;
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

const INITIAL_REPORTS: ReportItem[] = [
    {
        id: '1',
        title: 'Illegal Dumping',
        location: 'Central Market, Gate 3',
        coordinates: '27.7172° N, 85.3240° E',
        time: '12 min ago',
        status: 'Verified',
        imageUri: 'https://picsum.photos/id/1018/200/200',
    },
    {
        id: '2',
        title: 'Overflowing Bin',
        location: 'Park Street Junction',
        coordinates: '27.7150° N, 85.3210° E',
        time: '1 hr ago',
        status: 'Pending',
        imageUri: 'https://picsum.photos/id/1056/200/200',
    },
    {
        id: '3',
        title: 'Hazardous Waste',
        location: 'Industrial Area, Block B',
        coordinates: '27.7100° N, 85.3180° E',
        time: '3 hr ago',
        status: 'Resolved',
        imageUri: 'https://picsum.photos/id/1043/200/200',
    },
];

const MENU_ITEMS: MenuItem[] = [
    { icon: Bell, title: 'Notifications', sub: '3 unread messages' },
    { icon: MapPin, title: 'Saved Locations', sub: '5 saved zones' },
    { icon: Globe, title: 'Language', sub: 'English' },
    { icon: Lock, title: 'Privacy & Security', sub: 'Manage app permissions' },
    { icon: Phone, title: 'Help & Support', sub: 'Contact civic team' },
    { icon: LogOut, title: 'Sign Out', sub: null },
];

const StatusBadge: React.FC<{ status: BadgeStatus }> = ({ status }) => {
    let bgColor = COLORS.badgeVerifiedBg;
    let textColor = COLORS.badgeVerifiedText;

    if (status === 'Pending') {
        bgColor = COLORS.badgePendingBg;
        textColor = COLORS.badgePendingText;
    } else if (status === 'Resolved') {
        bgColor = COLORS.badgeResolvedBg;
        textColor = COLORS.badgeResolvedText;
    }

    return (
        <View style={[styles.badge, { backgroundColor: bgColor }]}>
            <Text style={[styles.badgeText, { color: textColor }]}>{status}</Text>
        </View>
    );
};

export default function CitizenDash() {
    const [activeTab, setActiveTab] = useState<TabType>('home');
    const [reports, setReports] = useState<ReportItem[]>(INITIAL_REPORTS);
    const [loadingLocation, setLoadingLocation] = useState<boolean>(false);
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
                Alert.alert('Permission Denied', 'Location access is required.');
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

    useEffect(() => {
        fetchCurrentLocation();
    }, []);

    const addNewReport = (imageUri: string, locationData: LocationData | null) => {
        const newReport: ReportItem = {
            id: Date.now().toString(),
            title: 'Waste Issue Report',
            location: locationData?.address || currentLocation.address,
            coordinates: locationData?.coordsText || currentLocation.coordsText,
            time: 'Just now',
            status: 'Pending',
            imageUri,
        };

        setReports([newReport, ...reports]);
        Alert.alert('Report Submitted', 'Your report was attached successfully.');
    };

    const handleLaunchCamera = async () => {
        setUploadModalVisible(false);
        const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();

        if (!cameraPerm.granted) {
            Alert.alert('Permission Required', 'Camera access is required.');
            return;
        }

        const freshLocation = await fetchCurrentLocation();
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            addNewReport(result.assets[0].uri, freshLocation);
        }
    };

    const handlePickImage = async () => {
        setUploadModalVisible(false);
        const libraryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!libraryPerm.granted) {
            Alert.alert('Permission Required', 'Gallery access is required.');
            return;
        }

        const freshLocation = await fetchCurrentLocation();
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            addNewReport(result.assets[0].uri, freshLocation);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

            <View style={{ flex: 1 }}>
                {activeTab === 'home' && (
                    <HomeView
                        reports={reports}
                        currentLocation={currentLocation}
                        loadingLocation={loadingLocation}
                        onRefreshLocation={fetchCurrentLocation}
                        onOpenUploadModal={() => setUploadModalVisible(true)}
                        onNavigateMap={() => setActiveTab('map')}
                    />
                )}
                {activeTab === 'map' && <MapView currentLocation={currentLocation} />}
                {activeTab === 'profile' && <ProfileView reportCount={reports.length} />}
            </View>

            {/* FLOATING CAMERA BUTTON - FLOATED ABOVE NAV BAR ON THE RIGHT */}
            <TouchableOpacity
                style={styles.fabCameraRight}
                activeOpacity={0.8}
                onPress={() => setUploadModalVisible(true)}
            >
                <Camera size={24} color="#FFFFFF" />
            </TouchableOpacity>

            {/* CLEAN 3-ITEM BOTTOM NAV */}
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
                        <Text style={styles.modalSub}>Select photo source to tag coordinates</Text>

                        <View style={styles.modalOptions}>
                            <TouchableOpacity style={styles.modalOptionBtn} onPress={handleLaunchCamera}>
                                <View style={styles.modalOptionIcon}>
                                    <Camera size={24} color={COLORS.accentGreen} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalOptionTitle}>Take Photo</Text>
                                    <Text style={styles.modalOptionSub}>Use camera with auto GPS tagging</Text>
                                </View>
                                <ChevronRight size={18} color={COLORS.textSub} />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.modalOptionBtn} onPress={handlePickImage}>
                                <View style={styles.modalOptionIcon}>
                                    <ImageIcon size={24} color={COLORS.accentGreen} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalOptionTitle}>Choose from Gallery</Text>
                                    <Text style={styles.modalOptionSub}>Select existing image from library</Text>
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
    reports: ReportItem[];
    currentLocation: LocationData;
    loadingLocation: boolean;
    onRefreshLocation: () => void;
    onOpenUploadModal: () => void;
    onNavigateMap: () => void;
}> = ({ reports, currentLocation, loadingLocation, onRefreshLocation, onOpenUploadModal, onNavigateMap }) => (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>Welcome back,</Text>
        <View style={styles.userHeader}>
            <Text style={styles.userName}>SafaCity User👋</Text>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>CU</Text>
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
                onPress={() => Alert.alert('Impact Summary', `Total reports filed: ${reports.length}`)}
            >
                <BarChart2 size={24} color={COLORS.accentGreen} style={styles.actionIcon} />
                <Text style={styles.actionTitle}>My Impact</Text>
                <Text style={styles.actionSub}>{reports.length} logged</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>RECENT REPORTS</Text>
            <TouchableOpacity onPress={() => Alert.alert('Reports', 'Showing all user reports.')}>
                <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.reportList}>
            {reports.map((item) => (
                <TouchableOpacity
                    key={item.id}
                    style={styles.reportCard}
                    activeOpacity={0.8}
                    onPress={() =>
                        Alert.alert(item.title, `${item.location}\n${item.coordinates || ''}\nStatus: ${item.status}`)
                    }
                >
                    <Image source={{ uri: item.imageUri }} style={styles.reportThumb} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.reportTitle}>{item.title}</Text>
                        <Text style={styles.reportSub} numberOfLines={1}>
                            {item.location}
                        </Text>
                        <View style={styles.badgeRow}>
                            <StatusBadge status={item.status} />
                            <Text style={styles.reportTime}>{item.time}</Text>
                        </View>
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    </ScrollView>
);

const MapView: React.FC<{ currentLocation: LocationData }> = ({ currentLocation }) => (
    <View style={{ padding: 20 }}>
        <Text style={styles.userName}>Incidents Overview</Text>
        <Text style={styles.greeting}>
            {currentLocation.latitude ? `Center: ${currentLocation.address}` : 'Active report pins'}
        </Text>

        <View style={styles.mapCanvas}>
            <TouchableOpacity
                style={[styles.pin, { backgroundColor: '#EF4444', top: '25%', left: '35%' }]}
                onPress={() => Alert.alert('Hotspot', 'Critical Illegal Dumping Zone')}
            />
            <TouchableOpacity
                style={[styles.pin, { backgroundColor: '#10B981', top: '35%', left: '70%' }]}
                onPress={() => Alert.alert('Resolved', 'Cleaned Waste Collector Site')}
            />
            <TouchableOpacity
                style={[styles.pin, { backgroundColor: '#F59E0B', top: '55%', left: '40%' }]}
                onPress={() => Alert.alert('Pending', 'Uncollected Waste Container')}
            />

            <View style={[styles.userPin, { top: '48%', left: '52%' }]}>
                <View style={styles.userPinInner} />
            </View>
        </View>
    </View>
);

const ProfileView: React.FC<{ reportCount: number }> = ({ reportCount }) => (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.profileHeader}>
            <View style={[styles.avatar, styles.largeAvatar]}>
                <Text style={styles.largeAvatarText}>CU</Text>
            </View>
            <Text style={styles.userName}>Citizen User</Text>
            <Text style={styles.greeting}>citizen@greenpulse.org</Text>
        </View>

        <View style={styles.statsRow}>
            <View style={styles.statCard}>
                <Text style={styles.statValue}>{reportCount}</Text>
                <Text style={styles.statLabel}>Reports</Text>
            </View>
            <View style={styles.statCard}>
                <Text style={styles.statValue}>12</Text>
                <Text style={styles.statLabel}>Resolved</Text>
            </View>
        </View>

        <View style={styles.menuList}>
            {MENU_ITEMS.map((item, index) => {
                const Icon = item.icon;
                return (
                    <TouchableOpacity
                        key={index}
                        style={styles.menuItem}
                        activeOpacity={0.7}
                        onPress={() => Alert.alert(item.title, item.sub ? item.sub : 'Option selected')}
                    >
                        <Icon size={20} color={COLORS.accentGreen} style={{ marginRight: 12 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.menuTitle}>{item.title}</Text>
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
        height: 500,
        backgroundColor: '#02050A',
        borderRadius: 16,
        marginTop: 16,
        position: 'relative',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    pin: {
        position: 'absolute',
        width: 16,
        height: 16,
        borderRadius: 8,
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
        elevation: 8,
        shadowColor: COLORS.accentGreen,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        zIndex: 10,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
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
        color: COLORS.textMain,
        fontSize: 18,
        fontWeight: 'bold',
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
        padding: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    modalOptionIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    modalOptionTitle: {
        color: COLORS.textMain,
        fontSize: 15,
        fontWeight: '600',
    },
    modalOptionSub: {
        color: COLORS.textSub,
        fontSize: 11,
        marginTop: 2,
    },
});