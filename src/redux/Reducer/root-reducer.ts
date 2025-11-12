import { combineReducers } from "redux";
import { hospitalReducer, salesExecutiveReducer, authReducer, scellcareLeadReducer, payoutReducer } from "@/redux/Reducer/reducer";

export const rootReducer = combineReducers({
  hospital: hospitalReducer,
  salesExecutive: salesExecutiveReducer,
  auth: authReducer,
  scellcare: scellcareLeadReducer,
  payouts: payoutReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

