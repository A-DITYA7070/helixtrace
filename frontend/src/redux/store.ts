// RTK store — global state; all slices are registered here
// Business logic must not reside in components; use services/ for API calls
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import userReducer from './slices/userSlice';
import workspaceReducer from './slices/workspaceSlice';
import scaReducer from './slices/scaSlice';
import sbomReducer from './slices/sbomSlice';
import dependencyGraphReducer from './slices/dependencyGraphSlice';
import vulnerabilityReducer from './slices/vulnerabilitySlice';
import reportingReducer from './slices/reportingSlice';
import notificationReducer from './slices/notificationSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    workspace: workspaceReducer,
    sca: scaReducer,
    sbom: sbomReducer,
    dependencyGraph: dependencyGraphReducer,
    vulnerability: vulnerabilityReducer,
    reporting: reportingReducer,
    notification: notificationReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
