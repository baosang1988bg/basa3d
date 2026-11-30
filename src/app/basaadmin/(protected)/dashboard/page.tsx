import Link from 'next/link';
import { AlertTriangle, ClipboardList, Coins, Layers, MessageSquareText, PackageOpen, Printer, Receipt, ShoppingBag, Wallet } from 'lucide-react';
import { RevenueOrdersChart } from '@/components/admin/dashboard/revenue-orders-chart';
import { ProductionPipelineCard } from '@/components/admin/dashboard/production-pipeline';
import { MaterialHealthCard } from '@/components/admin/dashboard/material-health-card';
import { DashboardTabs, type DashboardViewTab } from '@/components/admin/dashboard/dashboard-tabs';
import { ExecutiveRevenueChart } from '@/components/admin/dashboard/executive-revenue-chart';
import { ActivityFeed } from '@/components/admin/dashboard/activity-feed';
import { AlertStrip, CardLink, DashCard, DonutChart, KpiTile, StatStrip } from '@/components/admin/dashboard/dash-ui';
import { WorkshopCatalogHub, type WorkshopCatalogItem } from '@/components/admin/dashboard/workshop-catalog-hub';
import { HotTrendList } from '@/components/admin/dashboard/hot-trend-list';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getCategoryDisplayName } from '@/lib/categories';
import { buildExecutiveDemoMetrics, DEMO_SCENARIOS, DEMO_SCENARIO_LABELS, resolveDemoScenario, type DemoScenario } from '@/lib/executive-demo-data';
import { FILAMENT_LOW_STOCK_PCT, formatVndCompact } from '@/lib/executive-metrics';
import { productImagePublicUrl } from '@/lib/storage/product-image-url';
import { getExecutiveBusinessMetrics, getFinancialMetrics, getOperationalMetrics } from '@/services/dashboard.service';
import { listCatalogProducts } from '@/services/product-onboarding.service';
import { listCategories } from '@/services/product.service';
import { getHotTrendItems } from '@/services/trend-hunter.service';
import { BUSINESS_MODE } from '@/config/business-mode';

const kg = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const ROLE_LABEL: Record<string, string> = { OWNER: 'Chủ xưởng', STAFF: 'Nhân viên xưởng' };

// Dev-only banner: makes it impossible to mistake demo numbers for real ones.
function DemoBanner({ scenario }: { scenario: DemoScenario }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between">
      <p><span className="font-semibold">DỮ LIỆU GIẢ</span> — kịch bản “{DEMO_SCENARIO_LABELS[scenario]}”. Chỉ có ở <code>npm run dev</code>, không đọc database.</p>
      <div className="flex flex-wrap gap-2">
        {DEMO_SCENARIOS.map((option) => (
          <Link key={option} href={`/basaadmin/dashboard?tab=business&demo=${option}`} aria-current={option === scenario ? 'page' : undefined} className={option === scenario ? 'font-semibold underline' : 'underline-offset-2 hover:underline'}>
            {DEMO_SCENARIO_LABELS[option]}
          </Link>
        ))}
        <Link href="/basaadmin/dashboard?tab=business" className="underline-offset-2 hover:underline">Thoát demo</Link>
      </div>
    </div>
  );
}

/**
 * Tab Mẫu In Đang Bán (Active Catalog Hub).
 * MẶC ĐỊNH: Chỉ tải và hiển thị danh mục & các mẫu in đang bán.
 */
