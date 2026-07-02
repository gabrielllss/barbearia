import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api, clearAuthToken, decodeJwtRole, saveAuthToken } from "../services/api";

type Cliente = {
  id: number;
  nome: string;
  email: string;
  telefone: string;
};

type Servico = {
  id: number;
  nome: string;
  preco: number | string;
};

type Profissional = {
  id: number;
  nome: string;
  especialidade?: string | null;
};

type AgendamentoData = {
  id: number;
  profissionalId: number;
  dataHora: string;
  status?: string;
  cliente?: Cliente;
  profissional?: Profissional;
  servico?: Servico;
};

type ClienteForm = {
  nome: string;
  email: string;
  telefone: string;
};

type ServicoForm = {
  nome: string;
  preco: string;
};

type ProfissionalForm = {
  nome: string;
  especialidade: string;
};

type AuthForm = {
  email: string;
  senha: string;
};

function getNextDays(days = 7) {
  const options: string[] = [];
  const now = new Date();
  for (let i = 1; i <= days; i += 1) {
    const next = new Date(now);
    next.setDate(now.getDate() + i);
    options.push(next.toISOString().slice(0, 10));
  }
  return options;
}

function makeTimeSlots(start = "09:00", end = "19:00", stepMinutes = 30) {
  const slots: string[] = [];
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);

  const startDate = new Date(2000, 0, 1, startHour, startMinute);
  const endDate = new Date(2000, 0, 1, endHour, endMinute);

  let current = new Date(startDate);

  while (current <= endDate) {
    const hours = current.getHours().toString().padStart(2, "0");
    const minutes = current.getMinutes().toString().padStart(2, "0");
    slots.push(`${hours}:${minutes}`);
    current = new Date(current.getTime() + stepMinutes * 60 * 1000);
  }

  return slots;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export default function Agendamento() {
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [existingBookings, setExistingBookings] = useState<AgendamentoData[]>([]);
  const [selectedClienteId, setSelectedClienteId] = useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getNextDays()[0]);
  const [selectedTime, setSelectedTime] = useState("09:00");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [clienteForm, setClienteForm] = useState<ClienteForm>({ nome: "", email: "", telefone: "" });
  const [servicoForm, setServicoForm] = useState<ServicoForm>({ nome: "", preco: "" });
  const [profissionalForm, setProfissionalForm] = useState<ProfissionalForm>({ nome: "", especialidade: "" });
  const [authForm, setAuthForm] = useState<AuthForm>({ email: "admin@barbearia.com", senha: "Admin@123" });
  const [submitting, setSubmitting] = useState<"cliente" | "servico" | "profissional" | "auth" | null>(null);
  const [userRole, setUserRole] = useState<number | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const timeSlots = useMemo(() => makeTimeSlots(), []);
  const dateOptions = useMemo(() => getNextDays(7), []);

  const loadDashboardData = async () => {
    try {
      setInitializing(true);
      const [clientesResult, profissionaisResult, servicosResult, agendamentosResult] = await Promise.allSettled([
        api.get("/clientes"),
        api.get("/profissionais"),
        api.get("/servicos"),
        api.get("/agendamentos")
      ]);

      const clientesData = clientesResult.status === "fulfilled" ? asArray<Cliente>(clientesResult.value.data) : [];
      const profissionaisData = profissionaisResult.status === "fulfilled" ? asArray<Profissional>(profissionaisResult.value.data) : [];
      const servicosData = servicosResult.status === "fulfilled" ? asArray<Servico>(servicosResult.value.data) : [];
      const agendamentosData = agendamentosResult.status === "fulfilled" ? asArray<AgendamentoData>(agendamentosResult.value.data) : [];

      setClientes(clientesData);
      setProfissionais(profissionaisData);
      setServicos(servicosData);
      setExistingBookings(agendamentosData);

      if (!selectedClienteId && clientesData[0]) {
        setSelectedClienteId(clientesData[0].id);
      }
      if (!selectedServiceId && servicosData[0]) {
        setSelectedServiceId(servicosData[0].id);
      }
      if (!selectedProfessionalId && profissionaisData[0]) {
        setSelectedProfessionalId(profissionaisData[0].id);
      }
    } catch (err) {
      console.error("Erro ao carregar dados da barbearia:", err);
      setError(err instanceof Error ? err.message : "Erro ao carregar dados da barbearia.");
    } finally {
      setInitializing(false);
    }
  };

  useEffect(() => {
    const token = window.localStorage.getItem("barbearia-auth-token");
    if (token) {
      const role = decodeJwtRole(token);
      setUserRole(role);
      setIsAuthenticated(true);
    }

    void loadDashboardData();
  }, []);

  const selectedService = useMemo(
    () => servicos.find((servico) => servico.id === selectedServiceId) ?? servicos[0] ?? null,
    [servicos, selectedServiceId]
  );

  const selectedProfessional = useMemo(
    () => profissionais.find((profissional) => profissional.id === selectedProfessionalId) ?? profissionais[0] ?? null,
    [profissionais, selectedProfessionalId]
  );

  const canCreateService = isAuthenticated && (userRole ?? 0) >= 2;
  const canCreateProfessional = isAuthenticated && (userRole ?? 0) >= 3;
  const canSeeTodayBookings = isAuthenticated && (userRole ?? 0) >= 2;
  const authLabel = userRole === 3 ? "Admin" : userRole === 2 ? "Profissional" : userRole === 1 ? "Cliente" : "Visitante";

  const formattedPrice = useMemo(() => {
    if (!selectedService) return "R$ 0,00";
    const value = typeof selectedService.preco === "number" ? selectedService.preco : Number(selectedService.preco);
    return Number.isFinite(value) ? `R$ ${value.toFixed(2).replace(".", ",")}` : "R$ 0,00";
  }, [selectedService]);

  const slotTaken = useMemo(() => {
    if (!selectedDate || !selectedTime || !selectedProfessionalId) return false;
    const target = new Date(`${selectedDate}T${selectedTime}:00`).getTime();

    return existingBookings.some((booking) => {
      const bookingTime = new Date(booking.dataHora).getTime();
      return booking.profissionalId === selectedProfessionalId && bookingTime === target;
    });
  }, [existingBookings, selectedDate, selectedTime, selectedProfessionalId]);

  const todayBookings = useMemo(() => {
    const begin = new Date();
    begin.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    return existingBookings.filter((booking) => {
      const date = new Date(booking.dataHora);
      return date >= begin && date <= end;
    });
  }, [existingBookings]);

  async function agendar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedClienteId) {
      setError("Cadastre um cliente antes de abrir o pagamento.");
      return;
    }

    if (!selectedServiceId || !selectedProfessionalId) {
      setError("Selecione um serviço e um profissional para continuar.");
      return;
    }

    if (!selectedDate || !selectedTime) {
      setError("Escolha um dia e horário válidos.");
      return;
    }

    if (slotTaken) {
      setError("Este horário já está reservado para o profissional escolhido.");
      return;
    }

    try {
      setError(null);
      setSuccess(null);
      setLoading(true);

      const response = await api.post("/checkout", {
        clienteId: selectedClienteId,
        profissionalId: selectedProfessionalId,
        servicoId: selectedServiceId,
        dataHora: `${selectedDate}T${selectedTime}:00`,
      });

      const url = response?.data?.url;
      if (!url || typeof url !== "string") {
        throw new Error("Não foi possível obter a URL de pagamento.");
      }

      const checkoutUrl = url.startsWith("http") ? url : `${window.location.origin}${url}`;
      window.location.href = checkoutUrl;
    } catch (err) {
      console.error("Erro ao iniciar pagamento:", err);
      setError(err instanceof Error ? err.message : "Erro ao iniciar pagamento.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCliente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSubmitting("cliente");
      setError(null);
      setSuccess(null);
      const created = await api.post("/clientes", clienteForm);
      const createdCliente = created.data as Cliente;
      setClientes((prev) => [...prev, createdCliente]);
      setSelectedClienteId(createdCliente.id);
      setClienteForm({ nome: "", email: "", telefone: "" });
      setSuccess(`Cliente ${createdCliente.nome} cadastrado com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao cadastrar cliente.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSubmitting("auth");
      setError(null);
      setSuccess(null);
      const response = await api.post("/auth/login", authForm);
      const token = response.data?.token as string | undefined;

      if (!token) {
        throw new Error("Token não retornado pelo servidor.");
      }

      saveAuthToken(token);
      const role = decodeJwtRole(token);
      setUserRole(role);
      setIsAuthenticated(true);
      setSuccess("Login realizado com sucesso.");
      void loadDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao fazer login.");
      clearAuthToken();
      setIsAuthenticated(false);
      setUserRole(null);
    } finally {
      setSubmitting(null);
    }
  }

  function handleLogout() {
    clearAuthToken();
    setIsAuthenticated(false);
    setUserRole(null);
    setSuccess("Sessão encerrada.");
  }

  async function handleCreateServico(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canCreateService) {
      setError("Acesso negado. Faça login como profissional ou admin para cadastrar serviços.");
      return;
    }

    try {
      setSubmitting("servico");
      setError(null);
      setSuccess(null);
      const created = await api.post("/servicos", {
        nome: servicoForm.nome,
        preco: Number(servicoForm.preco)
      });
      const createdServico = created.data as Servico;
      setServicos((prev) => [...prev, createdServico]);
      setSelectedServiceId(createdServico.id);
      setServicoForm({ nome: "", preco: "" });
      setSuccess(`Serviço ${createdServico.nome} cadastrado com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao cadastrar serviço.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleCreateProfissional(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canCreateProfessional) {
      setError("Acesso negado. Faça login como admin para cadastrar profissionais.");
      return;
    }

    try {
      setSubmitting("profissional");
      setError(null);
      setSuccess(null);
      const created = await api.post("/profissionais", {
        nome: profissionalForm.nome,
        especialidade: profissionalForm.especialidade || undefined
      });
      const createdProfissional = created.data as Profissional;
      setProfissionais((prev) => [...prev, createdProfissional]);
      setSelectedProfessionalId(createdProfissional.id);
      setProfissionalForm({ nome: "", especialidade: "" });
      setSuccess(`Profissional ${createdProfissional.nome} cadastrado com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao cadastrar profissional.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="page-panel">
      <div className="hero-card">
        <div>
          <p className="eyebrow">Sistema completo</p>
          <h1 className="section-title">Barbearia conectada à API em tempo real</h1>
          <p className="hero-copy">
            Cadastre clientes, serviços e profissionais, veja os agendamentos em aberto e finalize o pagamento com checkout integrado.
          </p>
        </div>
        <div className="hero-metrics">
          <div className="metric-card">
            <strong>{clientes.length}</strong>
            <span>Clientes</span>
          </div>
          <div className="metric-card">
            <strong>{profissionais.length}</strong>
            <span>Profissionais</span>
          </div>
          <div className="metric-card">
            <strong>{servicos.length}</strong>
            <span>Serviços</span>
          </div>
        </div>
      </div>

      {error ? <div className="alert">{error}</div> : null}
      {success ? <div className="success">{success}</div> : null}

      <div className="card auth-card">
        <div className="field-group">
          <h3>{isAuthenticated ? `Conectado como ${authLabel}` : "Acesso do painel"}</h3>
          <p className="summary-label">
            {isAuthenticated
              ? "Você pode criar serviços e/ou profissionais conforme seu perfil."
              : "Entre como admin ou profissional para liberar os cadastros."}
          </p>
        </div>

        {!isAuthenticated ? (
          <form className="field-group auth-form" onSubmit={handleLogin}>
            <input className="input" type="email" placeholder="E-mail" value={authForm.email} onChange={(event) => setAuthForm((prev) => ({ ...prev, email: event.target.value }))} required />
            <input className="input" type="password" placeholder="Senha" value={authForm.senha} onChange={(event) => setAuthForm((prev) => ({ ...prev, senha: event.target.value }))} required />
            <div className="inline-actions">
              <button className="button-primary" type="submit" disabled={submitting === "auth"}>
                {submitting === "auth" ? "Entrando..." : "Entrar"}
              </button>
              <button className="button-secondary" type="button" onClick={() => { setAuthForm({ email: "admin@barbearia.com", senha: "Admin@123" }); }}>
                Admin rápido
              </button>
              <button className="button-secondary" type="button" onClick={() => { setAuthForm({ email: "profissional@barbearia.com", senha: "Profissional@123" }); }}>
                Profissional rápido
              </button>
              <button className="button-secondary" type="button" onClick={() => { setAuthForm({ email: "cliente@barbearia.com", senha: "Cliente@123" }); }}>
                Cliente rápido
              </button>
            </div>
          </form>
        ) : (
          <div className="inline-actions">
            <span className="status-badge">{authLabel} autenticado</span>
            <button className="button-secondary" type="button" onClick={handleLogout}>
              Sair
            </button>
          </div>
        )}
      </div>

      <div className="card grid-2">
        <form className="field-group" onSubmit={agendar}>
          <div className="field-group">
            <label htmlFor="cliente">Cliente</label>
            <select
              id="cliente"
              className="select"
              value={selectedClienteId ?? ""}
              onChange={(event) => setSelectedClienteId(Number(event.target.value))}
              disabled={initializing || clientes.length === 0}
            >
              {clientes.length === 0 ? <option value="">Cadastre um cliente</option> : null}
              {clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.nome} · {cliente.email}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="service">Serviço</label>
            <select
              id="service"
              className="select"
              value={selectedServiceId ?? ""}
              onChange={(event) => setSelectedServiceId(Number(event.target.value))}
              disabled={initializing || servicos.length === 0}
            >
              {servicos.length === 0 ? <option value="">Cadastre um serviço</option> : null}
              {servicos.map((servico) => (
                <option key={servico.id} value={servico.id}>
                  {servico.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="professional">Profissional</label>
            <select
              id="professional"
              className="select"
              value={selectedProfessionalId ?? ""}
              onChange={(event) => setSelectedProfessionalId(Number(event.target.value))}
              disabled={initializing || profissionais.length === 0}
            >
              {profissionais.length === 0 ? <option value="">Cadastre um profissional</option> : null}
              {profissionais.map((profissional) => (
                <option key={profissional.id} value={profissional.id}>
                  {profissional.nome} {profissional.especialidade ? `· ${profissional.especialidade}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="selectedDate">Dia</label>
            <select
              id="selectedDate"
              className="select"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              disabled={initializing}
            >
              {dateOptions.map((date) => (
                <option key={date} value={date}>
                  {new Date(date).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="selectedTime">Horário</label>
            <select
              id="selectedTime"
              className="select"
              value={selectedTime}
              onChange={(event) => setSelectedTime(event.target.value)}
            >
              {timeSlots.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>

          {slotTaken ? <div className="alert">Este horário já está reservado para este profissional.</div> : null}

          <button type="submit" className="button-primary" disabled={loading || initializing || slotTaken || !selectedClienteId || !selectedServiceId || !selectedProfessionalId}>
            {loading ? "Redirecionando..." : "Agendar e pagar"}
          </button>
        </form>

        <div className="field-group">
          <div className="summary-card">
            <p className="summary-label">Resumo do agendamento</p>
            <h2>{selectedService?.nome ?? "Selecione um serviço"}</h2>
            <p>{selectedProfessional ? `Com ${selectedProfessional.nome}` : "Escolha um profissional"}</p>
            <div className="summary-row">
              <span className="summary-label">Preço</span>
              <span className="summary-value">{formattedPrice}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Data</span>
              <span className="summary-value">{new Date(`${selectedDate}T12:00:00`).toLocaleDateString("pt-BR")}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Horário</span>
              <span className="summary-value">{selectedTime}</span>
            </div>
          </div>

          <div className="field-group">
            <h3>{canSeeTodayBookings ? "Agendamentos de hoje" : "Próximos agendamentos"}</h3>
            {canSeeTodayBookings ? (
              todayBookings.length > 0 ? (
                <ul className="service-list">
                  {todayBookings.map((booking) => (
                    <li key={booking.id} className="service-item">
                      <h3>{booking.servico?.nome ?? "Serviço"}</h3>
                      <p>{booking.profissional?.nome ?? "Profissional"}</p>
                      <p className="summary-label">
                        {new Date(booking.dataHora).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="summary-label">Nenhum agendamento para hoje.</p>
              )
            ) : (
              <ul className="service-list">
                {existingBookings.slice(0, 5).map((booking) => (
                  <li key={booking.id} className="service-item">
                    <h3>{booking.servico?.nome ?? "Serviço"}</h3>
                    <p>{booking.profissional?.nome ?? "Profissional"}</p>
                    <p className="summary-label">
                      {new Date(booking.dataHora).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="card grid-3">
        <form className="field-group" onSubmit={handleCreateCliente}>
          <h3>Novo cliente</h3>
          <input className="input" placeholder="Nome completo" value={clienteForm.nome} onChange={(event) => setClienteForm((prev) => ({ ...prev, nome: event.target.value }))} required />
          <input className="input" type="email" placeholder="E-mail" value={clienteForm.email} onChange={(event) => setClienteForm((prev) => ({ ...prev, email: event.target.value }))} required />
          <input className="input" placeholder="Telefone" value={clienteForm.telefone} onChange={(event) => setClienteForm((prev) => ({ ...prev, telefone: event.target.value }))} required />
          <button className="button-secondary" type="submit" disabled={submitting === "cliente"}>
            {submitting === "cliente" ? "Cadastrando..." : "Cadastrar cliente"}
          </button>
        </form>

        {canCreateService ? (
          <form className="field-group" onSubmit={handleCreateServico}>
            <h3>Novo serviço</h3>
            <p className="summary-label">Disponível para profissionais e admins autenticados.</p>
            <input className="input" placeholder="Nome do serviço" value={servicoForm.nome} onChange={(event) => setServicoForm((prev) => ({ ...prev, nome: event.target.value }))} required />
            <input className="input" type="number" min="0" step="0.01" placeholder="Preço" value={servicoForm.preco} onChange={(event) => setServicoForm((prev) => ({ ...prev, preco: event.target.value }))} required />
            <button className="button-secondary" type="submit" disabled={submitting === "servico" || !canCreateService}>
              {submitting === "servico" ? "Salvando..." : "Cadastrar serviço"}
            </button>
          </form>
        ) : null}

        {canCreateProfessional ? (
          <form className="field-group" onSubmit={handleCreateProfissional}>
            <h3>Novo profissional</h3>
            <p className="summary-label">Disponível apenas para admins autenticados.</p>
            <input className="input" placeholder="Nome do profissional" value={profissionalForm.nome} onChange={(event) => setProfissionalForm((prev) => ({ ...prev, nome: event.target.value }))} required />
            <input className="input" placeholder="Especialidade" value={profissionalForm.especialidade} onChange={(event) => setProfissionalForm((prev) => ({ ...prev, especialidade: event.target.value }))} />
            <button className="button-secondary" type="submit" disabled={submitting === "profissional" || !canCreateProfessional}>
              {submitting === "profissional" ? "Salvando..." : "Cadastrar profissional"}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
