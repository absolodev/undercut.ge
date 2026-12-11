import { CURRENT_SEASON } from "@/lib/config";
import { getFinanceOverview } from "@/lib/data/finance";
import { FinanceDashboard } from "@/components/finance/finance-dashboard";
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
    title: `${CURRENT_SEASON} F1 Finance, Driver Salaries & Prize Money`,
    description:
      "Explore Formula 1 team cost caps ($215M), driver salaries and career earnings, Constructors' Championship prize payouts, and crash damage bills.",
    path: "/f1/finance",
    locale: locale as Locale,
  });
}

export default async function FinancePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await setLocaleFromParams(params);
  const overview = await getFinanceOverview(CURRENT_SEASON);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto">
      <PageHeader
        title="F1 Finance & Economics"
        description="Team budgets vs. the $215M cost cap, WCC prize money distribution, driver contract retainers, and crash damage costs."
        breadcrumbs={[{ label: "F1", href: "/f1/seasons" }, { label: "Finance" }]}
      />
      <FinanceDashboard
        seasonYear={overview.seasonYear}
        standingsRound={overview.standingsRound}
        regulations={overview.regulations}
        constructorPayouts={overview.constructorPayouts}
        driverSalaries={overview.driverSalaries}
        totals={overview.totals}
      />
    </div>
  );
}
