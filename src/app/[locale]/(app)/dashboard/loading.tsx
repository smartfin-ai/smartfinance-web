import { getTranslations } from "next-intl/server";

export default async function DashboardLoading() {
  const t = await getTranslations("dashboard");

  return (
    <>
      <h1>{t("title")}</h1>
      <p className="sf-muted" role="status">{t("loading")}</p>
      <div className="sf-grid" aria-hidden="true">
        {["balance", "income", "expense", "net"].map((key) => (
          <div className="sf-card sf-metric sf-skeleton" key={key}><span /><span /></div>
        ))}
      </div>
      <div className="sf-dashboard-panels" aria-hidden="true">
        <div className="sf-card sf-panel sf-skeleton"><span /><span /></div>
        <div className="sf-card sf-panel sf-skeleton"><span /><span /></div>
      </div>
    </>
  );
}
