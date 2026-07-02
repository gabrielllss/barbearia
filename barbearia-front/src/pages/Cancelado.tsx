import { useNavigate } from "react-router-dom";

export default function Cancelado() {
  const navigate = useNavigate();

  return (
    <div className="page-panel">
      <h1 className="section-title">Pagamento cancelado</h1>
      <div className="card">
        <p>Não se preocupe. Você pode tentar agendar novamente ou escolher outro horário.</p>
        <button className="button-secondary" style={{ marginTop: 24 }} onClick={() => navigate("/")}>
          Voltar ao agendamento
        </button>
      </div>
    </div>
  );
}
