import { combineReducers } from "redux";
import { hospitalReducer, salesExecutiveReducer, authReducer, scellcareLeadReducer, payoutReducer, pregenReducer, transvidanReducer, roleReducer, userReducer, dashboardReducer, leadDashboardReducer, pregenCountSummaryReducer, notificationReducer } from "@/redux/Reducer/reducer";

export const rootReducer = combineReducers({
  hospital: hospitalReducer,
  salesExecutive: salesExecutiveReducer,
  auth: authReducer,
  scellcare: scellcareLeadReducer,
  payouts: payoutReducer,
  role: roleReducer,
  user: userReducer,
  pregen: pregenReducer,
  transvidan: transvidanReducer,
  dashboard: dashboardReducer,
  leadDashboard: leadDashboardReducer,
  pregenCountSummary: pregenCountSummaryReducer,
  notification: notificationReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