async function CatalogTab({ role }: { role: string }) {
  const [catalog, categoriesResult] = await Promise.all([
    listCatalogProducts({
      limit: 100,
      sort: 'updated_desc',
    }).catch((error: unknown) => {
      console.error('[DASHBOARD_CATALOG_FAILED]', error instanceof Error ? error.message : error);
      return { page: 1, limit: 100, hasNext: false, items: [], statusCounts: { ACTIVE: 0, DRAFT: 0, ARCHIVED: 0 } };
    }),
    listCategories({ limit: 100 }).catch((error: unknown) => {
      console.error('[DASHBOARD_CATEGORIES_FAILED]', error instanceof Error ? error.message : error);
      return { items: [], total: 0 };
    }),
  ]);

  const categories = categoriesResult.items.map((category) => ({
    id: category.id,
    label: getCategoryDisplayName(category, 'vi'),
    slug: category.slug,
  }));

  const initialItems: WorkshopCatalogItem[] = catalog.items.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    status: item.status,
    basePrice: item.basePrice,
    categoryId: item.categoryId ?? null,
    categoryName: item.categoryName,
    categorySlug: item.categorySlug,
    coverUrl: productImagePublicUrl(item.coverStoragePath),
    printLocalPath: item.printLocalPath,
    printDriveUrl: item.printDriveUrl,
    licenseSourceUrl: item.licenseSourceUrl,
    updatedAt: item.updatedAt,
  }));

  return (
    <WorkshopCatalogHub
      initialItems={initialItems}
      categories={categories}
      statusCounts={catalog.statusCounts}
      role={role}
    />
  );
}

async function BusinessTab({ demo }: { demo: DemoScenario | null }) {
  const metrics = demo ? buildExecutiveDemoMetrics(demo) : await getExecutiveBusinessMetrics();
  const days = metrics.dailyTrends30d;
  const revenueSeries = days.map((day) => day.revenue);
  const orderSeries = days.map((day) => day.orderCount);
  const aovSeries = days.map((day) => (day.orderCount > 0 ? Math.round(day.revenue / day.orderCount) : 0));
  const total = revenueSeries.reduce((sum, value) => sum + value, 0);
  const best = days.reduce<(typeof days)[number] | null>((top, day) => (!top || day.revenue > top.revenue ? day : top), null);
  const weekend = days.filter((day) => day.isWeekend).reduce((sum, day) => sum + day.revenue, 0);
  const merchandise = metrics.categoryRevenue.reduce((sum, row) => sum + row.revenue, 0);
  const lowFilament = metrics.filamentStock.filter((row) => row.isLow).length;

  return (
    <>
      {demo ? <DemoBanner scenario={demo} /> : null}
      <section aria-label="Chỉ số chính" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Doanh thu đơn hàng shop" value={formatVndCompact(metrics.revenue30d.current)} pct={metrics.revenue30d.pctChange} trend={revenueSeries} icon={<Wallet />} hint="30 ngày, không gồm đơn huỷ/hoàn tiền" />
        <KpiTile label="Đơn hàng" value={String(metrics.orders30d.current)} pct={metrics.orders30d.pctChange} trend={orderSeries} icon={<Receipt />} />
        <KpiTile label="Giá trị TB / đơn" value={formatVndCompact(metrics.aov30d.current)} pct={metrics.aov30d.pctChange} trend={aovSeries} icon={<Coins />} />
        <KpiTile label="Nhựa đã dùng" value={`${kg.format(metrics.filamentUsedGrams30d.current / 1000)} kg`} pct={metrics.filamentUsedGrams30d.pctChange} icon={<Layers />} hint="Theo sổ kho, gồm cả job lỗi/in lại" />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DashCard className="lg:col-span-2" title="Doanh thu theo ngày" subtitle="30 ngày gần nhất · cột đậm là thứ 7 / chủ nhật">
          <div className="flex flex-col gap-4">
            <StatStrip items={[
              { label: 'Hôm nay', value: formatVndCompact(days[days.length - 1]?.revenue ?? 0) },
              { label: 'Ngày cao nhất', value: best && best.revenue > 0 ? `${formatVndCompact(best.revenue)} · ${best.dayLabel}` : '—' },
              { label: 'Trung bình / ngày', value: formatVndCompact(days.length ? Math.round(total / days.length) : 0) },
              { label: 'Cuối tuần chiếm', value: total > 0 ? `${Math.round((weekend / total) * 100)}%` : '—' },
            ]} />
            <ExecutiveRevenueChart points={days} />
          </div>
        </DashCard>

        <DashCard title="Doanh thu theo danh mục" subtitle="Giá trị hàng hoá trước giảm giá, chưa gồm ship/COD/VAT">
          <DonutChart
            slices={metrics.categoryRevenue.map((row) => ({ label: row.categoryName, value: row.revenue }))}
            centerLabel="Tổng hàng hoá"
            centerValue={formatVndCompact(merchandise)}
            formatValue={formatVndCompact}
            emptyText="Chưa có đơn hàng shop trong 30 ngày qua — tỉ trọng theo danh mục sẽ hiện ở đây."
          />
        </DashCard>
      </div>

      {lowFilament ? (
        <AlertStrip href="/basaadmin/materials" linkLabel="Xem kho nhựa">
          {lowFilament}/{metrics.filamentStock.length} loại nhựa đang dưới ngưỡng {FILAMENT_LOW_STOCK_PCT}% — cần đặt thêm cuộn.
        </AlertStrip>
      ) : null}
    </>
  );
}

