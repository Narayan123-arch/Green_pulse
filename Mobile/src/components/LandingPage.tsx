import React, { useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Dimensions,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
    Zap,
    ShieldCheck,
    ArrowRight,
    Leaf,
    Users,
    BarChart3,
} from 'lucide-react-native';
import { getStoredToken } from '../services/api';

// Step out of components/ -> src/ -> root to access assets/
const logoIcon = require('../../assets/images/safacity-icon.png');

const { width } = Dimensions.get('window');

export default function LandingPage() {
    const router = useRouter();

    useEffect(() => {
        getStoredToken().then((token) => {
            if (token) {
                router.replace('/cit');
            }
        });
    }, []);

    const features = [
        {
            icon: Zap,
            title: 'GPS-Powered Reporting',
            desc: 'Pinpoint waste locations automatically — no manual entry needed.',
        },
        {
            icon: Zap,
            title: 'AI Waste Detection',
            desc: 'Instant image analysis and classification.',
        },
        {
            icon: ShieldCheck,
            title: 'Verified Cleanups',
            desc: 'Municipality admins review, assign, and confirm every single cleanup.',
        },
        {
            icon: BarChart3,
            title: 'Earn Points & Badges',
            desc: 'Get rewarded for every verified report you submit.',
        },
    ];

    const workflowSteps = [
        { step: '01', title: 'Sign In Account', desc: 'Access your citizen portal instantly.' },
        { step: '02', title: 'Snap & Report', desc: 'Take a photo of waste near you.' },
        { step: '03', title: 'AI Analysis', desc: 'Waste type is classified automatically.' },
        { step: '04', title: 'Cleanup Done', desc: 'Municipality dispatches an alert team.' },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#030712" />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* ━━━━━━━━━━ NAVBAR ━━━━━━━━━━ */}
                <View style={styles.nav}>
                    <TouchableOpacity style={styles.navBrand} activeOpacity={0.8} onPress={() => router.push('/')}>
                        <Image
                            source={logoIcon}
                            style={styles.brandLogo}
                            resizeMode="contain"
                        />
                        <Text style={styles.brandText}>
                            Safa<Text style={styles.brandAccent}>City</Text>
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.signInButtonNav}
                        activeOpacity={0.8}
                        onPress={() => router.push('/auth')}
                    >
                        <Text style={styles.signInNavText}>Sign In</Text>
                    </TouchableOpacity>
                </View>

                {/* ━━━━━━━━━━ HERO ━━━━━━━━━━ */}
                <View style={styles.heroSection}>
                    <View style={styles.pillBadge}>
                        <View style={styles.pillDotContainer}>
                            <View style={styles.pillDot} />
                        </View>
                        <Text style={styles.pillText}>Smart Waste Management for Nepal</Text>
                    </View>

                    <Text style={styles.heroTitle}>
                        Cleaner Cities.{'\n'}
                        <Text style={styles.heroTitleAccent}>Greener Future.</Text>
                    </Text>

                    <Text style={styles.heroSubtitle}>
                        Report waste points instantly, track local municipality cleanups, and get rewarded for making Nepal cleaner.
                    </Text>

                    <TouchableOpacity
                        style={styles.heroCtaButton}
                        activeOpacity={0.8}
                        onPress={() => router.push('/auth')}
                    >
                        <Text style={styles.heroCtaText}>Sign In to Report</Text>
                        <ArrowRight size={18} color="#030712" />
                    </TouchableOpacity>
                </View>

                {/* ━━━━━━━━━━ BENTO FEATURES ━━━━━━━━━━ */}
                <View style={styles.sectionContainer}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionSubtitle}>CORE ECOSYSTEM</Text>
                        <Text style={styles.sectionTitle}>Engineered for real impact</Text>
                    </View>

                    <View style={styles.featuresGrid}>
                        {features.map((f, index) => {
                            const IconComponent = f.icon;
                            return (
                                <View key={index} style={styles.featureCard}>
                                    <View style={styles.featureIconContainer}>
                                        <IconComponent size={20} color="#34D399" />
                                    </View>
                                    <Text style={styles.featureCardTitle}>{f.title}</Text>
                                    <Text style={styles.featureCardDesc}>{f.desc}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* ━━━━━━━━━━ PROCESS / HOW IT WORKS ━━━━━━━━━━ */}
                <View style={styles.sectionContainer}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionSubtitle}>WORKFLOW</Text>
                        <Text style={styles.sectionTitle}>Reporting to resolution in 4 steps</Text>
                    </View>

                    <View style={styles.workflowGrid}>
                        {workflowSteps.map((item, index) => (
                            <View key={index} style={styles.workflowCard}>
                                <Text style={styles.workflowStepNumber}>{item.step}</Text>
                                <Text style={styles.workflowTitle}>{item.title}</Text>
                                <Text style={styles.workflowDesc}>{item.desc}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* ━━━━━━━━━━ BOTTOM CTA ━━━━━━━━━━ */}
                <View style={styles.bottomCtaCard}>
                    <View style={styles.bottomCtaIconRow}>
                        <Leaf size={24} color="#34D399" />
                        <Users size={24} color="#2DD4BF" />
                    </View>
                    <Text style={styles.bottomCtaTitle}>Join the Clean Movement</Text>
                    <Text style={styles.bottomCtaSubtitle}>
                        Thousands of citizens are mapping trash points and renewing community environments. Start making your impact today.
                    </Text>

                    <TouchableOpacity
                        style={styles.heroCtaButton}
                        activeOpacity={0.8}
                        onPress={() => router.push('/auth')}
                    >
                        <Text style={styles.heroCtaText}>Sign In to Begin</Text>
                        <ArrowRight size={18} color="#030712" />
                    </TouchableOpacity>
                </View>

                {/* ━━━━━━━━━━ FOOTER ━━━━━━━━━━ */}
                <View style={styles.footer}>
                    <View style={styles.footerBrand}>
                        <Image
                            source={logoIcon}
                            style={styles.footerLogo}
                            resizeMode="contain"
                        />
                        <Text style={styles.footerBrandText}>SafaCity</Text>
                    </View>
                    <Text style={styles.footerCopy}>
                        © {new Date().getFullYear()} Safa City. Empowering local communities across Nepal.
                    </Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#030712',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },

    /* Navbar Styles */
    nav: {
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#1E293B',
        marginBottom: 20,
    },
    navBrand: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    brandLogo: {
        width: 36,
        height: 36,
        borderRadius: 8,
    },
    brandText: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    brandAccent: {
        color: '#34D399',
    },
    signInButtonNav: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: '#0F172A',
        borderWidth: 1,
        borderColor: '#334155',
    },
    signInNavText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 14,
    },

    /* Hero Section */
    heroSection: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    pillBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 20,
    },
    pillDotContainer: {
        marginRight: 8,
    },
    pillDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#10B981',
    },
    pillText: {
        color: '#34D399',
        fontSize: 12,
        fontWeight: '600',
    },
    heroTitle: {
        fontSize: 38,
        fontWeight: '800',
        color: '#F8FAFC',
        textAlign: 'center',
        lineHeight: 46,
        marginBottom: 16,
    },
    heroTitleAccent: {
        color: '#34D399',
    },
    heroSubtitle: {
        fontSize: 15,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 28,
    },
    heroCtaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#10B981',
        paddingVertical: 14,
        paddingHorizontal: 28,
        borderRadius: 14,
        gap: 8,
        width: '100%',
    },
    heroCtaText: {
        color: '#030712',
        fontWeight: '700',
        fontSize: 16,
    },

    /* Section Wrapper */
    sectionContainer: {
        marginTop: 40,
    },
    sectionHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionSubtitle: {
        color: '#34D399',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1.2,
        marginBottom: 4,
    },
    sectionTitle: {
        color: '#FFFFFF',
        fontSize: 22,
        fontWeight: '700',
    },

    /* Bento Grid */
    featuresGrid: {
        gap: 12,
    },
    featureCard: {
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        borderWidth: 1,
        borderColor: '#1E293B',
        borderRadius: 16,
        padding: 16,
    },
    featureIconContainer: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.1)',
    },
    featureCardTitle: {
        color: '#E2E8F0',
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 6,
    },
    featureCardDesc: {
        color: '#64748B',
        fontSize: 13,
        lineHeight: 18,
    },

    /* Workflow Grid */
    workflowGrid: {
        gap: 12,
    },
    workflowCard: {
        backgroundColor: 'rgba(15, 23, 42, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: 16,
        padding: 16,
    },
    workflowStepNumber: {
        fontSize: 24,
        fontWeight: '900',
        color: 'rgba(16, 185, 129, 0.3)',
        marginBottom: 8,
    },
    workflowTitle: {
        color: '#E2E8F0',
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },
    workflowDesc: {
        color: '#64748B',
        fontSize: 13,
    },

    /* Bottom CTA */
    bottomCtaCard: {
        marginTop: 48,
        backgroundColor: '#0F172A',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.2)',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
    },
    bottomCtaIconRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    bottomCtaTitle: {
        color: '#FFFFFF',
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    bottomCtaSubtitle: {
        color: '#94A3B8',
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },

    /* Footer */
    footer: {
        marginTop: 40,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: '#0F172A',
        alignItems: 'center',
        gap: 8,
    },
    footerBrand: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    footerLogo: {
        width: 20,
        height: 20,
        borderRadius: 4,
    },
    footerBrandText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '600',
    },
    footerCopy: {
        color: '#475569',
        fontSize: 11,
        textAlign: 'center',
    },
});