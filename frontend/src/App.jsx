import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Layout from "./components/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import VehicleDetails from "./pages/VehicleDetails.jsx";
import Upload from "./pages/Upload.jsx";
import Investigation from "./pages/Investigation.jsx";
import Analytics from "./pages/Analytics.jsx";
import AddVehicle from "./pages/AddVehicle.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/vehicles" element={<VehicleDetails />} />
            <Route path="/vehicles/new" element={<AddVehicle />} />
            <Route path="/vehicles/:id" element={<VehicleDetails />} />
            <Route path="/investigation" element={<Investigation />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </Layout>
    </BrowserRouter>
  );
}