async function OperationsTab({ isOwner, now }: { isOwner: boolean; now: string }) {
  const [operational, financial, hotTrends] = await Promise.all([
    getOperationalMetrics(),
    isOwner ? getFinancialMetrics() : Promise.resolve(null),
    // ADR-0064: never let the Trend Radar card break the dashboard (e.g. trend migrations not applied yet).
    getHotTrendItems(5).catch((error: unknown) => {
      console.error('[DASHBOARD_HOT_TRENDS_FAILED]', error instanceof Error ? error.message : error);
      return null;
    }),
  ]);
  const orderSeries = operational.dailyOrderTrends.map((day) => day.orderCount);
  const orders14 = orderSeries.reduce((sum, value) => sum + value, 0);
  const busiest = operational.dailyOrderTrends.reduce<(typeof operational.dailyOrderTrends)[number] | null>((top, day) => (!top || day.orderCount > top.orderCount ? day : top), null);

  return (
    <>
      <section aria-label="Chỉ số vận hành" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {/* ADR-0066: quote-only mode hides shop orders, production and ready-stock tiles (data is untouched). */}
        {BUSINESS_MODE.orders ? (
          <>
            <KpiTile label="Đơn hàng hôm nay" value={operational.ordersToday} icon={<ShoppingBag />} trend={orderSeries} hint="14 ngày gần nhất" />
            <KpiTile label="Đơn đang chờ xử lý" value={operational.pendingOrders} icon={<ClipboardList />} tone={operational.pendingOrders > 0 ? 'warning' : 'success'} hint={operational.pendingOrders > 0 ? 'Bấm để xử lý' : 'Không có đơn chờ'} href="/basaadmin/orders" />
          </>
        ) : null}
        <KpiTile label="Yêu cầu in đang mở" value={operational.customRequestsOpen} icon={<MessageSquareText />} hint="Mới, đang xem, chờ báo giá" href="/basaadmin/custom-requests" />
        {BUSINESS_MODE.printJobs ? (
          <KpiTile label="Việc in đang chạy" value={operational.printJobsActive} icon={<Printer />} hint="Chờ in, đang in, kiểm tra" href="/basaadmin/print-jobs" />
        ) : null}
        {BUSINESS_MODE.readyStock ? (
          <KpiTile label="Hàng có sẵn sắp hết" value={operational.lowStockCount} icon={operational.lowStockCount > 0 ? <AlertTriangle /> : <PackageOpen />} tone={operational.lowStockCount > 0 ? 'danger' : 'success'} hint={operational.lowStockCount > 0 ? 'Cần in thêm' : 'Kho ổn'} href="/basaadmin/product-inventory" />
        ) : null}
        {financial ? (
          <KpiTile label="Doanh thu hôm nay" value={`${financial.revenueToday.toLocaleString('vi-VN')}đ`} icon={<Wallet />} trend={financial.dailyRevenueTrends.map((day) => day.revenue)} hint="14 ngày gần nhất" />
        ) : null}
      </section>
      {!isOwner ? (
        <p className="text-xs text-muted-foreground">Số liệu doanh thu/lợi nhuận chỉ hiển thị cho OWNER.</p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DashCard className="lg:col-span-2" title={financial ? 'Doanh thu & sản lượng' : 'Sản lượng đơn'} subtitle="14 ngày gần nhất · rê chuột vào cột để xem chi tiết">
          <div className="flex flex-col gap-4">
            <StatStrip items={[
              { label: 'Hôm nay', value: `${operational.ordersToday} đơn` },
              { label: 'Tổng 14 ngày', value: `${orders14} đơn` },
              { label: 'Trung bình / ngày', value: `${kg.format(orderSeries.length ? orders14 / orderSeries.length : 0)} đơn` },
              { label: 'Ngày nhiều đơn nhất', value: busiest && busiest.orderCount > 0 ? `${busiest.orderCount} · ${busiest.dayLabel}` : '—' },
            ]} />
            <RevenueOrdersChart orderTrends={operational.dailyOrderTrends} revenueTrends={financial?.dailyRevenueTrends} />
          </div>
        </DashCard>

        <DashCard title="Cần xử lý ngay" subtitle="Đơn mới và yêu cầu in đang chờ, mới nhất trước" bodyClassName="px-0 pb-0 sm:px-0">
          <ActivityFeed items={operational.actionableItems} now={now} />
        </DashCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DashCard title="Phễu vận hành xưởng" subtitle="Việc in và yêu cầu in theo từng bước">
          <ProductionPipelineCard productionPipeline={operational.productionPipeline} customRequestPipeline={operational.customRequestPipeline} />
        </DashCard>
        <DashCard title="Sức khỏe kho nhựa" subtitle="Cuộn đang dùng, theo mức còn lại" action={<CardLink href="/basaadmin/materials">Xem kho nhựa</CardLink>}>
          <MaterialHealthCard materialHealth={operational.materialHealth} />
        </DashCard>
      </div>

      <DashCard title="Mẫu đang nóng" subtitle="Trend Radar · lượt tải tăng mỗi ngày (7 ngày gần nhất)" action={<CardLink href="/basaadmin/trend-hunter">Mở Săn mẫu Trend</CardLink>}>
        <HotTrendList items={hotTrends} />
      </DashCard>
    </>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams?: Promise<{ tab?: string | string[]; demo?: string | string[] }> }) {
  const { role } = await requireAdmin();
  const params = await searchParams;
  const isOwner = role === 'OWNER';
  const rawTab = typeof params?.tab === 'string' ? params.tab : Array.isArray(params?.tab) ? params.tab[0] : undefined;

  // ADR-0011 boundary #2: STAFF can never resolve to 'business', whatever ?tab= says.
  let activeTab: DashboardViewTab = 'catalog';
  if (rawTab === 'business' && isOwner) {
    activeTab = 'business';
  } else if (rawTab === 'operations') {
    activeTab = 'operations';
  } else {
    activeTab = 'catalog';
  }

  // `next dev` + OWNER only; null everywhere else (Preview/Production run with NODE_ENV=production).
  const demo = resolveDemoScenario(params?.demo, { nodeEnv: process.env.NODE_ENV, role });
  const now = new Date();

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Mẫu In Xưởng</h1>
          <p className="text-xs text-muted-foreground">
            {ROLE_LABEL[role] ?? role} · Quản lý mẫu in đang bán, cập nhật giá và file in cho máy
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DashboardTabs active={activeTab} isOwner={isOwner} />
        </div>
      </div>

      {activeTab === 'business' && isOwner
        ? await BusinessTab({ demo })
        : activeTab === 'operations'
          ? await OperationsTab({ isOwner, now: now.toISOString() })
          : await CatalogTab({ role })}
    </div>
  );
}
