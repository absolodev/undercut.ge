import { getUpgradesOverview } from "@/lib/data/upgrades";
import { UpgradesExplorer } from "@/components/upgrades/upgrades-explorer";
import { PageHeader } from "@/components/layout/page-header";
import { buildPageMetadata } from "@/lib/seo";
import { setLocaleFromParams } from "@/i18n/set-request-locale";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return buildPageMetadata({
    title: "2026 F1 Car Upgrades & Aero Development Tracker",
    description:
      "Track every 2026 Formula 1 car upgrade across active aero wings, flat floors, sidepods, and power units — paired with measured before/after race pace.",
    path: "/f1/upgrades",
    locale: locale as Locale,
  });
}

export default async function UpgradesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await setLocaleFromParams(params);
  const overview = await getUpgradesOverview(2026);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto">
      <PageHeader
        title="2026 Technical Upgrades Tracker"
        description="What every constructor changed on the car, why it matters under 2026 active-aero rules, and how team pace shifted afterwards."
        breadcrumbs={[{ label: "F1", href: "/f1/seasons" }, { label: "Upgrades" }]}
      />
      <UpgradesExplorer
        seasonYear={overview.seasonYear}
        upgrades={overview.upgrades}
        teamCounts={overview.teamCounts}
        categories={overview.categories}
        goals={overview.goals}
      />
    </div>
  );
}
