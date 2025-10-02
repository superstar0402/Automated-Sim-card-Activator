export interface CsvRow {
  sim_serial_number: string;
  soc_plan_code: string;
}

export const parseCSV = (content: string): CsvRow[] => {
  const lines = content.trim().split('\n');

  if (lines.length === 0) {
    throw new Error('CSV file is empty');
  }

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

  const simIndex = headers.findIndex(h => h.includes('sim') && h.includes('serial'));
  const socIndex = headers.findIndex(h => h.includes('soc') || h.includes('plan'));

  if (simIndex === -1 || socIndex === -1) {
    throw new Error('CSV must contain SIM_SERIAL_NUMBER and SOC_PLAN_CODE columns');
  }

  const rows: CsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());

    if (values.length >= 2 && values[simIndex] && values[socIndex]) {
      rows.push({
        sim_serial_number: values[simIndex],
        soc_plan_code: values[socIndex]
      });
    }
  }

  return rows;
};

export const generateResultsCSV = (activations: Array<{
  sim_serial_number: string;
  soc_plan_code: string;
  generated_phone_number: string | null;
  status: string;
  error_message?: string | null;
}>): string => {
  const headers = 'SIM_SERIAL_NUMBER,SOC_PLAN_CODE,GENERATED_PHONE_NUMBER,STATUS,ERROR_MESSAGE';
  const rows = activations.map(a =>
    `${a.sim_serial_number},${a.soc_plan_code},${a.generated_phone_number || 'N/A'},${a.status},${a.error_message || ''}`
  );

  return [headers, ...rows].join('\n');
};
