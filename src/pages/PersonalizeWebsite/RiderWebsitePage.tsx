import { LanguageProvider, useLanguage } from "../../i18n/LanguageProvider";
import { skipToken } from "@reduxjs/toolkit/query";
import { useState, type CSSProperties } from "react";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useGetPublicBusinessBySlugQuery } from "../../store/api/Business/business.api";
import { WebsiteNavbar } from "./WebsiteNavbar";

import { HeroSection } from "./HeroSection";
import { TrustBadges } from "./TrustBadges";
import { AirportsServed } from "./AirportsServed";
import { OurServices } from "./OurServices";
import { WhyChooseUs } from "./WhyChooseUs";
import { ServiceAreaSection } from "./ServiceAreaSection";
import { FAQSection } from "./FAQSection";
import { ReserveRideBanner } from "./ReserveRideBanner";
import { WebsiteFooter } from "./WebsiteFooter";
import { RideRequestModal } from "./RideRequestModal";
import { InstallPrompt } from "../../components/pwa/InstallPrompt";

interface RiderWebsitePageProps {
  slug?: string;
}

export default function RiderWebsitePage({ slug }: RiderWebsitePageProps) {
  const { data } = useGetPublicBusinessBySlugQuery(slug ?? skipToken);
  const business = data?.data.business;
  const spanish = business?.category === 'SPANISH' || business?.themeKey === 'SPANISH';
  return <LanguageProvider key={slug ?? 'public'} defaultLanguage={spanish ? 'es' : 'en'} storageKey={`qta-passenger-language:${slug ?? 'public'}`}><RiderWebsiteContent slug={slug} /></LanguageProvider>;
}

function RiderWebsiteContent({ slug }: RiderWebsitePageProps) {
  const { t, language } = useLanguage();
  const { data: publicResponse, isLoading, isError } =
    useGetPublicBusinessBySlugQuery(slug ?? skipToken);
  const [rideRequestOpen, setRideRequestOpen] = useState(false);

  const data = publicResponse?.data;
  const business = data?.business;
  const serviceArea = data?.serviceArea;

  // Real data only — no fabricated placeholders.
  const businessName = business?.name ?? "";
  const businessPhone = business?.phone ?? "";
  const businessEmail = business?.email ?? "";
  const businessSlug = business?.slug ?? slug ?? "";
  const cityArea = serviceArea?.cityArea ?? null;
  const airports = serviceArea?.airports ?? [];

  const servingAreas = cityArea ? [cityArea].concat(airports) : [];
  const isWomenTheme = business?.themeKey === "WOMEN" || business?.category === "WOMEN";
  const themeStyle = {
    "--qta-public-accent": isWomenTheme ? "#f42661" : "#22c55e",
    "--qta-public-accent-hover": isWomenTheme ? "#d91950" : "#16a34a",
  } as CSSProperties;

  const openRideRequest = () => setRideRequestOpen(true);

  // Page title + meta description, only once real business data has loaded.
  usePageMeta(
    businessName ? `${businessName} | ${t("Private Transportation")}` : undefined,
    businessName
      ? language === "es"
        ? `${businessName} ofrece transporte privado: viajes locales, citas, eventos, puertos de cruceros, traslados al aeropuerto y viajes más largos. Reservas con anticipación, sujetas a disponibilidad.`
        : `${businessName} offers private transportation: local rides, appointments, events, cruise ports, airport rides and longer trips. Advance reservations, subject to availability.`
      : undefined,
  );

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        <div className="animate-pulse text-lg font-bold">{t("Loading website...")}</div>
      </div>
    );
  }

  if (isError || !publicResponse) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="text-4xl mb-4">😕</div>
          <p className="text-lg font-bold mb-2">{t("Website not found")}</p>
          <p className="text-sm text-slate-400">
            {t("This business page is unavailable or the business is not yet live.")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#070809] text-white flex flex-col font-sans relative" style={themeStyle}>
      <InstallPrompt personalized />

      {/* 1. Header Navigation */}
      <WebsiteNavbar
        businessName={businessName}
        businessPhone={businessPhone}
        logoUrl={business?.logoUrl}
      />

      {/* 2. Hero Booking Container */}
      <HeroSection
        businessName={businessName}
        businessPhone={businessPhone}
        businessInfo={business?.businessInfo || ""}
        servingAreas={servingAreas}
        logoUrl={business?.logoUrl}
        onRequestRide={openRideRequest}
      />

      {/* 3. Horizontal Trust Badges Ribbon (Directly after Banner) */}
      <TrustBadges />

      {/* 4. Airports List Section */}
      <AirportsServed airports={airports} />

      {/* 5. Our Services Section */}
      <OurServices />

      {/* 6. Why Choose Us Section */}
      <WhyChooseUs />

      {/* 7. Service Area & Traveling Soon Section */}
      <ServiceAreaSection servingAreas={servingAreas} />

      {/* 8. Reserve My Ride CTA Banner */}
      <ReserveRideBanner
        businessPhone={businessPhone}
        businessEmail={businessEmail}
        onRequestRide={openRideRequest}
      />

      {/* 9. FAQ Section */}
      <FAQSection />

      {/* 10. Bottom Copyright & Contact Info Footer */}
      <WebsiteFooter
        businessName={businessName}
        businessPhone={businessPhone}
        businessEmail={businessEmail}
        logoUrl={business?.logoUrl}
        serviceAreas={servingAreas}
        airports={airports}
        onRequestRide={openRideRequest}
      />

      <RideRequestModal
        open={rideRequestOpen}
        onClose={() => setRideRequestOpen(false)}
        airports={airports}
        cityArea={cityArea}
        spanish={business?.category === "SPANISH"}
        businessSlug={businessSlug}
        businessName={businessName}
      />
    </div>
  );
}
