import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { AlunoComUsuario } from '../models/Aluno';
import type { Curso } from '../models/Curso';
import { alunoService } from '../services/alunoService';
import { cursoService } from '../services/cursoService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';

// O formulário junta os dados de login (usuario) e os dados de aluno.
const vazio = { nome: '', email: '', senha: '', matricula: '', cursoId: '' };

export default function Alunos() {
  const [alunos, setAlunos] = useState<AlunoComUsuario[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [form, setForm] = useState(vazio);
  const [editando, setEditando] = useState<AlunoComUsuario | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setAlunos(await alunoService.listar<AlunoComUsuario>('?_expand=usuario'));
      setCursos(await cursoService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os alunos.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function limpar() {
    setForm(vazio);
    setEditando(null);
    setErros({});
  }

  function editar(a: AlunoComUsuario) {
    setEditando(a);
    setErros({});
    setForm({ nome: a.usuario.nome, email: a.usuario.email, senha: a.usuario.senha, matricula: a.matricula, cursoId: String(a.cursoId) });
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!form.nome.trim()) novos.nome = 'Informe o nome.';
    if (!form.email.includes('@')) novos.email = 'Informe um e-mail válido.';
    if (!form.senha) novos.senha = 'Informe a senha.';
    if (!form.matricula.trim()) novos.matricula = 'Informe a matrícula.';
    if (!form.cursoId) novos.cursoId = 'Escolha o curso.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    const { nome, email, senha, matricula } = form;
    const cursoId = Number(form.cursoId);
    try {
      const mesmoEmail = await usuarioService.listar(`?email=${encodeURIComponent(email)}`);
      if (mesmoEmail.some((u) => u.id !== editando?.usuarioId)) {
        setErros({ email: 'Já existe um usuário com este e-mail.' });
        return;
      }
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, { nome, email, senha });
        await alunoService.atualizar(editando.id, { matricula, cursoId });
      } else {
        const usuario = await usuarioService.criar({
          nome, email, senha, perfil: 'ALUNO', ativo: true, criadoEm: new Date().toISOString(),
        });
        await alunoService.criar({ matricula, cursoId, usuarioId: usuario.id });
      }
      setMensagem({ variant: 'success', texto: 'Aluno salvo com sucesso.' });
      limpar();
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao salvar o aluno.' });
    }
  }

  async function excluir(a: AlunoComUsuario) {
    if (!confirm(`Excluir o aluno ${a.usuario.nome}?`)) return;
    try {
      // O JSON Server apaga em cascata o TCC que aponta para o aluno excluído.
      const tccs = await tccService.listar(`?alunoId=${a.id}`);
      if (tccs.length) {
        setMensagem({ variant: 'danger', texto: `${a.usuario.nome} tem TCC cadastrado e não pode ser excluído.` });
        return;
      }
      await alunoService.excluir(a.id);
      await usuarioService.excluir(a.usuarioId);
      setMensagem({ variant: 'success', texto: 'Aluno excluído.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao excluir o aluno.' });
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Alunos</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      {!carregando && !cursos.length && <Alert variant="warning">Cadastre um curso antes de cadastrar alunos.</Alert>}
      <div className="row">
        <div className="col-lg-4">
          <Card title={editando ? 'Editar aluno' : 'Novo aluno'}>
            <form onSubmit={salvar} noValidate>
              <Input label="Nome" name="nome" value={form.nome} error={erros.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <Input label="E-mail" name="email" type="email" value={form.email} error={erros.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Senha" name="senha" type="password" value={form.senha} error={erros.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })} />
              <Input label="Matrícula" name="matricula" value={form.matricula} error={erros.matricula}
                onChange={(e) => setForm({ ...form, matricula: e.target.value })} />
              <Select label="Curso" name="cursoId" value={form.cursoId} error={erros.cursoId}
                options={cursos.map((c) => ({ value: c.id, label: `${c.codigo} – ${c.nome}` }))}
                onChange={(e) => setForm({ ...form, cursoId: e.target.value })} />
              <div className="d-flex gap-2">
                <Button type="submit">Salvar</Button>
                {editando && <Button variant="outline-secondary" onClick={limpar}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Alunos cadastrados">
            {carregando ? <Spinner /> : (
              <Table
                data={alunos}
                columns={[
                  { titulo: 'Nome', valor: (a) => a.usuario.nome },
                  { titulo: 'E-mail', valor: (a) => a.usuario.email },
                  { titulo: 'Matrícula', valor: (a) => a.matricula },
                  { titulo: 'Curso', valor: (a) => cursos.find((c) => c.id === a.cursoId)?.codigo },
                ]}
                renderActions={(a) => (
                  <>
                    <Button size="sm" variant="outline-primary" onClick={() => editar(a)}>Editar</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => excluir(a)}>Excluir</Button>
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
