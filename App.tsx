import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { configured } from "./supabase";
import Home from "./pages/Home";
import ModPage from "./pages/ModPage";
import Login from "./pages/Login";
import Submit from "./pages/Submit";
import Admin from "./pages/Admin";

export default function App() {
  const { user, isAdmin, signOut } = useAuth();

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">✈</span> FS-port-addons
        </Link>
        <nav>
          <NavLink to="/" end>Mods</NavLink>
          <NavLink to="/submit">Submit a mod</NavLink>
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <button className="link-btn" onClick={signOut}>Sign out</button>
          ) : (
            <NavLink to="/login">Sign in</NavLink>
          )}
        </nav>
      </header>

      {!configured && (
        <div className="banner">
          Supabase isn't configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).
        </div>
      )}

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mod/:slug" element={<ModPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<p>Page not found. <Link to="/">Back to all mods</Link></p>} />
        </Routes>
      </main>

      <footer className="footer">
        FS-port-addons · Unofficial community add-ons for Microsoft Flight Simulator 2024. Not affiliated with Microsoft or Asobo Studio.
      </footer>
    </>
  );
}
