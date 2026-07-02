import { BrowserRouter, NavLink, Routes, Route } from "react-router-dom";

import Agendamento from "./pages/Agendamento";
import Sucesso from "./pages/Sucesso";
import Cancelado from "./pages/Cancelado";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="app-header">
          <div>
            <p className="brand-title">Barbearia ADS</p>
            <p className="brand-subtitle">Agende seu corte e pague de forma simples.</p>
          </div>

          <nav className="nav-links">
            <NavLink end to="/" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
              Agendar
            </NavLink>
          </nav>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Agendamento />} />
            <Route path="/sucesso" element={<Sucesso />} />
            <Route path="/cancelado" element={<Cancelado />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
