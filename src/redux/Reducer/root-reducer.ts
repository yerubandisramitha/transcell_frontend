import { combineReducers } from "redux";
import { hospitalReducer, salesExecutiveReducer, authReducer, scellcareLeadReducer, payoutReducer, pregenReducer,roleReducer } from "@/redux/Reducer/reducer";

export const rootReducer = combineReducers({
  hospital: hospitalReducer,
  salesExecutive: salesExecutiveReducer,
  auth: authReducer,
  scellcare: scellcareLeadReducer,
  payouts: payoutReducer,
  role: roleReducer,
  pregen: pregenReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

