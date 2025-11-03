import { combineReducers } from "redux";
import { hospitalReducer, salesExecutiveReducer, authReducer, scellcareLeadReducer } from "@/redux/Reducer/reducer";

export const rootReducer = combineReducers({
  hospital: hospitalReducer,
  salesExecutive: salesExecutiveReducer,
  auth: authReducer,
  scellcare: scellcareLeadReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

