export const simulateActivation = async (
  simSerialNumber: string,
  socPlanCode: string
): Promise<{ success: boolean; phoneNumber?: string; error?: string }> => {
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 2000));

  const successRate = 0.85;
  const isSuccess = Math.random() < successRate;

  if (isSuccess) {
    const areaCode = '787';
    const prefix = Math.floor(200 + Math.random() * 799);
    const lineNumber = Math.floor(1000 + Math.random() * 8999);
    const phoneNumber = `${areaCode}-${prefix}-${lineNumber}`;

    return {
      success: true,
      phoneNumber
    };
  } else {
    const errors = [
      'Invalid SIM serial number',
      'SOC plan code not found',
      'Network timeout',
      'SIM already activated',
      'Plan not available in region'
    ];

    return {
      success: false,
      error: errors[Math.floor(Math.random() * errors.length)]
    };
  }
};
