// Main API Export - Central point for all API calls
export * from './config';
export * from './user';
export * from './settings';
export * from './scellcare';

import { authApi, loginUser } from './user';
import { settingsApi, hospitalApi, salesExecutiveApi } from './settings';
import { scellcareLeadApi } from './scellcare';

// Main API object with all modules (new structure)
export const api = {
  auth: authApi,
  settings: settingsApi,
  scellcare: scellcareLeadApi,
  // Legacy flat structure for backward compatibility
  login: loginUser,
  hospital: hospitalApi,
  salesExecutive: salesExecutiveApi,
};

// Default export
export default api;

// For backward compatibility, export individual APIs
export { authApi, settingsApi, scellcareLeadApi };
