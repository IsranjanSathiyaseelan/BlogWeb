import { Outlet } from "react-router-dom";
import Footer from "../common/footer/Footer";
import Navbar from "../common/navbar/Navbar";
import "../common/navbar/Navbar.css";
import "../common/footer/Footer.css";

const MainLayout = () => (
  <div className="app">
    <a className="skip-link" href="#page-content">Skip to content</a>
    <Navbar />
    <main className="app-main" id="page-content" tabIndex={-1}>
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default MainLayout;
