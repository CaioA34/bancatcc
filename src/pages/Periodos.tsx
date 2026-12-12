import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Periodo } from '../models/Periodo';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';

const vazio: Omit<Periodo, 'id'> = {
  descricao: '', inicioAgendamento: '', fimAgendamento: '', prazoEnvioPreBanca: '', prazoEnvioVersaoFinal: '',
};

// "2026-11-23" -> "23/11/2026"
const data = (iso: string) => iso.split('-').reverse().join('/');

export default function Periodos() {
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [form, setForm] = useState(vazio);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setPeriodos(await periodoService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os períodos.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function limpar() {
    setForm(vazio);
    setEditandoId(null);
    setErros({});
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!form.descricao.trim()) novos.descricao = 'Informe a descrição (ex.: 2026-2).';
    if (!form.inicioAgendamento) novos.inicioAgendamento = 'Informe o início da janela.';
    if (!form.fimAgendamento) novos.fimAgendamento = 'Informe o fim da janela.';
    else if (form.fimAgendamento < form.inicioAgendamento) novos.fimAgendamento = 'O fim deve ser depois do início.';
    if (!form.prazoEnvioPreBanca) novos.prazoEnvioPreBanca = 'Informe o prazo do PDF pré-banca.';
    if (!form.prazoEnvioVersaoFinal) novos.prazoEnvioVersaoFinal = 'Informe o prazo da versão final.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    try {
      if (editandoId) await periodoService.atualizar(editandoId, form);
      else await periodoService.criar(form);
      setMensagem({ variant: 'success', texto: 'Período salvo com sucesso.' });
      limpar();
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao salvar o período.' });
    }
  }

  async function excluir(periodo: Periodo) {
    if (!confirm(`Excluir o período ${periodo.descricao}?`)) return;
    try {
      // O JSON Server apaga em cascata os TCCs que apontam para o período excluído.
      const tccs = await tccService.listar(`?periodoId=${periodo.id}`);
      if (tccs.length) {
        setMensagem({ variant: 'danger', texto: `O período ${periodo.descricao} tem TCCs e não pode ser excluído.` });
        return;
      }
      await periodoService.excluir(periodo.id);
      setMensagem({ variant: 'success', texto: 'Período excluído.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao excluir o período.' });
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Períodos letivos</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar período' : 'Novo período'}>
            <form onSubmit={salvar} noValidate>
              <Input label="Descrição" name="descricao" placeholder="2026-2" value={form.descricao}
                error={erros.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
              <Input label="Início do agendamento" name="inicioAgendamento" type="date" value={form.inicioAgendamento}
                error={erros.inicioAgendamento} onChange={(e) => setForm({ ...form, inicioAgendamento: e.target.value })} />
              <Input label="Fim do agendamento" name="fimAgendamento" type="date" value={form.fimAgendamento}
                error={erros.fimAgendamento} onChange={(e) => setForm({ ...form, fimAgendamento: e.target.value })} />
              <Input label="Prazo do PDF pré-banca" name="prazoEnvioPreBanca" type="date" value={form.prazoEnvioPreBanca}
                error={erros.prazoEnvioPreBanca} onChange={(e) => setForm({ ...form, prazoEnvioPreBanca: e.target.value })} />
              <Input label="Prazo da versão final" name="prazoEnvioVersaoFinal" type="date"
                value={form.prazoEnvioVersaoFinal} error={erros.prazoEnvioVersaoFinal}
                onChange={(e) => setForm({ ...form, prazoEnvioVersaoFinal: e.target.value })} />
              <div className="d-flex gap-2">
                <Button type="submit">Salvar</Button>
                {editandoId && <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Períodos cadastrados">
            {carregando ? <Spinner /> : (
              <Table
                data={periodos}
                columns={[
                  { titulo: 'Período', valor: (p) => p.descricao },
                  { titulo: 'Janela de agendamento', valor: (p) => `${data(p.inicioAgendamento)} a ${data(p.fimAgendamento)}` },
                  { titulo: 'Prazo pré-banca', valor: (p) => data(p.prazoEnvioPreBanca) },
                  { titulo: 'Prazo versão final', valor: (p) => data(p.prazoEnvioVersaoFinal) },
                ]}
                renderActions={(p) => (
                  <>
                    <Button size="sm" variant="outline-primary"
                      onClick={() => { setEditandoId(p.id); setForm(p); setErros({}); }}>Editar</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => excluir(p)}>Excluir</Button>
                  </>
                )}
              />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
