import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Sala } from '../models/Sala';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';

const vazia: Omit<Sala, 'id'> = { nome: '', bloco: '', capacidade: 0, possuiProjetor: false };

export default function Salas() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState(vazia);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setSalas(await salaService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar as salas.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function limpar() {
    setForm(vazia);
    setEditandoId(null);
    setErros({});
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!form.nome.trim()) novos.nome = 'Informe o nome.';
    if (!form.bloco.trim()) novos.bloco = 'Informe o bloco.';
    if (form.capacidade < 1) novos.capacidade = 'A capacidade deve ser maior que zero.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    try {
      if (editandoId) await salaService.atualizar(editandoId, form);
      else await salaService.criar(form);
      setMensagem({ variant: 'success', texto: 'Sala salva com sucesso.' });
      limpar();
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao salvar a sala.' });
    }
  }

  async function excluir(sala: Sala) {
    if (!confirm(`Excluir a sala ${sala.nome}?`)) return;
    try {
      // O JSON Server apaga em cascata as bancas que apontam para a sala excluída.
      const bancas = await bancaService.listar(`?salaId=${sala.id}`);
      if (bancas.length) {
        setMensagem({ variant: 'danger', texto: `A sala ${sala.nome} tem bancas e não pode ser excluída.` });
        return;
      }
      await salaService.excluir(sala.id);
      setMensagem({ variant: 'success', texto: 'Sala excluída.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao excluir a sala.' });
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Salas</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar sala' : 'Nova sala'}>
            <form onSubmit={salvar} noValidate>
              <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <Input label="Bloco" name="bloco" value={form.bloco} error={erros.bloco}
                onChange={(e) => setForm({ ...form, bloco: e.target.value })} />
              <Input label="Capacidade" name="capacidade" type="number" min={1} value={form.capacidade}
                error={erros.capacidade} onChange={(e) => setForm({ ...form, capacidade: Number(e.target.value) })} />
              <Select label="Possui projetor?" name="possuiProjetor" value={String(form.possuiProjetor)}
                options={[{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]}
                onChange={(e) => setForm({ ...form, possuiProjetor: e.target.value === 'true' })} />
              <div className="d-flex gap-2">
                <Button type="submit">Salvar</Button>
                {editandoId && <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Salas cadastradas">
            {carregando ? <Spinner /> : (
              <Table
                data={salas}
                columns={[
                  { titulo: 'Nome', valor: (s) => s.nome },
                  { titulo: 'Bloco', valor: (s) => s.bloco },
                  { titulo: 'Capacidade', valor: (s) => s.capacidade },
                  { titulo: 'Projetor', valor: (s) => (s.possuiProjetor ? 'Sim' : 'Não') },
                ]}
                renderActions={(s) => (
                  <>
                    <Button size="sm" variant="outline-primary"
                      onClick={() => { setEditandoId(s.id); setForm(s); setErros({}); }}>Editar</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => excluir(s)}>Excluir</Button>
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
