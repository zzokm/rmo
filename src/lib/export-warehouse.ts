'use client';

export interface WarehouseExportOptions {
  filename?: string;
  format?: 'csv' | 'json';
}

export function exportWarehouseDemandForecast(options: WarehouseExportOptions = {}) {
  const format = options.format || 'csv';
  const filename = options.filename || `Warehouse_Demand_Planning_Forecast_Q4_2026.${format}`;

  const rows = [
    {
      sku: 'SKU-001',
      name: 'Alpine Shell',
      category: 'Apparel',
      branch: 'Denver HQ',
      currentStock: 45,
      reservedStock: 10,
      forecastedDemandUnits: 140,
      suggestedReorderUnits: 105,
      unitCost: 65.0,
      projectedRevenue: 14280.0,
      leadTimeDays: 14,
      confidenceScore: 0.88,
    },
    {
      sku: 'SKU-002',
      name: 'Trail Pack',
      category: 'Equipment',
      branch: 'Denver HQ',
      currentStock: 32,
      reservedStock: 8,
      forecastedDemandUnits: 95,
      suggestedReorderUnits: 71,
      unitCost: 80.0,
      projectedRevenue: 12112.5,
      leadTimeDays: 21,
      confidenceScore: 0.82,
    },
    {
      sku: 'SKU-003',
      name: 'Summit Boots',
      category: 'Footwear',
      branch: 'Boulder Outpost',
      currentStock: 18,
      reservedStock: 0,
      forecastedDemandUnits: 65,
      suggestedReorderUnits: 47,
      unitCost: 95.0,
      projectedRevenue: 9945.0,
      leadTimeDays: 28,
      confidenceScore: 0.79,
    },
    {
      sku: 'SKU-004',
      name: 'Glacier Goggles',
      category: 'Equipment',
      branch: 'Aspen Hub',
      currentStock: 60,
      reservedStock: 0,
      forecastedDemandUnits: 80,
      suggestedReorderUnits: 20,
      unitCost: 35.0,
      projectedRevenue: 5780.0,
      leadTimeDays: 10,
      confidenceScore: 0.91,
    },
    {
      sku: 'SKU-005',
      name: 'Trekking Poles Ultra',
      category: 'Equipment',
      branch: 'Denver HQ',
      currentStock: 80,
      reservedStock: 0,
      forecastedDemandUnits: 110,
      suggestedReorderUnits: 30,
      unitCost: 28.0,
      projectedRevenue: 6077.5,
      leadTimeDays: 14,
      confidenceScore: 0.85,
    },
    {
      sku: 'SKU-006',
      name: 'Expedition 4-Season Tent',
      category: 'Equipment',
      branch: 'Aspen Hub',
      currentStock: 12,
      reservedStock: 0,
      forecastedDemandUnits: 35,
      suggestedReorderUnits: 23,
      unitCost: 240.0,
      projectedRevenue: 14280.0,
      leadTimeDays: 35,
      confidenceScore: 0.86,
    },
    {
      sku: 'SKU-007',
      name: 'Technical Base Layer',
      category: 'Apparel',
      branch: 'Boulder Outpost',
      currentStock: 95,
      reservedStock: 0,
      forecastedDemandUnits: 180,
      suggestedReorderUnits: 85,
      unitCost: 32.0,
      projectedRevenue: 11475.0,
      leadTimeDays: 12,
      confidenceScore: 0.93,
    },
    {
      sku: 'SKU-008',
      name: 'All-Weather Mountain Parka',
      category: 'Apparel',
      branch: 'Denver HQ',
      currentStock: 24,
      reservedStock: 0,
      forecastedDemandUnits: 70,
      suggestedReorderUnits: 46,
      unitCost: 115.0,
      projectedRevenue: 14280.0,
      leadTimeDays: 20,
      confidenceScore: 0.84,
    },
  ];

  let fileContent = '';
  let mimeType = '';

  if (format === 'json') {
    fileContent = JSON.stringify(
      {
        exportSource: 'RMO Sales & Revenue Operations (S&RO)',
        module: 'Warehouse Demand Forecasting & Replenishment Sync',
        generatedAt: new Date().toISOString(),
        fiscalPeriod: 'Q4 2026 (Nov–Dec)',
        currency: 'USD',
        totalProjectedRevenue: 88230.0,
        forecastRecords: rows,
      },
      null,
      2
    );
    mimeType = 'application/json';
  } else {
    const headers = Object.keys(rows[0]).join(',');
    const csvLines = rows.map((r) => Object.values(r).join(','));
    fileContent = [headers, ...csvLines].join('\n');
    mimeType = 'text/csv';
  }

  if (typeof window !== 'undefined') {
    const blob = new Blob([fileContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return rows.length;
}
