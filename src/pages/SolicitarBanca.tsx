import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import InputData from '../components/InputData';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { temConflitoDeSala, type Banca, type ModalidadeBanca } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import type { Periodo } from '../models/Periodo';
import type { ProfessorComUsuario } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { arquivoService } from '../services/arquivoService';
import { authService } from '../services/authService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { buscarTccDoUsuario } from '../services/tccService';

const formVazio = {
  presidente: '', avaliador1: '', avaliador2: '', suplente: '', dataHoraInicio: '', duracaoMinutos: 90,
  modalidade: 'PRESENCIAL' as ModalidadeBanca, salaId: '', linkRemoto: '',
};

export default function SolicitarBanca() {
  const usuario = authService.usuarioLogado()!;
  const [tcc, setTcc] = useState<Tcc>();
  const [periodo, setPeriodo] = useState<Periodo>();
  const [pdfAprovado, setPdfAprovado] = useState<ArquivoTcc>();
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [form, setForm] = useState(formVazio);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const { tcc } = await buscarTccDoUsuario(usuario.id);
      setTcc(tcc);
      if (!tcc) return;
      setPeriodo(await periodoService.buscarPorId(tcc.periodoId));
      const [pdf] = await arquivoService.listar(
        `?tccId=${tcc.id}&tipo=PRE_BANCA&status=APROVADO_ORIENTADOR&_sort=versao&_order=desc&_limit=1`,
      );
      setPdfAprovado(pdf);
      setProfessores(await professorService.listar<ProfessorComUsuario>('?_expand=usuario'));
      setSalas(await salaService.listar());
      setBancas(await bancaService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os dados da solicitação.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  if (carregando) return <Spinner />;
  if (!tcc) return <Alert variant="info">Cadastre seu TCC antes de solicitar a banca.</Alert>;

  const bancaAtiva = bancas.find((b) => b.tccId === tcc.id && ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'].includes(b.status));
  // Sem escolha do aluno, o presidente é o orientador.
  const presidente = form.presidente || String(tcc.orientadorId);
  const nome = (id: string) => professores.find((p) => p.id === Number(id))?.usuario.nome;
  const opcoes = professores
    .map((p) => ({ value: p.id, label: `${p.usuario.nome}${p.externo ? ` (externo – ${p.instituicaoOrigem})` : ''}` }));

  async function solicitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc || !periodo || !pdfAprovado) return;
    const presencial = form.modalidade !== 'REMOTA';
    const nova = { salaId: presencial ? Number(form.salaId) : null, dataHoraInicio: form.dataHoraInicio, duracaoMinutos: form.duracaoMinutos };
    const dia = form.dataHoraInicio.slice(0, 10);

    const novos: Record<string, string> = {};
    if (!form.avaliador1) novos.avaliador1 = 'Escolha o primeiro avaliador.';
    else if (form.avaliador1 === presidente) novos.avaliador1 = 'O avaliador não pode ser o presidente.';
    if (!form.avaliador2) novos.avaliador2 = 'Escolha o segundo avaliador.';
    else if (form.avaliador2 === presidente) novos.avaliador2 = 'O avaliador não pode ser o presidente.';
    else if (form.avaliador2 === form.avaliador1) novos.avaliador2 = 'Os avaliadores devem ser diferentes.';
    if (form.suplente && [presidente, form.avaliador1, form.avaliador2].includes(form.suplente)) {
      novos.suplente = 'O suplente não pode ser o presidente nem um dos avaliadores.';
    }
    if (!form.dataHoraInicio) novos.dataHoraInicio = 'Informe a data e a hora.';
    else if (dia < periodo.inicioAgendamento || dia > periodo.fimAgendamento) {
      novos.dataHoraInicio = `A data deve estar na janela de agendamento (${periodo.inicioAgendamento.split('-').reverse().join('/')} a ${periodo.fimAgendamento.split('-').reverse().join('/')}).`;
    }
    if (form.duracaoMinutos < 30) novos.duracaoMinutos = 'A duração mínima é de 30 minutos.';
    if (presencial && !form.salaId) novos.salaId = 'Escolha a sala.';
    else if (presencial && form.dataHoraInicio && temConflitoDeSala(nova, bancas)) {
      novos.salaId = 'Esta sala já tem uma banca nesse horário.';
    }
    if (form.modalidade !== 'PRESENCIAL' && !form.linkRemoto.trim()) novos.linkRemoto = 'Informe o link da sala virtual.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    try {
      const banca = await bancaService.criar({
        ...nova,
        tccId: tcc.id,
        arquivoAvaliadoId: pdfAprovado.id,
        modalidade: form.modalidade,
        linkRemoto: form.modalidade === 'PRESENCIAL' ? '' : form.linkRemoto,
        status: 'SOLICITADA',
        criadoEm: new Date().toISOString(),
      });
      const membros: Pick<MembroBanca, 'professorId' | 'papel'>[] = [
        { professorId: Number(presidente), papel: 'PRESIDENTE' },
        { professorId: Number(form.avaliador1), papel: 'AVALIADOR' },
        { professorId: Number(form.avaliador2), papel: 'AVALIADOR' },
      ];
      if (form.suplente) membros.push({ professorId: Number(form.suplente), papel: 'SUPLENTE' });
      for (const membro of membros) {
        await membroBancaService.criar({ ...membro, bancaId: banca.id, statusConvite: 'PENDENTE', respondidoEm: null });
      }
      setMensagem({ variant: 'success', texto: 'Banca solicitada. Aguarde a confirmação do coordenador.' });
      setForm(formVazio);
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao solicitar a banca.' });
    }
  }

  return (
    <>
      <h1 className="h3">Solicitar agendamento de banca</h1>
      <p className="text-muted mb-4">TCC: {tcc.titulo}{pdfAprovado && ` · PDF avaliado: v${pdfAprovado.versao}`}</p>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      {bancaAtiva ? (
        <Alert variant="info">
          Você já tem uma banca <Badge>{bancaAtiva.status}</Badge> para{' '}
          {new Date(bancaAtiva.dataHoraInicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
        </Alert>
      ) : tcc.status !== 'APTO_BANCA' ? (
        <Alert variant="warning">
          Só é possível solicitar a banca com o TCC <Badge>APTO_BANCA</Badge>. Status atual: <Badge>{tcc.status}</Badge>
        </Alert>
      ) : (
        <form onSubmit={solicitar} noValidate>
          <div className="row">
            <div className="col-lg-6">
              <Card title="1. Membros da banca">
                <Select label="Presidente" name="presidente" value={presidente} options={opcoes}
                  onChange={(e) => setForm({ ...form, presidente: e.target.value })} />
                <Select label="Avaliador 1" name="avaliador1" value={form.avaliador1} options={opcoes} error={erros.avaliador1}
                  onChange={(e) => setForm({ ...form, avaliador1: e.target.value })} />
                <Select label="Avaliador 2" name="avaliador2" value={form.avaliador2} options={opcoes} error={erros.avaliador2}
                  onChange={(e) => setForm({ ...form, avaliador2: e.target.value })} />
                <Select label="Suplente (opcional)" name="suplente" value={form.suplente} options={opcoes} error={erros.suplente}
                  onChange={(e) => setForm({ ...form, suplente: e.target.value })} />
              </Card>
            </div>
            <div className="col-lg-6">
              <Card title="2. Data, local e modalidade">
                <InputData label="Data e hora" name="dataHoraInicio" comHora value={form.dataHoraInicio}
                  error={erros.dataHoraInicio} onChange={(valor) => setForm({ ...form, dataHoraInicio: valor })} />
                <Input label="Duração (minutos)" name="duracaoMinutos" type="number" min={30} step={15}
                  value={form.duracaoMinutos} error={erros.duracaoMinutos}
                  onChange={(e) => setForm({ ...form, duracaoMinutos: Number(e.target.value) })} />
                <Select label="Modalidade" name="modalidade" value={form.modalidade}
                  options={[
                    { value: 'PRESENCIAL', label: 'Presencial' },
                    { value: 'REMOTA', label: 'Remota' },
                    { value: 'HIBRIDA', label: 'Híbrida' },
                  ]}
                  onChange={(e) => setForm({ ...form, modalidade: e.target.value as ModalidadeBanca })} />
                {form.modalidade !== 'REMOTA' && (
                  <Select label="Sala" name="salaId" value={form.salaId} error={erros.salaId}
                    options={salas.map((s) => ({
                      value: s.id,
                      label: `Bloco ${s.bloco} – ${s.nome} (${s.capacidade} lugares${s.possuiProjetor ? ', projetor' : ''})`,
                    }))}
                    onChange={(e) => setForm({ ...form, salaId: e.target.value })} />
                )}
                {form.modalidade !== 'PRESENCIAL' && (
                  <Input label="Link da sala virtual" name="linkRemoto" value={form.linkRemoto} error={erros.linkRemoto}
                    onChange={(e) => setForm({ ...form, linkRemoto: e.target.value })} />
                )}
                <div className="bg-light rounded p-3 mb-3 small">
                  <strong>Resumo:</strong> {nome(presidente)} (presidente)
                  {form.avaliador1 && `, ${nome(form.avaliador1)}`}{form.avaliador2 && `, ${nome(form.avaliador2)}`}
                  {form.suplente && ` e ${nome(form.suplente)} (suplente)`}
                </div>
                <Button type="submit">Enviar solicitação</Button>
              </Card>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
