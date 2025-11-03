// Settings API - Exports all settings-related APIs
export * from './hospital';
export * from './salesExecutive';

import { hospitalApi } from './hospital';
import { salesExecutiveApi } from './salesExecutive';

export const settingsApi = {
  hospital: hospitalApi,
  salesExecutive: salesExecutiveApi,
};
