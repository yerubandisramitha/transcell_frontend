import { combineReducers } from "redux";
import { hospitalReducer, salesExecutiveReducer, authReducer, scellcareLeadReducer, payoutReducer, pregenReducer,roleReducer, userReducer } from "@/redux/Reducer/reducer";

export const rootReducer = combineReducers({
  hospital: hospitalReducer,
  salesExecutive: salesExecutiveReducer,
  auth: authReducer,
  scellcare: scellcareLeadReducer,
  payouts: payoutReducer,
  role: roleReducer,
  user: userReducer,
  pregen: pregenReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

