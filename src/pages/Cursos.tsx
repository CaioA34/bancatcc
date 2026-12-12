import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Curso } from '../models/Curso';
import { alunoService } from '../services/alunoService';
import { authService } from '../services/authService';
import { cursoService } from '../services/cursoService';

const vazio = { nome: '', codigo: '' };

export default function Cursos() {
  const usuario = authService.usuarioLogado()!;
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [form, setForm] = useState(vazio);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setCursos(await cursoService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os cursos.' });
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
    if (!form.nome.trim()) novos.nome = 'Informe o nome.';
    if (!form.codigo.trim()) novos.codigo = 'Informe o código.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    try {
      if (editandoId) await cursoService.atualizar(editandoId, form);
      else await cursoService.criar({ ...form, coordenadorId: usuario.id });
      setMensagem({ variant: 'success', texto: 'Curso salvo com sucesso.' });
      limpar();
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao salvar o curso.' });
    }
  }

  async function excluir(curso: Curso) {
    if (!confirm(`Excluir o curso ${curso.nome}?`)) return;
    try {
      // O JSON Server apaga em cascata os alunos que apontam para o curso excluído.
      const alunos = await alunoService.listar(`?cursoId=${curso.id}`);
      if (alunos.length) {
        setMensagem({ variant: 'danger', texto: `O curso ${curso.nome} tem alunos e não pode ser excluído.` });
        return;
      }
      await cursoService.excluir(curso.id);
      setMensagem({ variant: 'success', texto: 'Curso excluído.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao excluir o curso.' });
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Cursos</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId ? 'Editar curso' : 'Novo curso'}>
            <form onSubmit={salvar} noValidate>
              <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <Input label="Código" name="codigo" value={form.codigo} error={erros.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })} />
              <div className="d-flex gap-2">
                <Button type="submit">Salvar</Button>
                {editandoId && <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Cursos cadastrados">
            {carregando ? <Spinner /> : (
              <Table
                data={cursos}
                columns={[
                  { titulo: 'Nome', valor: (c) => c.nome },
                  { titulo: 'Código', valor: (c) => c.codigo },
                ]}
                renderActions={(c) => (
                  <>
                    <Button size="sm" variant="outline-primary"
                      onClick={() => { setEditandoId(c.id); setForm({ nome: c.nome, codigo: c.codigo }); setErros({}); }}>Editar</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => excluir(c)}>Excluir</Button>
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
